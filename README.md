# Thinkaloud Kit

Free, private note-taking for moderated usability tests. Write your tasks once. During each session the app shows one task at a time: read it aloud, type notes, say how it went, and the next task opens. Afterwards, Review lets you tick notes that describe the same problem and name them as findings, then copy a report.

There's no server and no account. Your test is stored in the browser (IndexedDB, mirrored to localStorage) and nothing is uploaded. Backups are plain `.json` files you download.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # logic, migration, export and merge tests
npm run build    # static site in dist/
```

`dist/` is a static site. Host it anywhere that serves files (GitHub Pages, Netlify, Vercel, any web server). The built app registers a service worker, so it opens offline after the first visit and can be installed as an app.

## How data is kept

- **One test at a time.** "Start a new test" (in Backup & export) keeps the old one on this device and offers a way back to it. Older single-study saves are carried over on first load.
- **Running sessions** are saved too, so refreshing or closing the tab mid-session keeps the clock going.
- **Schema versions:** `migrate()` in `src/store.ts` upgrades any saved or imported study to the current version without dropping data.
- **Persistence:** the app asks the browser for persistent storage so it is less likely to clear the data. The top bar button turns into "Back up your notes" to download a backup when there are notes that aren't backed up.
- **Teams:** each observer takes notes in their own browser. "Merge a teammate's notes" imports their backup; their notes arrive unsorted in Review.

## Features

- **Create:** test name, what you want to learn, and tasks (name, what you read aloud, what success looks like).
- **Session:** one task open at a time, timestamped notes (start with `"` for a quote), Passed / Struggled / Failed, and an optional ease rating (SEQ, 1 to 7) after each task. Pause, resume, or end early.
- **Screen + mic recording** in the browser. Video is saved to IndexedDB in chunks, so a refresh keeps it, and a play button on any note jumps to that moment. Recordings stay in the browser that made them and are not part of backups.
- **Wrap-up questionnaire:** the System Usability Scale, offered when a session ends, scored 0 to 100 with a letter grade.
- **Review:** findings per task with who they happened to, pass rate, ease and SUS averages, Copy report (Markdown), plus an HTML report and CSV in Backup & export.

## Code map

- `src/store.ts` storage, library, migration, session persistence
- `src/logic.ts` SUS and ease scoring, task stats, backup nudge
- `src/exporters.ts` CSV, Markdown brief, HTML report, merge
- `src/recorder.ts` screen + mic recording
- `src/App.tsx` saving, the running session, recording, Backup & export dialog
- `src/shared.tsx` small shared helpers and icons
- `src/views/` Home, Create, Ready, Session, Done, Review, and Extras (video player, SUS form)
- `src/app.css` all styles
- `DESIGN.md` the design system (Apple HIG, one thing open at a time)

## Name

The app was called fieldnote during development. Storage keys still use the `fieldnote` prefix so existing studies and backups keep working.
