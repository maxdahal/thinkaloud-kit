import { useEffect, useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";

export type Tab = "create" | "sessions" | "review";

/* The test page: the three steps as a numbered accordion. One step is open at a time,
   finished steps fold to a single line, and every open step ends with what to do next. */
export function Workspace({ study, tab, onTab, liveLabel, next, onStart, onResume, onBackup, onDelete, panels }: {
  study: Study; tab: Tab; onTab: (t: Tab) => void; liveLabel: string | null; next: string;
  onStart: () => void; onResume: () => void; onBackup: () => void; onDelete: () => void; panels: Record<Tab, React.ReactNode>;
}) {
  const [confirm, setConfirm] = useState(false);
  const [folded, setFolded] = useState(false);
  useEffect(() => setFolded(false), [tab]);
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";

  const steps: { id: Tab; label: string; status: string; ok: boolean; locked: string | null; foot: React.ReactNode }[] = [
    {
      id: "create", label: "Write your tasks", status: named ? plural(named, "task") : "Not started", ok: named > 0, locked: null,
      foot: (
        <>
          <span>{named ? "Tasks look right? Next, run a session with your first participant." : "Add at least one task to continue."}</span>
          <button type="button" className="btn btn--primary" disabled={!named} onClick={() => onTab("sessions")}>Next: Run sessions <Arrow /></button>
        </>
      ),
    },
    {
      id: "sessions", label: "Run sessions", status: liveLabel ? `${liveLabel} in progress` : done ? `${plural(done, "session")} done` : "Not started", ok: done > 0,
      locked: named ? null : "Write your tasks first",
      foot: (
        <>
          <span>{done === 0 ? "Run your first session. Five people make a good first round." : done < 5 ? `${done} of 5 done for a first round. Run another, or review what you have.` : "You have a full first round. Time to review."}</span>
          <span className="acc__btns">
            {liveLabel
              ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Resume {liveLabel}</button>
              : <button type="button" className={"btn" + (done >= 5 ? "" : " btn--primary")} onClick={onStart}>Start session {next}</button>}
            {done > 0 && <button type="button" className={"btn" + (done >= 5 && !liveLabel ? " btn--primary" : "")} onClick={() => onTab("review")}>Next: Review <Arrow /></button>}
          </span>
        </>
      ),
    },
    {
      id: "review", label: "Review results", status: !done ? "After your first session" : left ? `${plural(left, "note")} to sort` : "Ready to share", ok: done > 0 && !left,
      locked: done ? null : "Run a session first",
      foot: null,
    },
  ];

  return (
    <>
      <header className="ws-h">
        <p className="hero__k">Your test</p>
        <h1>{title}</h1>
        {study.goal && <p className="ws-h__goal">{study.goal}</p>}
      </header>

      {liveLabel && (
        <div className="live-banner" role="status">
          <span className="rec-dot rec-dot--pulse" aria-hidden="true" />
          <span>Session with <b>{liveLabel}</b> is still running.</span>
          <button type="button" className="btn btn--primary btn--small" onClick={onResume}>Resume session</button>
        </div>
      )}

      <ol className="acc">
        {steps.map((s, i) => {
          const open = tab === s.id && !folded;
          return (
            <li key={s.id} className={"acc__i" + (open ? " is-open" : "") + (s.ok ? " ok" : "") + (s.locked ? " locked" : "")}>
              <button type="button" className="acc__h" aria-expanded={open} disabled={!!s.locked}
                onClick={() => (tab === s.id ? setFolded(!folded) : onTab(s.id))}>
                <span className="acc__n" aria-hidden="true">{s.ok && !open ? "✓" : i + 1}</span>
                <span className="acc__t">
                  <span className="acc__k">Step {i + 1} of 3</span>
                  <b>{s.label}</b>
                </span>
                <span className="acc__s">{s.locked ?? s.status}</span>
                {!s.locked && <span className="acc__chev" aria-hidden="true" />}
              </button>
              {open && (
                <div className="acc__body">
                  {panels[s.id]}
                  {s.foot && <div className="acc__next">{s.foot}</div>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="ws-foot">
        {confirm ? (
          <div className="confirm confirm--danger" role="alert">
            <p>Delete "{title}" and all its sessions and notes? Download a backup first if you might need it.</p>
            <div className="actions actions--tight">
              <button type="button" className="btn btn--small btn--danger" onClick={() => { setConfirm(false); onDelete(); }}>Delete test</button>
              <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
              <button type="button" className="link" onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </div>
        ) : <button type="button" className="link link--danger" onClick={() => setConfirm(true)}>Delete this test</button>}
      </div>
    </>
  );
}

function Arrow() {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
}
