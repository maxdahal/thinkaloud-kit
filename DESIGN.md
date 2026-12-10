# Thinkaloud.kit — Design System (`DESIGN.md`)

**Thinkaloud.kit** is a free, 100% local-first UX research toolkit unified under **Google Material Design 3 (M3)** with **Satoshi** primary typography, **system monospace** metadata (`tabular-nums`), **Warm Light and Soft Dark** themes only, a **scalable Top App Bar + vertical in-body study stepper**, and a **spacious visual-first Homepage**.

All styling lives in zero-dependency plain CSS (`src/app.css`). Research data stays inside the browser (IndexedDB + active-study `localStorage` mirror).

---

## 1. Color System: Warm Light & Soft Dark Only

`ThemeMode` is strictly `"light" | "dark"` (defaulting to `"light"`). Any previously saved `"auto"` preference migrates cleanly to `"light"`. `document.documentElement` always carries `data-theme="light"` or `data-theme="dark"`. No `@media (prefers-color-scheme: dark)` blocks are used.

### Warm Light (`data-theme="light"`)

| Role | Token | Value |
|---|---|---|
| Canvas / Surface | `--md-sys-color-surface` | `#f4f3ef` |
| Lowest Container | `--md-sys-color-surface-container-lowest` | `#faf9f6` |
| Low Container (Filled Cards) | `--md-sys-color-surface-container-low` | `#efeee9` |
| Standard Container | `--md-sys-color-surface-container` | `#e7e6e0` |
| High Container (Dialogs) | `--md-sys-color-surface-container-high` | `#deddd6` |
| Primary Text | `--md-sys-color-on-surface` | `#1f1f1d` |
| Secondary Text | `--md-sys-color-on-surface-variant` | `#5a5955` |
| Outline | `--md-sys-color-outline` | `#74736d` |
| Outline Variant | `--md-sys-color-outline-variant` | `#d5d3cb` |
| Primary | `--md-sys-color-primary` / `--md-sys-color-on-primary` | `#0b57d0` / `#ffffff` |
| Primary Container | `--md-sys-color-primary-container` / `--md-sys-color-on-primary-container` | `#d3e3fd` / `#041e49` |
| Secondary Container | `--md-sys-color-secondary-container` / `--md-sys-color-on-secondary-container` | `#dce8f8` / `#0d2b52` |

### Soft Dark (`data-theme="dark"`)

| Role | Token | Value |
|---|---|---|
| Canvas / Surface | `--md-sys-color-surface` | `#18181a` |
| Lowest Container | `--md-sys-color-surface-container-lowest` | `#1e1e21` |
| Low Container (Filled Cards) | `--md-sys-color-surface-container-low` | `#222226` |
| Standard Container | `--md-sys-color-surface-container` | `#2a2a2f` |
| High Container (Dialogs) | `--md-sys-color-surface-container-high` | `#323238` |
| Primary Text | `--md-sys-color-on-surface` | `#ecebe6` |
| Secondary Text | `--md-sys-color-on-surface-variant` | `#a6a59f` |
| Outline | `--md-sys-color-outline` | `#8e8d87` |
| Outline Variant | `--md-sys-color-outline-variant` | `#3a3a40` |
| Primary | `--md-sys-color-primary` / `--md-sys-color-on-primary` | `#a8c7fa` / `#062e6f` |
| Primary Container | `--md-sys-color-primary-container` / `--md-sys-color-on-primary-container` | `#0842a0` / `#d3e3fd` |
| Secondary Container | `--md-sys-color-secondary-container` / `--md-sys-color-on-secondary-container` | `#243b5c` / `#d3e3fd` |

### Research Semantic Tonal Containers
- **Passed:** `#1c7235` on `#e6f3ea` (dark: `#7cd992` on 16% tonal mix)
- **Struggled:** `#8c5300` on `#f9efe0` (dark: `#f2c464` on 16% tonal mix)
- **Failed / Error:** `#b52424` on `#fbe9e9` (dark: `#f28b82` on 16% tonal mix)
- **Quote:** `#6530b8` on `#f2ecf9` (dark: `#d0b3fb` on 16% tonal mix)

Every semantic state pairs color with a symbol (`✓`, `~`, `×`) and text label.

---

## 2. Typography

Loaded in `index.html`: **Satoshi Variable** (`300–900` via Fontshare `satoshi@1`) for all UI text and headings, paired with system monospace (`tabular-nums`) for timers, counts, percentages, task badges, and format pills.
- `--font: "Satoshi", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;`
- `--mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;`
- **Weight rule:** `font-weight: 600` for all non-body text (headings, app bar titles, buttons, links, labels, nav/stepper items, chips, pills, badges, table headers, summaries, and metrics); `font-weight: 400` for body copy.

