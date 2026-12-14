import { useEffect, useRef } from "react";
import type { Study } from "../types";
import type { ThemeMode } from "../theme";
import { everyonePassed, isSorted, plural } from "../shared";
import { activeGroups, countedSessions, taskStats } from "../logic";
import { MethodIcon, MoreMenu, Wordmark, type MenuAction } from "../ui";
import { methodName, type Method } from "../works";

export type ShellPage = "home" | "tests" | "personas" | "guide" | "create" | "sessions" | "sort" | "review" | "work" | "browse" | "learn" | "docs";
export type Tab = "create" | "sessions" | "sort" | "review";

/* uxlabs shell, navigation model C:
   - Site bar on every page: text logo, Workspace, Browse, theme, Back up, + New.
   - Inside a piece of work, a thin work bar: ← Workspace / method / name. Only think-aloud
     tests add their four steps (Plan, Run, Synthesize, Report) on the right of that bar.
   Test steps never sit in the site bar. */
export function Workspace({
  study, savedCount, ongoingCount, theme, onTheme, page, onGo, onOpenData, needsBackup, saveFailed, onBackup,
  liveLabel, next, onStart, onResume, onCopyReport, onFinishStudy, onNew, workInfo, testActions, children,
}: {
  study: Study;
  savedCount: number;
  ongoingCount: number;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  page: ShellPage;
  onGo: (p: ShellPage) => void;
  onOpenData: () => void;
  needsBackup: boolean;
  saveFailed: boolean;
  onBackup: () => void;
  liveLabel: string | null;
  next: string;
  onStart: () => void;
  onResume: () => void;
  onCopyReport: () => void;
  onFinishStudy: () => void;
  onNew: () => void;
  testActions: MenuAction[];
  workInfo: { method: Method; title: string; actions?: React.ReactNode } | null;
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
    { id: "create", num: "1", label: "Plan", locked: false },
    { id: "sessions", num: "2", label: "Run", locked: named === 0, lockReason: "Add at least one task in Plan first" },
    { id: "sort", num: "3", label: "Synthesize", locked: done === 0, lockReason: "Finish at least one session first" },
    { id: "review", num: "4", label: "Report", locked: done === 0, lockReason: "Finish at least one session first" },
  ];
  const currentIdx = steps.findIndex((s) => s.id === page);

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Next: Synthesize →" : "Next: Report →";

  const headerMeta: Record<ShellPage, { title: string; sub?: string; actions?: React.ReactNode }> = {
    home: { title: "uxlabs" },
    work: { title: "" },
    browse: { title: "Browse" },
    learn: { title: "Learn UX" },
    docs: { title: "Docs" },
    tests: {
      title: "Your workspace",
      sub: savedCount ? `${plural(savedCount, "study", "studies")} stored in this browser` : "Completed and saved studies stay stored here",
    },
    personas: {
      title: "Personas",
      sub: "Research-backed user personas linked to quotes from your studies",
    },
    guide: {
      title: "Guide",
      sub: "Practical habits for running focused think-aloud sessions",
    },
    create: {
      title: "Plan",
      sub: named
        ? `${plural(named, "task")} · saves as you type`
        : study.title && study.title !== "Untitled study"
          ? "Write the tasks you will read aloud"
          : "Name your study and write the tasks to read aloud",
    },
    sessions: {
      title: "Run",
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
        <button type="button" className="btn btn--tonal" onClick={onStart} title={`Starts with ${next}`}>+ Add participant</button>
      ),
    },
    sort: {
      title: "Synthesize",
      sub: left ? `${plural(left, "note")} left to group` : "All notes grouped into findings",
    },
    review: {
      title: "Report",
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
          Next: Run →
        </button>
      ),
    },
    sessions: {
      back: { label: "← Edit plan", to: "create" },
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
      back: { label: "← Run", to: "sessions" },
      hint: left ? `${plural(left, "note")} left to sort. You can still open the Report anytime.` : "All notes sorted into findings",
      action: (
        <button type="button" className="btn btn--primary" onClick={() => onGo("review")}>
          Next: Report →
        </button>
      ),
    },
    review: {
      back: study.observations.some((o) => validTaskIds.has(o.taskId)) ? { label: "← Synthesize", to: "sort" } : { label: "← Run", to: "sessions" },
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
  const toggleTheme = () => onTheme(theme === "light" ? "dark" : "light");
  const openSearch = () => {
    const box = document.querySelector<HTMLInputElement>(".bx-search input");
    if (box) { box.focus(); return; }
    sessionStorage.setItem("uxlabs.focusSearch", "1");
    onGo("browse");
    dispatchEvent(new PopStateEvent("popstate"));
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      openSearch();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const isWide = page === "home" || page === "guide" || page === "personas" || page === "tests" || page === "work" || page === "browse" || page === "learn" || page === "docs" || inStudyPage;
  const crumb: { method: Method; title: string } | null = inStudyPage ? { method: "think", title } : page === "personas" ? { method: "personas", title: "All personas" } : workInfo;

  const banners = (
    <>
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
    </>
  );

  const menuRef = useRef<HTMLDivElement>(null);
  const goFromMenu = (p: ShellPage) => {
    try { menuRef.current?.hidePopover?.(); } catch { /* popover already closed */ }
    onGo(p);
    if (p === "browse" || p === "learn" || p === "docs") dispatchEvent(new PopStateEvent("popstate"));
  };

  return (
    <div className="uk-app">
      <header className="uk-site">
        <div className="uk-site__in">
          <button type="button" className="uk-site__logo" onClick={() => onGo("home")} aria-current={page === "home" ? "page" : undefined}>
            <Wordmark />
          </button>
          <nav className="uk-site__nav" aria-label="Site">
            <button
              type="button"
              className={"uk-site__navlink" + (page === "tests" ? " is-on" : "")}
              aria-current={page === "tests" ? "page" : undefined}
              title={liveLabel ? `Session running (${liveLabel})` : ongoingCount > 0 ? `${plural(ongoingCount, "ongoing project")} in Workspace` : undefined}
              onClick={() => onGo("tests")}
            >
              Workspace
              {(ongoingCount > 0 || liveLabel) && (
                <span className={"uk-navdot" + (liveLabel ? " uk-navdot--live" : "")} aria-hidden="true" />
              )}
              {ongoingCount > 0 && <span className="uk-vh"> ({plural(ongoingCount, "ongoing project")})</span>}
            </button>
            <button type="button" className={"uk-site__navlink" + (page === "browse" ? " is-on" : "")} aria-current={page === "browse" ? "page" : undefined} onClick={() => { onGo("browse"); dispatchEvent(new PopStateEvent("popstate")); }}>Browse</button>
            <button type="button" className={"uk-site__navlink" + (page === "learn" ? " is-on" : "")} aria-current={page === "learn" ? "page" : undefined} onClick={() => { onGo("learn"); dispatchEvent(new PopStateEvent("popstate")); }}>Learn UX</button>
            <button type="button" className={"uk-site__navlink uk-site__docs" + (page === "docs" ? " is-on" : "")} aria-current={page === "docs" ? "page" : undefined} onClick={() => { onGo("docs"); dispatchEvent(new PopStateEvent("popstate")); }}>Docs</button>
            <button
              type="button"
              className="uk-site__menubtn"
              popoverTarget="uk-site-menu"
              aria-controls="uk-site-menu"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              <span>Menu</span>
              {(ongoingCount > 0 || liveLabel) && (
                <span className={"uk-navdot" + (liveLabel ? " uk-navdot--live" : "")} aria-hidden="true" />
              )}
            </button>
            <div id="uk-site-menu" ref={menuRef} className="uk-site__menu" popover="auto">
              <button type="button" className={page === "tests" ? "is-on" : ""} aria-current={page === "tests" ? "page" : undefined} onClick={() => goFromMenu("tests")}>
                <span>Workspace</span>
                {(ongoingCount > 0 || liveLabel) && (
                  <span className="uk-site__mcount">
                    <span className={"uk-dot " + (liveLabel ? "uk-dot--live" : "uk-dot--active")} aria-hidden="true" />
                    {ongoingCount > 0 ? ongoingCount : "Live"}
                  </span>
                )}
              </button>
              <button type="button" className={page === "browse" ? "is-on" : ""} aria-current={page === "browse" ? "page" : undefined} onClick={() => goFromMenu("browse")}>Browse</button>
              <button type="button" className={page === "learn" ? "is-on" : ""} aria-current={page === "learn" ? "page" : undefined} onClick={() => goFromMenu("learn")}>Learn UX</button>
              <button type="button" className={page === "docs" ? "is-on" : ""} aria-current={page === "docs" ? "page" : undefined} onClick={() => goFromMenu("docs")}>Docs</button>
              <button type="button" className={page === "guide" ? "is-on" : ""} aria-current={page === "guide" ? "page" : undefined} onClick={() => goFromMenu("guide")}>Guide</button>
              <a href="https://github.com/maxdahal" target="_blank" rel="noopener noreferrer" onClick={() => { try { menuRef.current?.hidePopover?.(); } catch { /* noop */ } }}>GitHub ↗<span className="uk-vh"> (opens in a new tab)</span></a>
            </div>
          </nav>
          <span className="uk-sp" />
          <button type="button" className="uk-site__search" onClick={openSearch} aria-label="Search tools and templates" aria-keyshortcuts="/">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <span>Search…</span><kbd aria-hidden="true">/</kbd>
          </button>
          <a className="iconbtn uk-site__gh" href="https://github.com/maxdahal" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)" title="GitHub">
            <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" /></svg>
          </a>
          <button
            type="button"
            className="iconbtn"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          >
            {theme === "light" ? <MoonIcon /> : <SunIcon />}
          </button>
          <button type="button" className="uk-site__backup" onClick={onOpenData} title="Back up and export">
            <ShareIcon />Back up
            {needsBackup && <span className="uk-dot uk-dot--due" aria-label="Backup due" />}
          </button>
          <button type="button" className="btn btn--tonal btn--small" onClick={onNew} aria-label="New"><span aria-hidden="true">+</span><span className="uk-site__newtxt" aria-hidden="true"> New</span></button>
        </div>
      </header>

      {crumb && (
        <div className="uk-workbar">
          <div className={"uk-workbar__in" + (isWide ? " is-wide" : "")}>
            <nav className="uk-crumbs" aria-label="Breadcrumb">
              <button type="button" onClick={() => onGo("tests")}><BackIcon />Workspace</button>
              <span aria-hidden="true">/</span>
              <span className="uk-crumbs__m"><span className="uk-filter__ic" data-m={crumb.method}><MethodIcon m={crumb.method} size={12} /></span>{methodName(crumb.method)}</span>
              <span aria-hidden="true">/</span>
              <span className="uk-crumbs__cur" aria-current="page">
                {inStudyPage && <span className={"uk-dot uk-dot--" + dotTone} aria-hidden="true" />}
                {crumb.title}
              </span>
              {inStudyPage && <MoreMenu label={`More options for ${crumb.title}`} actions={testActions} />}
            </nav>
            <span className="uk-sp" />
            {workInfo?.actions}
            {inStudyPage && (
              <ol className="uk-stepper" aria-label="Test steps">
                {steps.map((s, i) => {
                  const isCurrent = i === currentIdx;
                  const isPast = i < currentIdx;
                  return (
                    <li key={s.id} className={isCurrent ? "is-cur" : isPast ? "is-past" : ""}>
                      {i > 0 && <span className="uk-stepper__line" aria-hidden="true" />}
                      <button
                        type="button"
                        disabled={!isCurrent && !isPast && s.locked}
                        aria-current={isCurrent ? "step" : undefined}
                        onClick={() => !isCurrent && onGo(s.id)}
                        title={s.locked && !isPast && !isCurrent ? s.lockReason : s.label}
                      >
                        <span className="uk-stepper__n" aria-hidden="true">{isPast ? <CheckIcon /> : s.num}</span>
                        {s.label}
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      )}

      <div className={"studio__body uk-body" + (isWide ? " studio__body--wide" : "")} key={page}>
        {inStudyPage ? (
          <div className="uk-content">
            <div className="m3-step-head m3-step-head--row">
              <div>
                <h1>{head.title}</h1>
                {head.sub && <p className="studio__sub">{head.sub}</p>}
              </div>
              {head.actions && <div className="studio__acts">{head.actions}</div>}
            </div>

            {banners}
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
        ) : (
          <>
            {page !== "home" && page !== "tests" && page !== "work" && page !== "browse" && page !== "learn" && page !== "docs" && (
              <div className="m3-step-head">
                <h1>{head.title}</h1>
                {head.sub && <p className="studio__sub">{head.sub}</p>}
              </div>
            )}
            {banners}
            {children}
          </>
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
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.5 11.8A6 6 0 0 1 8.2 4.5a6.2 6.2 0 1 0 7.3 7.3Z" /></svg>;
}
