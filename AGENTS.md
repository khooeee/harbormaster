# Skipper

Electron app for running Harbor benchmarks and inspecting saved job results.

## Checks

- `npm run typecheck` — TypeScript check.
- `npm test` — Node test runner for shared helpers.
- `npm run package` — Electron Forge package build.
- `npm run check` — all of the above.

## Releases

- `.github/workflows/release.yml` — builds the DMG and deb on a `v*` tag and publishes them. A manual run builds without publishing.
- `forge.config.ts`, `scripts/ad-hoc-sign-app.mjs` — packaging, Mac signing, and the ad-hoc signature for local builds.
- `.agents/skills/bump-patch/` — how to release a patch.

## Code map

- `samples/` — runnable Harbor benchmark definitions, shipped with the app and copied into `~/skipper/datasets` when that folder does not exist yet. `jobs/` folders inside are gitignored.
- `~/skipper/datasets/` — all datasets and their Harbor job output, outside the repo; the app monitors it for saved runs. `SKIPPER_DATA_ROOT` replaces `~/skipper`. A `datasets/` folder in the repo is gitignored.
- `assets/` — app icon: `icon.svg` is the source, `icon.png` is the dev Dock icon, `icon.icns` is the packaged icon. The SVG uses lighting filters, so render it with Chromium.
- `src/main.ts`, `src/main/createWindow.ts`, `src/main/registerIpc.ts`, `src/main/applyDevDockIcon.ts`, `src/main/showTooltipsImmediately.ts`, `src/main/openLinksInBrowser.ts` — Electron entry, window, IPC handlers, dev Dock icon, instant native tooltips, and opening web links in the browser.
- `src/main/harbor/` — Harbor job discovery and parsers for `config.json`, `result.json`, `lock.json`, trial results, trajectories, and log tails. `deleteJobs.ts` guards and removes job folders.
- `src/main/runner/` — `harbor` CLI resolution and `harbor run` / `harbor jobs resume` / ad-hoc CLI process management.
- `src/main/datasets/` — dataset and task discovery under `datasets/` (task.toml/dataset.toml scanning), short-lived `harbor` CLI commands (init/add/remove/sync), and dataset folder deletion (`deleteDataset.ts`, `datasets/` only).
- `~/skipper/registry/` — tasks downloaded from the registry, one folder per dataset, always the latest version. Kept outside `datasets/` so they are not listed as local datasets.
- `~/skipper/trainings/` — each training has `training.json`, examples in `data/`, `train.log`, the trained model in `adapters/`, and saved conversations in `chats/`.
- `src/main/chat/` — saves and resumes chats, streams replies through the local model server, and handles `window.chat` requests from `src/shared/chatApi.ts`. Tests are in `src/main/chat.test.ts`.
- `src/main/training/` — SFT with Unsloth, and RLVR. `readAttempts.ts` turns saved runs into examples. `TrainingRunner.ts` runs `worker/train.py` through `uv` on this Mac or this Linux GPU. `startRlvr.ts` starts RLVR instead: on a Mac, `worker/rlvr_mac.py` serves the model, runs fresh Harbor attempts, and takes a GRPO step; on a Linux GPU or over SSH, `worker/rlvr_cuda.py` runs vLLM, OpenEnv Harbor, and TRL. `RemoteJobs.ts` and `worker/remote.py` run the same scripts over SSH. `ModelServer.ts` serves the result behind `startModelProxy.ts` (MLX-LM on Mac, vLLM on CUDA) so Harbor and chat can use it. Older trainings still load with MLX-LM.
- `src/main/registry/` — public dataset list from Harbor Hub (cached), a dataset's versions from the Hub or the legacy registry, and downloading a dataset's tasks with `harbor download` (`downloadRegistryTasks.ts`, `listRegistryTasks.ts`).
- `src/main/tasks/`, `src/main/registerTaskIpc.ts` — reading one task folder for the task page: its `task.toml` and files. Reads stay inside the Skipper data folder.
- `src/main/settings.ts`, `src/main/ephemeral.ts`, `src/main/paths.ts` — persisted app settings, ephemeral UI state (`ephemeral.json`), and the data folder paths.
- `src/main/prepareDataFolder.ts` — starts `~/skipper/datasets` with a copy of the samples on first launch.
- `src/main/shellEnv/` — the user's login shell environment, which every `harbor` command runs with so it finds Docker and API keys when the app starts from the Dock.
- `src/shared/` — IPC API types, Harbor result types, run request/state types, and pure helpers used by main, renderer, and tests.
- `src/preload.ts` — typed `window.harbor` bridge.
- `src/shared/groupByDataset.ts`, `src/shared/datasetKey.ts` — which dataset each saved job and live run belongs to.
- `src/shared/datasetOrigin.ts`, `src/shared/datasetTooltip.ts` — whether a dataset is local or from the registry, and its tooltip text.
- `src/shared/liveJobStatus.ts` — whether a saved job is running, using the app's own process for it.
- `src/shared/trainingExamples.ts`, `src/shared/splitByTask.ts`, `src/shared/trainerArgs.ts`, `src/shared/parseTrainingLog.ts` — what the model learns from, which tasks are held back, and the trainer's options and output.
- `src/shared/trainingApi.ts` — typed `window.training` bridge.
- `src/renderer/App.tsx`, `src/renderer/view.ts` — layout and which page the main pane shows.
- `src/renderer/ContextMenu.tsx`, `src/renderer/useContextMenu.ts` — right-click menus on sidebar rows and run tables.
- `src/renderer/CopyButton.tsx` — copy icon button that shows a check once copied.
- `src/renderer/useHarborData.ts`, `src/renderer/useJobDetail.ts` — data loaded from the main process.
- `src/renderer/useSidebarWidth.ts`, `src/renderer/useInspectorWidth.ts`, `src/renderer/features/task/useFileListWidth.ts`, `src/renderer/PanelResizer.tsx` — resizable sidebar, trial inspector, and task file list widths, persisted in `ephemeral.json`.
- `src/renderer/features/sidebar/` — the list of datasets, the list of trainings, and their menus. A dataset's runs are on its page, in `features/dataset/DatasetRuns.tsx`.
- `src/renderer/features/history/`, `src/shared/pageHistory.ts` — back and forward buttons above every page, their shortcuts, and the list of visited pages. Open pages with `visit` so Back can return.
- `src/renderer/features/job/` — job header, task table, and trial inspector.
- `src/renderer/features/trial/` — trajectory, verifier, terminal, and log viewers.
- `src/renderer/features/run/` — run form, its dataset version picker, and run status cards.
- `src/renderer/features/training/` — new training page (SFT or RLVR), training page with its loss or reward chart, and testing the result. The sidebar list is `features/sidebar/TrainingList.tsx`.
- `src/renderer/features/chat/` — the Chats list and model picker on a training, the conversation page and its styles.
- `src/renderer/features/registry/` — registry dataset browser shown in the run form.
- `src/renderer/features/dataset/` — dataset page (Runs and Tasks tabs), new dataset/task form, and Harbor CLI actions. A registry dataset's Tasks tab is `RegistryTasks.tsx`.
- `src/renderer/features/task/`, `src/shared/parseTaskToml.ts` — the task page opened from either Tasks tab. The file viewer opens on the instruction, with syntax highlighting from `highlightTaskFile.ts` and `taskFilePreview.css`. Settings come from `task.toml`.
- `src/renderer/styles.css` — app styles.

## Conventions

- Use Harbor's terms in the UI and code: **dataset** and **task**. Keep "benchmark" for prose about what is being measured.
- Runs belong to a dataset. Put actions at the level they act on: new dataset in the sidebar header, new run on a dataset, new task in its Tasks tab.
- Keep files focused and under ~300 lines; prefer one export per file.
- Do not commit `samples/*/jobs/` or anything under `datasets/`; they are local Harbor output.
- The app reads Harbor job folders directly; it does not require `harbor view` or a Python server for results.
- Training reads the exact conversation that `store_all_messages` saves in a trial's `result.json`, plus the thinking and token counts in `trajectory.json`. Only `terminus-2` writes both.
- `parseTrainingLog.ts` reads Unsloth's `Skipper <step> train|val <loss>` lines, RLVR's `Skipper <step> reward <reward> pass <rate>` and `Skipper <step> held <rate>` lines, and the older MLX-LM table. Check it when the worker's progress lines change. The trainer versions are pinned in `worker/train.py`, `worker/rlvr_mac.py`, `worker/rlvr_cuda.py`, and `src/shared/serverArgs.ts`.
