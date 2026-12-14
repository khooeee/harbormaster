# Harbormaster

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app discovers Harbor jobs under `benchmarks/*/jobs/` and can add external jobs folders. Use **New Run** to launch `harbor run` or resume an incomplete job with `harbor jobs resume`.

## Benchmarks

`benchmarks/` contains runnable Harbor benchmark definitions:

- `benchmarks/beginner/` — one hello-world task for Oracle/nop/Codex/local models.
- `benchmarks/humanevalfix/` — HumanEvalFix registry benchmark on a local model.
- `benchmarks/terminal-bench-sample/` — Terminal-Bench 2.0 sample on a local model.

Saved `jobs/` output is gitignored.

## Checks

```sh
npm run check
```
