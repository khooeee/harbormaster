# Harbor beginner playground

Run these commands from `playground/beginner/` with Harbor installed and Docker running.

```sh
# Oracle runs solution/solve.sh and creates /app/hello.txt. Expect a score of 1.
harbor run -p tasks/hello-world -e docker -a oracle

# nop does nothing and leaves /app/hello.txt missing. Expect a score of 0.
harbor run -p tasks/hello-world -e docker -a nop
```

Harbor runs the same `tests/test.sh` after both agents. Neither agent calls a model.

To try Codex, set `OPENAI_API_KEY` in your shell and use a model your API project can access.

```sh
harbor run -p tasks/hello-world -e docker -a codex -m openai/gpt-5.3-codex
```

Codex gets `instruction.md` and has to create the file itself. Harbor grades it with the same verifier. Find each run’s score in `jobs/`, or browse the runs locally with `harbor view jobs`.

## Run a local model

To run the same task with Terminus 2, serve `qwen4-35b` through an OpenAI-compatible API at `http://localhost:9931/v1`. The dummy key is for a server that accepts requests without authentication.

```sh
export OPENAI_API_KEY="dummy"

harbor run -p tasks/hello-world -e docker -a terminus-2 -n 1 \
  -m openai/qwen4-35b \
  --ak api_base=http://localhost:9931/v1 \
  --ak 'model_info={"max_input_tokens":57344,"max_output_tokens":8192,"input_cost_per_token":0,"output_cost_per_token":0}'
```

Next, run a real benchmark on the same model in [`../humanevalfix`](../humanevalfix/README.md).
