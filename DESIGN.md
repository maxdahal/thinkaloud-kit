# Thinkaloud Kit — Design System (`DESIGN.md`)

**Thinkaloud Kit** is a free, local-first UX research toolkit built with **strict Google Material Design 3 (M3)** tokens, surfaces, typography, and interaction rules in zero-dependency CSS (`src/app.css`).

All studies, sessions, recordings, transcripts, findings, and personas stay inside the browser (IndexedDB + active-study `localStorage` mirror). No accounts, no cloud backend, and no runtime UI library overhead.

---

## 1. Material Design 3 Color & Tonal Surface System

Surfaces use official M3 `--md-sys-color-*` tonal roles instead of heavy drop shadows or decorative gradients. Elevation shadows are used only for dialogs, popovers, the snackbar, and the active Live Session card.

### Light Theme (Default)

| Role | CSS Token | Value |
|---|---|---|
| Canvas / Surface | `--md-sys-color-surface` | `#f8f9fa` |
| Lowest Container | `--md-sys-color-surface-container-lowest` | `#ffffff` |
| Low Container (Filled Cards) | `--md-sys-color-surface-container-low` | `#f1f3f4` |
| Standard Container | `--md-sys-color-surface-container` | `#e8eaed` |
| High Container (Dialogs) | `--md-sys-color-surface-container-high` | `#dde1e6` |
| Primary Text | `--md-sys-color-on-surface` | `#1f1f1f` |
| Secondary Text | `--md-sys-color-on-surface-variant` | `#444746` |
| Primary Accent | `--md-sys-color-primary` | `#0b57d0` |
| On Primary | `--md-sys-color-on-primary` | `#ffffff` |
| Primary Container | `--md-sys-color-primary-container` | `#d3e3fd` |
| On Primary Container | `--md-sys-color-on-primary-container` | `#041e49` |
| Secondary Container | `--md-sys-color-secondary-container` | `#c2e7ff` |
| On Secondary Container | `--md-sys-color-on-secondary-container` | `#001d35` |
| Outline | `--md-sys-color-outline` | `#747775` |
| Outline Variant (Dividers) | `--md-sys-color-outline-variant` | `#c4c7c5` |
| Inverse Surface (Snackbar) | `--md-sys-color-inverse-surface` | `#303030` |
| Inverse On Surface | `--md-sys-color-inverse-on-surface` | `#f2f2f2` |
| Inverse Primary | `--md-sys-color-inverse-primary` | `#a8c7fa` |

### Dark Theme (`data-theme="dark"` or OS dark when `Auto`)

- `--md-sys-color-surface`: `#131314`
- `--md-sys-color-surface-container-lowest`: `#0e0e0f`
- `--md-sys-color-surface-container-low`: `#1e1f20`
- `--md-sys-color-surface-container`: `#282a2c`
- `--md-sys-color-surface-container-high`: `#333537`
- `--md-sys-color-on-surface`: `#e3e3e3`
- `--md-sys-color-on-surface-variant`: `#c4c7c5`
- `--md-sys-color-primary`: `#a8c7fa` / `--md-sys-color-on-primary`: `#062e6f`
- `--md-sys-color-primary-container`: `#0842a0` / `--md-sys-color-on-primary-container`: `#d3e3fd`
- `--md-sys-color-secondary-container`: `#004a77` / `--md-sys-color-on-secondary-container`: `#c2e7ff`
- `--md-sys-color-outline`: `#8e918f` / `--md-sys-color-outline-variant`: `#444746`
- `--md-sys-color-inverse-surface`: `#e3e3e3` / `--md-sys-color-inverse-on-surface`: `#1f1f1f`

Every `@media (prefers-color-scheme: dark)` rule is strictly scoped with `:root:not([data-theme="light"])` and mirrored under `:root[data-theme="dark"]` so switching themes never leaks OS styles.

### Research Semantic Tonal Containers

| Meaning | Light Ink / Container | Dark Ink |
|---|---|---|
| Passed | `#146c2e` on `#e6f4ea` | `#81c995` on 16% tonal mix |
| Struggled | `#8a5100` on `#fef3dc` | `#fdd663` on 16% tonal mix |
| Failed / Error | `#b3261e` on `#fce8e6` | `#f28b82` on 16% tonal mix |
| Verbatim Quote | `#6530b8` on `#f3e8fd` | `#d7aefb` on 16% tonal mix |

All outcomes pair color with an explicit symbol (`✓`, `~`, `×`) and text label so meaning never relies on color alone.

---

## 2. Material Design 3 Typography

Loaded via Google Fonts in `index.html`: **Roboto** (`400`, `500`, `700`) and **Roboto Mono** (`400`, `500`), with clean generic fallbacks (`"Roboto", sans-serif` and `"Roboto Mono", monospace`). Never use Inter or Apple system fonts in the app UI.

