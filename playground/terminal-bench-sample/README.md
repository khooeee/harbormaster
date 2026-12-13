# Terminal-Bench sample on a local model

`terminal-bench-sample@2.0` is a 10-task sample from Terminal-Bench 2.0 covering systems administration, debugging, compilation, and security in Docker containers. Deterministic verifiers grade each task, so a local model costs nothing to run.

Harbor downloads the tasks from its registry, so this folder has no `tasks/`. Run the command from `playground/terminal-bench-sample/` with Docker running. Serve `qwen4-35b` through an OpenAI-compatible API at `http://localhost:9931/v1`, the same setup as the beginner and HumanEvalFix playgrounds.

Set `DOCKER_DEFAULT_PLATFORM=linux/amd64` on Apple Silicon because the prebuilt task images target `amd64`.

```sh
export OPENAI_API_KEY="dummy"
export DOCKER_DEFAULT_PLATFORM="linux/amd64"

# All 10 sample tasks, two at a time.
harbor run -d terminal-bench-sample@2.0 -n 2 -a terminus-2 \
  -m openai/qwen4-35b \
  --ak api_base=http://localhost:9931/v1 \
  --ak 'model_info={"max_input_tokens":57344,"max_output_tokens":8192,"input_cost_per_token":0,"output_cost_per_token":0}'
```

Each task gives the agent up to 15 minutes and scores 1 if its verifier passes and 0 otherwise. The job's mean score is in `jobs/<run>/result.json`. Browse trajectories with `harbor view jobs`, or resume an interrupted job with `harbor jobs resume -p jobs/<run>`.

On 2026-12-11, a partial run of `qwen4-35b` graded 6 of the 10 tasks before pausing: 3 passed (`sqlite-with-gcov`, `fix-code-vulnerability`, `regex-log`) and 3 failed (`polyglot-c-py`, plus `chess-best-move` and `qemu-startup` timing out), leaving 4 unfinished.
