import { useEffect, useRef, useState } from "react";
import type { Study, Task } from "../types";
import { uid } from "../store";
import { TEMPLATES } from "../logic";
import { plural, type Say, type Update } from "../shared";

/* Step 1: the test and its tasks, edited in place. */
export function Create({ study, update, say, onContinue, onBack }: { study: Study; update: Update; say: Say; onContinue: () => void; onBack: () => void }) {
  const [menu, setMenu] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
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
  const addFrom = (kind: string) => {
    const t = TEMPLATES.find((x) => x.kind === kind);
    if (!t) return;
    focusNew.current = true;
    setMenu(false);
    // fill an empty last card instead of adding another
    update((s) => {
      const last = s.tasks[s.tasks.length - 1];
      const fresh = { id: uid(), title: t.title, prompt: t.prompt, success: t.success };
      return last && !last.title.trim() && !last.prompt.trim() ? { ...s, tasks: [...s.tasks.slice(0, -1), { ...fresh, id: last.id }] } : { ...s, tasks: [...s.tasks, fresh] };
    });
  };
  const deleteAll = () => {
    const before = study.tasks;
    update((s) => ({ ...s, tasks: [{ id: uid(), title: "", prompt: "", success: "" }] }));
    setConfirmAll(false);
    say(`Deleted ${plural(before.length, "task")}.`, { label: "Undo", run: () => update((s) => ({ ...s, tasks: before })) });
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
      <div className="tasks-h">
        <h2>Tasks <span className="muted small normal">{plural(tasks.length, "task")}</span></h2>
        {tasks.some((t) => t.title.trim() || t.prompt.trim()) && !confirmAll && <button type="button" className="link link--danger" onClick={() => setConfirmAll(true)}>Delete all tasks</button>}
      </div>
      {confirmAll && (
        <div className="confirm confirm--danger" role="alert">
          <p>Delete all {plural(tasks.length, "task")}?{used ? " Notes from sessions you've run stay saved, but they won't show under a task." : ""}</p>
          <div className="actions actions--tight">
            <button type="button" className="btn btn--small btn--danger" onClick={deleteAll}>Delete all</button>
            <button type="button" className="link" onClick={() => setConfirmAll(false)}>Cancel</button>
          </div>
        </div>
      )}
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
        <div className="addrow">
          <button type="button" className="btn add" onClick={add}>+ Add a task</button>
          <div className="menuwrap">
            <button type="button" className="btn add add--tpl" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu(!menu)}>Add from a template</button>
            {menu && (
              <div className="menu" role="menu" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
                {TEMPLATES.map((t) => (
                  <button key={t.kind} type="button" role="menuitem" className="menu__i" onClick={() => addFrom(t.kind)}>
                    <b>{t.title}</b><span>{t.prompt}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={go}>Continue</button>
        <button type="button" className="link" onClick={onBack}>Back</button>
      </div>
    </>
  );
}
