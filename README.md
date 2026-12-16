# Skipper

Desktop app for running Harbor benchmarks and inspecting saved results.

## Develop

```sh
npm install
npm start
```

The app keeps its data in `~/skipper`, whether you install it or run `npm start`. It discovers Harbor jobs there under `datasets/*/jobs/`, and can add external jobs folders. The sidebar lists each dataset with its runs inside.

- **+** in the sidebar header creates a local dataset with `harbor init`, or runs one from the registry. Search Harbor Hub's public datasets there, or type any name `harbor run -d` accepts.
- **New run** on a dataset launches `harbor run`. Registry datasets let you pick a published version. Open an incomplete run to resume it with `harbor jobs resume`.
- A dataset's **Runs** tab compares its runs. Its **Tasks** tab creates tasks, manages `dataset.toml`, and publishes to the Harbor registry.

## Sample benchmarks

`samples/` contains runnable Harbor benchmark definitions. The first launch copies them into `~/skipper/datasets`, where they are ordinary datasets you can edit or delete:

- `samples/beginner/` — one hello-world task for Oracle/nop/Codex/local models.

New datasets and job output also go in `~/skipper/datasets`; the app monitors it for saved runs. Set `SKIPPER_DATA_ROOT` to use another folder instead of `~/skipper`.

## Checks

```sh
npm run check
```
