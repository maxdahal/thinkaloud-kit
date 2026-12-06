import { useState } from "react";
import type { Study, Task } from "../types";
import { uid } from "../store";
import type { Update, View } from "../App";
import { canRun, readiness, TEMPLATES } from "../logic";
import { I } from "../icons";

interface Props {
  study: Study;
  update: Update;
  onBackup: () => void;
  onMerge: () => void;
  go: (v: View) => void;
}

export function ScriptView({ study, update, onBackup, onMerge, go }: Props) {
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const setTask = (id: string, patch: Partial<Task>) => update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const move = (i: number, d: number) =>
    update((s) => {
      const tasks = [...s.tasks];
      const j = i + d;
      if (j < 0 || j >= tasks.length) return s;
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
      return { ...s, tasks };
    });
  const removeTask = (id: string) => {
    const used = study.observations.some((o) => o.taskId === id);
    if (used) return; // the button is disabled; notes would lose their task
    update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id), groups: s.groups.filter((g) => g.taskId !== id) }));
  };
  const addTask = (t?: Omit<Task, "id">) => {
    const id = uid();
    update((s) => ({ ...s, tasks: [...s.tasks, { id, title: t?.title ?? `Task ${s.tasks.length + 1}`, prompt: t?.prompt ?? "", success: t?.success ?? "" }] }));
    setJustAdded(id);
    requestAnimationFrame(() => document.getElementById("task-" + id)?.focus());
  };

  const checks = readiness(study);
  const done = checks.filter((c) => c.done).length;

  return (
    <div className="plate-page script">
      <header className="page-head">
        <h1 className="display">Test plan</h1>
        <p className="lede">Everything you'll need in the room: what you want to learn, the tasks, and the scenario you'll read to each participant.</p>
      </header>

      <div className="plan">
        <div className="plan-main">
          <section className="card form" aria-labelledby="about-h">
            <div className="card-head">
              <span className="card-icon" aria-hidden="true"><I n="target" size={20} /></span>
              <div>
                <h2 id="about-h" className="h-md">About this study</h2>
                <p className="muted small">Shown at the top of your research brief.</p>
              </div>
            </div>
            <label className="field-label" htmlFor="st">Study name</label>
            <input id="st" className="input" value={study.title} onChange={(e) => update((s) => ({ ...s, title: e.target.value }))} onFocus={(e) => study.title === "Untitled study" && e.target.select()} />
            <label className="field-label" htmlFor="sg">What do you want to learn?</label>
            <textarea id="sg" className="input" rows={2} placeholder="e.g. Can new customers find and book a delivery slot on their own?" value={study.goal} onChange={(e) => update((s) => ({ ...s, goal: e.target.value }))} />
            <label className="field-label" htmlFor="sq">Research questions <span className="opt">optional, one per line</span></label>
            <textarea id="sq" className="input" rows={3} placeholder={"Where do people get stuck in checkout?\nDo they trust the delivery estimate?"} value={study.questions ?? ""} onChange={(e) => update((s) => ({ ...s, questions: e.target.value }))} />
            <label className="field-label" htmlFor="so">Your name <span className="opt">optional</span></label>
            <input id="so" className="input" placeholder="Shown on your notes when a teammate merges them" value={study.observer} onChange={(e) => update((s) => ({ ...s, observer: e.target.value }))} />
          </section>

          <section aria-labelledby="tasks-h">
            <div className="section-head">
              <h2 id="tasks-h" className="h-md">Tasks <span className="count">{study.tasks.length}</span></h2>
              <span className="muted small">In the order you'll run them</span>
            </div>
            {study.tasks.length === 0 ? (
              <div className="empty-card">
                <I n="doc" size={28} />
                <h3>No tasks yet</h3>
                <p className="muted">A task is one thing you ask the participant to try, like "find a store's opening hours". Start from a template or write your own.</p>
                <button type="button" className="btn primary" onClick={() => addTask()}><I n="plus" size={18} />Write a task</button>
              </div>
            ) : (
              <ol className="tasks">
                {study.tasks.map((t, i) => {
                  const used = study.observations.some((o) => o.taskId === t.id);
                  return (
                    <li key={t.id} className={"task-edit" + (justAdded === t.id ? " fresh" : "")}>
                      <span className="num" aria-hidden="true">{i + 1}</span>
                      <div className="task-fields">
                        <label className="field-label sm" htmlFor={"task-" + t.id}>Task name</label>
                        <input id={"task-" + t.id} className="input" value={t.title} onChange={(e) => setTask(t.id, { title: e.target.value })} />
                        <label className="field-label sm" htmlFor={"sc-" + t.id}>Scenario <span className="opt">read aloud to the participant</span></label>
                        <textarea id={"sc-" + t.id} className="input" rows={2} placeholder="Set the scene and give them a reason to act, without naming buttons or pages." value={t.prompt} onChange={(e) => setTask(t.id, { prompt: e.target.value })} />
                        <label className="field-label sm" htmlFor={"ok-" + t.id}>Success looks like <span className="opt">only you see this</span></label>
                        <input id={"ok-" + t.id} className="input" placeholder="e.g. Reaches the confirmation page without help" value={t.success ?? ""} onChange={(e) => setTask(t.id, { success: e.target.value })} />
                      </div>
                      <div className="task-tools">
                        <button type="button" className="icon-btn" aria-label={`Move task ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><I n="up" size={18} /></button>
                        <button type="button" className="icon-btn" aria-label={`Move task ${i + 1} down`} disabled={i === study.tasks.length - 1} onClick={() => move(i, 1)}><I n="down" size={18} /></button>
                        <button type="button" className="icon-btn" aria-label={`Delete task ${i + 1}`} disabled={used} title={used ? "This task has notes, so it can't be deleted" : "Delete task"} onClick={() => removeTask(t.id)}><I n="trash" size={18} /></button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {study.tasks.length > 0 && <button type="button" className="btn add-task" onClick={() => addTask()}><I n="plus" size={18} />Add a task</button>}
          </section>

          <section className="explain" aria-labelledby="team-h">
            <h2 id="team-h" className="h-md">Taking notes with teammates</h2>
            <ol>
              <li>Download a backup and send it to each teammate, so everyone starts from the same tasks.</li>
              <li>Each person restores it and takes notes in their own browser during the session.</li>
              <li>Afterwards, each teammate downloads a backup and sends you the file.</li>
              <li>You choose <b>Merge a teammate's notes</b>. Their notes arrive ungrouped in Findings, ready to sort.</li>
            </ol>
            <div className="row">
              <button type="button" className="btn" onClick={onBackup}><I n="download" size={18} />Download backup</button>
              <button type="button" className="btn" onClick={onMerge}><I n="merge" size={18} />Merge a teammate's notes</button>
            </div>
          </section>
        </div>

        <aside className="plan-side">
          <section className="card ready" aria-labelledby="ready-h">
            <h2 id="ready-h" className="h-md">Ready to run?</h2>
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={done} aria-label="Plan checklist">
              <span style={{ width: `${(done / checks.length) * 100}%` }} />
            </div>
            <ul className="checks">
              {checks.map((c) => (
                <li key={c.id} className={c.done ? "done" : ""}>
                  <span className="tick" aria-hidden="true">{c.done && <I n="check" size={14} />}</span>
                  <span>{c.label}{c.required && !c.done && <span className="req"> · needed</span>}</span>
                  <span className="sr-only">{c.done ? "done" : "not done"}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="btn primary" disabled={!canRun(study)} onClick={() => go("live")}>Go to Run session<I n="right" size={18} /></button>
          </section>

          <section className="card templates" aria-labelledby="tpl-h">
            <h2 id="tpl-h" className="h-md">Start from a template</h2>
            <p className="muted small">Adds a task with a sample scenario and success line. Replace the words in brackets.</p>
            <ul>
              {TEMPLATES.map((t) => (
                <li key={t.kind}>
                  <button type="button" className="tpl" onClick={() => addTask(t)}>
                    <span><b>{t.kind}</b><span className="muted small">{t.prompt}</span></span>
                    <I n="plus" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
