---
name: Thinkaloud Kit
description: A free, private note-taker for moderated usability tests. A calm lab notebook, themed on top of Material Design 3.
system: Material Design 3 (m3.material.io) as the component and token structure, themed so it does not read as Google. Accent roles from @material/material-color-utilities, SchemeTonalSpot, seed #0e6b6b (deep teal). Neutral roles from a warm paper palette, HCT hue 100, chroma 2.5 (variant chroma 5).
colors:
  primary: "#006a6a"
  on-primary: "#ffffff"
  primary-container: "#9cf1f0"
  on-primary-container: "#004f50"
  secondary-container: "#cce8e7"
  on-secondary-container: "#324b4b"
  error: "#ba1a1a"
  inverse-primary: "#80d5d4"
  surface: "#fef9f3"
  surface-container-lowest: "#ffffff"
  surface-container-low: "#f8f3ed"
  surface-container: "#f2ede7"
  surface-container-high: "#ece7e2"
  surface-container-highest: "#e6e2dc"
  on-surface: "#1d1b18"
  on-surface-variant: "#49473e"
  outline: "#7a776d"
  outline-variant: "#cbc6bb"
  inverse-surface: "#32302d"
  inverse-on-surface: "#f5f0ea"
custom-colors:
  pass: { text: "#0f6b4c", container: "#d5f0e2" }
  struggle: { text: "#7d4605", container: "#fbecc4" }
  fail: { text: "#a32020", container: "#fde2df" }
  quote: { text: "#5b2bb0", container: "#ece3fc" }
  friction: { text: "#94390c", container: "#fde3d0" }
  skipped: { text: "#4f5059", container: "#e6e6ec" }
typography:
  family: "Manrope Variable, system-ui, sans-serif"
  clock: "56/64 600, -0.03em"   # session clock
  headline-large: "32/40 700, -0.02em"  # page and task titles
  title-large: "20/28 700"     # section headings (note input stays 22/28 400)
  title-small: "14/20 500"     # card labels, drawer section header
  body-large: "16/24 400"
  body-medium: "14/20 400"
  body-small: "12/16 400"
  label-large: "14/20 600"     # buttons; chips, tabs, drawer items at 500
  label-medium: "12/16 500"    # table headers, tag pills
shape: { extra-small: 4px, small: 8px, control: 10px, medium: 12px, large: 16px, full: 999px }   # control = buttons, drawer items, segmented control; full only for dots, badges, progress
elevation:
  level1: "0 1px 2px rgb(0 0 0/.3), 0 1px 3px 1px rgb(0 0 0/.15)"
  level2: "0 1px 2px rgb(0 0 0/.3), 0 2px 6px 2px rgb(0 0 0/.15)"
  level3: "0 1px 3px rgb(0 0 0/.3), 0 4px 8px 3px rgb(0 0 0/.15)"
---

# Thinkaloud Kit design system

Thinkaloud Kit uses Material Design 3 for its structure (colour roles, components, states) and its own theme for the look. Use the M3 spec as the reference for any new component; this file records the theme and where fieldnote departs from M3 defaults.

## Theme: calm lab notebook

- Deep teal accent, chosen by the owner. It appears only on actions (filled buttons, links, the selected tab), the current task and the "Task N:" label. Everything else is warm paper and ink.
- Faint paper warmth in every surface and outline, light and dark, instead of M3's accent-tinted neutrals.
- Manrope instead of Roboto, with bolder titles (700) than M3's regular-weight headlines.
- Softly rounded corners: 10px on buttons, drawer items and the segmented control; 12px on cards. No pill buttons. Full rounding only on dots, count badges and progress bars.
- Selection and the new-note flash use secondary-container, never the bright primary-container.

## Colour

- All UI colour comes from the M3 roles above (dark values live in `src/styles.css`). To change the brand colour, regenerate the scheme from a new seed with material-color-utilities rather than editing roles by hand.
- `error` doubles as the recording signal: the pulsing dot in the session card and the dot on "Run session" in the drawer. Paused turns both to `on-surface-variant`.
- The six tag colours are custom colour roles (text on container). They always appear with a drawn mark and a text label: pass check, struggle wave, fail cross, quote marks, friction bolt, skipped dash.
- Interaction uses M3 state layers: the content colour at 8% on hover and 12% on press, laid over the container.

## Type

Manrope, self-hosted with @fontsource. Never Inter or Roboto. Titles 700, labels 500–600, body 400. Numbers use tabular figures.

## Components in use

