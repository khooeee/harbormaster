# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "unsloth==2026.12.9",
#   "unsloth-zoo==2026.12.7",
#   "mlx-lm==0.32.2",
# ]
# ///
"""Synchronous RLVR on Apple Silicon: serve, let Harbor grade attempts, then one GRPO update."""

import json
import os
import re
import signal
import subprocess
import sys
import time
from pathlib import Path

from rlvr_score import advantages, attempt_from, mask_from_spans

os.environ.update(UNSLOTH_DISABLE_STATISTICS="1", HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false", PYTHONUNBUFFERED="1")
TEMPERATURE = 0.7


def report(step, reward, passed):
    print(f"\nSkipper {step} reward {reward:.6f} pass {passed:.6f}", flush=True)


def report_held(step, passed):
    print(f"\nSkipper {step} held {passed:.6f}", flush=True)


def publish_mlx_adapter(directory="adapters"):
    """mlx_lm applies LoRA to the last num_layers. Unsloth records every module path instead."""
    path = Path(directory) / "adapter_config.json"
    config = json.loads(path.read_text())
    params = config["lora_parameters"]
    indexes = {int(match.group(1)) for name in params.get("keys", []) if (match := re.search(r"\.layers\.(\d+)\.", name))}
    total = config.get("num_layers")
    if not indexes or not isinstance(total, int) or max(indexes) != total - 1 or indexes != set(range(min(indexes), total)):
        raise RuntimeError("The saved adapter does not cover a suffix of the base model, so MLX-LM cannot load it.")
    path.write_text(json.dumps({
        "fine_tune_type": "lora",
        "num_layers": total - min(indexes),
        "lora_parameters": {"rank": params["rank"], "scale": params["scale"], "dropout": params["dropout"]},
    }, indent=2) + "\n")


def ids_of(tokenizer, messages, generation):
    value = tokenizer.apply_chat_template(messages, add_generation_prompt=generation, return_dict=False, tokenize=True)
    if isinstance(value, dict):
        value = value["input_ids"]
    return [int(token) for token in value]


def row_from(tokenizer, messages, limit):
    built = []
    spans = []
    for message in messages:
        built.append(message)
        if message["role"] != "assistant":
            continue
        prompt = ids_of(tokenizer, built[:-1], True)
        done = ids_of(tokenizer, built, False)
        if done[:len(prompt)] != prompt or len(done) <= len(prompt):
            return None
        spans.append((len(prompt), len(done)))
    assistants = [index for index, message in enumerate(messages) if message["role"] == "assistant"]
    if not assistants or not spans:
        return None
    full = ids_of(tokenizer, messages, False)
    # The conversation up to the last assistant reply is a prefix of the full tokenization.
    prefix = ids_of(tokenizer, messages[:assistants[-1] + 1], False)
    if full[:len(prefix)] != prefix or len(full) > limit or len(full) < 2:
        return None
    mask = mask_from_spans(len(full), spans)
    if sum(mask) == 0:
        return None
    return {"ids": full, "mask": mask}


def stop(process):
    if process is None or process.poll() is not None:
        return
    process.send_signal(signal.SIGTERM)
    try:
        process.wait(timeout=15)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()


def wait_port(port, process, seconds):
    import socket
    deadline = time.time() + seconds
    while time.time() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"The model server stopped before it was ready (exit {process.returncode}).")
        with socket.socket() as sock:
            sock.settimeout(1)
            if sock.connect_ex(("127.0.0.1", port)) == 0:
                return
        time.sleep(0.5)
    raise RuntimeError("The model server did not start.")


def serve(cfg, use_adapter):
    args = [
        sys.executable, "-m", "mlx_lm.server", "--model", cfg["baseModel"],
        "--host", "127.0.0.1", "--port", str(cfg["port"]),
        "--max-tokens", "2048", "--temp", str(TEMPERATURE), "--top-p", "0.95",
    ]
    if use_adapter:
        args += ["--adapter-path", "adapters"]
    return subprocess.Popen(args)


def harbor(cfg, tasks, attempts, name):
    args = [
        "harbor", "run", "-p", cfg["datasetPath"], "-k", str(attempts), "-n", "1", "-a", "terminus-2",
        "-m", cfg["baseModel"], "--ak", f"api_base=http://127.0.0.1:{cfg['port']}/v1",
        "--ak", "store_all_messages=true", "--ak", f"max_turns={cfg['maxTurns']}",
        "--jobs-dir", "rollouts", "--job-name", name, "-y", "-q",
    ]
    for task in tasks:
        args += ["-i", task]
    subprocess.run(args, check=False)
    job = Path("rollouts") / name
    found = []
    if job.exists():
        for path in job.rglob("result.json"):
            parsed = attempt_from(json.loads(path.read_text()))
            if parsed:
                found.append(parsed)
    return found


