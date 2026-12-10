import type { Study } from "../types";
import type { ThemeMode } from "../theme";
import { everyonePassed, isSorted, plural } from "../shared";
import { activeGroups, countedSessions, taskStats } from "../logic";
import { AppIcon } from "../App";

export type ShellPage = "home" | "tests" | "personas" | "guide" | "create" | "sessions" | "sort" | "review";
export type Tab = "create" | "sessions" | "sort" | "review";

/* Material Design 3 (M3) App Shell:
   - Desktop: 80px left Navigation Rail (App icon, 56px M3 FAB, 4 icon+label destinations
     with 56x32px active pill indicators, bottom Theme & Backup utility icons).
   - Mobile (<=900px): M3 Bottom Navigation Bar + floating M3 FAB.
   - Context-only 64px M3 Top App Bar: active study switcher + 4-step M3 segmented stepper
     inside a study, or clean screen title elsewhere (zero duplicated app links). */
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

  const navItems: { id: ShellPage; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <HomeIcon /> },
    { id: "tests", label: "Studies", count: savedCount, icon: <StudiesIcon /> },
    { id: "personas", label: "Personas", count: personaCount, icon: <PersonasIcon /> },
    { id: "guide", label: "Guide", icon: <GuideIcon /> },
  ];

  return (
    <div className="m3-shell">
      {/* Desktop M3 Navigation Rail (80px) */}
      <aside className="m3-rail" aria-label="Main navigation">
        <div className="m3-rail__top">
          <button type="button" className="m3-rail__brand" onClick={() => onGo("home")} aria-label="Thinkaloud Kit home" title="Thinkaloud Kit">
            <AppIcon />
          </button>
          <button
            type="button"
            className="m3-fab"
            onClick={onOpenNew}
            aria-label="New study"
            title="New study"
          >
            <PlusIcon />
          </button>
        </div>

        <nav className="m3-rail__nav" aria-label="Primary destinations">
          {navItems.map((item) => {
            const isActive = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={"m3-rail__item" + (isActive ? " is-active" : "")}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onGo(item.id)}
              >
                <span className="m3-rail__ind">
                  {item.icon}
                  {!!item.count && <span className="m3-rail__badge" aria-label={`${item.count} saved`}>{item.count > 99 ? "99+" : item.count}</span>}
                </span>
                <span className="m3-rail__lbl">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="m3-rail__foot">
          <button
            type="button"
            className="iconbtn m3-rail__util"
            onClick={cycleTheme}
            aria-label={`Color theme: ${themeLabel}. Click to switch.`}
            title={`Theme: ${themeLabel}`}
          >
            {theme === "dark" ? <MoonIcon /> : theme === "light" ? <SunIcon /> : <AutoThemeIcon />}
          </button>
          <button
            type="button"
            className={"iconbtn m3-rail__util topbar__share" + (needsBackup ? " is-nudge" : "")}
            onClick={onOpenData}
            aria-label="Backup & export"
            title="Backup & export"
          >
            <ShareIcon />
            {needsBackup && <span className="topbar__dot" aria-hidden="true" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="studio__main">
        {/* Clean Context-Only 64px M3 Top App Bar */}
        <header className={"m3-appbar" + (inStudyPage ? " m3-appbar--study" : "")}>
          <div className={"m3-appbar__in" + (isWide ? " m3-appbar__in--wide" : "")}>
            {inStudyPage ? (
              <div className="m3-appbar__study">
                <button type="button" className="studio__ctx" onClick={onOpenSwitcher} title="Active study — click to switch, close, or delete">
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
              <div className="m3-appbar__title">
                <span className="m3-appbar__mbrand" aria-hidden="true"><AppIcon /></span>
                <span className="m3-appbar__t">{head.title}</span>
                {head.sub && <span className="m3-appbar__sub">{head.sub}</span>}
              </div>
            )}

            <div className="m3-appbar__right">
              {head.actions && <div className="studio__acts">{head.actions}</div>}
              <div className="m3-appbar__mutils">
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
                  className={"iconbtn topbar__share" + (needsBackup ? " is-nudge" : "")}
                  onClick={onOpenData}
                  aria-label="Backup & export"
                  title="Backup & export"
                >
                  <ShareIcon />
                  {needsBackup && <span className="topbar__dot" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className={"studio__body" + (isWide ? " studio__body--wide" : "")} key={page}>
          {inStudyPage && (
            <div className="m3-step-head">
              <h1>{head.title}</h1>
              {head.sub && <p className="studio__sub">{head.sub}</p>}
            </div>
          )}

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

      {/* Mobile M3 Floating Action Button + Bottom Navigation Bar */}
      <button
        type="button"
        className="m3-fab m3-fab--mobile"
        onClick={onOpenNew}
        aria-label="New study"
        title="New study"
      >
        <PlusIcon />
      </button>

      <nav className="m3-bottomnav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const isActive = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={"m3-rail__item m3-bnav__item" + (isActive ? " is-active" : "")}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onGo(item.id)}
            >
              <span className="m3-rail__ind">
                {item.icon}
                {!!item.count && <span className="m3-rail__badge">{item.count > 99 ? "99+" : item.count}</span>}
              </span>
              <span className="m3-rail__lbl">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

const navIco = { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
function HomeIcon() {
  return <svg {...navIco}><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9.5v10h4.5v-5.5h4V19.5h4.5v-10" /></svg>;
}
function StudiesIcon() {
  return <svg {...navIco}><path d="M4 6.5A2 2 0 0 1 6 4.5h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" /></svg>;
}
function PersonasIcon() {
  return <svg {...navIco}><circle cx="9.5" cy="8" r="3.2" /><path d="M3.5 19c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="9.5" r="2.3" /><path d="M16.8 14.3c1.9.4 3.3 1.7 3.7 4.2" /></svg>;
}
function GuideIcon() {
  return <svg {...navIco}><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16.5H7A2.5 2.5 0 0 0 4.5 22V5.5Z" /><path d="M4.5 19.5A2.5 2.5 0 0 1 7 17h12.5" /></svg>;
}
function CheckIcon() {
  return <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
}
function PlusIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
}
function ChevronDown() {
  return <svg className="chev-sm" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>;
}
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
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