- **Navigation drawer (standard, 280px):** surface-container-low. Items are 44dp with 10px corners (data items 40dp); the active item sits on secondary-container. A divider and a "Your data" section hold Download backup, Merge a teammate's notes, Restore from backup and New study as plain drawer items, always visible. The save status and theme switch sit at the bottom. Under 720px the drawer becomes a top bar with the three destinations in a row.
- **Destinations:** Home, Test plan, Run session, Findings. Home is the default and the starting point: three step cards (Plan, Run, Find) with the next step outlined in primary, a progress bar, a backup banner when needed, and a sample-study entry point.
- **Logo:** three note lines, each led by a tag-coloured dot (pass, struggle, quote) on a teal rounded square. Same mark as the app icon. Never a single letter on a square.
- **Study switcher:** the study name sits under the logo as an outlined button that opens All studies (open, copy plan, delete with undo).
- **Buttons:** filled (primary), outlined (secondary, outline-variant border), text. 40dp, 10px corners. "Start session" is 56dp with 12px corners.
- **Outlined cards (12px):** composer, session clock, task list, outcome, earlier sessions, task editor, rainbow sheet. The collaboration help is a filled card (surface-container-highest). Ungrouped notes sit in a surface-container-low panel.
- **Outlined text fields:** 56dp, 8px corners, white fill, 2px primary border on focus.
- **Filter chips:** 32dp, 8px corners, number-key badge; the selected chip takes its tag colour and mark.
- **Segmented button:** task outcome. 10px corners, outline-variant dividers. A suggested outcome is shown on surface-container-highest with a dotted underline until it is saved or replaced.
- **Lists:** session log, task list, earlier sessions and ungrouped notes use 48–56dp rows with outline-variant dividers.
- **Primary tabs:** Rainbow sheet and Research brief, with a 3dp primary indicator.
- **Linear progress:** frequency bars, primary on secondary-container.
- **Menu:** Export, on surface-container with elevation 2.
- **Dialog:** large shape (16px), surface-container-high.
- **Snackbar:** inverse-surface, 10px corners, inverse-primary action.

## Thinkaloud Kit rules on top of M3

- Page titles for a task read "Task N: Title", with "Task N:" in primary.
- Outcome suggestion: any fail note suggests Fail; otherwise struggle or friction notes suggest Struggle; otherwise a pass note suggests Pass; quotes alone suggest nothing. The suggestion is saved when the moderator moves to another task or finishes, unless they picked an outcome themselves.
- On Findings, ungrouped notes come first, then the rainbow sheet.
- Columns for sessions that are still open are shaded surface-container-low.

## Motion

M3 standard easing for state changes (200ms), emphasized easing for the snackbar entrance. A short secondary-container flash marks a new note. All motion stops under reduced motion.

## Accessibility

WCAG 2.2 AA. Focus is a 3px primary ring. Every tag and outcome carries a mark and a label. Sheet cells announce participant, tag, note count and time.


## Clean layer (Dec 2026)

Replaced the editorial notebook look, which the owner felt "looks off". Inspired by the simplicity of small SaaS dashboards: white page, one accent, thin borders.

- **Wordmark:** "t.kit." in Bricolage Grotesque 800, the two periods in primary teal. The app icon is a white "t." on a teal rounded square. No pictorial logo.
- **Type:** Bricolage Grotesque for titles, section heads, stat numbers and task numbers. Manrope for everything else. No serif.
- **Surfaces:** white page (#ffffff; dark #111414), pale grey sidebar (#f6f7f7), panels white with a 1px #e3e7e7 border and 12px corners. No shadows, no texture.
- **Stat row:** four tiles at the top of Home (tasks, sessions, notes, findings) and Findings (participants, task success %, findings, to sort). Label 12px, number 28px Bricolage, one line of context. The key number is teal.
- **Home steps:** rows inside one bordered panel, numbered 1 to 3 in round badges. The next step gets a light teal wash and a 3px teal left edge. Later steps are disabled until earlier ones are done ("Finish step 1 first").
- **Wordmark (update):** "thinkaloud.kit." in the sidebar; the icon stays "t.".
- **Layout A, dashboard (owner's pick from mocks/layouts.html):** 248px light sidebar with the wordmark, a study card (initials avatar, sessions, last edit), views with a right-aligned hint (e.g. "4 tasks", "P6 next", "3 to sort"), a STUDIES list with colour dots, and a footer with Backup & merge, Dark mode and Shortcuts. No top bar.
- **Overview:** title row with Report and Start session; four stat cards with small charts (session blocks, per-task bars, SUS meter with a 68 tick, severity split); one "Next" banner that names the single next action; Tasks table (outcome bar, success, ease) beside a Latest notes feed.
- **Run session (idle):** a start panel that previews the tasks, beside an Earlier sessions panel.
- **Scales:** SEQ (1 to 7) and SUS (1 to 5) use rows of 34px square buttons with end labels; the chosen one fills teal.
- **Severity:** a pill-shaped select on each rainbow-sheet row. Cosmetic green, minor yellow, major orange, critical red, all as tinted fills with dark text.
- **No sample data:** the app never seeds a demo study. demo.ts exists only for tests.
