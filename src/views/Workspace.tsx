import { useState } from "react";
import type { Study } from "../types";
import { everyonePassed, isSorted, plural } from "../shared";

export type Tab = "create" | "sessions" | "review";

/* The test page: a sidebar with the test, its three numbered steps and the main action;
   the chosen step on the right. Like macOS Settings. */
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
    { id: "review", n: 3, label: "Review", status: !done ? "After a session" : left ? `${left} to sort` : "Summary ready", ok: done > 0 && !left, off: !done },
  ];
  const title = study.title && study.title !== "Untitled study" ? study.title : "New test";
  const current = steps.find((s) => s.id === tab)!;
  return (
    <div className="ws">
      <aside className="side" aria-label="Your test">
        <p className="side__k">Your test</p>
        <p className="side__title">{title}</p>
        <nav className="side__steps" aria-label="Steps">
          {steps.map((s) => (
            <button key={s.id} type="button" className={"sstep" + (tab === s.id ? " on" : "") + (s.ok ? " ok" : "")}
              aria-current={tab === s.id ? "step" : undefined} disabled={s.off} onClick={() => onTab(s.id)}>
              <span className="sstep__n" aria-hidden="true">{s.ok && tab !== s.id ? "✓" : s.n}</span>
              <span className="sstep__b"><b><span className="sr">Step {s.n}: </span>{s.label}</b><span>{s.status}</span></span>
            </button>
          ))}
        </nav>
        <div className="side__act">
          {liveLabel
            ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Resume {liveLabel}</button>
            : <button type="button" className="btn btn--primary" onClick={onStart} disabled={!named} title={named ? undefined : "Add a task first"}>Start session {next}</button>}
        </div>
        <div className="side__foot">
          {confirm ? (
            <div className="side__confirm" role="alert">
              <p>Delete this test and all its notes?</p>
              <button type="button" className="btn btn--small btn--danger" onClick={() => { setConfirm(false); onDelete(); }}>Delete test</button>
              <button type="button" className="link link--quiet" onClick={onBackup}>Back up first</button>
              <button type="button" className="link link--quiet" onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          ) : <button type="button" className="link link--danger" onClick={() => setConfirm(true)}>Delete test</button>}
        </div>
      </aside>
      <section className="ws-main" aria-labelledby="ws-h">
        <p className="step">Step {current.n} of 3</p>
        <h1 id="ws-h">{current.label}</h1>
        <div className="ws-body">{children}</div>
      </section>
    </div>
  );
}
