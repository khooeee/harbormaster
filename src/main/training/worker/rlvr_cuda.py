# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "unsloth==2026.12.9",
#   "unsloth-zoo==2026.12.7",
#   "trl==1.20.0",
#   "openenv[harbor]==1.0.0",
#   "peft>=0.18.0",
# ]
# ///
"""RLVR on NVIDIA GPUs. vLLM serves, OpenEnv runs terminus-2 in Docker, TRL updates a LoRA adapter.

One GPU shares the card: vLLM keeps about 40% of the memory and the trainer uses the rest.
Two or more GPUs give vLLM the first and the trainer the second.
"""

import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path
from shutil import which

os.environ.update(UNSLOTH_DISABLE_STATISTICS="1", HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false", PYTHONUNBUFFERED="1")
SERVER = "http://127.0.0.1:8200"
SPLIT_FILE = Path("harbor-split.txt")


def load_cfg():
    return json.loads(Path(os.environ.get("SKIPPER_RLVR", "rlvr.json")).read_text())


def sampling_dict(value):
    if value is None:
        return None
    if hasattr(value, "model_dump"):
        return value.model_dump()
    return dict(value)


class Factory:
    """Picklable session factory. TRL calls it with the training sampling policy and sets `model`."""

    def __init__(self, sampling):
        self.sampling = sampling_dict(sampling)
        self.model = load_cfg()["baseModel"]

    def create(self, prompt, seed=None, episode_id=None):
        return Session(self, prompt, episode_id)


def factory(sampling):
    return Factory(sampling)


class Session:
    def __init__(self, factory, prompt, episode_id):
        text = prompt[-1]["content"] if isinstance(prompt, list) else str(prompt)
        self.index = int(str(text).removeprefix("skipper-task:"))
        self.factory = factory
        self.episode_id = episode_id or "rollout"
        self.result = None

    def wait_for_completion(self, timeout_s=None):
        from openenv.harbor.client import HarborEnv

        cfg = load_cfg()
        with HarborEnv(SERVER) as env:
            self.result = env.run_rollout(
                split=Path(os.environ.get("SKIPPER_SPLIT", SPLIT_FILE)).read_text().strip(), task_index=self.index,
                harness="terminus-2", sandbox="docker",
                llm_url=f"http://127.0.0.1:{cfg['port']}", model=self.factory.model,
                agent_step_limit=cfg["maxTurns"], agent_timeout_sec=max(120.0, cfg["maxTurns"] * 90),
                sampling=self.factory.sampling,
            )
        return 0 if self.result.ok else 1

    def fetch_training_trace(self):
        from openenv.core.harness.training import TrainingTrace, TrainingTurn

        turns = []
        for turn in self.result.turns:
            if not turn.trainable or not turn.completion_token_ids:
                continue
            prompt = list(turn.prompt_token_ids)
            completion = list(turn.completion_token_ids)
            logps = list(turn.per_token_logps)
            mask = list(turn.loss_mask or ([0] * len(prompt) + [1] * len(completion)))
            if len(logps) != len(completion) or len(mask) != len(prompt) + len(completion):
                continue
            turns.append(TrainingTurn(
                node_id=turn.node_id or f"{self.episode_id}-{turn.turn}",
                prompt_token_ids=prompt, completion_token_ids=completion, per_token_logps=logps, loss_mask=mask,
            ))
        if not turns:
            raise ValueError("The rollout has no trainable turns.")
        return TrainingTrace(turns=turns)

    def verify(self, completion, final_state=None):
        from openenv.core.harness.rollout import VerifyResult
        reward = None if self.result is None else self.result.reward
        return VerifyResult(env_reward=reward, done=True)

    def close(self):
        return None


def gpu_count():
    return subprocess.check_output(["nvidia-smi", "-L"], text=True, timeout=20).count("GPU ")


def stop(process):
    if process is None or process.poll() is not None:
        return
    os.killpg(process.pid, signal.SIGTERM)
    try:
        process.wait(timeout=20)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()


def wait_http(urls, process, seconds):
    import urllib.request
    deadline = time.time() + seconds
    while time.time() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"A server stopped before it was ready (exit {process.returncode}).")
        for url in urls:
            try:
                with urllib.request.urlopen(url, timeout=2) as response:
                    if response.status == 200:
                        return
            except Exception:
                pass
        time.sleep(1)
    raise RuntimeError(f"Nothing answered at {urls[0]}.")


def start_vllm(cfg, gpus):
    env = {**os.environ, "CUDA_VISIBLE_DEVICES": "0", "VLLM_SERVER_DEV_MODE": "1", "VLLM_ALLOW_RUNTIME_LORA_UPDATING": "1"}
    if gpus < 2:
        env["NCCL_P2P_DISABLE"] = "1"
    args = [
        "uv", "run", "--no-project", "--python", "3.12", "--with", "vllm==0.35.0",
        "vllm", "serve", cfg["baseModel"], "--host", "127.0.0.1", "--port", str(cfg["port"]),
        "--gpu-memory-utilization", "0.40" if gpus < 2 else "0.85",
        "--enable-lora", "--max-lora-rank", "16", "--max-loras", "2",
        "--enable-auto-tool-choice", "--tool-call-parser", "qwen3_xml", "--reasoning-parser", "qwen3",
        "--logprobs-mode", "processed_logprobs", "--return-tokens-as-token-ids",
        "--weight-transfer-config", '{"backend":"nccl"}', "--max-model-len", str(cfg["maxTokens"]),
    ]
    if cfg.get("adapter"):
        args += ["--lora-modules", f"skipper={cfg['adapter']}"]
    return subprocess.Popen(args, env=env, start_new_session=True)


