import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Observation, Outcome, Session, Study, Tag, Task } from "../types";
import { OUTCOMES, TAGS } from "../types";
import { fmt, uid } from "../store";
import { canRecord, mb, onRec, recBytes, recSession, recState, stopRecording } from "../recorder";
import type { LiveState, Toast, Update } from "../App";
import { I, MARK } from "../icons";
import { Button, ChipSet, FilterChip, IconButton, TextField, type FieldEl } from "../ui";
import { Flow } from "./Flow";
import { SusForm } from "./Extras";
import { outcomeLabel as ocLabel, suggestOutcome as suggest } from "../logic";

/* A session is a guided flow: one full screen per task, then the questionnaire.
   Each task screen runs top to bottom in the order you use it: what to read aloud,
   the note field, this task's notes, then a short wrap-up. Next moves on. */

interface Props {
  study: Study;
  update: Update;
  live: LiveState;
  setLive: React.Dispatch<React.SetStateAction<LiveState>>;
  elapsed: (l?: LiveState) => number;
  session: Session;
  onFinish: (sus?: number[]) => void;
  say: (t: Toast) => void;
  onRecord: () => void;
  onPlay: (sessionId: string, t: number) => void;
  onLeave: () => void; // back to the study page
  onHome: () => void;
  themeButton: React.ReactNode;
}

const KEYS: Record<string, Tag> = { Digit1: "pass", Digit2: "struggle", Digit3: "fail", Digit4: "quote", Digit5: "friction" };
const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;