def update(model, optimizer, rows, attempts):
    import mlx.core as mx
    import mlx.nn as nn
    from unsloth_zoo.mlx.grpo import GRPOObjective, grpo_terms

    scaled, reward, passed = advantages([row["reward"] for row in rows], attempts)
    objective = GRPOObjective(loss_type="grpo", beta=0.0, temperature=TEMPERATURE, max_completion_length=max(len(row["ids"]) for row in rows))

    def loss_fn(model):
        total = mx.array(0.0)
        weight = mx.array(0.0)
        for row, advantage in zip(rows, scaled):
            tokens = mx.array(row["ids"])[None]
            logits = model(tokens)
            if isinstance(logits, tuple):
                logits = logits[0]
            logits = logits[:, :-1, :].astype(mx.float32) / TEMPERATURE
            chosen = mx.take_along_axis(logits - mx.logsumexp(logits, axis=-1, keepdims=True), tokens[:, 1:, None], axis=-1).squeeze(-1)
            mask = mx.array(row["mask"], mx.float32)[None]
            per_token, _, _ = grpo_terms(objective, chosen, mx.array([advantage], mx.float32), mask)
            total = total + (per_token * mask).sum()
            weight = weight + mask.sum()
        return total / mx.maximum(weight, mx.array(1.0))

    value, grads = nn.value_and_grad(model, loss_fn)(model)
    optimizer.update(model, grads)
    mx.eval(model.parameters(), optimizer.state, value)
    return reward, passed


def save(model):
    from unsloth_zoo.mlx.utils import save_lora_adapters
    save_lora_adapters(model, "adapters", adapter_format="mlx")
    params = json.loads(Path("adapters/adapter_config.json").read_text()).get("lora_parameters", {})
    if "keys" in params:
        publish_mlx_adapter()


def train(cfg):
    import mlx.optimizers as optim
    from mlx_lm.tuner.utils import load_adapters
    from unsloth import FastMLXModel

    print("Skipper RLVR on this Mac. Each step serves the model, runs the task in Docker, then updates.", flush=True)
    model, tokenizer = FastMLXModel.from_pretrained(model_name=cfg["baseModel"], max_seq_length=cfg["maxTokens"], text_only=True)
    if cfg.get("adapter"):
        model = load_adapters(model, cfg["adapter"])
        model.freeze()
        model.unfreeze(keys=["lora_a", "lora_b"], strict=False)
        save(model)
    else:
        model = FastMLXModel.get_peft_model(
            model, r=8, lora_alpha=160, finetune_last_n_layers=16, max_seq_length=cfg["maxTokens"], random_state=0,
        )
    optimizer = optim.AdamW(learning_rate=1e-5)
    updated = False
    for step in range(1, cfg["steps"] + 1):
        task = cfg["trainTasks"][(step - 1) % len(cfg["trainTasks"])]
        print(f"Step {step}: {task}", flush=True)
        server = serve(cfg, use_adapter=updated or bool(cfg.get("adapter")))
        try:
            wait_port(cfg["port"], server, 600)
            attempts = harbor(cfg, [task], cfg["attempts"], f"step-{step:04d}")
        finally:
            stop(server)
        rows = []
        for attempt in attempts:
            if not attempt["messages"]:
                continue
            row = row_from(tokenizer, attempt["messages"], cfg["maxTokens"])
            if row:
                row["reward"] = attempt["reward"]
                rows.append(row)
        if len(rows) != cfg["attempts"]:
            scored = [attempt["reward"] for attempt in attempts]
            print(f"Step {step} did not yield {cfg['attempts']} usable attempts ({len(rows)} kept, rewards {scored}). The model was not updated.", flush=True)
        else:
            reward, passed = update(model, optimizer, rows, cfg["attempts"])
            save(model)
            updated = True
            report(step, reward, passed)
        if cfg["heldTasks"] and step % cfg["evalEvery"] == 0:
            server = serve(cfg, use_adapter=updated or bool(cfg.get("adapter")))
            try:
                wait_port(cfg["port"], server, 600)
                held = harbor(cfg, cfg["heldTasks"], 1, f"held-{step:04d}")
            finally:
                stop(server)
            if held:
                report_held(step, sum(attempt["reward"] >= 1 for attempt in held) / len(held))
    if not updated and not cfg.get("adapter"):
        raise RuntimeError("No step produced a full group of attempts, so no adapter was saved.")
    if not updated:
        save(model)


if __name__ == "__main__":
    train(json.loads(Path("rlvr.json").read_text()))
