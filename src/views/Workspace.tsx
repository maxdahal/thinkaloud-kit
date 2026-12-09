import { useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";

export type Tab = "create" | "sessions" | "review";

/* The test page: Material's vertical stepper. One step is open at a time; finished
   steps show a check and a one-line summary and can be reopened; every open step ends
   with Continue (and Back after the first). */
export function Workspace({ study, tab, onTab, liveLabel, next, onStart, onResume, onBackup, onDelete, panels }: {
  study: Study; tab: Tab; onTab: (t: Tab) => void; liveLabel: string | null; next: string;
  onStart: () => void; onResume: () => void; onBackup: () => void; onDelete: () => void; panels: Record<Tab, React.ReactNode>;
}) {
  const [confirm, setConfirm] = useState(false);
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";

  type Step = { id: Tab; label: string; summary: string; done: boolean; locked: string | null; hint: string | null; actions: React.ReactNode };
  const steps: Step[] = [
    {
      id: "create", label: "Write your tasks", summary: named ? plural(named, "task") : "Not started", done: named > 0, locked: null,
      hint: named ? "Tasks look right? Continue to run a session with your first participant." : "Add at least one task to continue.",
      actions: <button type="button" className="btn btn--primary" disabled={!named} onClick={() => onTab("sessions")}>Continue</button>,
    },
    {
      id: "sessions", label: "Run sessions", summary: liveLabel ? `${liveLabel} in progress` : done ? `${plural(done, "session")} done` : "Not started", done: done > 0,
      locked: named ? null : "Write your tasks first",
      hint: done === 0 ? "Run your first session. Five people make a good first round." : done < 5 ? `${done} of 5 done for a first round. Run another, or continue to review what you have.` : "You have a full first round. Continue to review.",
      actions: (
        <>
          {liveLabel
            ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Resume {liveLabel}</button>
            : <button type="button" className={"btn" + (done >= 5 ? "" : " btn--primary")} onClick={onStart}>Start session {next}</button>}
          {done > 0 && <button type="button" className={"btn" + (done >= 5 && !liveLabel ? " btn--primary" : "")} onClick={() => onTab("review")}>Continue</button>}
        </>
      ),
    },
    {
      id: "review", label: "Review results", summary: !done ? "After your first session" : left ? `${plural(left, "note")} to sort` : "Ready to share", done: done > 0 && !left,
      locked: done ? null : "Run a session first",
      hint: null, actions: null,
    },
  ];
  const at = steps.findIndex((s) => s.id === tab);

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

      {/* Material vertical stepper: numbered indicators joined by a line, the active
          step's content beside the line, Continue / Back at the end of each step. */}
      <ol className="stepper" aria-label="Steps">
        {steps.map((s, i) => {
          const active = i === at;
          const state = active ? "is-active" : s.locked ? "is-locked" : s.done ? "is-done" : "is-todo";
          return (
            <li key={s.id} className={"stp " + state}>
              <button type="button" className="stp__h" disabled={!!s.locked || active} aria-current={active ? "step" : undefined}
                onClick={() => onTab(s.id)}>
                <span className="stp__n" aria-hidden="true">{s.done && !active ? <Check /> : i + 1}</span>
                <span className="stp__t">
                  <b>{s.label}</b>
                  <span className="stp__s"><span className="sr">Step {i + 1} of 3. </span>{s.locked ?? s.summary}</span>
                </span>
              </button>
              {active && (
                <div className="stp__body">
                  {panels[s.id]}
                  {s.actions && (
                    <div className="stp__act">
                      {s.hint && <p className="stp__hint">{s.hint}</p>}
                      <div className="stp__btns">
                        {s.actions}
                        {i > 0 && <button type="button" className="btn btn--text" onClick={() => onTab(steps[i - 1].id)}>Back</button>}
                      </div>
                    </div>
                  )}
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

function Check() {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
}
