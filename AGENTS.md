# Harbormaster

Electron app for running Harbor benchmarks and inspecting saved job results.

## Checks

- `npm run typecheck` — TypeScript check.
- `npm test` — Node test runner for shared helpers.
- `npm run package` — Electron Forge package build.
- `npm run check` — all of the above.

## Code map

- `intro/` — runnable Harbor benchmark definitions. `jobs/` folders inside are gitignored.
- `datasets/` — gitignored local folder for new datasets and Harbor job output; the app monitors it for saved runs.
- `assets/` — app icon: `icon.svg` is the source, `icon.png` is the dev Dock icon, `icon.icns` is the packaged icon. The SVG uses lighting filters, so render it with Chromium.
- `src/main.ts`, `src/main/createWindow.ts`, `src/main/registerIpc.ts`, `src/main/applyDevDockIcon.ts` — Electron entry, window, IPC handlers, and dev Dock icon.
- `src/main/harbor/` — Harbor job discovery and parsers for `config.json`, `result.json`, `lock.json`, trial results, trajectories, and log tails.
- `src/main/runner/` — `harbor` CLI resolution and `harbor run` / `harbor jobs resume` / ad-hoc CLI process management.
- `src/main/datasets/` — dataset and task discovery under `intro/` and `datasets/` (task.toml/dataset.toml scanning) and short-lived `harbor` CLI commands (init/add/remove/sync).
- `src/main/settings.ts`, `src/main/ephemeral.ts`, `src/main/paths.ts` — persisted app settings, ephemeral UI state (`ephemeral.json`), and repo/dataset paths.
- `src/shared/` — IPC API types, Harbor result types, run request/state types, and pure helpers used by main, renderer, and tests.
- `src/preload.ts` — typed `window.harbor` bridge.
- `src/renderer/App.tsx` — app state and layout.
- `src/renderer/useSidebarWidth.ts`, `src/renderer/features/jobs/SidebarResizer.tsx` — resizable job sidebar width, persisted in `ephemeral.json`.
- `src/renderer/features/jobs/` — job sidebar.
- `src/renderer/features/job/` — job header, task table, and trial inspector.
- `src/renderer/features/trial/` — trajectory, verifier, terminal, and log viewers.
- `src/renderer/features/run/` — run form and run status cards.
- `src/renderer/features/dataset/` — dataset and task list, new dataset/task form, and detail with Harbor CLI actions.
- `src/renderer/styles.css` — app styles.

## Conventions

- Use Harbor's terms in the UI and code: **dataset** and **task**. Keep "benchmark" for prose about what is being measured.
- Keep files focused and under ~300 lines; prefer one export per file.
- Do not commit `intro/*/jobs/` or anything under `datasets/`; they are local Harbor output.
- The app reads Harbor job folders directly; it does not require `harbor view` or a Python server for results.
