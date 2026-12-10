# Thinkaloud.kit — Design System (`DESIGN.md`)

**Thinkaloud.kit** is a free, 100% local-first UX research toolkit unified under **Google Material Design 3 (M3)** with **IBM Plex Sans / IBM Plex Mono** typography, **Warm Light and Soft Dark** themes only, a **scalable Top App Bar + vertical in-body study stepper**, and an **Editorial Bento Homepage**.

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

Loaded in `index.html` via Google Fonts: **IBM Plex Sans** (`400;500;600;700`) and **IBM Plex Mono** (`400;500`).
- `--font: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;`
- `--mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace;`

**Banned typefaces:** Never use Inter or Roboto anywhere in the app or exports.

### M3 Type Scale
- **Display Small:** `36px / 44px` (`600` hero display)
- **Headline Medium:** `28px / 36px` (`600` step & page titles)
- **Title Large:** `22px / 28px` (`500` Top App Bar & section titles)
- **Title Medium:** `16px / 24px` (`600` card headings)
- **Body Large:** `16px / 24px` (`400` leads, prompts, inputs)
- **Body Medium:** `14px / 20px` (`400` descriptions, notes)
- **Label Large:** `14px / 20px` (`500` buttons, stepper items, form labels)
- **Monospace Metadata:** `IBM Plex Mono` with `font-variant-numeric: tabular-nums` for timers, metrics, counts, and indices.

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
- **Cards:** Filled (`--md-sys-color-surface-container-low`, `12px` radius, no border) and Outlined (`--md-sys-color-surface-container-lowest`, `1px solid --md-sys-color-outline-variant`, `12px` radius).
- **Filter Chips:** `34px` height, `8px` radius, outlined unselected, `--md-sys-color-secondary-container` selected.
- **Dialogs:** `28px` radius, `--md-sys-color-surface-container-high`, `24px` padding.
- **Snackbar (`.toast`):** M3 inverse surface, `4px` radius, `48px` min-height, pauses auto-dismiss on hover/focus.
- **Text Fields:** Outlined M3 inputs (`8px` radius, `1px solid --md-sys-color-outline`, `2px solid --md-sys-color-primary` focus).

---

## 5. Editorial Bento Homepage

`Home.tsx` centers at `max-width: 1120px` with `72px` desktop section rhythm (`48px` mobile):
1. Optional slim M3 tonal Continue bar when an active study has content.
2. Centered Hero (`100% Local-First · Free Forever` pill, headline, 2-line subtitle, `Start a new study` Filled Button + `Explore sample study →` Text Button) + 4-Card Horizontal Showcase Strip (`Live Session`, `Rainbow Sheet`, `Transcripts & Quotes`, `Evidence-Backed Personas`) + monospace metadata line + quick-jump links when saved studies or personas exist.
3. Editorial Statement with inline M3 tonal pills + 3x2 Mixed Bento Grid (Live Captions, `$0 Forever free`, Round Comparison `+30%`, `4-Step Guided workflow`, Highlight Reel `3 clips`, `100% Private in browser`).
4. "Built for real usability workflows" 3x2 M3 Filled Card Grid (`01 · SESSIONS` through `06 · SEARCH`, with `05 · PERSONAS` and `06 · SEARCH` wired to open Personas and Saved studies).
5. "Export-ready research deliverables" 2x2 Showcase with preview frames and format pills.
6. "Free today. Growing with you." 2-column comparison (Available Now `$0 / forever` vs. Coming Soon `Planned`).
7. 2-Column FAQ (`Your questions, answered` + `Open Guide` + 5 `<details>` rows) and minimal footer.
