# Harbormaster

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app discovers Harbor jobs under `intro/*/jobs/` and `datasets/*/jobs/`, and can add external jobs folders. The sidebar lists each dataset with its runs inside.

- **+** in the sidebar header creates a local dataset with `harbor init`, or runs one from the registry. Search Harbor Hub's public datasets there, or type any name `harbor run -d` accepts.
- **New run** on a dataset launches `harbor run`. Open an incomplete run to resume it with `harbor jobs resume`.
- A dataset's **Runs** tab compares its runs. Its **Tasks** tab creates tasks, manages `dataset.toml`, and publishes to the Harbor registry.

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
