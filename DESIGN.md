# Thinkaloud Kit Design System — Editorial Bento

Calm, tactile, local-first UX research workspace. The moderator watches the participant rather than the tool, so every screen keeps crisp hairline boundaries, generous whitespace, high-contrast charcoal primary pills, and semantic tinted containers.

## The Flow

Home → Study Studio (`01 Script` → `02 Sessions` → `03 Sort notes` → `04 Results`) with focused Live Session (`640px`), Post-Session Summary (`640px`), and Wrap-up.

- **Unified Top Navigation Bar (`.topbar`):** A `56px` sticky bar (`max-width: 1120px`) with the app icon + `Thinkaloud Kit` wordmark on the left, four plain-text links (`Home`, `Saved studies`, `Personas`, `Guide`) spaced cleanly in the center (`gap: 32px`, active state uses `--ink` text rather than a pill), and right-aligned circular outline controls for Theme (`Light / Dark / Auto`), Backup & export, and `+ New study` (charcoal pill on non-study pages; quiet outline pill on Home and inside a study so only one primary CTA appears on screen).
- **Editorial Bento Homepage:** Optional single-line **Continue** bar for returning researchers above a centered editorial hero (`100% Local-First · Free Forever` eyebrow, charcoal pill CTA `Start a new study`, secondary link `Explore sample study →`), a 4-card product showcase strip, an editorial statement + 3×2 mixed bento grid, a 3×2 numbered workflow feature grid (`01 · SESSIONS` through `06 · SEARCH`), a 2×2 deliverables showcase, a 2-column Available Now (`$0 / forever`) vs. Coming Soon comparison, a 2-column native `<details>` FAQ with a link to Guide, and a minimal footer.
- **Sequential Study Studio Header:** Inside a study, the active study switcher sits beside the hairline-bordered 4-step strip (`01 Script › 02 Sessions › 03 Sort notes › 04 Results`) with monospace step indices, `--pass-bg`/`--pass` checkmarks for past steps, `--card` + `--ink` active highlight for the current step, and quiet muted labels for locked future steps. Inline `← Back` and charcoal pill `Next →` / `Done` sit directly underneath each step.
- **Focused Live Session (`640px`):** One elevated open task card at a time; finished tasks fold into compact single rows and upcoming tasks stay quiet. Choosing Passed, Struggled, or Failed closes the task (after the optional 1–7 ease rating) and opens the next.
- **Evidence-Backed Personas & Saved Studies:** Structured local personas linked to verbatim study quotes and cross-study search across findings, recommendations, and quotes.

## Tokens

| Token | Role | Light | Dark |
|---|---|---|---|
| `--bg` | Warm alabaster / slate canvas | `#f2f1ed` | `#18181a` |
| `--sb` | Surface chrome | `#eae9e4` | `#131315` |
| `--card` | Elevated card surface | `#faf9f6` | `#202023` |
| `--fill` | Subtle muted fill | `#e7e6e0` | `#2a2a2e` |
| `--ink` | Primary ink & charcoal CTA fill | `#1f1f1d` | `#ecebe6` |
| `--ink-2` | Secondary text | `#5e5d58` | `#a3a29c` |
| `--line` | 1px hairline border | `#dcdad2` | `#323236` |
| `--blue` | Links, focus rings, active accents | `#0b5fd6` | `#52a4ff` |
| `--blue-fill` | Secondary accent fill | `#0b62de` | `#1a73e8` |
| `--primary-bg` / `--primary-ink` | Primary tinted container | `#eef0ff` / `#001945` | `color-mix` / `#d6e6ff` |
| `--pass` / `--pass-bg` | Passed outcome | `#1c7235` / `#e6f3ea` | `#5cd685` / `color-mix` |
| `--struggle` / `--struggle-bg` | Struggled outcome | `#8c5300` / `#f9efe0` | `#f0b849` / `color-mix` |
| `--fail` / `--fail-bg` | Failed outcome | `#b52424` / `#fbe9e9` | `#f27474` / `color-mix` |
| `--quote` / `--quote-bg` | Verbatim quote | `#6530b8` / `#f2ecf9` | `#c3b1f7` / `color-mix` |

- **Primary CTA Contrast:** High-contrast charcoal pills (`background: var(--ink); color: var(--card); border-radius: 9999px;`). Blue is reserved for links, focus rings, and active highlights.
- **Shadows:** Zero drop shadows on standard cards, panels, or bento tiles (1px hairline borders only). Soft elevation shadows are reserved strictly for dialogs and the active Live Session card.
- **Accessible Semantics:** Outcome is never shown by color alone; every status pairs an icon/badge with a clear text label, and all text/interactive pairs meet WCAG 2.1 AA (≥4.5:1).

## Typography

System typography only (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif`). Never Inter. Step indices, timers, counts, and metric deltas use `ui-monospace, "SF Mono", Menlo, monospace` with `font-variant-numeric: tabular-nums`.

- Display headline: `40px / 46px`, bold, `-0.8px` tracking
- Section headline: `24px / 30px`, semibold, `-0.3px` tracking
- Task title: `24px / 30px`, semibold
- Lead: `17px / 25px`, body: `15px / 22px`, metadata: `13px`
- Read-aloud script box: `17px / 25px` on `--fill`

## Layout & Targets

- Study Studio & Home container: `1080px` / `1120px` max width; Live Session & Post-Session Summary: focused `640px` single column with `24px` side padding.
- Primary interactive targets: at least `44px`; compact controls inside cards/bars: at least `34px`.
- Radii: `9999px` for primary pills, icon buttons, and status badges; `16px` for cards, bento tiles, open task card, and dialogs; `10px–12px` for inputs and compact buttons.

## Motion

- Hover & state changes: `120ms ease-out` on `background-color`, `border-color`, and `color` only.
- Step & card entry: `180ms cubic-bezier(0.2, 0, 0, 1)` (`4px` rise on studio step switch; `6px` rise over `220ms` on the Live Session open card only when advancing tasks or ease rating).
- All motion is disabled under `@media (prefers-reduced-motion: reduce)`.
