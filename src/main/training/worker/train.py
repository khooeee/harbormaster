# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "unsloth==2026.12.9",
#   "unsloth-zoo==2026.12.7",
#   "mlx-lm==0.32.2; sys_platform == 'darwin'",
# ]
# ///
"""Run with uv from a Skipper training directory, locally or over SSH."""

import json
import os
import re
import sys
from pathlib import Path

os.environ.update(UNSLOTH_DISABLE_STATISTICS="1", HF_HUB_DISABLE_TELEMETRY="1",
                  TOKENIZERS_PARALLELISM="false", PYTHONUNBUFFERED="1")


def examples(split):
    with Path(f"data/{split}.jsonl").open() as source:
        return [json.loads(line) for line in source]


def report(step, kind, loss):
    print(f"\nSkipper {step} {kind} {loss:.6f}", flush=True)


def train_mac(base, length, options):
    from unsloth import FastMLXModel, MLXTrainer, MLXTrainingConfig
    from unsloth_zoo.mlx.trainer import train_on_responses_only

    model, tokenizer = FastMLXModel.from_pretrained(
        model_name=base, max_seq_length=length, text_only=True,
    )
    # Match Skipper's existing rank, scale and last 16 layers.
    model = FastMLXModel.get_peft_model(
        model, r=8, lora_alpha=160, finetune_last_n_layers=16,
        max_seq_length=length, random_state=0,
    )
    trainer = MLXTrainer(
        model=model, tokenizer=tokenizer, train_dataset=examples("train"),
        eval_dataset=examples("valid"),
        args=MLXTrainingConfig(**options, max_seq_length=length, append_eos=False),
    )
    train_on_responses_only(trainer, last_response_only=True)
    trainer.add_step_callback(lambda step, total, loss, *args, **kw: report(step, "train", loss))
    trainer.add_eval_callback(lambda step, loss, perplexity: report(step, "val", loss))
    trainer.train()
    publish_mlx_adapter()


def publish_mlx_adapter():
    """mlx_lm applies LoRA to the last num_layers. Unsloth records every module path instead."""
    path = Path("adapters/adapter_config.json")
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


def encode(row, tokenizer, length):
    messages = row["messages"]
    tokens = tokenizer.apply_chat_template(messages, return_dict=False, tokenize=True)
    prompt = tokenizer.apply_chat_template(messages[:-1], add_generation_prompt=True,
                                           return_dict=False, tokenize=True)
    if len(tokens) > length or len(prompt) >= len(tokens) or tokens[:len(prompt)] != prompt:
        raise ValueError("The model template cut off or changed the final reply. Check the base model and length.")
    return dict(input_ids=tokens, labels=[-100] * len(prompt) + tokens[len(prompt):])


def train_linux(base, length, options):
    from unsloth import FastLanguageModel
    import torch
    from datasets import Dataset
    from transformers import DataCollatorForSeq2Seq, Trainer, TrainerCallback, TrainingArguments

    if not torch.cuda.is_available():
        raise RuntimeError("Unsloth needs a CUDA-capable NVIDIA GPU and driver.")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=base, max_seq_length=length, load_in_4bit=True, use_exact_model_name=True,
    )
    # Rank 8 and alpha 160 match the Mac adapter (scale 20) and the last 16 layers.
    model = FastLanguageModel.get_peft_model(
        model, r=8, lora_alpha=160, finetune_last_n_layers=16,
        use_gradient_checkpointing="unsloth", random_state=0,
    )

    class Progress(TrainerCallback):
        def on_log(self, args, state, control, logs=None, **kwargs):
            for key, kind in [("loss", "train"), ("eval_loss", "val")]:
                if key in logs:
                    report(state.global_step, kind, logs[key])

    bf16 = torch.cuda.is_bf16_supported()
    trainer = Trainer(
        model=model, processing_class=tokenizer,
        train_dataset=Dataset.from_list([encode(row, tokenizer, length) for row in examples("train")]),
        eval_dataset=Dataset.from_list([encode(row, tokenizer, length) for row in examples("valid")]),
        data_collator=DataCollatorForSeq2Seq(tokenizer, padding=True),
        args=TrainingArguments(**options, eval_strategy="steps", save_strategy="no",
                               prediction_loss_only=True, bf16=bf16, fp16=not bf16,
                               optim="adamw_8bit", disable_tqdm=True),
        callbacks=[Progress()],
    )
    trainer.train()
    model.save_pretrained("adapters", safe_serialization=True)


if __name__ == "__main__":
    base, length, steps, accumulation = sys.argv[1:]
    steps = int(steps)
    train = train_mac if sys.platform == "darwin" else train_linux
    train(base, int(length), dict(
        output_dir="adapters", per_device_train_batch_size=1, per_device_eval_batch_size=1,
        gradient_accumulation_steps=int(accumulation), max_steps=steps,
        logging_steps=max(1, steps // 100), eval_steps=max(1, steps // 10),
        warmup_steps=0, lr_scheduler_type="constant", learning_rate=1e-5,
        weight_decay=0.0, seed=0, report_to="none",
    ))
