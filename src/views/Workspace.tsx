import { useEffect, useRef, useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";
import { taskStats } from "../logic";
import { AppIcon } from "../App";

export type ShellPage = "home" | "guide" | "create" | "sessions" | "sort" | "review";
export type Tab = "create" | "sessions" | "sort" | "review";

/* Unified Notion/Linear-style app shell: one persistent left sidebar across Home, Guide,
   and every step of the active study. Slim sticky page header puts the section title on
   the left and primary actions on the top right — zero layout jump, zero bottom bar. */
export function Workspace({
  study, hasTest, page, onGo, onNew, onOpenData, needsBackup,
  liveLabel, next, onStart, onResume, onCopyReport, onFinishStudy, onBackup, onDelete, children,
}: {
  study: Study;
  hasTest: boolean;
  page: ShellPage;
  onGo: (p: ShellPage) => void;
  onNew: () => void;
  onOpenData: () => void;
  needsBackup: boolean;
  liveLabel: string | null;
  next: string;
  onStart: () => void;
  onResume: () => void;
  onCopyReport: () => void;
  onFinishStudy: () => void;
  onBackup: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const totalSessions = study.sessions.length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";
  const showStudyTree = hasTest || page === "create";

  type Step = {
    id: Tab;
    label: string;
    short: string;
    count: string;
    tone?: "ok" | "accent" | "live";
    done: boolean;
    locked: string | null;
  };

  const steps: Step[] = [
    {
      id: "create",
      label: "Script",
      short: "Script",
      count: named ? String(named) : "",
      done: named > 0,
      locked: null,
    },
    {
      id: "sessions",
      label: "Sessions",
      short: "Sessions",
      count: liveLabel ? "Live" : done ? String(done) : "",
      tone: liveLabel ? "live" : undefined,
      done: done > 0,
      locked: named ? null : "Add a task first",
    },
    {
      id: "sort",
      label: "Sort notes",
      short: "Sort",
      count: !done ? "" : left ? `${left}` : "",
      tone: done > 0 && left > 0 ? "accent" : undefined,
      done: done > 0 && left === 0,
      locked: done ? null : "Run a session first",
    },
    {
      id: "review",
      label: "Results",
      short: "Results",
      count: !done ? "" : study.completedAt ? "Done" : study.groups.length ? String(study.groups.length) : "",
      tone: study.completedAt ? "ok" : undefined,
      done: !!study.completedAt,
      locked: done ? null : "Run a session first",
    },
  ];

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Next: Sort notes →" : "Next: Results →";

  const headerMeta: Record<ShellPage, { title: string; sub?: string; actions?: React.ReactNode }> = {
    home: {
      title: "Home",
      sub: "Saved only in this browser. Nothing is uploaded.",
      actions: <button type="button" className="btn btn--primary" onClick={onNew}>+ New test</button>,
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

  const stepNext: Partial<Record<ShellPage, { hint?: string; action: React.ReactNode; narrow?: boolean }>> = {
    create: {
      narrow: true,
      hint: named ? `${plural(named, "task")} ready` : "Add at least one task to continue",
      action: (
        <button type="button" className="btn btn--primary" disabled={!named} onClick={() => onGo("sessions")}>
          Next: Sessions →
        </button>
      ),
    },
    sessions: done > 0 ? {
      hint: left > 0 ? `${plural(left, "note")} ready to sort` : `${plural(done, "session")} finished`,
      action: (
        <button type="button" className="btn btn--primary" onClick={() => onGo(nextAfterSessions)}>
          {nextAfterSessionsLabel}
        </button>
      ),
    } : undefined,
    sort: {
      hint: left ? `${plural(left, "note")} left to sort — you can still view Results anytime` : "All notes sorted into findings",
      action: (
        <button type="button" className="btn btn--primary" onClick={() => onGo("review")}>
          Next: Results →
        </button>
      ),
    },
    review: {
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

  return (
    <div className="studio">
      <aside className="sb" aria-label="Workspace navigation">
        <div className="sb__top">
          <button type="button" className="sb__brand" onClick={() => onGo("home")}>
            <AppIcon />
            <span>Thinkaloud Kit</span>
          </button>
          <button type="button" className="sb__new" onClick={onNew} aria-label="New test" title="New test">
            <PlusIcon />
          </button>
        </div>

        <nav className="sb__group" aria-label="General">
          <button type="button" className={"sb__row" + (page === "home" ? " is-active" : "")} aria-current={page === "home" ? "page" : undefined} onClick={() => onGo("home")}>
            <HomeIcon /><span>Home</span>
          </button>
          <button type="button" className={"sb__row" + (page === "guide" ? " is-active" : "")} aria-current={page === "guide" ? "page" : undefined} onClick={() => onGo("guide")}>
            <GuideIcon /><span>Guide</span>
          </button>
        </nav>

        <div className="sb__divider" />

        {showStudyTree ? (
          <nav className="sb__group sb__tree" aria-label="Current test">
            <div className="sb__sec-row">
              <span className="sb__sec">Current test</span>
              {study.completedAt && <span className="sb__done-tag">Done</span>}
            </div>
            <p className="sb__project" title={title}>{title}</p>
            {liveLabel && (
              <button type="button" className="sb__live" onClick={onResume}>
                <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
                <span>{liveLabel} live</span>
                <b>Resume</b>
              </button>
            )}
            <ol className="sb__steps">
              {steps.map((s, i) => {
                const active = page === s.id;
                const state = active ? "is-active" : s.locked ? "is-locked" : s.done ? "is-done" : "is-todo";
                return (
                  <li key={s.id} className={"sb__item " + state}>
                    <button
                      type="button"
                      className="sb__btn"
                      disabled={!!s.locked}
                      aria-current={active ? "step" : undefined}
                      title={s.locked ?? undefined}
                      onClick={() => !active && onGo(s.id)}
                    >
                      <span className="sb__num" aria-hidden="true">
                        {s.done && !active ? <CheckIcon /> : i + 1}
                      </span>
                      <span className="sb__label">{s.label}</span>
                      {s.count && (
                        <span className={"sb__badge" + (s.tone ? ` sb__badge--${s.tone}` : "")}>
                          {s.count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : (
          <div className="sb__empty">
            <span className="sb__sec">Current test</span>
            <p>No active test yet.</p>
          </div>
        )}

        <div className="sb__foot">
          <button type="button" className={"sb__row" + (needsBackup ? " sb__row--nudge" : "")} onClick={onOpenData}>
            <ShareIcon />
            <span>Backup &amp; export</span>
            {needsBackup && <span className="sb__dot" aria-label="Backup recommended" />}
          </button>
          {hasTest && (
            <button type="button" className="sb__row sb__row--danger" onClick={() => setConfirmDelete(true)}>
              <TrashIcon /><span>Delete test</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile compact header (hidden on desktop) */}
      <header className="mbar" aria-label="Workspace navigation">
        <div className="mbar__row">
          <button type="button" className="mbar__home" onClick={() => onGo("home")}>
            <AppIcon />
            <span className="mbar__title">{showStudyTree && page !== "home" && page !== "guide" ? title : "Thinkaloud Kit"}</span>
          </button>
          <div className="mbar__utils">
            <button type="button" className={"mbar__pill" + (page === "home" ? " is-active" : "")} onClick={() => onGo("home")}>Home</button>
            <button type="button" className={"mbar__pill" + (page === "guide" ? " is-active" : "")} onClick={() => onGo("guide")}>Guide</button>
            <button type="button" className="iconbtn" onClick={onOpenData} aria-label="Backup & export" title="Backup & export"><ShareIcon /></button>
          </div>
        </div>
        {showStudyTree && (
          <ol className="mbar__steps">
            {steps.map((s, i) => {
              const active = page === s.id;
              const state = active ? "is-active" : s.locked ? "is-locked" : s.done ? "is-done" : "is-todo";
              return (
                <li key={s.id} className={"mbar__item " + state}>
                  <button
                    type="button"
                    className="mbar__btn"
                    disabled={!!s.locked}
                    aria-current={active ? "step" : undefined}
                    onClick={() => !active && onGo(s.id)}
                  >
                    <span className="mbar__n" aria-hidden="true">{s.done && !active ? <CheckIcon /> : i + 1}</span>
                    <span>{s.short}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </header>

      <div className="studio__main">
        <header className="studio__head">
          <div className={"studio__head-in" + (page === "sort" ? " studio__head-in--wide" : "")}>
            <div className="studio__hgroup">
              <h1>{head.title}</h1>
              {head.sub && <p className="studio__sub">{head.sub}</p>}
            </div>
            {head.actions && <div className="studio__acts">{head.actions}</div>}
          </div>
        </header>

        <div className={"studio__body" + (page === "sort" ? " studio__body--wide" : "")} key={page}>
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
              {nextBar.hint && <span className="step-next__hint">{nextBar.hint}</span>}
              <div className="step-next__act">{nextBar.action}</div>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <DeleteConfirmDialog
          title={title}
          onBackup={onBackup}
          onDelete={() => { setConfirmDelete(false); onDelete(); }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}

function DeleteConfirmDialog({ title, onBackup, onDelete, onClose }: {
  title: string; onBackup: () => void; onDelete: () => void; onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog" onClose={onClose} aria-labelledby="del-study-h">
      <h2 id="del-study-h">Delete "{title}"?</h2>
      <p className="muted">This removes the test, its sessions, and all notes from this device. Download a backup first if you might want them later.</p>
      <div className="dialog__foot">
        <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
        <div className="actions actions--tight">
          <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="button" className="btn btn--small btn--danger" onClick={onDelete}>Delete test</button>
        </div>
      </div>
    </dialog>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
}
function PlusIcon() {
  return <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
}
function HomeIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9.5 10 3.5l7 6M5 8v8a1 1 0 0 0 1 1h3v-5h2v5h3a1 1 0 0 0 1-1V8" /></svg>;
}
function GuideIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H16v14.5H6.5A2.5 2.5 0 0 0 4 19V4.5Z" /><path d="M4 16.5A2.5 2.5 0 0 1 6.5 14H16" /></svg>;
}
function ShareIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" /><path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" /></svg>;
}
function TrashIcon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" /></svg>;
}
