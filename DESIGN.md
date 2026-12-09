# Thinkaloud Kit design

Apple HIG on the web. The moderator is watching a person, not the app, so the screen shows one thing at a time and stays quiet.

## The flow

Home → Study Studio (1. Script → 2. Sessions → 3. Sort notes → 4. Results) with Live Session and Wrap-up.

- **Clean Top Navigation Bar + Visual Open-Canvas Home.** One sticky frosted top bar (`.topbar`) holds the brand, app-level navigation (`Home`, `Saved tests`, `Personas`, `Guide`), a compact `Light / Dark / Auto` theme toggle, `Backup & export`, and a prominent **`+ New test`** button (opening the New Test dialog). Home stays clean and informative with a split hero showing a live product preview window (Rainbow Sheet + Critical Finding + Quote), a 4-step visual workflow strip, and 4 visual capability cards. Inside a test, the four steps run strictly sequentially (`1 Script › 2 Sessions › 3 Sort notes › 4 Results`) via a prominent bordered step strip beside the active-test switcher pill (`• Study Name ⌄`), with inline `← Back / Next →` (or `Done`) underneath each step.
- **Evidence-backed Personas.** The `Personas` workspace lets researchers build structured user personas (bio, goals, pain points, environment tags, and verbatim quotes pulled directly from saved studies) and export them as Markdown or printable HTML/PDF cards.
- **Eye-friendly warm Light & Dark themes.** Light uses soft warm alabaster/parchment surfaces (`#f2f1ed` canvas, `#faf9f6` cards, `#1f1f1d` charcoal text — no harsh pure white glare); Dark uses warm deep slate (`#18181a` canvas, `#202023` cards, `#ecebe6` soft off-white text — no harsh pure black halation). Both follow system preference by default or can be switched manually.
- **One thing open during live sessions.** In a session only the current task is a card. Finished tasks fold to one line (mark, title, outcome, note count) and can be peeked at. Upcoming tasks are grey rows.
- **One choice closes a task.** Passed, Struggled or Failed. If ease ratings are on, the card asks the ease question (1 to 7, or skip) and then the next task opens.
- **Sort notes and Results are separated.** Step 3 (`Sort notes`) is a master-detail workbench (tasks on the left, active task's unsorted notes + inline selection composer with optional severity + saved findings cards with severity pills and recommendations on the right). Step 4 (`Results`) is a clean executive report: compact KPI strip, optional Before/After round comparison against any saved test, Rainbow Sheet matrix (`Results by task`), and prioritized Key Findings (`Severity × People`) with inline recommendations, evidence, and Highlight Reel video playback.
- **Transcripts, live captions & repository search.** Sessions accept imported `.vtt`/`.srt`/`.txt` transcripts with 1-click quote capture, and live sessions offer optional browser-native speech-to-text captions. `Saved tests` includes cross-study search across all findings, recommendations, and quotes.
- **Explicit Done / Wrap-up flow.** Clicking `Done` on Results opens a compact wrap-up checklist (Copy Markdown, Download 16:9 Slide Deck, Download Rainbow Sheet CSV, Export Linear/Jira Issues CSV, Download HTML report, Save JSON backup) and lets the researcher mark the test complete and return to Home.
- **Nothing is duplicated.** Each control appears once. Backup, restore, merge and exports live in one dialog behind `Backup & export`.

## Tokens

| | Light | Dark |
|---|---|---|
| Background | `#f2f1ed` | `#18181a` |
| Surface chrome | `#eae9e4` | `#131315` |
| Card | `#faf9f6` | `#202023` |
| Fill | `#e7e6e0` | `#2a2a2e` |
| Text | `#1f1f1d` | `#ecebe6` |
| Secondary text | `#5e5d58` | `#a3a29c` |
| Line | `#dcdad2` | `#323236` |
| Blue (links, focus) | `#0b5fd6` | `#52a4ff` |
| Blue fill (buttons) | `#0b62de` | `#1a73e8` |
| Passed | `#1c7235` | `#5cd685` |
| Struggled | `#8c5300` | `#f0b849` |
| Failed | `#b52424` | `#f27474` |
| Quote | `#6530b8` | `#c3b1f7` |

The app defaults to system light or dark (`Auto`) and lets the user switch manually between warm Light, warm Dark, and Auto in the top bar. In dark mode buttons use the deeper blue fill so white text stays above 4.5:1.

Outcome is never shown by colour alone: each mark has its own icon (check, wave, cross) and a text label.

## Type

System font only (`-apple-system`, SF Pro on Apple devices). Never Inter. Times and the clock use `ui-monospace`.

- Page title 34/40 bold, -0.6 tracking (28/34 in a session and on small screens)
- Task title 24/30 semibold
- Lead 17/25, body 15/22, meta 13
- Read-aloud text 17/25 in a filled box, so it is easy to find mid-sentence

## Layout and size

- One column, 640px wide, 24px side padding.
- Targets are at least 44px (small buttons 34px, used only inside cards).
- Radii: 10 inputs, 12 buttons and rows, 14 task cards, 16 the open card and dialogs.
- The open card gets a soft shadow; nothing else does, except the sticky "make a finding" box and dialogs.

## Motion

Only the open card moves: it rises 6px and fades in over 220ms when the task changes, not when a note is saved. Turned off under `prefers-reduced-motion`.

## Writing

Plain and short. Say what happens ("Start session", "Save finding", "Copy report"), not what the feature is called. Quotes are notes that start with a quotation mark and show in purple italics.
