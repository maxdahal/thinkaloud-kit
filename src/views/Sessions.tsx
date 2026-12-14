import { useEffect, useRef, useState } from "react";
import type { Outcome, Session, Study, TranscriptCue } from "../types";
import { uid } from "../store";
import { isExactCueQuoted, susGrade, susScore } from "../logic";
import { notesMarkdown } from "../exporters";
import { parseTranscript } from "../transcript";
import { Mark, OUT_LABEL, closeOnBackdrop, isQuote, mins, mmss, plural, tagFor, type Say, type Update } from "../shared";
import { SusForm } from "./Extras";

const OUTCOME_OPTS: { id: "" | Outcome; label: string }[] = [
  { id: "", label: "Not reached" },
  { id: "pass", label: "Passed" },
  { id: "struggle", label: "Struggled" },
  { id: "fail", label: "Failed" },
  { id: "skipped", label: "Skipped" },
];

const EASE_LABELS: Record<number, string> = {
  1: "Ease 1/7 (very difficult)",
  2: "Ease 2/7",
  3: "Ease 3/7",
  4: "Ease 4/7 (neutral)",
  5: "Ease 5/7",
  6: "Ease 6/7",
  7: "Ease 7/7 (very easy)",
};

/* Every session in one list. Open one to edit outcomes, ease ratings, SUS answers,
   add/edit/copy notes task by task, or import a Zoom/Meet/Teams transcript (.vtt, .srt, .txt). */
