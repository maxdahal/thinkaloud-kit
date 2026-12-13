import { useEffect, useRef, useState } from "react";
import { liveStream, type RecMode } from "../recorder";
import type { Outcome, Session as Sess, Study, TranscriptCue } from "../types";
import { uid } from "../store";
import { Icon, Mark, OUT_LABEL, isQuote, mmss, plural, tagFor, type LiveState, type Update } from "../shared";

const EASE = [1, 2, 3, 4, 5, 6, 7];

/* Minimal type definition for the browser's built-in SpeechRecognition API (Chrome, Edge, Safari). */
interface SpeechRecEvent {
  resultIndex: number;
  results: { length: number; [i: number]: { isFinal: boolean; 0: { transcript: string } } };
}
interface SpeechRec {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
function getSpeechCtor(): (new () => SpeechRec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* The session: only the current task is open. Choosing how it went closes it to one quiet line
   (after the optional ease question) and opens the next task. Optional browser-native live captions
   let the moderator click any spoken phrase to save it as a verbatim timestamped quote. */
export function Session({ study, session, live, setLive, update, elapsed, recording, recordingMode, onStopRec, onEnd }: {
  study: Study; session: Sess; live: LiveState; setLive: (l: LiveState) => void; update: Update;
  elapsed: () => number; recording: "on" | "paused" | "off"; recordingMode?: RecMode | null; onStopRec: () => void; onEnd: () => void;
}) {
  const T = study.tasks;
  const i = Math.max(0, Math.min(live.taskIdx, T.length - 1));
  const task = T[i] ?? null;
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [peek, setPeek] = useState<string | null>(null);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [interim, setInterim] = useState("");
  const [capErr, setCapErr] = useState<string | null>(null);
  const [, tick] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const keepListening = useRef(false);
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;

  const speechSupported = typeof window !== "undefined" && !!getSpeechCtor();
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (!live.ease) field.current?.focus(); }, [i, live.ease]);

