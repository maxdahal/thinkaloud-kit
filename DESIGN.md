# Thinkaloud Kit Design System — Material Design 3 (M3)

Local-first usability research toolkit built with authentic **Google Material Design 3 (M3)** using zero-dependency CSS custom properties, tonal surface elevation, and system typography. The moderator watches the participant, not the tool, so every screen stays calm, structured, and accessible.

## Navigation & Layout Architecture

- **Desktop M3 Navigation Rail (`80px` wide, sticky full height, `--md-surface-container-low`):**
  - Top: App icon + **M3 FAB** (`56px × 56px`, `border-radius: 16px`, `--md-primary-container` / `--md-on-primary-container`) to start a new study.
  - Middle: Four vertical icon + label destinations (`Home`, `Studies`, `Personas`, `Guide`) with M3 `56px × 32px` active pill indicators (`--md-secondary-container` / `--md-on-secondary-container`) and subtle numeric counts.
  - Bottom: Circular utility icon buttons for Theme (`Light / Dark / Auto`) and `Backup & export` (with dot indicator when backup is needed).
- **Mobile M3 Bottom Navigation Bar (`<= 900px`):** Fixed bottom navigation bar (`--md-surface-container`) with the same 4 destinations and `56px × 32px` active pill indicators, plus a floating M3 FAB (`56px × 56px`, `16px` radius).
- **M3 Top App Bar (`64px` height, `--md-surface`):** Context-only bar with no duplicated top-level links. Inside a study (`Script`, `Sessions`, `Sort notes`, `Results`), holds the active study switcher pill (`Study Name ⌄`), the 4-step M3 segmented stepper (`1 Script › 2 Sessions › 3 Sort notes › 4 Results`), and the step-level secondary action cleanly on one row.
- **Focused Live Session & Post-Session Summary:** One-column `640px` layout with `24px` side padding. Only the active task card is elevated; finished tasks fold into single rows and upcoming tasks stay quiet.

## M3 Color & Tonal Surface Tokens

| Token | Light | Dark |
|---|---|---|
| `--md-surface` | `#f8f9fa` | `#131314` |
| `--md-surface-container-lowest` | `#ffffff` | `#0e0e0f` |
| `--md-surface-container-low` | `#f1f3f4` | `#1e1f20` |
| `--md-surface-container` | `#e8eaed` | `#282a2c` |
| `--md-surface-container-high` | `#dde1e6` | `#333537` |
| `--md-on-surface` | `#1f1f1f` | `#e3e3e3` |
| `--md-on-surface-variant` | `#444746` | `#c4c7c5` |
| `--md-outline` | `#747775` | `#8e918f` |
| `--md-outline-variant` | `#c4c7c5` | `#444746` |
| `--md-primary` / `--md-on-primary` | `#0b57d0` / `#ffffff` | `#a8c7fa` / `#062e6f` |
| `--md-primary-container` / `--md-on-primary-container` | `#d3e3fd` / `#041e49` | `#0842a0` / `#d3e3fd` |
| `--md-secondary-container` / `--md-on-secondary-container` | `#c2e7ff` / `#001d35` | `#004a77` / `#c2e7ff` |
| Passed (`--pass` / `--pass-bg`) | `#146c2e` / `#e6f4ea` | `#6dd58c` / `color-mix` |
| Struggled (`--struggle` / `--struggle-bg`) | `#8a4f00` / `#fef7e0` | `#fdd663` / `color-mix` |
| Failed (`--fail` / `--fail-bg`) | `#b3261e` / `#fce8e6` | `#f2b8b5` / `color-mix` |
| Quote (`--quote` / `--quote-bg`) | `#673ab7` / `#f3e8fd` | `#d0bcff` / `color-mix` |

- **State Layers & Elevation:** Tonal surface shifts provide hierarchy instead of heavy borders. Interactive state layers use `8%` on hover and `12%` on focus/press. Drop shadows are reserved for M3 FABs, dialogs, and the active Live Session card.
- **Accessible Semantics:** Outcomes never rely on color alone; every status pairs an icon/badge with a label, and all text/interactive pairs meet WCAG 2.1 AA (≥4.5:1).

## M3 Components

- **Buttons:**
  - Filled Button (`.btn--primary`): `--md-primary` fill, `--md-on-primary` ink, `40px–44px` height, `20px` pill radius.
  - Filled Tonal Button (`.btn--tonal`): `--md-secondary-container` fill, `--md-on-secondary-container` ink.
  - Outlined Button (`.btn`): transparent fill, `1px solid --md-outline-variant`, `--md-primary` ink, `20px` pill radius.
  - Text Button (`.btn--text`): borderless `--md-primary` ink with `8%` hover state layer.
- **Cards:** M3 Filled Cards (`--md-surface-container-low`, `16px` radius, no heavy border) and Outlined Cards (`--md-surface-container-lowest`, `1px solid --md-outline-variant`, `16px` radius) where separation is needed.
- **Chips & Inputs:** M3 Filter Chips (`34px` min-height, `8px` radius, checkmark when selected) for severity pills and repository search filters; M3 Outlined Text Fields (`8px` radius, `2px` `--md-primary` focus ring).

## Typography & Motion

- System Roboto / platform sans-serif (`Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`). Never Inter.
- Timers, step indices, counts, and metric deltas use `ui-monospace, "SF Mono", Menlo, monospace` with `tabular-nums`.
- State transitions use `150ms cubic-bezier(0.2, 0, 0, 1)` (M3 Standard easing); step/card entrances use `180ms–220ms` and disable cleanly under `@media (prefers-reduced-motion: reduce)`.