**Banned typefaces:** Never use Inter, Roboto, or IBM Plex anywhere in the app or exports.

### M3 Type Scale
- **Display:** `48px / 1.08` (`600` hero display; `34px` on mobile)
- **Headline Medium:** `28px / 36px` (`600` step & page titles)
- **Title Large:** `22px / 28px` (`600` Top App Bar & section titles)
- **Title Medium:** `16px / 24px` (`600` card headings)
- **Body Large:** `16px / 24px` (`400` leads, prompts, inputs)
- **Body Medium:** `14px / 20px` (`400` descriptions, notes)
- **Label Large:** `14px / 20px` (`600` buttons, stepper items, form labels)
- **Numeric Metadata:** `var(--mono)` with `font-variant-numeric: tabular-nums` for timers, metrics, counts, and indices.

---

## 3. Navigation Architecture

### Main Top App Bar (`64px` height, sticky)
- **Left:** On `Home`, App icon + `Thinkaloud Kit`. On any sub-page (`Saved studies`, `Personas`, `Guide`, or inside a study), M3 Back icon button (`←`) returning to `Home` + the current page or study title.
- **Right:** `Guide` M3 Text Button, 2-state Light/Dark icon button (Moon in Light mode, Sun in Dark mode), and `Backup & export` icon button (with M3 badge dot when backup is needed).
- No `Studies` or `Personas` links in the global top bar. No left navigation rail. No mobile bottom navigation bar.

### Vertical In-Body Study Stepper (`create`, `sessions`, `sort`, `review`)
Inside `.studio__body--wide`, study pages render a 2-column grid:
- **Left column (`220px` wide, sticky on desktop):** Active study switcher pill (`• Study Name ⌄`) followed by the vertical 4-step M3 stepper (`1 Script`, `2 Sessions`, `3 Sort notes`, `4 Results`) showing past (green check), current (M3 tonal pill), unlocked-future, and locked states.
- **Right column (`minmax(0, 1fr)`):** Step title + subtitle + optional tonal action button (`+ Start P1`, `Copy report`) on one row, step content, and the inline `← Back / Next →` (or `Done`) progression bar.
- **Mobile (`<= 900px`):** Switcher and stepper stack cleanly above step content with zero horizontal overflow.

### Focused Live Session & Post-Session Summary (`Session.tsx`, `Done.tsx`)
Single-column `640px` layout. Only the current task card is open and elevated; completed tasks collapse into compact rows; upcoming tasks stay quiet.

---

## 4. Strict Material Design 3 Components

- **State Layers:** `8%` hover and `12%` focus/press across interactive controls.
- **Buttons:** Filled (`.btn--primary`, `40px` min-height, `20px` pill radius, `--md-sys-color-primary`), Filled Tonal (`.btn--tonal`, `--md-sys-color-secondary-container`), Outlined (`.btn`, `1px solid --md-sys-color-outline`), Text (`.btn--text`/`.link`, borderless).
- **Cards:** Primary Filled cards (`--md-sys-color-surface-container-low`, `16px–20px` radius, `24px–28px` padding, no border) and clean tonal surface steps or `1px` dividers instead of nested bordered cards.
- **Filter Chips:** `34px` height, `8px` radius, outlined unselected, semantic tinted or `--md-sys-color-secondary-container` selected.
- **Dialogs:** `28px` radius, `--md-sys-color-surface-container-high`, `28px` padding.
- **Snackbar (`.toast`):** M3 inverse surface, `4px` radius, `48px` min-height, pauses auto-dismiss on hover/focus.
- **Text Fields:** Outlined M3 inputs (`10px` radius, `1px solid --md-sys-color-outline`, `2px solid --md-sys-color-primary` focus).

---

## 5. Visual-First Homepage

`Home.tsx` centers at `max-width: 1120px` with `128px` desktop section rhythm (`72px` mobile) and `96px` top/bottom padding (`48px` mobile):
1. Optional compact centered Continue pill when an active study has content.
2. Centered Hero (`Local-first · Free forever`, `48px` headline, single short line, `Start a new study` Filled Button + `Try sample study →` Text Button) + tall 4-card visual strip (`Live Session`, `Rainbow Sheet`, `Quotes`, clickable `Personas`).
3. Centered Statement + 3x2 centered icon grid (`Live Sessions`, `Local Recording`, `Transcripts`, `Rainbow Sheets`, clickable `Personas`, clickable `Saved Studies`).
4. 2x2 large visual deliverables showcase (`16:9 Slide Deck`, `Rainbow Sheet`, `Linear & Jira Issues`, `Markdown Report`).
5. Two-column comparison (`Available Now $0` vs. `Coming Soon Planned`, `max-width: 880px` centered).
6. Compact 2-column FAQ (`Questions?` + `Open Guide` + 4 concise `<details>` rows) and single-line minimal footer.
