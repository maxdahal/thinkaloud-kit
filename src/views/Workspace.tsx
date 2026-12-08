import { useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";

export type Tab = "create" | "sessions" | "review";

/* Everything about the one test: a header with the main actions, then the three steps as numbered tabs. */
export function Workspace({ study, tab, onTab, liveLabel, next, onStart, onResume, onBackup, onDelete, children }: {
  study: Study; tab: Tab; onTab: (t: Tab) => void; liveLabel: string | null; next: string;
  onStart: () => void; onResume: () => void; onBackup: () => void; onDelete: () => void; children: React.ReactNode;
}) {
  const [confirm, setConfirm] = useState(false);
  const named = study.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length;
  const done = study.sessions.filter((x) => x.done).length;
  const left = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const steps: { id: Tab; n: number; label: string; status: string; ok: boolean; off: boolean }[] = [
    { id: "create", n: 1, label: "Tasks", status: named ? plural(named, "task") : "Add tasks", ok: named > 0, off: false },
    { id: "sessions", n: 2, label: "Sessions", status: liveLabel ? `${liveLabel} in progress` : done ? `${done} done` : "None yet", ok: done > 0, off: !named },
    { id: "review", n: 3, label: "Review", status: !done ? "After a session" : left ? `${left} to sort` : "All sorted", ok: done > 0 && !left, off: !done },
  ];
  return (
    <>
      <header className="ws-h">
        <div className="ws-h__t">
          <p className="hero__k">Your test</p>
          <h1>{study.title && study.title !== "Untitled study" ? study.title : "New test"}</h1>
          {study.goal && <p className="ws-h__goal">{study.goal}</p>}
        </div>
        <div className="ws-h__acts">
          {liveLabel
            ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Resume {liveLabel}</button>
            : <button type="button" className="btn btn--primary" onClick={onStart} disabled={!named} title={named ? undefined : "Add a task first"}>Start session {next}</button>}
          <button type="button" className="btn btn--plain btn--plain-danger" onClick={() => setConfirm(true)}>Delete</button>
        </div>
      </header>
      {confirm && (
        <div className="confirm confirm--danger ws-confirm" role="alert">
          <p>Delete "{study.title}" with its {plural(study.tasks.length, "task")}, {plural(study.sessions.length, "session")} and {plural(study.observations.length, "note")}? Download a backup first if you might need it.</p>
          <div className="actions actions--tight">
            <button type="button" className="btn btn--small btn--danger" onClick={() => { setConfirm(false); onDelete(); }}>Delete test</button>
            <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
            <button type="button" className="link" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <nav className="steps-tabs" aria-label="Steps">
        {steps.map((s, i) => (
          <button key={s.id} type="button" className={"stab" + (tab === s.id ? " on" : "") + (s.ok ? " ok" : "")} aria-current={tab === s.id ? "step" : undefined}
            disabled={s.off} onClick={() => onTab(s.id)}>
            <span className="stab__n" aria-hidden="true">{s.ok && tab !== s.id ? "✓" : s.n}</span>
            <span className="stab__b"><b><span className="sr">Step {s.n}: </span>{s.label}</b><span>{s.status}</span></span>
            {i < steps.length - 1 && <span className="stab__arrow" aria-hidden="true" />}
          </button>
        ))}
      </nav>
      <div className="ws-body">{children}</div>
    </>
  );
}