export function Sessions({ study, liveId, initialOpenId, next, update, say, onStart, onResume, onDelete, onPlay }: {
  study: Study;
  liveId: string | null;
  initialOpenId?: string | null;
  next: string;
  update: Update;
  say: Say;
  onStart: () => void;
  onResume: (label: string) => void;
  onDelete: (sid: string) => void;
  onPlay: (sid: string, t: number) => void;
}) {
  const [del, setDel] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(() => (initialOpenId && study.sessions.some((x) => x.id === initialOpenId) ? initialOpenId : null));
  const [trOpen, setTrOpen] = useState<string | null>(null);
  const [pasteFor, setPasteFor] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [trFilter, setTrFilter] = useState("");
  const [targetTask, setTargetTask] = useState<Record<string, string>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteDraft, setEditNoteDraft] = useState("");
  const [addingNoteKey, setAddingNoteKey] = useState<string | null>(null); // `${sid}:${tid}`
  const [newNoteDraft, setNewNoteDraft] = useState("");
  const [susForId, setSusForId] = useState<string | null>(null);
  const trFileRef = useRef<HTMLInputElement>(null);
  const trTargetSession = useRef<string | null>(null);

  useEffect(() => {
    if (initialOpenId && study.sessions.some((x) => x.id === initialOpenId)) {
      setOpen(initialOpenId);
    }
  }, [initialOpenId, study.sessions]);

  const list = [...study.sessions].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

  const setOutcome = (sid: string, tid: string, val: "" | Outcome) => {
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => {
        if (x.id !== sid) return x;
        const outcomes = { ...x.outcomes };
        if (val) outcomes[tid] = val;
        else delete outcomes[tid];
        return { ...x, outcomes };
      }),
    }));
  };

  const setEase = (sid: string, tid: string, raw: string) => {
    const num = Number(raw);
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => {
        if (x.id !== sid) return x;
        const seq = { ...(x.seq ?? {}) };
        if (num >= 1 && num <= 7) seq[tid] = num;
        else delete seq[tid];
        return { ...x, seq: Object.keys(seq).length ? seq : undefined };
      }),
    }));
  };

  const saveSusFor = (sid: string, answers: number[]) => {
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => (x.id === sid ? { ...x, sus: answers } : x)),
    }));
    setSusForId(null);
    const score = susScore(answers);
    say(score !== null ? `Saved SUS score (${score} · Grade ${susGrade(score)}).` : "Saved SUS answers.");
  };

  const addManualNote = (sess: Session, tid: string) => {
    const clean = newNoteDraft.trim();
    if (!clean) return;
    update((s) => ({
      ...s,
      observations: [
        ...s.observations,
        {
          id: uid(),
          participantId: sess.id,
          taskId: tid,
          t: Math.max(0, Math.round(sess.durationSec || 0)),
          tag: tagFor(clean),
          note: clean,
          observer: s.observer || undefined,
        },
      ],
    }));
    setNewNoteDraft("");
    setAddingNoteKey(null);
  };

  const copySessionNotes = async (sess: Session) => {
    try {
      await navigator.clipboard.writeText(notesMarkdown(study, sess.id));
      say(`Copied notes for ${sess.label}.`);
    } catch {
      say("Couldn't copy notes in this browser.");
    }
  };

  const saveTranscript = (sid: string, raw: string) => {
    const cues = parseTranscript(raw);
    if (!cues.length) {
      say("Couldn't find any transcript lines in that file. Try a .vtt, .srt, or timestamped .txt file.");
      return;
    }
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => (x.id === sid ? { ...x, transcript: cues } : x)),
    }));
    setTrOpen(sid);
    setPasteFor(null);
    setPasteText("");
    say(`Imported ${plural(cues.length, "transcript line")}. Click any line to save it as a quote.`);
  };

  const removeTranscript = (sid: string) => {
    const before = study;
    const label = study.sessions.find((x) => x.id === sid)?.label ?? "session";
    update((s) => ({
      ...s,
      sessions: s.sessions.map((x) => (x.id === sid ? { ...x, transcript: undefined } : x)),
    }));
    if (trOpen === sid) setTrOpen(null);
    say(`Removed transcript from ${label}.`, { label: "Undo", run: () => update(() => before) });
  };

  const onTrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    const sid = trTargetSession.current;
    if (!f || !sid) return;
    try {
      saveTranscript(sid, await f.text());
    } catch {
      say("Couldn't read that transcript file.");
    }
  };

  const triggerFile = (sid: string) => {
    trTargetSession.current = sid;
    trFileRef.current?.click();
  };

  const quoteFromCue = (sess: Session, cue: TranscriptCue) => {
    const tid = targetTask[sess.id] || study.tasks[0]?.id;
    if (!tid) return;
    if (isExactCueQuoted(study.observations, sess.id, cue.text)) return;
    const quoted = `"${cue.text.replace(/^["“]+|["”]+$/g, "")}"`;
    update((s) => ({
      ...s,
      observations: [
        ...s.observations,
        { id: uid(), participantId: sess.id, taskId: tid, t: cue.t, tag: "quote", note: quoted, observer: s.observer || undefined },
      ],
    }));
    const taskTitle = study.tasks.find((t) => t.id === tid)?.title ?? "task";
    say(`Saved quote to "${taskTitle}".`);
  };

  const saveNoteEdit = (oid: string, nextText: string) => {
    const clean = nextText.trim();
    if (clean) {
      update((s) => ({
        ...s,
        observations: s.observations.map((o) => (o.id === oid ? { ...o, note: clean, tag: tagFor(clean) } : o)),
      }));
    }
    setEditingNoteId(null);
  };

  const deleteNote = (oid: string) => {
    const before = study;
    update((s) => ({ ...s, observations: s.observations.filter((o) => o.id !== oid) }));
    if (editingNoteId === oid) setEditingNoteId(null);
    say("Note deleted.", { label: "Undo", run: () => update(() => before) });
  };

  const isCueQuoted = (sid: string, cue: TranscriptCue) => isExactCueQuoted(study.observations, sid, cue.text);

  const susSession = susForId ? study.sessions.find((x) => x.id === susForId) ?? null : null;

  return (
    <>
      <input ref={trFileRef} type="file" accept=".vtt,.srt,.txt,text/vtt,text/plain" hidden onChange={(e) => void onTrFile(e)} />
      {!list.length ? (
        <div className="emptycard">
          <span className="avatar avatar--lg" aria-hidden="true">{avatarText(next)}</span>
          <b>No sessions yet</b>
          <span>Each participant appears here with task outcomes and notes.</span>
          <button type="button" className="btn btn--tonal" onClick={onStart}>+ Add participant</button>
        </div>
      ) : (
        <div className="slist slist--page">
          <div className="slist__head" aria-hidden="true">
            <span>Participant</span>
            <span className="slist__tasks">{study.tasks.map((t, i) => <span key={t.id} title={t.title}>{i + 1}</span>)}</span>
            <span>Notes</span><span>Score</span>
          </div>
          {list.map((x) => {
            const notes = study.observations.filter((o) => o.participantId === x.id);
            const sus = susScore(x.sus);
            const isOpen = open === x.id;
            const cues = x.transcript ?? [];
            const showTr = trOpen === x.id;
            const q = trFilter.trim().toLowerCase();
            const filteredCues = q
              ? cues.filter((c) => c.text.toLowerCase().includes(q) || (c.speaker ?? "").toLowerCase().includes(q))
              : cues;
            const pickedTask = targetTask[x.id] || study.tasks[0]?.id || "";
            return (
              <div key={x.id} className={"srow" + (isOpen ? " srow--open" : "")}>
                <button type="button" className="srow__btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)}>
                  <span className="srow__who">
                    <span className="avatar" aria-hidden="true">{avatarText(x.label)}</span>
                    <span>
                      <b>{x.label} {cues.length > 0 && <span className="tr-pill" title="Transcript attached">Transcript</span>}</b>
                      <span>{new Date(x.dateISO).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {x.done ? mins(x.durationSec) : "in progress"}</span>
                    </span>
                  </span>
                  <span className="slist__tasks">{study.tasks.map((t) => <Mark key={t.id} o={x.outcomes[t.id]} title={`${t.title}: ${x.outcomes[t.id] ? OUT_LABEL[x.outcomes[t.id]] : "not reached"}`} />)}</span>
                  <span className="srow__num">{notes.length}</span>
                  <span className="srow__num">{sus ?? "–"}</span>
                </button>
                <span className="srow__acts">
                  {!x.done && <button type="button" className={"btn btn--small " + (liveId === x.id ? "btn--live" : "")} onClick={() => onResume(x.label)}>{liveId === x.id ? "Back to it" : "Resume"}</button>}
                  {del === x.id
                    ? <><button type="button" className="btn btn--small btn--danger" onClick={() => { setDel(null); onDelete(x.id); }}>Delete {x.label}</button><button type="button" className="link link--quiet" onClick={() => setDel(null)}>Cancel</button></>
                    : <button type="button" className="uk-iconbtn uk-iconbtn--danger" aria-label={`Delete the session with ${x.label}`} title="Delete session" onClick={() => setDel(x.id)}><TrashIcon /></button>}
                </span>
                {isOpen && (
                  <div className="srow__body">
                    <div className="srow__tools">
                      <button type="button" className="btn btn--small" onClick={() => setSusForId(x.id)}>
                        {sus !== null ? `Edit SUS (${sus} · ${susGrade(sus)})` : "Add SUS questionnaire"}
                      </button>
                      <button type="button" className="btn btn--small" disabled={notes.length === 0} onClick={() => void copySessionNotes(x)}>
                        Copy session notes
                      </button>
                    </div>

                    {study.tasks.map((t, i) => {
                      const mine = notes.filter((o) => o.taskId === t.id).sort((a, b) => a.t - b.t);
                      const o = x.outcomes[t.id];
                      const ease = x.seq?.[t.id];
                      const addKey = `${x.id}:${t.id}`;
                      const isAdding = addingNoteKey === addKey;
                      return (
                        <div key={t.id} className="srow__task">
                          <div className="who who--edit">
                            <span className="who__title">
                              <Mark o={o} />
                              <span>{i + 1}. {t.title}</span>
                            </span>
                            <div className="who__ctrls">
                              <select
                                className="input input--sm srow__sel"
                                aria-label={`Outcome for ${x.label}, Task ${i + 1} ${t.title}`}
                                value={o ?? ""}
                                onChange={(e) => setOutcome(x.id, t.id, e.target.value as "" | Outcome)}
                              >
                                {OUTCOME_OPTS.map((opt) => (
                                  <option key={opt.id || "none"} value={opt.id}>{opt.label}</option>
                                ))}
                              </select>
                              <select
                                className={"input input--sm srow__sel srow__sel--ease" + (ease ? "" : " is-empty")}
                                aria-label={`Ease rating (1 to 7) for ${x.label}, Task ${i + 1} ${t.title}`}
                                title="Single Ease Question (1 = very difficult, 7 = very easy)"
                                value={ease ?? ""}
                                onChange={(e) => setEase(x.id, t.id, e.target.value)}
                              >
                                <option value="">Rate ease (1–7)</option>
                                {[1, 2, 3, 4, 5, 6, 7].map((v) => (
                                  <option key={v} value={v}>{EASE_LABELS[v]}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="link link--quiet srow__addbtn"
                                onClick={() => {
                                  setAddingNoteKey(isAdding ? null : addKey);
                                  setNewNoteDraft("");
                                }}
                              >
                                {isAdding ? "Cancel" : "+ Add note"}
                              </button>
                            </div>
                          </div>

                          {isAdding && (
                            <form
                              className="note-form note-form--row srow__addform"
                              onSubmit={(e) => { e.preventDefault(); addManualNote(x, t.id); }}
                            >
                              <label className="sr" htmlFor={`addnote-${addKey}`}>Add note for {t.title}</label>
                              <input
                                id={`addnote-${addKey}`}
                                className="input input--sm"
                                value={newNoteDraft}
                                autoFocus
                                onChange={(e) => setNewNoteDraft(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Escape") setAddingNoteKey(null); }}
                                placeholder='Type a note or start with " for a quote'
                              />
                              <button type="submit" className="btn btn--small btn--tonal" disabled={!newNoteDraft.trim()}>Add</button>
                            </form>
                          )}

                          {mine.length > 0 && (
                            <ul className="notes notes--sess">
                              {mine.map((n) => (
                                <li key={n.id}>
                                  <time>{mmss(n.t)}</time>
                                  {editingNoteId === n.id ? (
                                    <form className="note-edit" onSubmit={(e) => { e.preventDefault(); saveNoteEdit(n.id, editNoteDraft); }}>
                                      <input
                                        className="input input--sm"
                                        value={editNoteDraft}
                                        aria-label="Edit note"
                                        autoFocus
                                        onChange={(e) => setEditNoteDraft(e.target.value)}
                                        onBlur={() => saveNoteEdit(n.id, editNoteDraft)}
                                        onKeyDown={(e) => { if (e.key === "Escape") setEditingNoteId(null); }}
                                      />
                                    </form>
                                  ) : (
                                    <button
                                      type="button"
                                      className={"note-txt" + (isQuote(n) ? " q" : "")}
                                      title="Click to edit note"
                                      onClick={() => { setEditingNoteId(n.id); setEditNoteDraft(n.note); }}
                                    >
                                      {n.note}
                                    </button>
                                  )}
                                  <span className="note-acts">
                                    {!!x.recordings?.length && <button type="button" className="link link--quiet" onClick={() => onPlay(x.id, n.t)}>Play</button>}
                                    <button type="button" className="unsort" onClick={() => deleteNote(n.id)} aria-label="Delete note" title="Delete note">×</button>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}

                    {/* Transcript import & click-to-quote drawer */}
                    <div className="tr-bar">
                      {cues.length > 0 ? (
                        <>
                          <button type="button" className="btn btn--small" onClick={() => setTrOpen(showTr ? null : x.id)}>
                            {showTr ? "Hide transcript" : `Open transcript (${cues.length})`}
                          </button>
                          <button type="button" className="link link--quiet" onClick={() => triggerFile(x.id)}>Replace file</button>
                          <button type="button" className="link link--quiet link--danger-hover" onClick={() => removeTranscript(x.id)}>Remove transcript</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn btn--small" onClick={() => triggerFile(x.id)}>Import transcript (.vtt / .srt)</button>
                          <button type="button" className="link link--quiet" onClick={() => { setPasteFor(pasteFor === x.id ? null : x.id); setPasteText(""); }}>
                            {pasteFor === x.id ? "Cancel paste" : "or paste text"}
                          </button>
                        </>
                      )}
                    </div>

                    {pasteFor === x.id && (
                      <div className="tr-paste">
                        <label className="sr" htmlFor={"trp-" + x.id}>Paste transcript</label>
                        <textarea
                          id={"trp-" + x.id}
                          className="input"
                          rows={4}
                          value={pasteText}
                          onChange={(e) => setPasteText(e.target.value)}
                          placeholder={"Paste Zoom/Meet VTT, SRT, or lines like:\n[02:14] P1: I couldn't find the filter button."}
                        />
                        <div className="actions actions--tight">
                          <button type="button" className="btn btn--small btn--tonal" disabled={!pasteText.trim()} onClick={() => saveTranscript(x.id, pasteText)}>
                            Import lines
                          </button>
                        </div>
                      </div>
                    )}

                    {showTr && cues.length > 0 && (
                      <div className="tr-drawer">
                        <div className="tr-drawer__head">
                          <input
                            className="input input--sm tr-search"
                            value={trFilter}
                            onChange={(e) => setTrFilter(e.target.value)}
                            placeholder="Filter transcript…"
                            aria-label="Filter transcript"
                          />
                          <label className="tr-task-pick">
                            <span>Save quotes to:</span>
                            <select
                              className="input input--sm"
                              value={pickedTask}
                              onChange={(e) => setTargetTask((prev) => ({ ...prev, [x.id]: e.target.value }))}
                            >
                              {study.tasks.map((t, i) => <option key={t.id} value={t.id}>{i + 1}. {t.title}</option>)}
                            </select>
                          </label>
                        </div>
                        <ul className="tr-cues">
                          {filteredCues.map((cue) => {
                            const quoted = isCueQuoted(x.id, cue);
                            return (
                              <li key={cue.id} className={"tr-cue" + (quoted ? " is-quoted" : "")}>
                                <time>{mmss(cue.t)}</time>
                                <div className="tr-cue__txt">
                                  {cue.speaker && <b>{cue.speaker}</b>}
                                  <span>{cue.text}</span>
                                </div>
                                <button
                                  type="button"
                                  className={"btn btn--small tr-quote-btn" + (quoted ? " is-quoted" : "")}
                                  disabled={quoted}
                                  onClick={() => quoteFromCue(x, cue)}
                                >
                                  {quoted ? "Quoted ✓" : "+ Quote"}
                                </button>
                              </li>
                            );
                          })}
                          {filteredCues.length === 0 && <li className="muted small">No lines match "{trFilter}".</li>}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {susSession && (
        <SessionSusDialog
          session={susSession}
          onSave={(answers) => saveSusFor(susSession.id, answers)}
          onClose={() => setSusForId(null)}
        />
      )}
    </>
  );
}

function SessionSusDialog({ session, onSave, onClose }: {
  session: Session;
  onSave: (answers: number[]) => void;
  onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog dialog--wide dialog--sus" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="sus-dlg-h">
      <h2 id="sus-dlg-h">SUS questionnaire · {session.label}</h2>
      <p className="muted">1 means strongly disagree, 5 strongly agree.</p>
      <SusForm initial={session.sus} onSave={onSave} onSkip={() => dlg.current?.close()} />
    </dialog>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" />
    </svg>
  );
}

/* A circle fits one or two characters: the participant number, or initials. */
function avatarText(label: string) {
  const n = label.match(/\d+/);
  if (n) return n[0];
  return label.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
}
