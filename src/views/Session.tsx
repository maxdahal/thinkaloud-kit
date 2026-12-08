import { useEffect, useRef, useState } from "react";
import type { Outcome, Session as Sess, Study } from "../types";
import { uid } from "../store";
import { Icon, Mark, OUT_LABEL, isQuote, mmss, plural, tagFor, type LiveState, type Update } from "../shared";

const EASE = [1, 2, 3, 4, 5, 6, 7];

/* The session: only the current task is open. Choosing how it went closes it to one quiet line
   (after the optional ease question) and opens the next task. */
export function Session({ study, session, live, setLive, update, elapsed, recording, onStopRec, onEnd }: {
  study: Study; session: Sess; live: LiveState; setLive: (l: LiveState) => void; update: Update;
  elapsed: () => number; recording: "on" | "paused" | "off"; onStopRec: () => void; onEnd: () => void;
}) {
  const T = study.tasks;
  const i = Math.min(live.taskIdx, T.length - 1);
  const task = T[i];
  const [text, setText] = useState("");
  const [peek, setPeek] = useState<string | null>(null);
  const [, tick] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const shown = useRef<string | null>(null);
  const enter = shown.current !== task.id + (live.ease ? "e" : "");
  useEffect(() => { shown.current = task.id + (live.ease ? "e" : ""); });
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (!live.ease) field.current?.focus(); }, [i, live.ease]);

  const notesFor = (taskId: string) => study.observations.filter((o) => o.participantId === session.id && o.taskId === taskId).sort((a, b) => a.t - b.t);
  const mine = notesFor(task.id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const note = text.trim();
    if (!note) return;
    update((s) => ({ ...s, observations: [...s.observations, { id: uid(), participantId: session.id, taskId: task.id, t: Math.round(elapsed()), tag: tagFor(note), note, observer: s.observer || undefined }] }));
    setText("");
  };
  const advance = () => {
    if (i >= T.length - 1) onEnd();
    else setLive({ ...live, taskIdx: i + 1, ease: false });
  };
  const finish = (o: Outcome) => {
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, outcomes: { ...x.outcomes, [task.id]: o } } : x)) }));
    if (o !== "skipped" && study.askEase !== false) setLive({ ...live, ease: true });
    else advance();
  };
  const rate = (n: number) => {
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, seq: { ...(x.seq ?? {}), [task.id]: n } } : x)) }));
    advance();
  };
  const pause = () => setLive(live.since ? { ...live, base: elapsed(), since: null } : { ...live, since: Date.now() });

  return (
    <>
      <div className="s-head">
        <div>
          <p className="step">{study.title}</p>
          <h1 className="h1--sm">Session with {session.label}</h1>
        </div>
        <div className="s-tools">
          {recording !== "off" && <span className="rec"><span className="rec-dot" aria-hidden="true" />{recording === "paused" ? "Recording paused" : "Recording"} <button type="button" className="link link--quiet" onClick={onStopRec}>Stop</button></span>}
          <span className="clock" aria-label="Session time">{mmss(elapsed())}</span>
          <button type="button" className="link link--quiet" onClick={pause}>{live.since ? "Pause" : "Resume"}</button>
        </div>
      </div>

      <div className="list">
        {T.map((k, n) => {
          if (n < i) {
            const o = session.outcomes[k.id] ?? "skipped";
            const notes = notesFor(k.id);
            const open = peek === k.id;
            return (
              <div key={k.id}>
                <button type="button" className="row row--done" aria-expanded={notes.length ? open : undefined} onClick={() => setPeek(open ? null : k.id)}>
                  <Mark o={o} /><span className="r-title">{n + 1}. {k.title}</span>
                  <span className="r-meta">{OUT_LABEL[o]}{notes.length ? ` · ${plural(notes.length, "note")}` : ""}</span>
                </button>
                {open && notes.length > 0 && <ul className="notes peek">{notes.map((x) => <li key={x.id}><time>{mmss(x.t)}</time><span className={isQuote(x) ? "q" : ""}>{x.note}</span></li>)}</ul>}
              </div>
            );
          }
          if (n > i) return <div key={k.id} className="row row--todo"><Mark /><span className="r-title">{n + 1}. {k.title}</span></div>;
          return (
            <section key={k.id} className={"open" + (enter ? " enter" : "")} aria-labelledby="cur-task">
              <p className="open__n">Task {n + 1} of {T.length}</p>
              <h2 id="cur-task">{k.title}</h2>
              {live.ease ? (
                <div className="ease">
                  <p className="say-label">Ask</p>
                  <p className="say">“Overall, how easy or difficult was that task?”</p>
                  <div className="ease__scale" role="group" aria-label="Ease, 1 very difficult to 7 very easy">
                    <span className="ease__end">Very difficult</span>
                    {EASE.map((v) => <button key={v} type="button" className="ease__btn" onClick={() => rate(v)}>{v}</button>)}
                    <span className="ease__end">Very easy</span>
                  </div>
                  <div className="skip"><button type="button" onClick={advance}>Skip this question</button></div>
                </div>
              ) : (
                <>
                  {k.prompt && <><p className="say-label">Read aloud</p><p className="say">“{k.prompt}”</p></>}
                  {k.success && <p className="success">Success looks like: {k.success}</p>}
                  <form className="note-form" onSubmit={save} autoComplete="off">
                    <label className="sr" htmlFor="note">Note</label>
                    <input ref={field} className="input" id="note" value={text} onChange={(e) => setText(e.target.value)} placeholder='Type a note, press Enter. Start with " for a quote.' />
                  </form>
                  {mine.length > 0 && <ul className="notes">{mine.map((x) => <li key={x.id}><time>{mmss(x.t)}</time><span className={isQuote(x) ? "q" : ""}>{x.note}</span></li>)}</ul>}
                  <div className="finish">
                    <span className="finish__q">How did it go?</span>
                    <button type="button" className="btn btn--small o-pass" onClick={() => finish("pass")}><Icon n="pass" size={14} />Passed</button>
                    <button type="button" className="btn btn--small o-struggle" onClick={() => finish("struggle")}><Icon n="struggle" size={14} />Struggled</button>
                    <button type="button" className="btn btn--small o-fail" onClick={() => finish("fail")}><Icon n="fail" size={14} />Failed</button>
                    <div className="skip"><button type="button" onClick={() => finish("skipped")}>Skip this task</button></div>
                  </div>
                </>
              )}
            </section>
          );
        })}
      </div>
      <p className="end-early"><button type="button" className="link link--quiet" onClick={onEnd}>End the session now</button></p>
    </>
  );
}
