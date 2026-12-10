# Thinkaloud.kit — Engineering, Design & Anti-Slop Standards (`skills.md`)

Every change to **Thinkaloud.kit** must pass this checklist before shipping.

## 1. Architecture & Data Integrity
- **Zero new runtime dependencies:** Keep plain CSS in `src/app.css`. Do not add MUI, Tailwind, Emotion, or animation libraries.
- **Local-first preservation:** Never break IndexedDB/localStorage persistence, workspace backups, study merges, recordings, transcripts, personas, or Vitest tests.
- **No silent data loss:** Every destructive action requires inline confirmation or an Undo snackbar.

## 2. Visual Restraint & Anti-Slop Rules
- **No generic AI decorations:** Zero glowing drop shadows, zero decorative gradients, zero floating blobs, zero card-inside-card nesting, zero redundant helper text under self-explanatory headings.
- **Single primary action:** Keep only ONE primary Filled button (`.btn--primary`) per screen/viewport so actions never compete.
- **No dead or broken CSS:** Audit every `className` across all `.tsx` files in `src/`. Remove all unused/legacy rules before writing or updating `src/app.css`, and verify complete M3 styling across every active view and dialog (`Home`, `Tests`, `Personas`, `Guide`, `Create`, `Sessions`, `Sort`, `Review`, `Session`, `Done`, `Ready`, `Extras`, `Templates`, and all dialogs in `App.tsx`).

## 3. Typography & Theme Rules
- **Font family:** Use `"Satoshi"` (`400,500,700` via Fontshare) for all UI text and headings, paired with `ui-monospace` (`tabular-nums`) for timers, counts, percentages, task badges, and format pills.
- **Banned fonts:** Never use **Inter**, **Roboto**, or **IBM Plex** anywhere in CSS, TypeScript, HTML exports, or documentation.
- **Themes:** Warm Light (`data-theme="light"`) and Soft Dark (`data-theme="dark"`) only. Never use `@media (prefers-color-scheme: dark)` or an `"auto"` theme mode.

## 4. Plain Human Copy
- **No em-dashes (`—`) in UI copy:** Use periods, commas, colons, or middle dots (`·`) instead.
- **Banned AI buzzwords:** Never use "elevate", "streamline", "empower", "seamless", "supercharge", "unlock", "effortless", or "cutting-edge".
- **Direct labels:** Write concrete, plain first-person or active-voice interface strings. Never invent metrics, testimonials, or unshipped features.

## 5. Accessibility (WCAG 2.2 AA)
- **Never rely on color alone:** Pair Passed, Struggled, Failed, and Quote colors with explicit symbols (`✓`, `~`, `×`) and text labels.
- **Interactive target sizes:** Keep primary controls `40px–44px` tall (`44px` on mobile) and compact controls inside cards/bars at least `34px`.
- **Keyboard & motion:** Maintain visible `:focus-visible` rings, semantic landmarks, and disable transitions/animations under `@media (prefers-reduced-motion: reduce)`.
