# Repository Guidelines

## Project Structure

Strip Bay is a Svelte 5 and SvelteKit 3 desktop UI packaged with Electron. It starts with one configurable bay containing eight illustrative strips. Bays occupy a persistent 2×2 grid; deleted strips are archived in the JSON bin. Board edits and bay settings persist locally; selection remains transient. User-facing copy is in Spanish.

- `src/routes/+page.svelte`: board layout, counts, and selection state.
- `src/lib/Strip.svelte`: individual strip and its accessible selection button.
- `src/lib/board.ts`: domain types and strip movement logic.
- `static/board.json`: initial board data.
- `electron/store.cjs` and `electron/preload.cjs`: validated JSON persistence and a limited IPC bridge.
- `src/app.css`: shared styling; imported by `src/routes/+layout.svelte`.
- `src/routes/+layout.ts`: enables prerendering.
- `vite.config.ts`: SvelteKit integration, static adapter, and content security policy.
- `electron/main.cjs`: desktop window, custom asset protocol, and security settings.
- `electron/smoke.cjs`: desktop smoke checks.
- `scripts/package-mac.mjs`: local macOS application packaging.
- `static/`: static assets. Generated directories are `.svelte-kit/`, `build/`, and `out/`; do not edit them directly.

## Development Commands

Use Node.js 22.17+ within the 22.x line, or Node.js 24+ as declared in `package.json`. `.nvmrc` selects Node 22. Dependencies are managed with npm and `package-lock.json`.

- `npm ci`: install locked dependencies.
- `npm run dev`: run the browser UI through Vite.
- `npm run check`: sync SvelteKit and check TypeScript and Svelte components.
- `npm run build`: generate the static UI in `build/`.
- `npm start`: build and open the Electron application.
- `npm run preview`: preview the production UI in a browser.
- `npm run test:desktop`: build and run the Electron smoke check; requires a compatible graphical session.
- `npm run package:mac`: build and package for the current Mac architecture into `out/`. Requires macOS and does not produce a notarized installer.

## Coding Conventions

Use two-space indentation and semicolons. Match surrounding quote style: application code generally uses single quotes, while sample data uses JSON-style double quotes. Use TypeScript in Svelte script blocks and shared frontend modules, ES modules in `.ts` and `.mjs`, and CommonJS in Electron `.cjs` files.

Follow existing Svelte 5 patterns (`$props`, `$state`, callback props, and keyed each blocks). Use PascalCase for components and camelCase for variables and functions. Keep shared styles in the existing CSS structure. Preserve Spanish copy, keyboard interaction, accessible labels, and `aria-pressed` selection state. No formatter or linter is configured; avoid unrelated formatting changes.

## Validation

For code changes, run `npm run check` and `npm run build`. Run `npm run test:desktop` for Electron changes or changes affecting board rendering and selection when a graphical session is available. Report any checks that could not run.

The smoke check uses temporary storage to verify one initial bay, eight strips, inline editing, bay settings, drag reordering, cross-bay moves, persistence across reload, invalid-data rejection, and absence of renderer `require`. Update these expectations when intentionally changing the corresponding behavior or sample data. Manually verify relevant responsive layouts and keyboard selection (Tab and Enter); there is no separate unit-test suite configured.

## Desktop Security and Runtime

The application serves built assets from `strip-bay://app/` and requires no backend or account at runtime. Preserve asset-path containment checks, the content security policy, disabled Node integration, context isolation, renderer sandboxing, denied permissions, and blocked navigation/new windows. Keep secrets out of frontend code and static assets.

## Change Handoff

Keep changes focused and describe behavior changes and validation. Include screenshots for visible UI changes when available. No Git repository was present during initialization, so no existing commit convention could be established; if using Git, write concise imperative commit subjects and exclude generated output and dependencies.