  // Browser-native Speech-to-Text lifecycle (only active when moderator toggles Captions ON and clock is running)
  useEffect(() => {
    const active = captionsOn && !!live.since;
    keepListening.current = active;
    if (!active) {
      recRef.current?.stop();
      recRef.current = null;
      setInterim("");
      return;
    }
    const Ctor = getSpeechCtor();
    if (!Ctor) { setCapErr("Live captions are supported in Chrome, Edge, and Safari."); setCaptionsOn(false); return; }
    setCapErr(null);
    const sr = new Ctor();
    sr.continuous = true;
    sr.interimResults = true;
    sr.lang = navigator.language || "en-US";
    sr.onresult = (ev) => {
      let liveChunk = "";
      const finals: string[] = [];
      for (let idx = ev.resultIndex; idx < ev.results.length; idx++) {
        const res = ev.results[idx];
        const t = res[0]?.transcript?.trim();
        if (!t) continue;
        if (res.isFinal) finals.push(t);
        else liveChunk += (liveChunk ? " " : "") + t;
      }
      setInterim(liveChunk);
      if (finals.length) {
        const ts = Math.round(elapsedRef.current());
        const newCues: TranscriptCue[] = finals.map((line) => ({ id: uid(), t: ts, speaker: session.label, text: line }));
        update((s) => ({
          ...s,
          sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, transcript: [...(x.transcript ?? []), ...newCues] } : x)),
        }));
      }
    };
    sr.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setCapErr("Microphone access was denied for live captions.");
        keepListening.current = false;
        setCaptionsOn(false);
      }
    };
    sr.onend = () => {
      if (keepListening.current) {
        try { sr.start(); } catch { /* ignore */ }
      }
    };
    try {
      sr.start();
      recRef.current = sr;
    } catch {
      setCapErr("Couldn't start live captions.");
      setCaptionsOn(false);
    }
    return () => {
      keepListening.current = false;
      sr.onend = null;
      try { sr.stop(); } catch { /* ignore */ }
      recRef.current = null;
    };
  }, [captionsOn, live.since, session.id, session.label, update]);

  const notesFor = (taskId: string) => study.observations.filter((o) => o.participantId === session.id && o.taskId === taskId).sort((a, b) => a.t - b.t);
  const mine = task ? notesFor(task.id) : [];
  const recentCues = (session.transcript ?? []).slice(-6).reverse();

  if (!task) {
    return (
      <div className="emptycard">
        <b>No tasks left in this study</b>
        <span>End this session to return to your study and add tasks in Script.</span>
        <button type="button" className="btn btn--primary" onClick={onEnd}>End session</button>
      </div>
    );
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const note = text.trim();
    if (!note) return;
    update((s) => ({ ...s, observations: [...s.observations, { id: uid(), participantId: session.id, taskId: task.id, t: Math.round(elapsed()), tag: tagFor(note), note, observer: s.observer || undefined }] }));
    setText("");
  };
  const editNote = (id: string, nextText: string) => {
    const clean = nextText.trim();
    if (clean) {
      update((s) => ({
        ...s,
        observations: s.observations.map((o) => (o.id === id ? { ...o, note: clean, tag: tagFor(clean) } : o)),
      }));
    }
    setEditingId(null);
  };
  const deleteNote = (id: string) => {
    update((s) => ({ ...s, observations: s.observations.filter((o) => o.id !== id) }));
    if (editingId === id) setEditingId(null);
  };
  const saveCueAsQuote = (cue: TranscriptCue) => {
    const quoted = `"${cue.text.replace(/^["“]+|["”]+$/g, "")}"`;
    if (mine.some((o) => o.note === quoted)) return;
    update((s) => ({
      ...s,
      observations: [...s.observations, { id: uid(), participantId: session.id, taskId: task.id, t: cue.t, tag: "quote", note: quoted, observer: s.observer || undefined }],
    }));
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
      <LivePreview on={recording !== "off" && recordingMode === "camera"} />
      <div className="s-head">
        <div>
          <p className="step">{study.title}</p>
          <h1 className="h1--sm">Session with {session.label}</h1>
        </div>
        <div className="s-tools">
          {recording !== "off" && <span className="rec" role="status"><span className="rec-dot" aria-hidden="true" />{recording === "paused" ? "Recording paused" : `Recording ${recordingMode === "audio" ? "audio" : recordingMode === "camera" ? "camera" : "screen"}`} <button type="button" className="link link--quiet" onClick={onStopRec}>Stop</button></span>}
          <button
            type="button"
            className={"btn btn--small cap-toggle" + (captionsOn ? " is-on" : "")}
            disabled={!speechSupported}
            title={speechSupported ? "Live speech-to-text captions in your browser" : "Live captions require Chrome, Edge, or Safari"}
            aria-pressed={captionsOn}
            onClick={() => setCaptionsOn((v) => !v)}
          >
            <MicIcon />{captionsOn ? "Captions on" : "Captions"}
          </button>
          <span className="clock" aria-label="Session time">{mmss(elapsed())}</span>
          <button type="button" className="link link--quiet" onClick={pause}>{live.since ? "Pause" : "Resume"}</button>
        </div>
      </div>

      {capErr && <p className="muted small cap-err" role="status">{capErr}</p>}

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
            <section key={`${k.id}-${live.ease ? "ease" : "task"}`} className="open enter" aria-labelledby="cur-task">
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
                  <form className="note-form note-form--row" onSubmit={save} autoComplete="off">
                    <label className="sr" htmlFor="note">Note</label>
                    <input ref={field} className="input" id="note" value={text} onChange={(e) => setText(e.target.value)} placeholder='Type a note, press Enter. Start with " for a quote.' />
                    <button type="submit" className="btn btn--small note-form__add" disabled={!text.trim()}>Add</button>
                  </form>
                  {mine.length > 0 && (
                    <ul className="notes notes--live">
                      {mine.map((x) => (
                        <li key={x.id}>
                          <time>{mmss(x.t)}</time>
                          {editingId === x.id ? (
                            <form
                              className="note-edit"
                              onSubmit={(e) => { e.preventDefault(); editNote(x.id, editDraft); }}
                            >
                              <input
                                className="input input--sm"
                                value={editDraft}
                                aria-label="Edit note"
                                autoFocus
                                onChange={(e) => setEditDraft(e.target.value)}
                                onBlur={() => editNote(x.id, editDraft)}
                                onKeyDown={(e) => { if (e.key === "Escape") setEditingId(null); }}
                              />
                            </form>
                          ) : (
                            <button
                              type="button"
                              className={"note-txt" + (isQuote(x) ? " q" : "")}
                              title="Click to edit note"
                              onClick={() => { setEditingId(x.id); setEditDraft(x.note); }}
                            >
                              {x.note}
                            </button>
                          )}
                          <button type="button" className="unsort" onClick={() => deleteNote(x.id)} aria-label="Delete note" title="Delete note">×</button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {captionsOn && (
                    <div className="cap-box" aria-live="polite">
                      <div className="cap-box__h">
                        <span><span className="rec-dot rec-dot--pulse" aria-hidden="true" />Live captions</span>
                        <span className="muted small">Click any line to save as a quote</span>
                      </div>
                      {interim && <p className="cap-interim">{interim}</p>}
                      {recentCues.length > 0 ? (
                        <ul className="cap-list">
                          {recentCues.map((cue) => {
                            const saved = mine.some((o) => o.note === `"${cue.text.replace(/^["“]+|["”]+$/g, "")}"`);
                            return (
                              <li key={cue.id}>
                                <time>{mmss(cue.t)}</time>
                                <span>{cue.text}</span>
                                <button type="button" className="link" disabled={saved} onClick={() => saveCueAsQuote(cue)}>
                                  {saved ? "Saved ✓" : "+ Quote"}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : !interim ? (
                        <p className="muted small">Listening… spoken sentences appear here.</p>
                      ) : null}
                    </div>
                  )}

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
      {confirmEnd ? (
        <div className="confirm end-confirm" role="alert">
          <p>End session with {session.label} now? {recording !== "off" ? "This will also stop the recording." : "Unfinished tasks will be left unrated."}</p>
          <div className="actions actions--tight">
            <button type="button" className="btn btn--small btn--primary" onClick={onEnd}>End session</button>
            <button type="button" className="link" onClick={() => setConfirmEnd(false)}>Keep going</button>
          </div>
        </div>
      ) : (
        <p className="end-early"><button type="button" className="link link--quiet" onClick={() => setConfirmEnd(true)}>End the session now</button></p>
      )}
    </>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="3" width="6" height="9" rx="3" />
      <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5M7.5 17.5h5" />
    </svg>
  );
}

/* Live camera preview while recording with the camera. Muted, so it never echoes. */
function LivePreview({ on }: { on: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.srcObject = on ? liveStream() : null;
    if (on) void el.play().catch(() => {});
  }, [on]);
  if (!on || !liveStream()) return null;
  return (
    <figure className={"uk-live" + (small ? " is-small" : "")} aria-label="Live camera preview">
      <video ref={v} muted playsInline autoPlay />
      <figcaption>
        <span className="uk-live__dot" aria-hidden="true" />Live
        <button type="button" onClick={() => setSmall((x) => !x)} aria-label={small ? "Make preview bigger" : "Make preview smaller"}>{small
          ? <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 3h4v4M13 3L8.5 7.5M7 13H3V9M3 13l4.5-4.5" /></svg>
          : <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 7H9V3M9 7l4.5-4.5M3 9h4v4M7 9l-4.5 4.5" /></svg>}</button>
      </figcaption>
    </figure>
  );
}
