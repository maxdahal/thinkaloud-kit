import { useEffect, useRef, useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";
import { taskStats } from "../logic";
import { AppIcon } from "../App";

export type Tab = "create" | "sessions" | "sort" | "review";

/* Study workspace: persistent left sidebar (4 clear steps + study context + utilities)
   paired with a full-height main canvas where primary actions live in the top-right header. */
export function Workspace({
  study, tab, onTab, onHome, onGuide, onOpenData, needsBackup,
  liveLabel, next, onStart, onResume, onCopyReport, onFinishStudy, onBackup, onDelete, panels,
}: {
  study: Study;
  tab: Tab;
  onTab: (t: Tab) => void;
  onHome: () => void;
  onGuide: () => void;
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
  panels: Record<Tab, React.ReactNode>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const totalSessions = study.sessions.length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";

  type Step = {
    id: Tab;
    label: string;
    short: string;
    badge: string;
    badgeTone?: "ok" | "accent" | "live";
    done: boolean;
    locked: string | null;
    subtitle: string;
    actions: React.ReactNode;
  };

  const nextAfterSessions: Tab = left > 0 ? "sort" : "review";
  const nextAfterSessionsLabel = left > 0 ? "Done → Sort notes" : "Done → Results";

  const steps: Step[] = [
    {
      id: "create",
      label: "Script",
      short: "Script",
      badge: named ? plural(named, "task") : "Add tasks",
      badgeTone: named > 0 ? "ok" : undefined,
      done: named > 0,
      locked: null,
      subtitle: named
        ? `${plural(named, "task")} in your test script. Changes save as you type.`
        : "Name your test and write the tasks you'll read aloud to each participant.",
      actions: (
        <button type="button" className="btn btn--primary" disabled={!named} onClick={() => onTab("sessions")}>
          Done → Sessions
        </button>
      ),
    },
    {
      id: "sessions",
      label: "Sessions",
      short: "Sessions",
      badge: liveLabel ? `${liveLabel} live` : done ? `${done} done` : "None yet",
      badgeTone: liveLabel ? "live" : done > 0 ? "ok" : undefined,
      done: done > 0,
      locked: named ? null : "Add at least one task first",
      subtitle: liveLabel
        ? `Session with ${liveLabel} is still running.`
        : totalSessions > 0
          ? `${done} of ${totalSessions} finished · Click a participant to read their notes.`
          : "Run moderated sessions one participant at a time. Five people make a solid first round.",
      actions: liveLabel ? (
        <>
          {done > 0 && <button type="button" className="btn" onClick={() => onTab(nextAfterSessions)}>{left > 0 ? "Sort notes" : "Results"}</button>}
          <button type="button" className="btn btn--primary" onClick={onResume}>
            <span className="rec-dot" aria-hidden="true" />Resume {liveLabel}
          </button>
        </>
      ) : done >= 5 ? (
        <>
          <button type="button" className="btn" onClick={onStart}>+ Start session {next}</button>
          <button type="button" className="btn btn--primary" onClick={() => onTab(nextAfterSessions)}>{nextAfterSessionsLabel}</button>
        </>
      ) : (
        <>
          {done > 0 && <button type="button" className="btn" onClick={() => onTab(nextAfterSessions)}>{left > 0 ? "Sort notes" : "Results"}</button>}
          <button type="button" className="btn btn--primary" onClick={onStart}>+ Start session {next}</button>
        </>
      ),
    },
    {
      id: "sort",
      label: "Sort notes",
      short: "Sort",
      badge: !done ? "After session" : left ? `${left} left` : "All sorted",
      badgeTone: done > 0 ? (left ? "accent" : "ok") : undefined,
      done: done > 0 && left === 0,
      locked: done ? null : "Run a session first",
      subtitle: left
        ? `${plural(left, "note")} left to sort. Pick a task on the left, check related notes, and save a finding.`
        : "Every note is grouped into a finding. You can still adjust groups or move straight to Results.",
      actions: (
        <button type="button" className="btn btn--primary" onClick={() => onTab("review")}>
          Done → Results
        </button>
      ),
    },
    {
      id: "review",
      label: "Results",
      short: "Results",
      badge: !done ? "After session" : study.completedAt ? "Done" : `${plural(study.groups.length, "finding")}`,
      badgeTone: study.completedAt ? "ok" : undefined,
      done: !!study.completedAt,
      locked: done ? null : "Run a session first",
      subtitle: `${plural(done, "participant")} · ${stats.rate === null ? "No pass rate yet" : `${stats.rate}% tasks passed`} · ${plural(study.groups.length, "finding")}`,
      actions: (
        <>
          <button type="button" className="btn" onClick={onCopyReport}>Copy report</button>
          <button type="button" className="btn" onClick={onOpenData}>Export</button>
          <button type="button" className="btn btn--primary" onClick={onFinishStudy}>
            {study.completedAt ? <><CheckIcon />Done</> : "Done"}
          </button>
        </>
      ),
    },
  ];

  const at = Math.max(0, steps.findIndex((s) => s.id === tab));
  const current = steps[at];

  return (
    <div className="studio">
      <aside className="sb" aria-label="Study navigation">
        <div className="sb__top">
          <button type="button" className="sb__brand" onClick={onHome} title="Back to Home">
            <AppIcon />
            <span>Thinkaloud Kit</span>
          </button>
        </div>

        <div className="sb__study">
          <div className="sb__study-row">
            <span className="sb__k">Current test</span>
            {study.completedAt && <span className="sb__pill sb__pill--ok">Completed</span>}
          </div>
          <p className="sb__title" title={title}>{title}</p>
          {study.goal && <p className="sb__goal">{study.goal}</p>}
          {liveLabel && (
            <button type="button" className="sb__live" onClick={onResume}>
              <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
              <span>{liveLabel} in progress</span>
              <b>Resume</b>
            </button>
          )}
        </div>

        <nav className="sb__nav" aria-label="Study steps">
          <p className="sb__sec">Workflow</p>
          <ol className="sb__steps">
            {steps.map((s, i) => {
              const active = s.id === tab;
              const state = active ? "is-active" : s.locked ? "is-locked" : s.done ? "is-done" : "is-todo";
              return (
                <li key={s.id} className={"sb__item " + state}>
                  <button
                    type="button"
                    className="sb__btn"
                    disabled={!!s.locked}
                    aria-current={active ? "step" : undefined}
                    title={s.locked ?? undefined}
                    onClick={() => !active && onTab(s.id)}
                  >
                    <span className="sb__num" aria-hidden="true">
                      {s.done && !active ? <CheckIcon /> : i + 1}
                    </span>
                    <span className="sb__label">{s.label}</span>
                    <span className={"sb__badge" + (s.badgeTone ? ` sb__badge--${s.badgeTone}` : "")}>
                      {s.badge}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="sb__foot">
          <button type="button" className="sb__util" onClick={onHome}>
            <HomeIcon /><span>Home</span>
          </button>
          <button type="button" className="sb__util" onClick={onGuide}>
            <GuideIcon /><span>Testing guide</span>
          </button>
          <button type="button" className={"sb__util" + (needsBackup ? " sb__util--nudge" : "")} onClick={onOpenData}>
            <ShareIcon />
            <span>Backup &amp; export</span>
            {needsBackup && <span className="sb__dot" aria-label="Backup recommended" />}
          </button>
          <button type="button" className="sb__util sb__util--danger" onClick={() => setConfirmDelete(true)}>
            <TrashIcon /><span>Delete test</span>
          </button>
        </div>
      </aside>

      {/* Compact top navigation shown only on phones & narrow split-windows */}
      <header className="mbar" aria-label="Study navigation">
        <div className="mbar__row">
          <button type="button" className="mbar__home" onClick={onHome} aria-label="Back to Home">
            <AppIcon />
            <span className="mbar__title">{title}</span>
          </button>
          <div className="mbar__utils">
            <button type="button" className="iconbtn" onClick={onGuide} aria-label="Testing guide" title="Testing guide"><GuideIcon /></button>
            <button type="button" className="iconbtn" onClick={onOpenData} aria-label="Backup & export" title="Backup & export"><ShareIcon /></button>
          </div>
        </div>
        <ol className="mbar__steps">
          {steps.map((s, i) => {
            const active = s.id === tab;
            const state = active ? "is-active" : s.locked ? "is-locked" : s.done ? "is-done" : "is-todo";
            return (
              <li key={s.id} className={"mbar__item " + state}>
                <button
                  type="button"
                  className="mbar__btn"
                  disabled={!!s.locked}
                  aria-current={active ? "step" : undefined}
                  onClick={() => !active && onTab(s.id)}
                >
                  <span className="mbar__n" aria-hidden="true">{s.done && !active ? <CheckIcon /> : i + 1}</span>
                  <span>{s.short}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      <div className="studio__main">
        <header className="studio__head">
          <div className={"studio__head-in" + (tab === "sort" ? " studio__head-in--wide" : "")}>
            <div className="studio__hgroup">
              <p className="studio__step">Step {at + 1} of {steps.length}</p>
              <h1>{current.label}</h1>
              <p className="studio__sub">{current.subtitle}</p>
            </div>
            <div className="studio__acts">
              {current.actions}
            </div>
          </div>
        </header>

        <div className={"studio__body" + (tab === "sort" ? " studio__body--wide" : "")} key={tab}>
          {liveLabel && tab !== "sessions" && (
            <div className="live-banner live-banner--top" role="status">
              <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
              <span>Session with <b>{liveLabel}</b> is still running.</span>
              <button type="button" className="btn btn--primary btn--small" onClick={onResume}>Resume session</button>
            </div>
          )}
          {panels[tab]}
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
  return <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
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
