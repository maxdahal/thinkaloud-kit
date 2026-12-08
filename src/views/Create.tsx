import { useEffect, useRef } from "react";
import type { Study, Task } from "../types";
import { uid } from "../store";
import { plural, type Update } from "../shared";

/* Step 1: the test and its tasks, edited in place. */
export function Create({ study, update, onContinue, onBack }: { study: Study; update: Update; onContinue: () => void; onBack: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const focusNew = useRef(false);
  const tasks = study.tasks;
  // after "Add a task", put the cursor in the new task's name once it's on screen
  useEffect(() => {
    if (!focusNew.current) return;
    focusNew.current = false;
    const cards = list.current?.querySelectorAll<HTMLElement>(".tcard");
    cards?.[cards.length - 1]?.querySelector("input")?.focus();
  }, [tasks.length]);
  const setTask = (id: string, patch: Partial<Task>) => update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const add = () => {
    focusNew.current = true;
    update((s) => ({ ...s, tasks: [...s.tasks, { id: uid(), title: "", prompt: "", success: "" }] }));
  };
  const remove = (id: string) => update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  const used = study.sessions.length > 0;
  const go = () => {
    // drop empty tasks, name the unnamed ones
    update((s) => ({
      ...s,
      title: s.title.trim() && s.title !== "Untitled study" ? s.title : "Untitled test",
      tasks: s.tasks.filter((t) => t.title.trim() || t.prompt.trim()).map((t, i) => ({ ...t, title: t.title.trim() || `Task ${i + 1}` })),
    }));
    if (!tasks.some((t) => t.title.trim() || t.prompt.trim())) { if (!tasks.length) add(); else list.current?.querySelector<HTMLInputElement>("input")?.focus(); return; }
    onContinue();
  };
  return (
    <>
      <p className="step">Step 1 of 2</p>
      <h1>{used ? "Edit your test" : "Create your test"}</h1>
      <div className="field">
        <label htmlFor="name">Test name</label>
        <input className="input" id="name" value={study.title === "Untitled study" ? "" : study.title} placeholder="e.g. Checkout test" onChange={(e) => update((s) => ({ ...s, title: e.target.value }))} />
      </div>
      <div className="field">
        <label htmlFor="goal">What do you want to learn?</label>
        <textarea className="input" id="goal" rows={2} value={study.goal} placeholder="One sentence is enough" onChange={(e) => update((s) => ({ ...s, goal: e.target.value }))} />
      </div>
      <div className="tasks-h"><h2>Tasks</h2><span className="muted small">{plural(tasks.length, "task")}</span></div>
      <p className="muted">Participants try these one at a time, in this order.{used && " Sessions you've run keep their notes when you edit a task."}</p>
      <div ref={list}>
        {tasks.map((t, i) => (
          <div className="tcard" key={t.id}>
            <div className="tcard__top">
              <span className="tcard__n">Task {i + 1}</span>
              <input className="input input--title" aria-label={`Task ${i + 1} name`} value={t.title} placeholder="Short name, e.g. Find a bus" onChange={(e) => setTask(t.id, { title: e.target.value })} />
              <button type="button" className="remove" onClick={() => remove(t.id)} aria-label={`Remove task ${i + 1}`}>Remove</button>
            </div>
            <div className="field">
              <label htmlFor={"say" + t.id}>What you'll read aloud</label>
              <textarea className="input" id={"say" + t.id} rows={2} value={t.prompt} placeholder="Describe the situation, not the steps" onChange={(e) => setTask(t.id, { prompt: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor={"ok" + t.id}>Success looks like <span className="muted normal">(only you see this)</span></label>
              <input className="input" id={"ok" + t.id} value={t.success ?? ""} placeholder="Optional" onChange={(e) => setTask(t.id, { success: e.target.value })} />
            </div>
          </div>
        ))}
        <button type="button" className="btn add" onClick={add}>+ Add a task</button>
      </div>
      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={go}>Continue</button>
        <button type="button" className="link" onClick={onBack}>Back</button>
      </div>
    </>
  );
}
