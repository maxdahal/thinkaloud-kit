import type { Study, StudyMeta } from "../types";
import { studyColor } from "../App";
import { I } from "../icons";
import { Button } from "../ui";

/* Home, "Getting started": what this is and why it's free on the left, a checklist on the right
   that walks you through a test one step at a time, then recent studies to jump back into. */

interface Props {
  study: Study; // the study you were last in
  library: StudyMeta[];
  live: boolean; // a session is open in `study`
  nextLabel: string;
  onContinue: () => void; // the study's next step (plan, start a session, sort, sheet)
  onOpen: (id: string) => void;
  onNew: (templateId?: string) => void;
  onDelete: (m: StudyMeta) => void;
  onDuplicate: (id: string) => void;
}

const VALUES = [
  { icon: "edit_note", title: "Notes that go somewhere", text: "Every note is tied to a task and a time, so the same problem lands next to itself." },
  { icon: "record_voice_over", title: "The same script for everyone", text: "Each participant hears the same words for each task, in the same order." },
  { icon: "table_view", title: "Findings while you sort", text: "The rainbow sheet fills in as you go. Copy the brief or download a report." },
];

const ago = (ms: number) => {
  if (!ms) return "";
  if (new Date(ms).toDateString() === new Date().toDateString()) return "today";
  return "edited " + new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
const STAGE = { 1: "Planning", 2: "Running sessions", 3: "Finding patterns" } as const;

export function HomeView({ study, library, live, nextLabel, onContinue, onOpen, onNew }: Props) {
  // the empty "Untitled study" the app makes on a first visit doesn't count as a study yet
  const blank = (!study.title.trim() || study.title === "Untitled study") && study.tasks.length === 0 && study.sessions.length === 0 && !study.goal.trim();
  const hasStudy = !blank && library.some((m) => m.id === study.id);
  const named = hasStudy && !!study.title.trim() && study.title !== "Untitled study";
  const planned = hasStudy && (!!study.planReady || (study.tasks.length > 0 && study.tasks.every((t) => t.title.trim() && t.prompt.trim())));
  const ran = hasStudy && study.sessions.some((s) => s.done !== false);
  const ungrouped = study.observations.filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId)).length;
  const sorted = ran && study.groups.length > 0 && ungrouped === 0;

  const items = [
    { done: named, title: "Name your study", sub: named ? study.title : "One sentence on what you want to learn" },
    { done: planned, title: "Write the tasks", sub: planned ? `${study.tasks.length} task${study.tasks.length === 1 ? "" : "s"} ready` : "What people will try, in your words" },
    { done: ran, title: "Run a session", sub: ran ? `${study.sessions.length} session${study.sessions.length === 1 ? "" : "s"} run` : "One participant, about 30 minutes" },
    { done: sorted, title: "Sort notes into findings", sub: sorted ? `${study.groups.length} finding${study.groups.length === 1 ? "" : "s"}` : ungrouped ? `${ungrouped} note${ungrouped === 1 ? "" : "s"} to sort` : "See what came up more than once" },
  ];
  const doneCount = items.filter((x) => x.done).length;
  const cur = items.findIndex((x) => !x.done);

  // the one button under the checklist
  const cta = live
    ? { label: "Back to your session", icon: "play_arrow", run: onContinue }
    : !hasStudy
      ? { label: "Plan a usability test", icon: "arrow_forward", run: blank ? onContinue : () => onNew() } // reuse the blank study rather than making a second one
      : cur === 0 || cur === 1
        ? { label: "Continue planning", icon: "arrow_forward", run: onContinue }
        : cur === 2
          ? { label: `Start session ${nextLabel}`, icon: "arrow_forward", run: onContinue }
          : cur === 3
            ? { label: ungrouped ? `Sort ${ungrouped} note${ungrouped === 1 ? "" : "s"}` : "Open rainbow sheet", icon: "arrow_forward", run: onContinue }
            : { label: "Open rainbow sheet", icon: "table_view", run: onContinue };
  const recent = [study.id, ...library.map((m) => m.id).filter((id) => id !== study.id)]
    .map((id) => library.find((m) => m.id === id))
    .filter((m): m is StudyMeta => !!m && !(blank && m.id === study.id))
    .slice(0, 2);

  return (
    <div className="gs">
      <div className="gs-top">
        <header className="gs-intro">
          <span className="eyebrow">Thinkaloud Kit</span>
          <h1>Usability testing without the subscription</h1>
          <p className="gs-lede">
            Plan the tasks, sit with someone while they try them, tag what you see, and sort it into findings.
            Research platforms are priced for remote testing at scale, often hundreds of dollars a month.
            For in-person tests, you need a script, a timer and good notes.
          </p>
          <ul className="gs-badges" aria-label="What you get">
            <li><I n="check_circle" size={15} />Free</li>
            <li><I n="lock" size={15} />Nothing uploaded</li>
            <li><I n="backup" size={15} />Works offline</li>
          </ul>
        </header>

        <section className="card gs-check" aria-labelledby="gs-check-h">
          <div className="gs-check-head">
            <h2 id="gs-check-h">{hasStudy ? (named ? study.title : "Your test") : "Your first test"}</h2>
            <div className="gs-check-meta muted"><span>{doneCount} of 4 done</span><span>About an hour in all</span></div>
            <span className="gs-bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={doneCount}>
              <i style={{ width: Math.max(4, (doneCount / 4) * 100) + "%" }} />
            </span>
          </div>
          <ol className="gs-items">
            {items.map((it, i) => (
              <li key={it.title} className={"gs-item" + (it.done ? " done" : "") + (i === cur && !live ? " cur" : "")} aria-current={i === cur ? "step" : undefined}>
                <span className="gs-box" aria-hidden="true">{it.done && <I n="check" size={13} />}</span>
                <span className="gs-it"><b>{it.title}</b><span className="muted">{it.sub}</span></span>
                <span className="sr-only">{it.done ? "done" : i === cur ? "next" : "not started"}</span>
              </li>
            ))}
          </ol>
          <Button variant="filled" trailingIcon={cta.icon} className="gs-cta" onClick={cta.run}>{cta.label}</Button>
        </section>
      </div>

      {recent.length > 0 && (
        <section aria-labelledby="gs-jump-h">
          <h2 id="gs-jump-h" className="gs-sec">Jump back in</h2>
          <ul className="gs-jump">
            {recent.map((m) => {
              const step = (m.step ?? 1) as 1 | 2 | 3;
              const c = studyColor(m.id);
              return (
                <li key={m.id}>
                  <button type="button" className="card gs-jc" onClick={() => onOpen(m.id)}>
                    <span className="gs-cov" style={{ background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 55%, #fff))` }} aria-hidden="true" />
                    <span className="gs-jc-body">
                      <span className="study-chip" style={{ background: c }} aria-hidden="true">{m.title.trim().charAt(0).toUpperCase() || "S"}</span>
                      <b>{m.title}</b>
                      <span className="muted">{m.complete ? "Done" : STAGE[step]} · {ago(m.savedAt)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" className="gs-jc gs-new" onClick={() => onNew()}><I n="add" size={18} />New study</button>
            </li>
          </ul>
        </section>
      )}

      <section className="gs-vals" aria-label="What it fixes">
        {VALUES.map((v) => (
          <div key={v.title}>
            <span className="why-icon" aria-hidden="true"><I n={v.icon} size={18} /></span>
            <h3>{v.title}</h3>
            <p className="muted">{v.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
