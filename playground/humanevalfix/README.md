# HumanEvalFix on a local model

[HumanEvalFix](https://huggingface.co/datasets/bigcode/humanevalpack) asks an agent to fix a bug in a small Python function. Unit tests grade each fix. There is no LLM judge, so a local model costs nothing to run.

Harbor downloads the tasks from its registry, so this folder has no `tasks/`. Run the command from `playground/humanevalfix/` with Docker running. Serve `qwen4-35b` through an OpenAI-compatible API at `http://localhost:9931/v1`, the same setup as the beginner playground.

```sh
export OPENAI_API_KEY="dummy"

# 20 of the 164 tasks, two at a time.
harbor run -d humanevalfix@1.0 -l 20 -n 2 -a terminus-2 \
  -m openai/qwen4-35b \
  --ak api_base=http://localhost:9931/v1 \
  --ak 'model_info={"max_input_tokens":57344,"max_output_tokens":8192,"input_cost_per_token":0,"output_cost_per_token":0}'
```

Each task scores 1 if its tests pass and 0 otherwise. The job's mean score is in `jobs/<run>/result.json`. Browse the trajectories with `harbor view jobs`.

On 2026-12-07, qwen4-35b passed all 20 tasks (mean 1.0) in about 8 minutes. Drop `-l 20` to run all 164 tasks.

Next, try harder terminal tasks on the same model in [`../terminal-bench-sample`](../terminal-bench-sample/README.md).
