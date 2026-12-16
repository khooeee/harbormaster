# Skipper

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app keeps its data in `~/skipper`, whether you install it or run `npm start`. It discovers Harbor jobs there under `samples/*/jobs/` and `datasets/*/jobs/`, and can add external jobs folders. The sidebar lists each dataset with its runs inside.

- **+** in the sidebar header creates a local dataset with `harbor init`, or runs one from the registry. Search Harbor Hub's public datasets there, or type any name `harbor run -d` accepts.
- **New run** on a dataset launches `harbor run`. Registry datasets let you pick a published version. Open an incomplete run to resume it with `harbor jobs resume`.
- A dataset's **Runs** tab compares its runs. Its **Tasks** tab creates tasks, manages `dataset.toml`, and publishes to the Harbor registry.

## Sample benchmarks

`samples/` contains runnable Harbor benchmark definitions. The app copies them to `~/skipper/samples` when that folder is missing:

- `samples/beginner/` — one hello-world task for Oracle/nop/Codex/local models.

New datasets and job output go in `~/skipper/datasets`; the app monitors it for saved runs.

To work on the samples in this repo directly, start the app with `SKIPPER_DATA_ROOT="$PWD" npm start`. Its `datasets/` and `jobs/` folders are gitignored.

## Checks

```sh
npm run check
```