export function LiveView({ study, update, live, setLive, elapsed, session, onFinish, say, onRecord, onPlay, onLeave, onHome, themeButton }: Props) {
  const rec = useSyncExternalStore(onRec, () => recState() + ":" + recBytes() + ":" + (recSession() ?? ""));
  const [, tick] = useState(0);
  const [tag, setTag] = useState<Tag>("struggle");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const stamp = useRef<number | null>(null); // the moment you started typing this note
  const input = useRef<FieldEl | null>(null);

  useEffect(() => {
    if (!live.since) return;
    const id = window.setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [live.since]);

  // number keys pick a tag when you're not typing in another field
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      const el = document.activeElement as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (e.altKey || (!typing && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault();
        setTag(k);
        input.current?.focus();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  const idx = Math.min(live.taskIdx, study.tasks.length - 1);
  const task = study.tasks[idx];
  const now = elapsed();
  const rolling = !!live.since;
  const mine = study.observations.filter((o) => o.participantId === session.id);
  const notesFor = (t: Task) => mine.filter((o) => o.taskId === t.id).sort((a, b) => b.t - a.t);
  const hintFor = (t: Task) => suggest(notesFor(t));

  const setOutcome = (t: Task, o: Outcome) =>
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => {
        if (x.id !== session.id) return x;
        const outcomes = { ...x.outcomes };
        if (outcomes[t.id] === o) delete outcomes[t.id]; // pressing the chosen outcome again clears it
        else outcomes[t.id] = o;
        return { ...x, outcomes };
      }),
    }));
  const setSeq = (t: Task, v: number | undefined) =>
    update((s) => ({ ...s, sessions: s.sessions.map((x) => {
      if (x.id !== session.id) return x;
      const seq = { ...(x.seq ?? {}) };
      if (v) seq[t.id] = v; else delete seq[t.id];
      return { ...x, seq };
    }) }));

  const add = () => {
    const note = text.trim();
    if (!note || !task) return;
    const o: Observation = { id: uid(), participantId: session.id, taskId: task.id, t: Math.round(stamp.current ?? now), tag, note, observer: study.observer || undefined };
    update((s) => ({ ...s, observations: [...s.observations, o] }));
    setText("");
    stamp.current = null;
  };
  const remove = (o: Observation) => {
    update((s) => ({ ...s, observations: s.observations.filter((x) => x.id !== o.id) }));
    say({ text: "Note deleted", action: { label: "Undo", run: () => update((s) => ({ ...s, observations: [...s.observations, o] })) } });
  };
  const saveEdit = (o: Observation) => {
    const note = draft.trim();
    if (note && note !== o.note) update((s) => ({ ...s, observations: s.observations.map((x) => (x.id === o.id ? { ...x, note } : x)) }));
    setEditing(null);
  };
  const cycleTag = (o: Observation) => {
    const i = TAGS.findIndex((t) => t.id === o.tag);
    const next = TAGS[(i + 1) % TAGS.length].id;
    update((s) => ({ ...s, observations: s.observations.map((x) => (x.id === o.id ? { ...x, tag: next } : x)) }));
  };

  // moving on keeps the suggested outcome when nothing was picked by hand
  const keepSuggestion = () => {
    if (!task || session.outcomes[task.id]) return;
    const h = hintFor(task);
    if (h) update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, outcomes: { ...x.outcomes, [task.id]: h.id } } : x)) }));
  };
  const goTo = (i: number) => {
    if (i === idx) return;
    keepSuggestion();
    setLive((l) => ({ ...l, taskIdx: i }));
    requestAnimationFrame(() => {
      document.querySelector(".flow-body")?.scrollTo({ top: 0, behavior: "smooth" });
      input.current?.focus();
    });
  };
  const [atSus, setAtSus] = useState(false);
  const toSus = () => { keepSuggestion(); setAtSus(true); document.querySelector(".flow-body")?.scrollTo(0, 0); };
  const toggleClock = () => setLive((l) => (l.since ? { ...l, base: elapsed(l), since: null } : { ...l, since: Date.now() }));

  const recOn = recSession() === session.id && (rec.startsWith("on") || rec.startsWith("paused"));
  const last = idx >= study.tasks.length - 1;
  const doneCount = study.tasks.filter((t) => session.outcomes[t.id]).length;

  const n = task ? notesFor(task) : [];
  const outcome = task ? session.outcomes[task.id] : undefined;
  const hint = task ? hintFor(task) : null;
  const seq = task ? session.seq?.[task.id] : undefined;
  const total = study.tasks.length + 1;

  const tools = (
    <>
      <span className={"ss-clock md-title-medium" + (rolling ? "" : " held")}>
        <span className={"rec-dot" + (rolling ? "" : " held")} aria-hidden="true" />
        <span className="mono" role="timer" aria-label={`Session time ${fmt(now)}${rolling ? "" : ", paused"}`}>{fmt(now)}</span>
      </span>
      {canRecord() && (recOn ? (
        <IconButton icon="stop_circle" label={`Stop recording (${mb(recBytes())})`} onClick={stopRecording} />
      ) : (
        <IconButton icon="videocam" label={rec.startsWith("starting") ? "Choose a screen or tab to share" : "Record screen and mic, saved on this device only"} disabled={rec !== "off:0:"} onClick={onRecord} />
      ))}
      <Button variant={rolling ? "outlined" : "filled"} icon={rolling ? "pause" : "timer"} onClick={toggleClock} className="ss-timer-btn">
        {rolling ? "Pause" : now < 1 ? "Start timer" : "Resume"}
      </Button>
      {themeButton}
    </>
  );
  const common = { title: `Session ${session.label}`, sub: study.title, total, onClose: onLeave, closeLabel: "Leave the session (it stays open)", tools };

  /* ---------- last step: questionnaire ---------- */
  if (atSus || !task) {
    return (
      <Flow
        {...common} step={total}
        eyebrow="Last step · Wrap-up questionnaire"
        headline={`Hand the screen to ${session.label}`}
        lede="Ten quick statements about the whole product, or read each one aloud. 1 means strongly disagree, 5 strongly agree. It takes about a minute."
        back={<Button variant="text" icon="arrow_back" onClick={() => setAtSus(false)}>Back to tasks</Button>}
        actions={null}
      >
        <SusForm intro={false} session={session} onSave={(a) => onFinish(a)} onSkip={() => onFinish()} />
      </Flow>
    );
  }

  /* ---------- one task ---------- */
  return (
    <Flow
      {...common} step={idx + 1}
      eyebrow={`Task ${idx + 1} of ${study.tasks.length}${doneCount ? ` · ${doneCount} done` : ""}`}
      headline={task.title || `Task ${idx + 1}`}
      back={idx > 0 ? <Button variant="text" icon="arrow_back" onClick={() => goTo(idx - 1)}>Back</Button> : <Button variant="text" onClick={onHome}>Home</Button>}
      actions={last
        ? <Button variant="filled" trailingIcon="arrow_forward" onClick={toSus}>Finish tasks</Button>
        : <Button variant="filled" trailingIcon="arrow_forward" onClick={() => goTo(idx + 1)}>Next task</Button>}
    >
      {(task.prompt || task.success) && (
        <div className="card say">
          {task.prompt && (
            <>
              <p className="md-label-large say-label"><I n="format_quote" size={20} />Read to the participant</p>
              <p className="md-title-large say-text">{task.prompt}</p>
            </>
          )}
          {task.success && <p className="md-body-medium say-goal"><I n="flag" size={20} /><span><b>Success looks like</b> {task.success}</span></p>}
        </div>
      )}

      <section className="ss-composer" aria-label="Write a note">
        <TextField
          ref={input}
          leadingIcon="edit_note"
          aria-label="Observation"
          label="What did you just see?"
          supportingText="Enter saves · keys 1–5 pick a tag · Esc clears"
          value={text}
          autoFocus
          onValue={(v) => {
            if (!text && v) stamp.current = elapsed();
            setText(v);
          }}
          onKeyDown={(e) => {
            if (!text && KEYS[e.code] && !e.altKey) { e.preventDefault(); setTag(KEYS[e.code]); return; }
            if (e.key === "Enter") { e.preventDefault(); add(); }
            if (e.key === "Escape") { setText(""); stamp.current = null; }
          }}
        />
        <ChipSet role="radiogroup" aria-label="Note tag" className="ss-tags">
          {TAGS.map((tg, k) => (
            <FilterChip key={tg.id} className={"t-" + tg.id} label={`${k + 1}  ${tg.label}`} icon={MARK[tg.id]} selected={tag === tg.id} onToggle={() => { setTag(tg.id); input.current?.focus(); }} />
          ))}
        </ChipSet>
      </section>

      {n.length > 0 && (
        <ul className="list card outlined ss-log" aria-label="Notes for this task">
          {n.map((o) => (
            <li key={o.id} className="list-item ss-note">
              <span className="md-label-large mono muted ss-ts">{fmt(o.t)}</span>
              <button type="button" className={"pill pill-btn t-" + o.tag} title="Change tag" onClick={() => cycleTag(o)}><I n={MARK[o.tag]} size={16} />{tagLabel(o.tag)}</button>
              {editing === o.id ? (
                <TextField className="ss-edit" aria-label="Edit note" value={draft} autoFocus onValue={setDraft} onBlur={() => saveEdit(o)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveEdit(o); } if (e.key === "Escape") setEditing(null); }} />
              ) : (
                <p className="md-body-large ss-note-text" onDoubleClick={() => { setEditing(o.id); setDraft(o.note); }}>{o.note}</p>
              )}
              <span className="list-trail note-tools">
                {session.recordings?.some((r) => r.start <= o.t) && <IconButton icon="play_circle" label={`Play the recording at ${fmt(o.t)}`} onClick={() => onPlay(session.id, o.t)} />}
                <IconButton icon="edit" label={`Edit note: ${o.note}`} onClick={() => { setEditing(o.id); setDraft(o.note); }} />
                <IconButton icon="delete" label={`Delete note: ${o.note}`} onClick={() => remove(o)} />
              </span>
            </li>
          ))}
        </ul>
      )}

      <section className="card ss-wrap" aria-label={`Wrap up task ${idx + 1}`}>
        <div className="ss-wrap-row">
          <span className="ss-wrap-k">
            <span className="md-title-medium">How did it go?</span>
            <span className="md-body-medium muted">
              {outcome ? (hint && hint.id !== outcome ? `Your notes suggest ${ocLabel(hint.id)}` : "Saved") : hint ? <span className="ss-sugg"><I n="auto_awesome" size={16} />Suggested from {hint.why}</span> : "Pick one when the task ends"}
            </span>
          </span>
          <ChipSet aria-label={`Task ${idx + 1} outcome`}>
            {OUTCOMES.map((o) => (
              <FilterChip key={o.id} className={"t-" + o.id + (!outcome && hint?.id === o.id ? " suggested" : "")} label={o.label} icon={MARK[o.id]} selected={outcome === o.id} onToggle={() => setOutcome(task, o.id)} />
            ))}
          </ChipSet>
        </div>
        <hr className="divider" />
        <div className="ss-wrap-row">
          <span className="ss-wrap-k">
            <span className="md-title-medium ss-ask"><I n="format_quote" size={20} />Ask: “How easy or hard was that task?”</span>
            <span className="md-body-medium muted">1 is very hard, 7 is very easy</span>
          </span>
          <ChipSet aria-label={`Ease of task ${idx + 1}, 1 very hard to 7 very easy`} className="ss-seq">
            {[1, 2, 3, 4, 5, 6, 7].map((v) => (
              <FilterChip key={v} label={String(v)} selected={seq === v} aria-label={`Ease ${v}`} onToggle={() => setSeq(task, seq === v ? undefined : v)} />
            ))}
          </ChipSet>
        </div>
      </section>
    </Flow>
  );
}
