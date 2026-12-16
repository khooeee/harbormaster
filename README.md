# Skipper

Desktop app for running Harbor benchmarks and inspecting saved results.

## Install (macOS)

Download `Skipper-*-arm64.dmg` from the latest [GitHub Release](../../releases). Apple Silicon (M1 onwards) only.

Open the `.dmg`, drag **Skipper** into Applications, then launch it.

## Install (Ubuntu)

Download `skipper_*_amd64.deb` from the latest [GitHub Release](../../releases), then install it:

```sh
sudo apt install ./skipper_*_amd64.deb
```

## Prerequisites

Skipper runs benchmarks with the [Harbor](https://github.com/harbor-framework/harbor) CLI. Install `harbor`, and start Docker before a run that uses it.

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

## Releasing

Pushing a `v*` tag runs `.github/workflows/release.yml`. It builds an Apple Silicon DMG, signed and notarized, and an x64 Ubuntu `.deb`, then publishes both to a GitHub Release. Ask an agent for a patch release to use the `bump-patch` skill, or tag one yourself:

```sh
npm version minor   # or major; creates the commit and the tag
git push origin main --follow-tags
```

To try a build without publishing it, run the workflow by hand (`gh workflow run release.yml`) and download the files from the finished run.

Signing needs these repository secrets: `MACOS_CERTIFICATE` (a base64 `.p12` with the Developer ID Application certificate and its private key), `MACOS_CERTIFICATE_PASSWORD`, `MACOS_NOTARY_KEY` (the contents of the App Store Connect `.p8` key), `MACOS_NOTARY_KEY_ID` and `MACOS_NOTARY_ISSUER_ID`.

`npm run make` builds an unnotarized copy for your own machine.