def start_openenv(cfg, inflight):
    binary = Path(sys.executable).with_name("openenv")
    env = {**os.environ, "MAX_CONCURRENT_ENVS": str(inflight + 1)}
    return subprocess.Popen([
        str(binary), "harbor", "serve", "--host", "127.0.0.1", "--expose", "direct", "--private-urls",
        "--dataset", cfg["datasetPath"], "--port", "8200", "--capture-port", "8100",
    ], env=env, start_new_session=True)


def run_trainer(cfg, gpus):
    os.environ["CUDA_VISIBLE_DEVICES"] = "0" if gpus < 2 else "1"
    if gpus < 2:
        os.environ["NCCL_P2P_DISABLE"] = "1"
    import unsloth  # noqa: F401  patches TRL before it is imported
    import torch
    from datasets import Dataset
    from openenv.harbor.client import HarborEnv
    from peft import LoraConfig, PeftModel
    from transformers import TrainerCallback
    from trl.experimental.async_grpo import AsyncGRPOConfig
    from trl.experimental.async_grpo.openenv_harness import HarnessAsyncGRPOTrainer
    from unsloth import FastLanguageModel

    inflight = 1 if gpus < 2 else min(2, cfg["attempts"])
    with HarborEnv(SERVER) as env:
        split = env.splits()[0]["name"]
        tasks = env.get_task_range(split, 0, env.num_tasks(split))
    SPLIT_FILE.write_text(split)
    held = set(cfg["heldTasks"])
    chosen = [task for task in tasks if task.task_name not in held]
    if not chosen:
        raise RuntimeError("None of the training tasks were found in the dataset the server loaded.")
    if len(chosen) != len(tasks) - len(held):
        print(f"Training {len(chosen)} tasks. {len(held)} held-back names were not all found; Test covers the ones that were.", flush=True)
    dataset = Dataset.from_list([{"prompt": [{"role": "user", "content": f"skipper-task:{task.index}"}]} for task in chosen])

    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=cfg["baseModel"], max_seq_length=cfg["maxTokens"], load_in_4bit=True, use_exact_model_name=True,
    )
    peft_config = None
    if cfg.get("adapter"):
        model = PeftModel.from_pretrained(model, cfg["adapter"], is_trainable=True)
    else:
        peft_config = LoraConfig(r=8, lora_alpha=160, target_modules="all-linear", task_type="CAUSAL_LM")

    class Progress(TrainerCallback):
        def on_log(self, args, state, control, logs=None, **kwargs):
            logs = logs or {}
            reward = next((float(logs[key]) for key in ("reward", "rollout/correctness_mean") if isinstance(logs.get(key), (int, float))), None)
            if reward is not None and state.global_step:
                print(f"\nSkipper {state.global_step} reward {reward:.6f} pass {reward:.6f}", flush=True)

        def on_step_end(self, args, state, control, **kwargs):
            live = kwargs.get("model")
            if live is not None and hasattr(live, "save_pretrained"):
                live.save_pretrained("adapters")

    bf16 = torch.cuda.is_bf16_supported()
    trainer = HarnessAsyncGRPOTrainer(
        model=model, harness_session_factory=factory,
        args=AsyncGRPOConfig(
            output_dir="adapters", max_steps=cfg["steps"], num_generations=cfg["attempts"],
            max_completion_length=min(2048, cfg["maxTokens"]), learning_rate=1e-5, temperature=1.0,
            top_p=1.0, top_k=0, max_concurrent_rollouts=inflight, max_staleness=0,
            per_device_train_batch_size=1, gradient_accumulation_steps=1,
            vllm_server_base_url=f"http://127.0.0.1:{cfg['port']}", vllm_lora_name="skipper",
            logging_steps=1, save_strategy="no", report_to="none", seed=0,
            bf16=bf16, fp16=not bf16, gradient_checkpointing=True,
            gradient_checkpointing_kwargs={"use_reentrant": False},
        ),
        train_dataset=dataset, processing_class=tokenizer, peft_config=peft_config, callbacks=[Progress()],
    )
    trainer.train()
    trainer.save_model("adapters")


def train(cfg):
    os.environ["SKIPPER_RLVR"] = str(Path("rlvr.json").resolve())
    os.environ["SKIPPER_SPLIT"] = str(SPLIT_FILE.resolve())
    if not which("docker"):
        raise RuntimeError("RLVR needs Docker, so each task can run in its sandbox.")
    gpus = gpu_count()
    if gpus < 1:
        raise RuntimeError("RLVR needs an NVIDIA GPU.")
    where = "share one GPU" if gpus < 2 else "use separate GPUs"
    print(f"Skipper RLVR on {gpus} GPU{'s' if gpus != 1 else ''}. vLLM and the trainer {where}.", flush=True)
    vllm = openenv = None
    try:
        vllm = start_vllm(cfg, gpus)
        wait_http([f"http://127.0.0.1:{cfg['port']}/health", f"http://127.0.0.1:{cfg['port']}/v1/models"], vllm, 1800)
        inflight = 1 if gpus < 2 else min(2, cfg["attempts"])
        openenv = start_openenv(cfg, inflight)
        wait_http([f"{SERVER}/harbor_env/splits"], openenv, 300)
        run_trainer(cfg, gpus)
    finally:
        stop(openenv)
        stop(vllm)


if __name__ == "__main__":
    train(load_cfg())
