# Harbormaster

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app discovers Harbor jobs under `intro/*/jobs/` and `datasets/*/jobs/`, and can add external jobs folders. Use **New Run** to launch `harbor run` or resume an incomplete job with `harbor jobs resume`. Use **New Dataset** to scaffold datasets and tasks with `harbor init`, manage `dataset.toml` contents, and publish to the Harbor registry.

## Intro benchmarks

`intro/` contains runnable Harbor benchmark definitions:

- `intro/beginner/` — one hello-world task for Oracle/nop/Codex/local models.
- `intro/humanevalfix/` — HumanEvalFix registry benchmark on a local model.
- `intro/terminal-bench-sample/` — Terminal-Bench 2.0 sample on a local model.

`datasets/` is a gitignored local folder for new datasets and job output; the app monitors it for saved runs.

## Checks

```sh
npm run check
```
