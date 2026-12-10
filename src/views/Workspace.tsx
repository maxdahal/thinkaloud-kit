import type { Study } from "../types";
import type { ThemeMode } from "../theme";
import { everyonePassed, isSorted, plural } from "../shared";
import { activeGroups, countedSessions, taskStats } from "../logic";
import { AppIcon } from "../App";

export type ShellPage = "home" | "tests" | "personas" | "guide" | "create" | "sessions" | "sort" | "review";
export type Tab = "create" | "sessions" | "sort" | "review";

/* Material Design 3 (M3) Top App Bar App Shell:
   - Single scalable 64px M3 Top App Bar (no left rail, no bottom nav bar).
   - Home: App icon + Thinkaloud Kit wordmark (Title Large) on the left.
   - Any tool or study page: M3 Back icon button returning to Home, followed by
     the screen title (or active study switcher + 4-step M3 stepper inside a study).
   - Right: optional step tonal action, quiet Guide Text Button, Theme Icon Button,
     and Backup & export Icon Button with M3 badge dot when backup is needed. */
export function Workspace({
  study, savedCount, theme, onTheme, page, onGo, onOpenData, onOpenSwitcher, needsBackup, saveFailed, onBackup,
  liveLabel, next, onStart, onResume, onCopyReport, onFinishStudy, children,
}: {
  study: Study;
  savedCount: number;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  page: ShellPage;
  onGo: (p: ShellPage) => void;
  onOpenData: () => void;
  onOpenSwitcher: () => void;
  needsBackup: boolean;
  saveFailed: boolean;
  onBackup: () => void;
  liveLabel: string | null;
  next: string;
  onStart: () => void;
  onResume: () => void;
  onCopyReport: () => void;
  onFinishStudy: () => void;
  children: React.ReactNode;
}) {
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const counted = countedSessions(study).length;
  const totalSessions = study.sessions.length;
  const validTaskIds = new Set(study.tasks.map((t) => t.id));
  const left = study.observations.filter((o) => validTaskIds.has(o.taskId) && !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const findingsCount = activeGroups(study).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "New study";
  const inStudyPage = page === "create" || page === "sessions" || page === "sort" || page === "review";

  const steps: { id: Tab; num: string; label: string; locked: boolean; lockReason?: string }[] = [
    { id: "create", num: "1", label: "Script", locked: false },
    { id: "sessions", num: "2", label: "Sessions", locked: named === 0, lockReason: "Add at least one task in Script first" },
    { id: "sort", num: "3", label: "Sort notes", locked: done === 0, lockReason: "Finish at least one session first" },
    { id: "review", num: "4", label: "Results", locked: done === 0, lockReason: "Finish at least one session first" },
  ];
  const currentIdx = steps.findIndex((s) => s.id === page);

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Next: Sort notes →" : "Next: Results →";

  const headerMeta: Record<ShellPage, { title: string; sub?: string; actions?: React.ReactNode }> = {
    home: { title: "Thinkaloud Kit" },
    tests: {
      title: "Saved studies",
      sub: savedCount ? `${plural(savedCount, "study", "studies")} stored in this browser` : "Completed and saved studies stay stored here",
    },
    personas: {
      title: "Personas",
      sub: "Research-backed user personas linked to quotes from your studies",
    },
    guide: {
      title: "Guide",
      sub: "Practical habits for running calm think-aloud sessions",
    },
    create: {
      title: "Script",
      sub: named
        ? `${plural(named, "task")} · saves as you type`
        : study.title && study.title !== "Untitled study"
          ? "Write the tasks you'll read aloud"
          : "Name your study and write the tasks to read aloud",
    },
    sessions: {
      title: "Sessions",
      sub: liveLabel
        ? `${liveLabel} is in progress`
        : totalSessions > 0
          ? `${done} of ${totalSessions} finished · click a row for notes`
          : "Run sessions one participant at a time",
      actions: liveLabel ? (
        <button type="button" className={"btn " + (done > 0 ? "btn--live" : "btn--tonal")} onClick={onResume}>
          <span className="rec-dot rec-dot--pulse" aria-hidden="true" />Resume {liveLabel}
        </button>
      ) : (
        <button type="button" className="btn btn--tonal" onClick={onStart}>+ Start {next}</button>
      ),
    },
    sort: {
      title: "Sort notes",
      sub: left ? `${plural(left, "note")} left to group` : "All notes grouped into findings",
    },
    review: {
      title: "Results",
      sub: `${plural(counted, "participant")} · ${stats.rate === null ? "No pass rate" : `${stats.rate}% passed`} · ${plural(findingsCount, "finding")}`,
      actions: (
        <button type="button" className="btn btn--tonal" onClick={onCopyReport}>Copy report</button>
      ),
    },
  };

  const stepNext: Partial<Record<ShellPage, { back?: { label: string; to: Tab }; hint?: string; action: React.ReactNode; narrow?: boolean }>> = {
    create: {
      narrow: true,
      hint: named ? `${plural(named, "task")} ready` : "Add at least one task to continue",
      action: (
        <button type="button" className="btn btn--primary" disabled={!named} onClick={() => onGo("sessions")}>
          Next: Sessions →
        </button>
      ),
    },
    sessions: {
      back: { label: "← Edit script", to: "create" },
      hint: done === 0
        ? "Run at least one session before moving on"
        : left > 0
          ? `${plural(left, "note")} ready to sort`
          : `${plural(done, "session")} finished`,
      action: (
        <button type="button" className="btn btn--primary" disabled={done === 0} onClick={() => onGo(nextAfterSessions)}>
          {nextAfterSessionsLabel}
        </button>
      ),
    },
    sort: {
      back: { label: "← Sessions", to: "sessions" },
      hint: left ? `${plural(left, "note")} left to sort. You can still view Results anytime.` : "All notes sorted into findings",
      action: (
        <button type="button" className="btn btn--primary" onClick={() => onGo("review")}>
          Next: Results →
        </button>
      ),
    },
    review: {
      back: study.observations.some((o) => validTaskIds.has(o.taskId)) ? { label: "← Edit notes", to: "sort" } : { label: "← Sessions", to: "sessions" },
      hint: study.completedAt
        ? `Marked done on ${new Date(study.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
        : "Export your report or mark this study complete",
      action: (
        <button type="button" className="btn btn--primary" onClick={onFinishStudy}>
          {study.completedAt ? <><CheckIcon />Done</> : "Done"}
        </button>
      ),
    },
  };

  const head = headerMeta[page];
  const nextBar = stepNext[page];
  const dotTone = liveLabel ? "live" : study.completedAt ? "ok" : "active";
  const cycleTheme = () => onTheme(theme === "auto" ? "light" : theme === "light" ? "dark" : "auto");
  const themeLabel = theme === "light" ? "Light" : theme === "dark" ? "Dark" : "Auto";
  const isWide = page === "home" || page === "personas" || inStudyPage;

  return (
    <div className="m3-app">
      <header className={"m3-appbar" + (inStudyPage ? " m3-appbar--study" : "")}>
        <div className={"m3-appbar__in" + (isWide ? " m3-appbar__in--wide" : "")}>
          <div className="m3-appbar__left">
            {page === "home" ? (
              <button type="button" className="m3-brand" onClick={() => onGo("home")} aria-current="page">
                <AppIcon />
                <span className="m3-brand__name">Thinkaloud Kit</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="iconbtn m3-back"
                  onClick={() => onGo("home")}
                  aria-label="Back to Home"
                  title="Back to Home"
                >
                  <BackIcon />
                </button>
                {inStudyPage ? (
                  <div className="m3-appbar__study">
                    <button type="button" className="studio__ctx" onClick={onOpenSwitcher} title="Active study — click to switch, close, or delete">
                      <span className={"sb__status-dot sb__status-dot--" + dotTone} aria-hidden="true" />
                      <span className="studio__ctx-name">{title}</span>
                      <ChevronDown />
                    </button>
                    <nav className="seq-bar" aria-label="Study progress">
                      <ol className="seq-bar__list">
                        {steps.map((s, i) => {
                          const isCurrent = i === currentIdx;
                          const isPast = i < currentIdx;
                          return (
                            <li key={s.id} className={"seq-item" + (isCurrent ? " is-current" : isPast ? " is-past" : s.locked ? " is-locked" : " is-next")}>
                              {isCurrent ? (
                                <span className="seq-label" aria-current="step">
                                  <span className="seq-n" aria-hidden="true">{s.num}</span>
                                  <span>{s.label}</span>
                                </span>
                              ) : isPast ? (
                                <button type="button" className="seq-link" onClick={() => onGo(s.id)} title={`Go back to edit ${s.label}`}>
                                  <span className="seq-n" aria-hidden="true"><CheckIcon /></span>
                                  <span>{s.label}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className={"seq-link " + (s.locked ? "seq-link--locked" : "seq-link--future")}
                                  disabled={s.locked}
                                  onClick={() => onGo(s.id)}
                                  title={s.locked ? s.lockReason : `Go to ${s.label}`}
                                >
                                  <span className="seq-n" aria-hidden="true">{s.num}</span>
                                  <span>{s.label}</span>
                                </button>
                              )}
                              {i < steps.length - 1 && <span className="seq-sep" aria-hidden="true">›</span>}
                            </li>
                          );
                        })}
                      </ol>
                    </nav>
                  </div>
                ) : (
                  <span className="m3-appbar__title">{head.title}</span>
                )}
              </>
            )}
          </div>

          <div className="m3-appbar__right">
            {head.actions && <div className="studio__acts">{head.actions}</div>}
            <button
              type="button"
              className={"btn btn--text m3-guide-btn" + (page === "guide" ? " is-active" : "")}
              aria-current={page === "guide" ? "page" : undefined}
              onClick={() => onGo("guide")}
            >
              Guide
            </button>
            <button
              type="button"
              className="iconbtn"
              onClick={cycleTheme}
              aria-label={`Color theme: ${themeLabel}. Click to switch.`}
              title={`Theme: ${themeLabel}`}
            >
              {theme === "dark" ? <MoonIcon /> : theme === "light" ? <SunIcon /> : <AutoThemeIcon />}
            </button>
            <button
              type="button"
              className={"iconbtn m3-badge-btn" + (needsBackup ? " is-nudge" : "")}
              onClick={onOpenData}
              aria-label="Backup & export"
              title="Backup & export"
            >
              <ShareIcon />
              {needsBackup && <span className="m3-badge-dot" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <div className={"studio__body" + (isWide ? " studio__body--wide" : "")} key={page}>
        {page !== "home" && (
          <div className="m3-step-head">
            <h1>{head.title}</h1>
            {head.sub && <p className="studio__sub">{head.sub}</p>}
          </div>
        )}

        {saveFailed && (
          <div className="live-banner live-banner--top" role="alert">
            <span className="rec-dot" aria-hidden="true" />
            <span>Changes could not be saved to this browser. Download a backup so nothing is lost.</span>
            <button type="button" className="btn btn--primary btn--small" onClick={onBackup}>Download backup</button>
          </div>
        )}
        {liveLabel && page !== "sessions" && (
          <div className="live-banner live-banner--top" role="status">
            <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
            <span>Session with <b>{liveLabel}</b> is still running.</span>
            <button type="button" className="btn btn--tonal btn--small" onClick={onResume}>Resume session</button>
          </div>
        )}
        {children}
        {nextBar && (
          <div className={"step-next" + (nextBar.narrow ? " step-next--narrow" : "")}>
            <div className="step-next__left">
              {nextBar.back && (
                <button type="button" className="btn btn--text" onClick={() => onGo(nextBar.back!.to)}>
                  {nextBar.back.label}
                </button>
              )}
              {nextBar.hint && <span className="step-next__hint">{nextBar.hint}</span>}
            </div>
            <div className="step-next__act">{nextBar.action}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function BackIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>;
}
function CheckIcon() {
  return <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
}
function ChevronDown() {
  return <svg className="chev-sm" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>;
}
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.5 11.8A6 6 0 0 1 8.2 4.5a6.2 6.2 0 1 0 7.3 7.3Z" /></svg>;
}
function AutoThemeIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="6.25" /><path d="M10 3.75v12.5" /><path d="M10 3.75a6.25 6.25 0 0 1 0 12.5Z" fill="currentColor" stroke="none" /></svg>;
}
