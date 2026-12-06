# Thinkaloud Kit

Free, private note-taking for moderated usability tests. Plan the tasks, take timestamped notes during each session, then sort them into findings on a rainbow sheet and copy a research brief.

There's no server and no account. Every study is stored in the browser (IndexedDB, mirrored to localStorage) and nothing is uploaded. Backups are plain `.json` files you download.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # logic, migration, export and merge tests
npm run build    # static site in dist/
```

`dist/` is a static site. Host it anywhere that serves files (GitHub Pages, Netlify, Vercel, any web server). The built app registers a service worker, so it opens offline after the first visit and can be installed as an app.

## How data is kept

- **Library:** each study is saved under its own key, with an index for the study list. Older single-study saves are moved into the library automatically on first load.
- **Running sessions** are saved too, so refreshing or closing the tab mid-session keeps the clock going.
- **Schema versions:** `migrate()` in `src/store.ts` upgrades any saved or imported study to the current version without dropping data.
- **Persistence:** the app asks the browser for persistent storage so it is less likely to clear the data. Home also nudges you to download a backup when there are notes that aren't backed up.
- **Teams:** each observer takes notes in their own browser. "Merge a teammate's notes" imports their backup; their notes arrive ungrouped in Findings.

## Features

- **Test plan** with tasks, scenarios, success criteria and templates.
- **Run session:** timestamped notes with tag keys, outcome suggestions, and an ease rating (SEQ, 1 to 7) after each task.
- **Screen + mic recording** in the browser. Video is saved to IndexedDB in 4-second chunks, so a refresh keeps it, and a play button on any note jumps to that moment. Recordings stay in the browser that made them and are not part of backups.
- **Wrap-up questionnaire:** the System Usability Scale opens when a session ends, scored 0 to 100 with a letter grade.
- **Findings:** rainbow sheet, severity rating per finding (cosmetic to critical), stats for task success, SUS and ease, a Markdown brief, CSV export, and a printable HTML report.

## Code map

- `src/store.ts` storage, library, migration, session persistence
- `src/logic.ts` outcome suggestion, plan readiness, progress steps, backup nudge, task templates
- `src/exporters.ts` CSV, Markdown brief, HTML report, merge
- `src/recorder.ts` screen + mic recording
- `src/views/Extras.tsx` video player, SUS form, ease rating
- `src/views/` Home, Test plan, Run session, Findings
- `DESIGN.md` the design system (Material 3 structure, Thinkaloud Kit theme)

## Name

The app was called fieldnote during development. Storage keys still use the `fieldnote` prefix so existing studies and backups keep working.
