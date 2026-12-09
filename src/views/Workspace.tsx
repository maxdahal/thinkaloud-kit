import type { Study } from "../types";
import type { ThemeMode } from "../theme";
import { everyonePassed, isSorted, plural } from "../shared";
import { taskStats } from "../logic";
import { AppIcon } from "../App";

export type ShellPage = "home" | "tests" | "personas" | "guide" | "create" | "sessions" | "sort" | "review";
export type Tab = "create" | "sessions" | "sort" | "review";

/* Clean left sidebar: prominent "+ New test" trigger, app-level destinations (Home, Saved tests,
   Personas, Guide), soft Light/Dark/Auto theme toggle, and Backup & export.
   Inside a test, steps run strictly sequentially via the top progress bar and inline Back/Next row. */
export function Workspace({
  study, savedCount, personaCount, theme, onTheme, page, onGo, onOpenNew, onOpenData, onOpenSwitcher, needsBackup,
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
  const totalSessions = study.sessions.length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";
  const inStudyPage = page === "create" || page === "sessions" || page === "sort" || page === "review";

  const steps: { id: Tab; label: string; short: string }[] = [
    { id: "create", label: "Script", short: "Script" },
    { id: "sessions", label: "Sessions", short: "Sessions" },
    { id: "sort", label: "Sort notes", short: "Sort" },
    { id: "review", label: "Results", short: "Results" },
  ];
  const currentIdx = steps.findIndex((s) => s.id === page);

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Next: Sort notes →" : "Next: Results →";

  const headerMeta: Record<ShellPage, { title: string; sub?: string; actions?: React.ReactNode }> = {
    home: { title: "Home" },
    tests: {
      title: "Saved tests",
      sub: savedCount ? `${plural(savedCount, "test")} stored in this browser.` : "Completed and saved tests stay stored here.",
      actions: <button type="button" className="btn btn--primary" onClick={onOpenNew}>+ New test</button>,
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
      sub: named ? `${plural(named, "task")} · saves as you type` : "Name your test and write the tasks to read aloud",
    },
    sessions: {
      title: "Sessions",
      sub: liveLabel
        ? `${liveLabel} is in progress`
        : totalSessions > 0
          ? `${done} of ${totalSessions} finished · click a row for notes`
          : "Run sessions one participant at a time",
      actions: liveLabel ? (
        <button type="button" className="btn btn--primary" onClick={onResume}>
          <span className="rec-dot" aria-hidden="true" />Resume {liveLabel}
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
      sub: `${plural(done, "participant")} · ${stats.rate === null ? "No pass rate" : `${stats.rate}% passed`} · ${plural(study.groups.length, "finding")}`,
      actions: (
        <>
          <button type="button" className="btn" onClick={onCopyReport}>Copy report</button>
          <button type="button" className="btn" onClick={onOpenData}>Export</button>
        </>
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
      back: { label: "← Edit notes", to: "sort" },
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

  return (
    <div className="studio">
      <aside className="sb" aria-label="App navigation">
        <div className="sb__top">
          <button type="button" className="sb__brand" onClick={() => onGo("home")}>
            <AppIcon />
            <span>Thinkaloud Kit</span>
          </button>
        </div>

        <button type="button" className="btn btn--primary sb__cta" onClick={onOpenNew}>
          <PlusIcon /><span>New test</span>
        </button>

        <nav className="sb__group" aria-label="Main">
          <button type="button" className={"sb__row" + (page === "home" ? " is-active" : "")} aria-current={page === "home" ? "page" : undefined} onClick={() => onGo("home")}>
            <HomeIcon /><span>Home</span>
          </button>
          <button type="button" className={"sb__row" + (page === "tests" ? " is-active" : "")} aria-current={page === "tests" ? "page" : undefined} onClick={() => onGo("tests")}>
            <FolderIcon />
            <span>Saved tests</span>
            {savedCount > 0 && <span className="sb__badge">{savedCount}</span>}
          </button>
          <button type="button" className={"sb__row" + (page === "personas" ? " is-active" : "")} aria-current={page === "personas" ? "page" : undefined} onClick={() => onGo("personas")}>
            <PersonaIcon />
            <span>Personas</span>
            {personaCount > 0 && <span className="sb__badge">{personaCount}</span>}
          </button>
          <button type="button" className={"sb__row" + (page === "guide" ? " is-active" : "")} aria-current={page === "guide" ? "page" : undefined} onClick={() => onGo("guide")}>
            <GuideIcon /><span>Guide</span>
          </button>
        </nav>

        <div className="sb__foot">
          <div className="theme-sw" role="group" aria-label="Color theme">
            {(["light", "dark", "auto"] as ThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={"theme-sw__b" + (theme === m ? " is-on" : "")}
                aria-pressed={theme === m}
                onClick={() => onTheme(m)}
              >
                {m === "light" ? <SunIcon /> : m === "dark" ? <MoonIcon /> : null}
                <span>{m[0].toUpperCase() + m.slice(1)}</span>
              </button>
            ))}
          </div>
          <button type="button" className={"sb__row" + (needsBackup ? " sb__row--nudge" : "")} onClick={onOpenData}>
            <ShareIcon />
            <span>Backup &amp; export</span>
            {needsBackup && <span className="sb__dot" aria-label="Backup recommended" />}
          </button>
        </div>
      </aside>

      {/* Mobile compact app bar */}
      <header className="mbar" aria-label="App navigation">
        <div className="mbar__row">
          <button type="button" className="mbar__home" onClick={() => onGo("home")}>
            <AppIcon />
            <span className="mbar__title">Thinkaloud Kit</span>
          </button>
          <div className="mbar__utils">
            <button type="button" className="btn btn--primary btn--small mbar__new" onClick={onOpenNew}>+ New</button>
            <button type="button" className="iconbtn" onClick={cycleTheme} aria-label={`Theme: ${theme}`} title={`Theme: ${theme}`}>
              {theme === "dark" ? <MoonIcon /> : <SunIcon />}
            </button>
            <button type="button" className="iconbtn" onClick={onOpenData} aria-label="Backup & export" title="Backup & export"><ShareIcon /></button>
          </div>
        </div>
        <nav className="mbar__tabs" aria-label="Main">
          <button type="button" className={"mbar__pill" + (page === "home" ? " is-active" : "")} onClick={() => onGo("home")}>Home</button>
          <button type="button" className={"mbar__pill" + (page === "tests" ? " is-active" : "")} onClick={() => onGo("tests")}>Tests</button>
          <button type="button" className={"mbar__pill" + (page === "personas" ? " is-active" : "")} onClick={() => onGo("personas")}>Personas</button>
          <button type="button" className={"mbar__pill" + (page === "guide" ? " is-active" : "")} onClick={() => onGo("guide")}>Guide</button>
        </nav>
      </header>

      <div className="studio__main">
        {page !== "home" && (
          <header className="studio__head">
            <div className={"studio__head-in" + (page === "sort" || page === "personas" ? " studio__head-in--wide" : "")}>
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
                            <li key={s.id} className={"seq-item" + (isCurrent ? " is-current" : isPast ? " is-past" : " is-next")}>
                              {isPast ? (
                                <button type="button" className="seq-link" onClick={() => onGo(s.id)} title={`Go back to edit ${s.label}`}>
                                  <span className="seq-n" aria-hidden="true"><CheckIcon /></span>
                                  <span>{s.short}</span>
                                </button>
                              ) : (
                                <span className="seq-label" aria-current={isCurrent ? "step" : undefined}>
                                  <span className="seq-n" aria-hidden="true">{i + 1}</span>
                                  <span>{s.short}</span>
                                </span>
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

        <div className={"studio__body" + (page === "sort" || page === "personas" ? " studio__body--wide" : "")} key={page}>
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
  return <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
}
function ChevronDown() {
  return <svg className="chev-sm" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>;
}
function HomeIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9.5 10 3.5l7 6M5 8v8a1 1 0 0 0 1 1h3v-5h2v5h3a1 1 0 0 0 1-1V8" /></svg>;
}
function FolderIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H8l1.6 1.8H15.5A1.5 1.5 0 0 1 17 8.3v6.2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-8Z" /></svg>;
}
function PersonaIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="7" r="3" /><path d="M4.5 16.5c.8-2.8 2.9-4.3 5.5-4.3s4.7 1.5 5.5 4.3" /></svg>;
}
function GuideIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H16v14.5H6.5A2.5 2.5 0 0 0 4 19V4.5Z" /><path d="M4 16.5A2.5 2.5 0 0 1 6.5 14H16" /></svg>;
}
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.5 11.8A6 6 0 0 1 8.2 4.5a6.2 6.2 0 1 0 7.3 7.3Z" /></svg>;
}
