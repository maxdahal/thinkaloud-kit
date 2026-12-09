import type { Study } from "../types";
import type { ThemeMode } from "../theme";
import { everyonePassed, isSorted, plural } from "../shared";
import { activeGroups, countedSessions, taskStats } from "../logic";
import { AppIcon } from "../App";

export type ShellPage = "home" | "tests" | "personas" | "guide" | "create" | "sessions" | "sort" | "review";
export type Tab = "create" | "sessions" | "sort" | "review";

/* Clean top-navigation shell: single sticky frosted top bar holding Brand, app links
   (Home, Saved tests, Personas, Guide), soft Light/Dark/Auto theme toggle, Backup & export,
   and "+ New test". Inside a test, steps run strictly sequentially below the top bar. */
export function Workspace({
  study, savedCount, personaCount, theme, onTheme, page, onGo, onOpenNew, onOpenData, onOpenSwitcher, needsBackup, saveFailed, onBackup,
  liveLabel, next, onStart, onResume, onCopyReport, onFinishStudy, children,
}: {
  study: Study;
  savedCount: number;
  personaCount: number;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  page: ShellPage;
  onGo: (p: ShellPage) => void;
  onOpenNew: () => void;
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
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";
  const inStudyPage = page === "create" || page === "sessions" || page === "sort" || page === "review";

  const steps: { id: Tab; label: string; locked: boolean; lockReason?: string }[] = [
    { id: "create", label: "Script", locked: false },
    { id: "sessions", label: "Sessions", locked: named === 0, lockReason: "Add at least one task in Script first" },
    { id: "sort", label: "Sort notes", locked: done === 0, lockReason: "Finish at least one session first" },
    { id: "review", label: "Results", locked: done === 0, lockReason: "Finish at least one session first" },
  ];
  const currentIdx = steps.findIndex((s) => s.id === page);

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Next: Sort notes →" : "Next: Results →";

  const headerMeta: Record<ShellPage, { title: string; sub?: string; actions?: React.ReactNode }> = {
    home: { title: "Home" },
    tests: {
      title: "Saved tests",
      sub: savedCount ? `${plural(savedCount, "test")} stored in this browser.` : "Completed and saved tests stay stored here.",
    },
    personas: {
      title: "Personas",
      sub: "Build research-backed user personas using quotes from your saved studies.",
    },
    guide: {
      title: "Guide",
      sub: "A few habits that make think-aloud sessions more honest.",
    },
    create: {
      title: "Script",
      sub: named
        ? `${plural(named, "task")} · saves as you type`
        : study.title && study.title !== "Untitled study"
          ? "Write the tasks you'll read aloud"
          : "Name your test and write the tasks to read aloud",
    },
    sessions: {
      title: "Sessions",
      sub: liveLabel
        ? `${liveLabel} is in progress`
        : totalSessions > 0
          ? `${done} of ${totalSessions} finished · click a row for notes`
          : "Run sessions one participant at a time",
      actions: liveLabel ? (
        <button type="button" className={"btn " + (done > 0 ? "btn--live" : "btn--primary")} onClick={onResume}>
          <span className="rec-dot rec-dot--pulse" aria-hidden="true" />Resume {liveLabel}
        </button>
      ) : (
        <button type="button" className="btn" onClick={onStart}>+ Start {next}</button>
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
        <button type="button" className="btn" onClick={onCopyReport}>Copy report</button>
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
      hint: left ? `${plural(left, "note")} left to sort — you can still view Results anytime` : "All notes sorted into findings",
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
        : "Export your report or mark this test complete",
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
  const isWide = page === "home" || page === "personas" || inStudyPage;

  return (
    <div className="app-shell">
      <header className="topbar" aria-label="Main navigation">
        <div className="topbar__in">
          <button type="button" className="topbar__brand" onClick={() => onGo("home")}>
            <AppIcon />
            <span>Thinkaloud Kit</span>
          </button>

          <nav className="topbar__nav" aria-label="Main">
            <button type="button" className={"tnav__i" + (page === "home" ? " is-active" : "")} aria-current={page === "home" ? "page" : undefined} onClick={() => onGo("home")}>
              Home
            </button>
            <button type="button" className={"tnav__i" + (page === "tests" ? " is-active" : "")} aria-current={page === "tests" ? "page" : undefined} onClick={() => onGo("tests")}>
              <span>Saved tests</span>
              {savedCount > 0 && <span className="tnav__c">{savedCount}</span>}
            </button>
            <button type="button" className={"tnav__i" + (page === "personas" ? " is-active" : "")} aria-current={page === "personas" ? "page" : undefined} onClick={() => onGo("personas")}>
              <span>Personas</span>
              {personaCount > 0 && <span className="tnav__c">{personaCount}</span>}
            </button>
            <button type="button" className={"tnav__i" + (page === "guide" ? " is-active" : "")} aria-current={page === "guide" ? "page" : undefined} onClick={() => onGo("guide")}>
              Guide
            </button>
          </nav>

          <div className="topbar__right">
            <div className="theme-sw theme-sw--top" role="group" aria-label="Color theme">
              {([
                ["light", "Light theme"],
                ["dark", "Dark theme"],
                ["auto", "Auto theme (follows system)"],
              ] as [ThemeMode, string][]).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  className={"theme-sw__b" + (theme === m ? " is-on" : "")}
                  aria-label={lbl}
                  aria-pressed={theme === m}
                  title={`Theme: ${m}`}
                  onClick={() => onTheme(m)}
                >
                  {m === "light" ? <SunIcon /> : m === "dark" ? <MoonIcon /> : <span className="theme-sw__auto">Auto</span>}
                </button>
              ))}
            </div>
            <button type="button" className="iconbtn topbar__theme-m" onClick={cycleTheme} aria-label={`Theme: ${theme}`} title={`Theme: ${theme}`}>
              {theme === "dark" ? <MoonIcon /> : <SunIcon />}
            </button>
            <button
              type="button"
              className={"iconbtn topbar__share" + (needsBackup ? " is-nudge" : "")}
              onClick={onOpenData}
              aria-label="Backup & export"
              title="Backup & export"
            >
              <ShareIcon />
              {needsBackup && <span className="topbar__dot" aria-hidden="true" />}
            </button>
            <button type="button" className={"btn topbar__cta" + (inStudyPage || page === "home" ? "" : " btn--primary")} onClick={onOpenNew}>
              <PlusIcon /><span>New test</span>
            </button>
          </div>
        </div>

        {/* Mobile second-row tabs (hidden on desktop) */}
        <nav className="topbar__mnav" aria-label="Main mobile">
          <button type="button" className={"mbar__pill" + (page === "home" ? " is-active" : "")} aria-current={page === "home" ? "page" : undefined} onClick={() => onGo("home")}>Home</button>
          <button type="button" className={"mbar__pill" + (page === "tests" ? " is-active" : "")} aria-current={page === "tests" ? "page" : undefined} onClick={() => onGo("tests")}>Tests{savedCount ? ` (${savedCount})` : ""}</button>
          <button type="button" className={"mbar__pill" + (page === "personas" ? " is-active" : "")} aria-current={page === "personas" ? "page" : undefined} onClick={() => onGo("personas")}>Personas</button>
          <button type="button" className={"mbar__pill" + (page === "guide" ? " is-active" : "")} aria-current={page === "guide" ? "page" : undefined} onClick={() => onGo("guide")}>Guide</button>
        </nav>
      </header>

      <div className="studio__main">
        {page !== "home" && (
          <header className={"studio__head studio__head--sub" + (inStudyPage ? " studio__head--study" : "")}>
            <div className={"studio__head-in" + (isWide ? " studio__head-in--wide" : "")}>
              <div className="studio__hgroup">
                {inStudyPage && (
                  <div className="seq-top">
                    <button type="button" className="studio__ctx" onClick={onOpenSwitcher} title="Active test — click to switch, close, or delete">
                      <span className={"sb__status-dot sb__status-dot--" + dotTone} aria-hidden="true" />
                      <span>{title}</span>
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
                                  <span className="seq-n" aria-hidden="true">{i + 1}</span>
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
                                  <span className="seq-n" aria-hidden="true">{i + 1}</span>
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
                )}
                <h1>{head.title}</h1>
                {head.sub && <p className="studio__sub">{head.sub}</p>}
              </div>
              {head.actions && <div className="studio__acts">{head.actions}</div>}
            </div>
          </header>
        )}

        <div className={"studio__body" + (isWide ? " studio__body--wide" : "")} key={page}>
          {saveFailed && (
            <div className="live-banner live-banner--top" role="alert">
              <span className="rec-dot" aria-hidden="true" />
              <span>Changes couldn't be saved to this browser. Download a backup so nothing is lost.</span>
              <button type="button" className="btn btn--primary btn--small" onClick={onBackup}>Download backup</button>
            </div>
          )}
          {liveLabel && page !== "sessions" && (
            <div className="live-banner live-banner--top" role="status">
              <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
              <span>Session with <b>{liveLabel}</b> is still running.</span>
              <button type="button" className="btn btn--primary btn--small" onClick={onResume}>Resume session</button>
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
    </div>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
}
function PlusIcon() {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
}
function ChevronDown() {
  return <svg className="chev-sm" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>;
}
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.5 11.8A6 6 0 0 1 8.2 4.5a6.2 6.2 0 1 0 7.3 7.3Z" /></svg>;
}
