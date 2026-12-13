import { useEffect, useRef, useState } from "react";
import { TrashButton } from "../ui";
import type { Study, Task } from "../types";
import { uid } from "../store";
import { TEMPLATES, moveTask, pruneTaskReferences } from "../logic";
import { plural, type Say, type Update } from "../shared";

/* Step 1: the test and its tasks, edited in place. */
export function Create({ study, update, say, focusTaskToken = 0 }: { study: Study; update: Update; say: Say; focusTaskToken?: number }) {
  const [menu, setMenu] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmTaskId, setConfirmTaskId] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const menuWrap = useRef<HTMLDivElement>(null);
  const tplBtnRef = useRef<HTMLButtonElement>(null);
  const focusNew = useRef(false);
  const tasks = study.tasks;

  const closeMenu = (restoreFocus = false) => {
    setMenu(false);
    if (restoreFocus) tplBtnRef.current?.focus();
  };

  useEffect(() => {
    if (!menu) return;
    menuWrap.current?.querySelector<HTMLButtonElement>(".menu__i")?.focus();
    const onDown = (e: MouseEvent) => {
      if (menuWrap.current && !menuWrap.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    if (!items.length) return;
    e.preventDefault();
    const cur = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIdx = 0;
    if (e.key === "ArrowDown") nextIdx = cur >= 0 ? (cur + 1) % items.length : 0;
    else if (e.key === "ArrowUp") nextIdx = cur >= 0 ? (cur - 1 + items.length) % items.length : items.length - 1;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = items.length - 1;
    items[nextIdx]?.focus();
  };
  // after creating a test from NewTestDialog, put the cursor straight into Task 1's title
  useEffect(() => {
    if (!focusTaskToken) return;
    list.current?.querySelector<HTMLInputElement>(".tcard input")?.focus();
  }, [focusTaskToken]);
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
    const before = study;
    const removed = new Set(study.tasks.map((t) => t.id));
    update((s) => {
      const cleaned = pruneTaskReferences(s, removed);
      return { ...cleaned, tasks: [{ id: uid(), title: "", prompt: "", success: "" }] };
    });
    setConfirmAll(false);
    say(`Deleted ${plural(before.tasks.length, "task")}.`, { label: "Undo", run: () => update(() => before) });
  };
  const taskHasLinkedData = (id: string) =>
    study.observations.some((o) => o.taskId === id) ||
    study.groups.some((g) => g.taskId === id) ||
    study.sessions.some((ss) => ss.outcomes[id] !== undefined || ss.seq?.[id] !== undefined);

  const commitRemove = (id: string) => {
    const hasLinked = taskHasLinkedData(id);
    const before = study;
    const removedTask = study.tasks.find((t) => t.id === id);
    update((s) => pruneTaskReferences(s, new Set([id])));
    setConfirmTaskId(null);
    if (hasLinked) {
      const label = removedTask?.title.trim() ? `"${removedTask.title.trim()}"` : "task";
      say(`Removed ${label} and its linked session notes.`, { label: "Undo", run: () => update(() => before) });
    }
  };

  const remove = (id: string) => {
    if (taskHasLinkedData(id)) {
      setConfirmTaskId(id);
      return;
    }
    commitRemove(id);
  };
  const reorder = (id: string, dir: -1 | 1) => update((s) => ({ ...s, tasks: moveTask(s.tasks, id, dir) }));
  const used = study.sessions.length > 0;
  return (
    <div className="uk-plan">
      <section className="script-meta uk-card uk-plan__about" aria-labelledby="about-h">
        <h2 id="about-h" className="uk-plan__h">About this test</h2>
        <div className="script-meta__grid">
          <div className="field">
            <label htmlFor="name">Test name</label>
            <input className="input input--title" id="name" value={study.title === "Untitled study" ? "" : study.title} placeholder="e.g. Checkout flow v2" onChange={(e) => update((s) => ({ ...s, title: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="goal">Goal <span className="muted normal">(optional)</span></label>
            <input className="input" id="goal" value={study.goal} placeholder="What do you want to learn?" onChange={(e) => update((s) => ({ ...s, goal: e.target.value }))} />
          </div>
        </div>
        <details className="form-extra" open={!!(study.questions?.trim() || study.observer?.trim())}>
          <summary>Research questions &amp; observer name</summary>
          <div className="field">
            <label htmlFor="questions">Research questions <span className="muted normal">(one per line)</span></label>
            <textarea className="input" id="questions" rows={3} value={study.questions ?? ""} placeholder="e.g. Can shoppers find shipping costs before checkout?" onChange={(e) => update((s) => ({ ...s, questions: e.target.value }))} />
          </div>
          <div className="field field--short">
            <label htmlFor="observer">Observer name</label>
            <input className="input" id="observer" value={study.observer ?? ""} placeholder="Optional" onChange={(e) => update((s) => ({ ...s, observer: e.target.value }))} />
          </div>
        </details>
      </section>
      <section className="uk-plan__tasks" aria-label="Tasks">
      <div className="tasks-h">
        <h2>Tasks <span className="muted small normal">{plural(tasks.length, "task")}</span></h2>
        {tasks.some((t) => t.title.trim() || t.prompt.trim()) && !confirmAll && <button type="button" className="link link--danger" onClick={() => setConfirmAll(true)}>Delete all tasks</button>}
      </div>
      {confirmAll && (
        <div className="confirm confirm--danger" role="alert">
          <p>Delete all {plural(tasks.length, "task")}?{used ? " Linked session notes, outcomes, and findings for those tasks will also be removed (you can Undo right after)." : ""}</p>
          <div className="actions actions--tight">
            <button type="button" className="btn btn--small btn--danger" onClick={deleteAll}>Delete all</button>
            <button type="button" className="link" onClick={() => setConfirmAll(false)}>Cancel</button>
          </div>
        </div>
      )}
      <div ref={list}>
        {tasks.map((t, i) => (
          <div className="tcard" key={t.id}>
            <div className="tcard__top">
              <span className="tcard__n" aria-hidden="true">{i + 1}</span>
              <input className="input input--title" aria-label={`Task ${i + 1} name`} value={t.title} placeholder="Short name, e.g. Find a bus" onChange={(e) => setTask(t.id, { title: e.target.value })} />
              <div className="tcard__ctrls">
                {tasks.length > 1 && (
                  <div className="tcard__move" role="group" aria-label={`Reorder task ${i + 1}`}>
                    <button
                      type="button"
                      className="tcard__mvbtn"
                      disabled={i === 0}
                      aria-label={`Move task ${i + 1} up`}
                      title="Move up"
                      onClick={() => reorder(t.id, -1)}
                    ><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10l4-4 4 4" /></svg></button>
                    <button
                      type="button"
                      className="tcard__mvbtn"
                      disabled={i === tasks.length - 1}
                      aria-label={`Move task ${i + 1} down`}
                      title="Move down"
                      onClick={() => reorder(t.id, 1)}
                    ><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg></button>
                  </div>
                )}
                <TrashButton label={`Delete task ${i + 1}`} onClick={() => remove(t.id)} />
              </div>
            </div>
            {confirmTaskId === t.id && (
              <div className="confirm confirm--danger" role="alert">
                <p>Remove "{t.title.trim() || `Task ${i + 1}`}"? Linked session notes, outcomes, ease ratings, and findings for this task will also be removed.</p>
                <div className="actions actions--tight">
                  <button type="button" className="btn btn--small btn--danger" onClick={() => commitRemove(t.id)}>Delete task</button>
                  <button type="button" className="link" onClick={() => setConfirmTaskId(null)}>Cancel</button>
                </div>
              </div>
            )}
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
          <div className="menuwrap" ref={menuWrap}>
            <button ref={tplBtnRef} type="button" className="btn add add--tpl" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu(!menu)}>Add from a template</button>
            {menu && (
              <div className="menu" role="menu" onKeyDown={onMenuKeyDown}>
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
      </section>
    </div>
  );
}
