# Thinkaloud Kit design

Apple HIG on the web. The moderator is watching a person, not the app, so the screen shows one thing at a time and stays quiet.

## The flow

Home → Study Studio (1. Script → 2. Sessions → 3. Sort notes → 4. Results) with Live Session and Wrap-up.

- **Unified Left-Sidebar Shell (Notion/Linear simplicity + Apple HIG).** One persistent `244px` left sidebar stays anchored across Home, Saved tests, Guide, and the active test (`1. Script`, `2. Sessions`, `3. Sort notes`, `4. Results`), so the layout never jumps between pages. General links (`Home`, `Saved tests`, `Guide`) sit at the top; below a thin divider, an unmistakable **Active Test Switcher** button (`● Study Name ⌄`) + the 4 numbered steps appear only when a test is open, and `Backup & export` sits quietly at the bottom. Home stays completely clean with no active-test card; completed and paused tests live in `Saved tests` (and inside the Test Switcher dialog, also reachable via the active-test pill in the page header). Marking a test Done stores it in `Saved tests`, clears the active slot in the sidebar, and returns to a clean Home. Slim top headers hold contextual page utilities (`+ New test`, `+ Start P#`, `Copy report` / `Export`), while each step's progression action (`Next: Sessions →`, `Next: Sort notes →`, `Next: Results →`, `Done`) sits cleanly inline directly underneath the step's content. Live sessions and session summaries stay distraction-free with a Notion-style breadcrumb (`Study / Sessions / P#`) in the top bar, and the post-session "What's next?" options stay neutral. On narrow screens (`<= 900px`), the rail collapses into a compact sticky top bar.
- **One thing open during live sessions.** In a session only the current task is a card. Finished tasks fold to one line (mark, title, outcome, note count) and can be peeked at. Upcoming tasks are grey rows.
- **One choice closes a task.** Passed, Struggled or Failed. If ease ratings are on, the card asks the ease question (1 to 7, or skip) and then the next task opens.
- **Sort notes and Results are separated.** Step 3 (`Sort notes`) is a master-detail workbench (tasks on the left, active task's unsorted notes + inline selection composer + saved findings on the right). Step 4 (`Results`) is a clean executive report: compact KPI strip, Rainbow Sheet matrix (`Results by task`), and ranked Key Findings with inline expandable evidence.
- **Explicit Done / Wrap-up flow.** Clicking `Done` on Results opens a compact wrap-up checklist (Copy Markdown, Download CSV, Download HTML report, Save JSON backup) and lets the researcher mark the test complete and return to Home.
- **Nothing is duplicated.** Each control appears once. Backup, restore, merge and exports live in one dialog behind `Backup & export`.

## Tokens

| | Light | Dark |
|---|---|---|
| Background | `#f5f5f7` | `#161618` |
| Card | `#ffffff` | `#1c1c1e` |
| Fill | `#f2f2f4` | `#2c2c2e` |
| Text | `#1d1d1f` | `#f5f5f7` |
| Secondary text | `#6e6e73` | `#aeaeb2` |
| Line | `#e0e0e5` | `#38383a` |
| Blue (links, focus) | `#0066cc` | `#0a84ff` |
| Blue fill (buttons) | `#0066cc` | `#0068d6` |
| Passed | `#1d7a33` | `#4ade80` |
| Struggled | `#8a5200` | `#fbbf24` |
| Failed | `#b91c1c` | `#f87171` |
| Quote | `#6d28d9` | `#c4b5fd` |

The app follows the system light or dark setting. There is no theme switch. In dark mode buttons use the deeper blue fill so white text stays above 4.5:1.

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
