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