| M3 Role | Size / Line Height | Weight | Tracking | Usage |
|---|---|---|---|---|
| Display Small | `36px / 44px` | `400` | `0` | Home hero headline |
| Headline Medium | `28px / 36px` | `400` | `0` | Tool & Study step headings (`h1`) |
| Title Large | `22px / 28px` | `400` | `0` | Top App Bar brand & section headings (`h2`) |
| Title Medium | `16px / 24px` | `500` | `0.15px` | Card titles (`h3`) |
| Body Large | `16px / 24px` | `400` | `0.25px` | Hero lead, read-aloud prompts, text inputs |
| Body Medium | `14px / 20px` | `400` | `0.25px` | Body copy, descriptions, notes |
| Label Large | `14px / 20px` | `500` | `0.1px` | Buttons, stepper items, form labels |
| Label Medium (Mono) | `12px / 16px` | `500` | `0.5px` | Timers, step indices, badges, counts |

---

## 3. Navigation Architecture & Toolkit Hub

Research tools (`Usability Studies`, `Personas`, and upcoming modules) are launched from the **Home** Toolkit Hub rather than hardcoded into a permanent rail or bottom bar.

### Scalable M3 Top App Bar (`64px` height, `--md-sys-color-surface`)
- **Left:**
  - On **Home**: App icon + `Thinkaloud Kit` wordmark (`Title Large`).
  - On any tool or sub-page (`Saved studies`, `Personas`, `Guide`, or inside a study): an M3 **Back icon button (`←`)** returning to **Home**, followed by the screen title—or, inside a study, the active study switcher pill and the 4-step sequential M3 stepper (`1 Script › 2 Sessions › 3 Sort notes › 4 Results`).
- **Right:**
  - Optional contextual step tonal action (`+ Start P2`, `Resume P2`, or `Copy report`).
  - Quiet M3 Text Button: `Guide`.
  - M3 Standard Icon Button (`40×40px`): Theme toggle (`Light / Dark / Auto`).
  - M3 Standard Icon Button (`40×40px`): `Backup & export` (with M3 badge dot when backup is needed).

### Home Toolkit Hub
1. Optional M3 Filled Continue bar when an active study has content.
2. Clean M3 hero with `+ New study` (M3 Filled Button) and `Explore sample study` (M3 Outlined Button).
3. **Your tools**:
   - **Usability Studies** (M3 Filled Card with live saved count → `Saved studies`)
   - **Personas** (M3 Filled Card with live saved count → `Personas`)
   - **Coming Soon** muted M3 Outlined Cards with `"Coming soon"` M3 Assist Chips: Affinity Mapping, Heuristic Evaluation, Journey Mapping, Usability Calculators.
4. Concise feature overview (M3 Filled Cards), Common Questions (M3 Outlined Card with `1px` dividers), and minimal footer.

---

## 4. Strict Material Design 3 Components

- **State Layers:** `8%` hover tint and `12%` active/press tint via `color-mix()` across all interactive surfaces.
- **Buttons:**
  - **Filled (`.btn--primary`):** `min-height: 40px`, `border-radius: 20px`, `--md-sys-color-primary` fill, `--md-sys-color-on-primary` text. Keep at most one primary Filled button per screen.
  - **Filled Tonal (`.btn--tonal`):** `--md-sys-color-secondary-container` fill, `--md-sys-color-on-secondary-container` text.
  - **Outlined (`.btn`):** `1px solid var(--md-sys-color-outline)`, transparent fill, `--md-sys-color-primary` text.
  - **Text (`.btn--text` / `.link`):** Borderless, `--md-sys-color-primary` text.
- **Cards:**
  - **Filled Cards:** `--md-sys-color-surface-container-low`, `12px` radius, zero border.
  - **Outlined Cards:** `--md-sys-color-surface`, `1px solid var(--md-sys-color-outline-variant)`, `12px` radius.
- **Dialogs (`.dialog`):** `28px` radius, `--md-sys-color-surface-container-high`, `24px` padding, M3 elevation 3.
- **Snackbar (`.toast`):** `--md-sys-color-inverse-surface` / `--md-sys-color-inverse-on-surface`, `4px` radius, `48px` min-height, `--md-sys-color-inverse-primary` action button, pauses auto-dismiss on hover/focus.
- **Filter Chips & Assist Chips:** `8px` radius, `min-height: 34px` for interactive filter chips (`1px solid --md-sys-color-outline` unselected, `--md-sys-color-secondary-container` + `✓` selected).
- **Outlined Text Fields:** `8px` radius, `1px solid var(--md-sys-color-outline)`, `2px solid var(--md-sys-color-primary)` focus ring (`outline-offset: -1px`).

---

## 5. Research Workflow & Accessibility

- **Connected Workflow:** `Home → Study Studio (1 Script › 2 Sessions › 3 Sort notes › 4 Results) → Live Session → Post-Session Summary → Wrap-up`.
- **Focused Live Session:** Single-column `640px` layout. Only the current task stays elevated and open; completed tasks collapse into compact rows; upcoming tasks remain quiet. Saving a note never interrupts the task or re-triggers card animation.
- **Touch & Keyboard Targets:** Primary actions and ratings meet `40–44px`; compact controls inside cards/bars meet `34px`. Full keyboard focus indicators (`:focus-visible`) and `@media (prefers-reduced-motion: reduce)` are enforced globally.
- **Standalone Exports:** HTML reports, 16:9 slide decks, and persona sheets stay self-contained for print/PDF with warm print-friendly paper styling and clean `@media print` page breaks.
