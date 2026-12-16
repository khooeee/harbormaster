# Skipper

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app discovers Harbor jobs under `samples/*/jobs/` and `datasets/*/jobs/`, and can add external jobs folders. `npm start` uses those folders in this repo. The installed app uses `~/skipper/samples` and `~/skipper/datasets`, and copies in the bundled samples when `~/skipper/samples` is missing. The sidebar lists each dataset with its runs inside.

- **+** in the sidebar header creates a local dataset with `harbor init`, or runs one from the registry. Search Harbor Hub's public datasets there, or type any name `harbor run -d` accepts.
- **New run** on a dataset launches `harbor run`. Registry datasets let you pick a published version. Open an incomplete run to resume it with `harbor jobs resume`.
- A dataset's **Runs** tab compares its runs. Its **Tasks** tab creates tasks, manages `dataset.toml`, and publishes to the Harbor registry.

## Sample benchmarks

`samples/` contains runnable Harbor benchmark definitions:

- `samples/beginner/` — one hello-world task for Oracle/nop/Codex/local models.

In this repo, `datasets/` is a gitignored local folder for new datasets and job output; the app monitors it for saved runs.

## Checks

```sh
npm run check
```
