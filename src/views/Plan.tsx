import { useEffect, useState } from "react";
import type { Study, Task } from "../types";
import type { Update } from "../App";
import { uid } from "../store";
import { canRun, STUDY_TEMPLATES, TEMPLATES } from "../logic";
import { I } from "../icons";
import { AssistChip, Button, IconButton, TextField } from "../ui";
import { Flow, type RailStep } from "./Flow";

/* Planning, one screen at a time: name and goal → one screen per task → review.
   "Another task" adds a screen; Review shows what's missing before the plan is ready. */

const ORD = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function PlanFlow({ study, update, onClose, onReady }: { study: Study; update: Update; onClose: () => void; onReady: () => void }) {
  // open on the first screen that still needs something
  const firstGap = () => {
    if (!study.title.trim() || study.title === "Untitled study") return 0; // the goal is optional, so a named study starts on its first task
    const i = study.tasks.findIndex((t) => !t.title.trim() || !t.prompt.trim());
    if (i >= 0) return i + 1;
    return study.tasks.length ? study.tasks.length + 1 : 1;
  };
  const [step, setStep] = useState(firstGap);
  const [more, setMore] = useState(false);

  const n = study.tasks.length;
  const total = Math.max(n, 1) + 2; // about + tasks (at least one screen) + review
  const reviewAt = Math.max(n, 1) + 1;

  const setTask = (id: string, patch: Partial<Task>) => update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const addTask = (t?: Omit<Task, "id">) => {
    update((s) => ({ ...s, tasks: [...s.tasks, { id: uid(), title: t?.title ?? "", prompt: t?.prompt ?? "", success: t?.success ?? "" }] }));
  };
  const removeTask = (id: string) => update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id), groups: s.groups.filter((g) => g.taskId !== id) }));
  const move = (i: number, d: number) =>
    update((s) => {
      const tasks = [...s.tasks];
      const j = i + d;
      if (j < 0 || j >= tasks.length) return s;
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
      return { ...s, tasks };
    });
  const applyTemplate = (id: string) => {
    const t = STUDY_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    update((s) => ({ ...s, title: s.title === "Untitled study" || !s.title.trim() ? t.title : s.title, goal: s.goal.trim() ? s.goal : t.goal, tasks: [...s.tasks, ...t.tasks.map((x) => ({ ...x, id: uid() }))] }));
  };
  // a task screen always has a task behind it
  useEffect(() => {
    if (step >= 1 && step < reviewAt && !study.tasks[step - 1]) addTask();
  }, [step, reviewAt, study.tasks]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (i: number) => { setStep(i); document.querySelector(".flow-body")?.scrollTo(0, 0); };

  const named = study.tasks.filter((t) => t.title.trim()).length;
  const withPrompt = study.tasks.filter((t) => t.prompt.trim()).length;
  const withSuccess = study.tasks.filter((t) => (t.success ?? "").trim()).length;
  const canMark = canRun(study) && n > 0 && named === n && withPrompt === n;

  // the step list on the left of the dialog: every screen, with where you are and what's finished
  const reach = Math.max(step, firstGap());
  const taskDone = (t?: Task) => !!t && !!t.title.trim() && !!t.prompt.trim();
  const rail: RailStep[] = [
    { label: "About the study", sub: study.title.trim() && study.title !== "Untitled study" ? study.title : "Name and goal", state: step === 0 ? "current" : study.title.trim() && study.title !== "Untitled study" ? "done" : "todo", onClick: () => go(0) },
    ...Array.from({ length: Math.max(n, 1) }, (_, i) => {
      const t = study.tasks[i];
      return { label: `Task ${i + 1}`, sub: t?.title.trim() || "Not written yet", state: step === i + 1 ? "current" : taskDone(t) ? "done" : "todo", onClick: i + 1 <= reach ? () => go(i + 1) : undefined } as RailStep;
    }),
    { label: "Review", sub: canMark ? "Ready to mark" : "Check the plan", state: step >= reviewAt ? "current" : "todo", onClick: reviewAt <= reach || canMark ? () => go(reviewAt) : undefined },
  ];
  const common = { title: study.title === "Untitled study" || !study.title.trim() ? "New study" : study.title, sub: "Plan your test", total, onClose, closeLabel: "Save and close", modal: true, rail };

  /* ---------- 1 · name and goal ---------- */
  if (step === 0) {
    return (
      <Flow
        {...common} step={1}
        eyebrow="Step 1 · About the study"
        headline="What do you want to learn?"
        lede="One sentence is enough. It keeps every task pointed at the same question."
        back={<Button variant="text" onClick={onClose}>Cancel</Button>}
        actions={<Button variant="filled" trailingIcon="arrow_forward" disabled={!study.title.trim()} onClick={() => go(1)}>Next</Button>}
      >
        <TextField
          label="Study name" placeholder="e.g. Library checkout" autoFocus
          value={study.title === "Untitled study" ? "" : study.title}
          onValue={(v) => update((s) => ({ ...s, title: v || "Untitled study" }))}
        />
        <TextField
          textarea rows={3} label="Research goal (optional)"
          placeholder="e.g. Can students renew a book without asking staff?"
          value={study.goal} onValue={(v) => update((s) => ({ ...s, goal: v }))}
        />
        {n === 0 && (
          <section className="flow-section" aria-labelledby="tpl-h">
            <h2 id="tpl-h" className="md-title-small muted">Or start from a template</h2>
            <div className="chip-row">
              {STUDY_TEMPLATES.filter((t) => t.tasks.length).map((t) => (
                <AssistChip key={t.id} label={t.title} icon={t.id === "shop" ? "shopping_cart" : "person_add"} title={t.about} onClick={() => { applyTemplate(t.id); go(1); }} />
              ))}
            </div>
          </section>
        )}
        <Button variant="text" className="flow-more" icon={more ? "expand_less" : "expand_more"} aria-expanded={more} onClick={() => setMore((v) => !v)}>More details (optional)</Button>
        {more && (
          <>
            <TextField textarea rows={3} label="Research questions" supportingText="One per line" placeholder="e.g. Where do people get stuck in checkout?" value={study.questions ?? ""} onValue={(v) => update((s) => ({ ...s, questions: v }))} />
            <TextField label="Note-taker" leadingIcon="person" supportingText="Shown when a teammate merges your notes" value={study.observer} onValue={(v) => update((s) => ({ ...s, observer: v }))} />
          </>
        )}
      </Flow>
    );
  }

  /* ---------- review ---------- */
  if (step >= reviewAt) {
    const gaps = [
      n === 0 && "Add at least one task.",
      named < n && `${plural(n - named, "task")} still need a name.`,
      withPrompt < n && `${plural(n - withPrompt, "task")} still need words to read to the participant.`,
    ].filter(Boolean) as string[];
    return (
      <Flow
        {...common} step={total}
        eyebrow="Last step · Review"
        headline="Check your plan"
        lede="This is the order participants will see. Tap a task to change it."
        back={<Button variant="text" icon="arrow_back" onClick={() => go(Math.max(1, n))}>Back</Button>}
        actions={<Button variant="filled" icon="check" disabled={!canMark} onClick={() => { update((s) => ({ ...s, planReady: true })); onReady(); }}>Plan is ready</Button>}
      >
        <ol className="list card outlined review-list">
          {study.tasks.map((t, i) => (
            <li key={t.id} className="list-item">
              <span className="avatar">{i + 1}</span>
              <button type="button" className="list-text review-open" onClick={() => go(i + 1)}>
                <span className="md-body-large">{t.title || <span className="muted">Untitled task</span>}</span>
                <span className="md-body-medium muted review-say">{t.prompt || "No words to read yet"}</span>
              </button>
              <span className="list-trail">
                <IconButton icon="arrow_upward" label={`Move task ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} />
                <IconButton icon="arrow_downward" label={`Move task ${i + 1} down`} disabled={i === n - 1} onClick={() => move(i, 1)} />
                <IconButton icon="edit" label={`Edit task ${i + 1}`} onClick={() => go(i + 1)} />
              </span>
            </li>
          ))}
        </ol>
        <Button variant="outlined" icon="add" className="flow-start" onClick={() => { addTask(); go(n + 1); }}>Add another task</Button>
        <ul className="checklist" aria-label="What the plan has">
          <li className={n > 0 && named === n ? "ok" : ""}><I n={n > 0 && named === n ? "check_circle" : "radio_button_unchecked"} size={20} fill={n > 0 && named === n} /><span>{n ? `${plural(n, "task")}, all named` : "No tasks yet"}</span></li>
          <li className={n > 0 && withPrompt === n ? "ok" : ""}><I n={n > 0 && withPrompt === n ? "check_circle" : "radio_button_unchecked"} size={20} fill={n > 0 && withPrompt === n} /><span>Words to read for every task</span></li>
          <li className={n > 0 && withSuccess === n ? "ok" : ""}><I n={n > 0 && withSuccess === n ? "check_circle" : "radio_button_unchecked"} size={20} fill={n > 0 && withSuccess === n} /><span>Success lines <span className="muted">(optional)</span></span></li>
        </ul>
        {gaps.length > 0 && <p className="md-body-medium flow-error" role="status"><I n="info" size={20} />{gaps.join(" ")}</p>}
      </Flow>
    );
  }

  /* ---------- one task ---------- */
  const i = step - 1;
  const t = study.tasks[i];
  if (!t) return null;
  const used = study.observations.some((o) => o.taskId === t.id);
  const isLast = i === n - 1;
  return (
    <Flow
      {...common} step={step + 1}
      eyebrow={`Step ${step + 1} · Task ${i + 1}`}
      headline={i === 0 ? "What should people try first?" : `What should they try ${ORD[i] ?? "next"}?`}
      lede="Write it the way you'll say it out loud. Give a reason to act, but don't name buttons or pages."
      back={<Button variant="text" icon="arrow_back" onClick={() => go(step - 1)}>Back</Button>}
      actions={
        <>
          {isLast && <Button variant="outlined" icon="add" onClick={() => { addTask(); go(step + 1); }}>Another task</Button>}
          <Button variant="filled" trailingIcon="arrow_forward" disabled={!t.title.trim() || !t.prompt.trim()} onClick={() => go(step + 1)}>{isLast ? "Review" : "Next"}</Button>
        </>
      }
    >
      <TextField key={t.id + "-n"} id={"task-" + t.id} label="Task name" placeholder="e.g. Renew a book" autoFocus value={t.title} onValue={(v) => setTask(t.id, { title: v })} />
      <TextField
        key={t.id + "-p"} textarea rows={4} label="Read to the participant"
        placeholder="e.g. Your library book is due tomorrow. Renew it for another two weeks."
        supportingText="Say it the same way to everyone."
        value={t.prompt} onValue={(v) => setTask(t.id, { prompt: v })}
      />
      <TextField
        key={t.id + "-s"} leadingIcon="flag" label="Success looks like (optional)"
        placeholder="e.g. Sees the new due date without help" supportingText="Only you see this."
        value={t.success ?? ""} onValue={(v) => setTask(t.id, { success: v })}
      />
      {!t.title.trim() && !t.prompt.trim() && (
        <section className="flow-section" aria-labelledby="ttpl-h">
          <h2 id="ttpl-h" className="md-title-small muted">Common tasks</h2>
          <div className="chip-row">
            {TEMPLATES.map((x) => <AssistChip key={x.kind} label={x.kind} title={x.prompt} onClick={() => setTask(t.id, { title: x.title, prompt: x.prompt, success: x.success })} />)}
          </div>
        </section>
      )}
      {n > 1 && (
        <Button variant="text" icon="delete" className="flow-delete" disabled={used} title={used ? "This task has notes, so it can't be deleted" : undefined}
          onClick={() => { removeTask(t.id); go(Math.min(step, n - 1)); }}>Delete this task</Button>
      )}
    </Flow>
  );
}
