import { useRef, useState } from "react";
import type { Session, Study, TranscriptCue } from "../types";
import { uid } from "../store";
import { susScore } from "../logic";
import { parseTranscript } from "../transcript";
import { Mark, OUT_LABEL, isQuote, mins, mmss, plural, tagFor, type Say, type Update } from "../shared";

/* Every session in one list. Open one to read its notes task by task, or import a
   Zoom/Meet/Teams transcript (.vtt, .srt, .txt) and click lines to save verbatim quotes. */
export function Sessions({ study, liveId, next, update, say, onStart, onResume, onDelete, onPlay }: {
  study: Study;
  liveId: string | null;
  next: string;
  update: Update;
  say: Say;
  onStart: () => void;
  onResume: (label: string) => void;
  onDelete: (sid: string) => void;
  onPlay: (sid: string, t: number) => void;
}) {
  const [del, setDel] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [trOpen, setTrOpen] = useState<string | null>(null);
  const [pasteFor, setPasteFor] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [trFilter, setTrFilter] = useState("");
  const [targetTask, setTargetTask] = useState<Record<string, string>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteDraft, setEditNoteDraft] = useState("");
  const trFileRef = useRef<HTMLInputElement>(null);
  const trTargetSession = useRef<string | null>(null);

  const list = [...study.sessions].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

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
    const quoted = `"${cue.text.replace(/^["“]+|["”]+$/g, "")}"`;
    const exists = study.observations.some((o) => o.participantId === sess.id && o.note === quoted);
    if (exists) return;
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

  const isCueQuoted = (sid: string, cue: TranscriptCue) => {
    const quoted = `"${cue.text.replace(/^["“]+|["”]+$/g, "")}"`;
    return study.observations.some((o) => o.participantId === sid && (o.note === quoted || o.note.includes(cue.text)));
  };

  return (
    <>
      <input ref={trFileRef} type="file" accept=".vtt,.srt,.txt,text/vtt,text/plain" hidden onChange={(e) => void onTrFile(e)} />
      {!list.length ? (
        <div className="emptycard">
          <span className="avatar avatar--lg" aria-hidden="true">{next}</span>
          <b>No sessions yet</b>
          <span>Each person you test with gets a row here, with how every task went and all of your notes.</span>
          <button type="button" className="btn btn--primary" onClick={onStart}>+ Start session {next}</button>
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
                    <span className="avatar" aria-hidden="true">{x.label.replace(/^P/, "")}</span>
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
                  {!x.done && <button type="button" className="btn btn--small btn--primary" onClick={() => onResume(x.label)}>{liveId === x.id ? "Back to it" : "Resume"}</button>}
                  {del === x.id
                    ? <><button type="button" className="btn btn--small btn--danger" onClick={() => { setDel(null); onDelete(x.id); }}>Delete {x.label}</button><button type="button" className="link link--quiet" onClick={() => setDel(null)}>Cancel</button></>
                    : <button type="button" className="iconbtn iconbtn--quiet" aria-label={`Delete the session with ${x.label}`} title="Delete session" onClick={() => setDel(x.id)}><TrashIcon /></button>}
                </span>
                {isOpen && (
                  <div className="srow__body">
                    {study.tasks.map((t, i) => {
                      const mine = notes.filter((o) => o.taskId === t.id).sort((a, b) => a.t - b.t);
                      const o = x.outcomes[t.id];
                      return (
                        <div key={t.id} className="srow__task">
                          <p className="who"><Mark o={o} />{i + 1}. {t.title}<span className="o">{o ? OUT_LABEL[o] : "Not reached"}{x.seq?.[t.id] ? ` · ease ${x.seq[t.id]}/7` : ""}</span></p>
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
                          <button type="button" className="btn btn--small btn--primary" disabled={!pasteText.trim()} onClick={() => saveTranscript(x.id, pasteText)}>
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
    </>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" />
    </svg>
  );
}
