import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Observation, Session, Study, Tag } from "../types";
import { OUTCOMES, TAGS } from "../types";
import { deleteRecording, fmt, uid } from "../store";
import { canRecord, mb, onRec, recBytes, recSession, recState, stopRecording } from "../recorder";
import { SeqRow } from "./Extras";
import type { LiveState, Toast, Update, View } from "../App";
import { I, MARK } from "../icons";
import { outcomeLabel as ocLabel, suggestOutcome as suggest, susGrade, susScore } from "../logic";

interface Props {
  study: Study;
  update: Update;
  live: LiveState;
  setLive: React.Dispatch<React.SetStateAction<LiveState>>;
  elapsed: (l?: LiveState) => number;
  session: Session | null;
  onStart: (label: string) => void;
  onFinish: () => void;
  nextLabel: string;
  say: (t: Toast) => void;
  go: (v: View) => void;
  onRecord: () => void;
  onPlay: (sessionId: string, t: number) => void;
  onSus: (sessionId: string) => void;
}

const KEYS: Record<string, Tag> = { Digit1: "pass", Digit2: "struggle", Digit3: "fail", Digit4: "quote", Digit5: "friction" };

export function LiveView({ study, update, live, setLive, elapsed, session, onStart, onFinish, nextLabel, say, go, onRecord, onPlay, onSus }: Props) {
  const rec = useSyncExternalStore(onRec, () => recState() + ":" + recBytes() + ":" + (recSession() ?? ""));
  const [, tick] = useState(0);
  const [tag, setTag] = useState<Tag>("struggle");
  const [text, setText] = useState("");
  const [label, setLabel] = useState(nextLabel);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const stamp = useRef<number | null>(null); // the moment you started typing this note
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setLabel(nextLabel), [nextLabel]);

  useEffect(() => {
    if (!live.since) return;
    const id = window.setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [live.since]);

  // number keys pick a tag when you're not typing in another field
  useEffect(() => {
    if (!session) return;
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
  }, [session]);

  const deleteSession = (x: Session) => {
    const notes = study.observations.filter((o) => o.participantId === x.id);
    update((s) => ({ ...s, sessions: s.sessions.filter((y) => y.id !== x.id), observations: s.observations.filter((o) => o.participantId !== x.id) }));
    let undone = false;
    say({
      text: `Deleted ${x.label} and ${notes.length} note${notes.length === 1 ? "" : "s"}`,
      action: { label: "Undo", run: () => { undone = true; update((s) => ({ ...s, sessions: [...s.sessions, x].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })), observations: [...s.observations, ...notes] })); } },
    });
    if (x.recordings?.length) setTimeout(() => { if (!undone) x.recordings!.forEach((r) => void deleteRecording(r.id)); }, 9000);
  };
  const recSize = (x: Session) => (x.recordings ?? []).reduce((a, r) => a + (r.bytes ?? 0), 0);

  if (!session) {
    const done = study.sessions;
    return (
      <div className="plate-page live-idle">
        <section className="idle-main">
          <h1 className="display">Ready when they are.</h1>
          <p className="lede">The clock starts on Start. Every note is stamped with the session time, so you can find the moment later.</p>
          <form className="start-row" onSubmit={(e) => { e.preventDefault(); onStart(label.trim() || nextLabel); }}>
            <label htmlFor="plabel" className="field-label">Participant code</label>
            <div className="row">
              <input id="plabel" className="input mono code-input" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={12} />
              <button type="submit" className="btn primary" disabled={study.tasks.length === 0}>Start session</button>
            </div>
          </form>
          {study.tasks.length === 0 && (
            <p className="warn">Add at least one task before you start. <button type="button" className="link" onClick={() => go("script")}>Open test plan</button></p>
          )}
          {study.tasks.length > 0 && (
            <div className="idle-tasks">
              <h2 className="h-sm">You'll run {study.tasks.length} task{study.tasks.length === 1 ? "" : "s"}</h2>
              <ol>
                {study.tasks.map((t, i) => (
                  <li key={t.id}>
                    <span className="tn">{i + 1}</span>
                    <span className="it-main"><b>{t.title}</b>{t.prompt && <span className="muted small">{t.prompt}</span>}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <ul className="idle-tips">
            <li><kbd>1</kbd>–<kbd>5</kbd> pick a tag</li>
            <li><kbd>Enter</kbd> saves the note</li>
            <li>Refreshing the page keeps the session running</li>
            {canRecord() && <li>You can record the screen and mic once the session starts</li>}
          </ul>
        </section>
        <section className="idle-side" aria-label="Earlier sessions">
          <h2 className="h-sm">Earlier sessions</h2>
          {done.length === 0 ? (
            <p className="empty">No sessions yet. They'll show up here.</p>
          ) : (
            <ul className="past">
              {done.map((s) => (
                <li key={s.id}>
                  <span className="mono pcode">{s.label}</span>
                  <span className="muted">{study.observations.filter((o) => o.participantId === s.id).length} {study.observations.filter((o) => o.participantId === s.id).length === 1 ? "note" : "notes"}</span>
                  <span className="mono muted">{fmt(s.durationSec)}</span>
                  {susScore(s.sus) !== null ? (
                    <button type="button" className="sus-chip" title="Edit questionnaire answers" onClick={() => onSus(s.id)}>SUS {susScore(s.sus)} · {susGrade(susScore(s.sus)!)}</button>
                  ) : (
                    <button type="button" className="link small" onClick={() => onSus(s.id)}>Add SUS</button>
                  )}
                  {s.recordings?.length ? (
                    <button type="button" className="icon-btn" aria-label={`Play ${s.label}'s recording`} title={`Play recording${recSize(s) ? " · " + mb(recSize(s)) : ""}`} onClick={() => onPlay(s.id, s.recordings![0].start)}><I n="play" size={16} /></button>
                  ) : <span />}
                  <button type="button" className="link" onClick={() => onStart(s.label)}>Continue</button>
                  <button type="button" className="icon-btn del" aria-label={`Delete session ${s.label} and its notes`} title="Delete session" onClick={() => deleteSession(s)}><I n="trash" size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  const task = study.tasks[Math.min(live.taskIdx, study.tasks.length - 1)];
  const now = elapsed();
  const notes = study.observations.filter((o) => o.participantId === session.id).sort((a, b) => b.t - a.t);
  const outcome = task ? session.outcomes[task.id] : undefined;
  const hint = task ? suggest(study.observations.filter((o) => o.participantId === session.id && o.taskId === task.id)) : null;

  const setOutcome = (o: (typeof OUTCOMES)[number]["id"]) => {
    if (!task) return;
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => {
        if (x.id !== session.id) return x;
        const outcomes = { ...x.outcomes };
        if (outcomes[task.id] === o) delete outcomes[task.id]; // pressing the chosen outcome again clears it
        else outcomes[task.id] = o;
        return { ...x, outcomes };
      }),
    }));
  };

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

  // moving on keeps the suggestion when nothing was picked by hand
  const keepSuggestion = () => {
    if (!task || outcome || !hint) return;
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, outcomes: { ...x.outcomes, [task.id]: hint.id } } : x)) }));
  };
  const goTo = (i: number) => { keepSuggestion(); setLive((l) => ({ ...l, taskIdx: i })); };
  const finish = () => { keepSuggestion(); onFinish(); };

  const toggleClock = () => setLive((l) => (l.since ? { ...l, base: elapsed(l), since: null } : { ...l, since: Date.now() }));
  const taskTitle = (id: string) => study.tasks.findIndex((t) => t.id === id) + 1;

  const rolling = !!live.since;

  return (
    <div className="plate-page live">
      <div className="live-main">
        {task && (
          <section className="task" aria-label="Current task">
            <h1 className="display"><span className="task-n">Task {live.taskIdx + 1}:</span> {task.title}</h1>
            {task.prompt && <p className="lede">{task.prompt}</p>}
            {task.success && <p className="success-line"><I n="target" size={16} /><span><b>Success looks like:</b> {task.success}</span></p>}
          </section>
        )}

        <section className="composer" aria-label="Write a note">
          <input
            ref={input}
            className="note-input"
            aria-label="Observation"
            placeholder="What did you just see?"
            value={text}
            autoFocus
            onChange={(e) => {
              if (!text && e.target.value) stamp.current = elapsed();
              setText(e.target.value);
            }}
            onKeyDown={(e) => {
              if (!text && KEYS[e.code] && !e.altKey) { e.preventDefault(); setTag(KEYS[e.code]); return; }
              if (e.key === "Enter") { e.preventDefault(); add(); }
              if (e.key === "Escape") { setText(""); stamp.current = null; }
            }}
          />
          <div className="composer-foot">
            <div className="chips" role="radiogroup" aria-label="Note tag">
              {TAGS.map((t, i) => (
                <button key={t.id} type="button" role="radio" aria-checked={tag === t.id} className={"chip" + (tag === t.id ? " t-" + t.id : "")} onClick={() => { setTag(t.id); input.current?.focus(); }}>
                  <kbd>{i + 1}</kbd>{t.label}{tag === t.id && <I n={MARK[t.id]} size={12} />}
                </button>
              ))}
            </div>
            <span className="hint">Number keys pick the tag. Enter saves.</span>
          </div>
        </section>

        <section aria-label="Notes from this session" className="log-sec">
          <div className="log-head" aria-hidden="true"><span>Time</span><span>Tag</span><span>Note</span><span /></div>
          {notes.length === 0 ? (
            <p className="empty log-empty">Your notes land here, newest first.</p>
          ) : (
            <ul className="log">
              {notes.map((o) => (
                <li key={o.id}>
                  <span className="mono ts">{fmt(o.t)}</span>
                  <span><button type="button" className={"tagchip t-" + o.tag} title="Change tag" onClick={() => cycleTag(o)}><I n={MARK[o.tag]} size={11} />{TAGS.find((t) => t.id === o.tag)?.label}</button></span>
                  {editing === o.id ? (
                    <input
                      className="input edit-note" aria-label="Edit note" value={draft} autoFocus
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={() => saveEdit(o)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveEdit(o); } if (e.key === "Escape") setEditing(null); }}
                    />
                  ) : (
                    <p onDoubleClick={() => { setEditing(o.id); setDraft(o.note); }}>{o.note} <span className="mono muted tnum">T{taskTitle(o.taskId)}</span></p>
                  )}
                  <span className="note-tools">
                    {session.recordings?.some((r) => r.start <= o.t) && <button type="button" className="icon-btn del" aria-label={`Play the recording at ${fmt(o.t)}`} title="Play this moment" onClick={() => onPlay(session.id, o.t)}><I n="play" size={16} /></button>}
                    <button type="button" className="icon-btn del" aria-label={`Edit note: ${o.note}`} title="Edit" onClick={() => { setEditing(o.id); setDraft(o.note); }}><I n="pencil" size={16} /></button>
                    <button type="button" className="icon-btn del" aria-label={`Delete note: ${o.note}`} title="Delete" onClick={() => remove(o)}><I n="trash" size={16} /></button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="live-rail" aria-label="Session">
        <div className="clockblock">
          <div className="rec-row">
            <span className={"rec-dot" + (rolling ? "" : " held")} aria-hidden="true" />
            <span>{rolling ? "Clock running" : "Paused"}</span>
            <span className="pchip">{session.label}</span>
          </div>
          <div className="clock-read">
            <span className={"clock" + (rolling ? "" : " held")} role="timer" aria-label={`Session time ${fmt(now)}${rolling ? "" : ", paused"}`}>{fmt(now)}</span>
            <span className="muted small">Task {live.taskIdx + 1} of {study.tasks.length}</span>
          </div>
          <div className="row clock-btns">
              <button type="button" className="btn" onClick={toggleClock}><I n={rolling ? "pause" : "play"} size={14} />{rolling ? "Pause" : "Resume"}</button>
              <button type="button" className="btn primary" onClick={finish}>Finish session</button>
          </div>
          {canRecord() && (
            <div className="rec-ctl">
              {recSession() === session.id && rec.startsWith("on") || recSession() === session.id && rec.startsWith("paused") ? (
                <>
                  <span className="rec-live"><span className={"rec-dot" + (rec.startsWith("paused") ? " held" : "")} aria-hidden="true" />{rec.startsWith("paused") ? "Video paused" : "Recording video"} · {mb(recBytes())}</span>
                  <button type="button" className="btn" onClick={stopRecording}>Stop recording</button>
                </>
              ) : rec.startsWith("starting") ? (
                <span className="muted small">Choose a screen or tab to share…</span>
              ) : (
                <>
                  <span className="muted small">{session.recordings?.length ? `${session.recordings.length} recording${session.recordings.length > 1 ? "s" : ""} saved on this device` : "Screen + mic, saved on this device only"}</span>
                  <button type="button" className="btn" onClick={onRecord} disabled={rec !== "off:0:"}><I n="rec" size={14} />Record screen</button>
                </>
              )}
            </div>
          )}
        </div>

        <nav className="taskindex" aria-label="Tasks">
          <h2 className="h-sm">Tasks</h2>
          <ol>
            {study.tasks.map((t, i) => {
              const oc = session.outcomes[t.id];
              return (
                <li key={t.id}>
                  <button type="button" aria-current={i === live.taskIdx ? "step" : undefined} onClick={() => goTo(i)}>
                    <span className="n">{oc ? <I n="check" size={14} /> : i + 1}</span>
                    <span className="tt">{t.title}</span>
                    {oc && <span className={"oc-mark t-" + oc} title={oc}><I n={MARK[oc]} size={12} /><span className="oc-word">{OUTCOMES.find((x) => x.id === oc)?.label}</span></span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {task && (
          <div className="outcome">
            <span className="h-sm" id="oc-label">Task {live.taskIdx + 1} outcome</span>
            <p className="oc-hint" aria-live="polite">
              {outcome ? (
                hint && hint.id !== outcome ? <>You chose {ocLabel(outcome)}. Your notes suggest {ocLabel(hint.id)}.</> : <>Saved as {ocLabel(outcome)}.</>
              ) : hint ? (
                <><I n="spark" size={16} /> Suggested: <b>{ocLabel(hint.id)}</b>, from {hint.why}. Saved when you move on.</>
              ) : (
                <>Tag a note and we'll suggest an outcome.</>
              )}
            </p>
            <div className="seg-ctrl" role="group" aria-labelledby="oc-label">
              {OUTCOMES.map((o) => (
                <button key={o.id} type="button" className={(outcome === o.id ? "t-" + o.id : "") + (!outcome && hint?.id === o.id ? " suggested" : "")} aria-pressed={outcome === o.id} onClick={() => setOutcome(o.id)}>{(outcome === o.id || (!outcome && hint?.id === o.id)) && <I n={MARK[o.id]} size={14} />}{o.label}</button>
              ))}
            </div>
            <SeqRow
              n={live.taskIdx + 1}
              value={session.seq?.[task.id]}
              onChange={(v) => update((s) => ({ ...s, sessions: s.sessions.map((x) => {
                if (x.id !== session.id) return x;
                const seq = { ...(x.seq ?? {}) };
                if (v) seq[task.id] = v; else delete seq[task.id];
                return { ...x, seq };
              }) }))}
            />
            <div className="row stepper">
              <button type="button" className="btn" disabled={live.taskIdx === 0} onClick={() => goTo(live.taskIdx - 1)}><I n="left" size={14} />Back</button>
              {live.taskIdx < study.tasks.length - 1 ? (
                <button type="button" className="btn primary grow" onClick={() => goTo(live.taskIdx + 1)}>Next task<I n="right" size={14} /></button>
              ) : (
                <button type="button" className="btn primary grow" onClick={finish}>Finish session</button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
