# Thinkaloud Kit design

Apple HIG on the web. The moderator is watching a person, not the app, so the screen shows one thing at a time and stays quiet.

## The flow

Home → Create (step 1 of 2) → Ready (step 2 of 2) → Session → Done → Review.

- **The test page is a Material vertical stepper** (Write your tasks → Run sessions → Review results). 28px numbered indicators joined by a 1px line; the active step's content sits beside the line. Indicator: filled blue = current, blue with a check = done, grey = not yet. Under each name, a one-line summary ("4 tasks", "5 sessions done"). Done steps can be reopened by clicking them; locked steps say why ("Run a session first"). Every open step ends with a short hint, then Continue (filled) and Back (text). On the last step Back sits next to Copy report. Phones drop the connector and the indent.
- **One thing open.** In a session only the current task is a card. Finished tasks fold to one line (mark, title, outcome, note count) and can be peeked at. Upcoming tasks are grey rows.
- **One choice closes a task.** Passed, Struggled or Failed. If ease ratings are on, the card asks the ease question (1 to 7, or skip) and then the next task opens.
- **Review works the same way.** One task open at a time. Tasks everyone passed fold away and are not counted as work. Tick notes about the same problem, name them, and that's a finding.
- **Nothing is duplicated.** Each control appears once. Backup, restore, merge and exports live in one dialog behind the top bar button.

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
