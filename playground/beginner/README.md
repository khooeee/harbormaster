# Harbor beginner playground

Run these commands from `playground/beginner/` with Harbor installed and Docker running.

```sh
harbor run -p tasks/hello-world -e docker -a oracle
harbor run -p tasks/hello-world -e docker -a nop
```

Oracle runs `solution/solve.sh` to create `/app/hello.txt`. The `nop` agent leaves the file missing. Harbor runs `tests/test.sh` after each agent, so Oracle should score `1` and `nop` should score `0`.

To try Codex, set `OPENAI_API_KEY` in your shell and use a model your API project can access.

```sh
harbor run -p tasks/hello-world -e docker -a codex -m openai/gpt-5.3-codex
```

Codex gets `instruction.md` and has to create the file itself. Harbor grades it with the same verifier. Find each run’s score in `jobs/`, or browse the runs locally with `harbor view jobs`.
