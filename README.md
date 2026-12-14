# uxlabs

Free UX research tools that run in your browser. Live at **https://maxdahal.github.io/uxlabs/**.

- **Seven methods:** think-aloud tests (plan, run, synthesize, report), affinity maps, heuristic reviews, journey maps, personas, calculators (SUS, success rates, sample size) and competitive analysis.
- **Browse:** 36 tools, templates and methods. Checkers and calculators work on the page; templates fill in, then download as Markdown or CSV, copy or print.
- **Private:** no account and no server. Work is kept in this browser (IndexedDB and localStorage) and backups are `.json` files you download. Recordings (audio, screen or camera) stay in the browser that made them.
- **Works offline** after the first visit, and installs as an app.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173/uxlabs/
npm test         # unit tests (Vitest)
npm run build    # type-check, build to dist/, and write a page at every address
```

## The npm package

`packages/uxlabs` is the [`uxlabs`](packages/uxlabs/README.md) npm package: the Browse tools and the SUS questionnaire as React components, plus their math as plain functions. The site uses it straight from source (see the alias in `vite.config.ts`), so each tool exists once. Build it with `npm run build` inside `packages/uxlabs`; publish from there with `npm publish`.

## Addresses

Every page has a real path under `/uxlabs/`, for example `/uxlabs/thinkaloud/run/`, `/uxlabs/browse/contrast/` or `/uxlabs/affinity-map/`. The list lives in `src/route.ts`. After `vite build`, `scripts/routes.mjs` copies `index.html` to each path so GitHub Pages serves them directly. Old `#view` links are upgraded on load.

## Deploy

The site is served from the `uxlabs/` folder of the `maxdahal.github.io` repository. With both repositories side by side:

```sh
npm run build
npm run deploy   # copies dist/ into ../maxdahal.github.io/uxlabs/
```

Then commit and push `maxdahal.github.io`. CI (`.github/workflows/ci.yml`) type-checks, tests and builds every push and pull request.

## Code map

- `src/App.tsx` app state, saving, the running session, recording, dialogs
- `src/route.ts` page addresses
- `src/views/` pages: Home, Library (your workspace), Browse, Tools, the think-aloud steps (Create, Sessions, Sort, Review, Session, Done), Methods, Personas, Guide
- `src/catalog.ts` the Browse catalog and template text
- `src/store.ts` storage, migration, backups · `src/works.ts` the other methods' data
- `src/logic.ts` scoring and stats · `src/exporters.ts` CSV, Markdown, HTML report, slides, merge
- `src/recorder.ts` audio, screen and camera recording
- `src/usekit.css`, `src/browse.css`, `src/app.css` styles
- `packages/uxlabs/` the npm package (components, math, scoped styles)

## Saved data

Storage keys keep earlier names (`usekit.*`, `thinkaloud*`, `fieldnote_current`, `study:*`) so saved work carries over between versions. Don't rename them.
