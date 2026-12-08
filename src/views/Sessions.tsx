import { useState } from "react";
import type { Study } from "../types";
import { susScore } from "../logic";
import { Mark, OUT_LABEL, isQuote, mins, mmss } from "../shared";

/* Every session in one list. Open one to read its notes, task by task. */
export function Sessions({ study, liveId, onStart, onResume, onDelete, onPlay }: { study: Study; liveId: string | null; onStart: () => void; onResume: (label: string) => void; onDelete: (sid: string) => void; onPlay: (sid: string, t: number) => void }) {
  const [del, setDel] = useState<string | null>(null);
  const list = [...study.sessions].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  const [open, setOpen] = useState<string | null>(null);
  const done = list.filter((x) => x.done).length;
  return (
    <>
      {list.length > 0 && <p className="r-sum r-sum--top">{done} of {list.length} finished · open a row to read that person's notes</p>}
      {!list.length ? (
        <div className="emptycard">
          <span className="avatar avatar--lg" aria-hidden="true">P1</span>
          <b>No sessions yet</b>
          <span>Each person you test with gets a row here, with how every task went.</span>
          <button type="button" className="btn btn--primary" onClick={onStart}>Start the first session</button>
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
            return (
              <div key={x.id} className={"srow" + (isOpen ? " srow--open" : "")}>
                <button type="button" className="srow__btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)}>
                  <span className="srow__who">
                    <span className="avatar" aria-hidden="true">{x.label.replace(/^P/, "")}</span>
                    <span><b>{x.label}</b><span>{new Date(x.dateISO).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {x.done ? mins(x.durationSec) : "in progress"}</span></span>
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
                            <ul className="notes">
                              {mine.map((n) => (
                                <li key={n.id}><time>{mmss(n.t)}</time><span className={isQuote(n) ? "q" : ""}>{n.note}</span>
                                  {!!x.recordings?.length && <button type="button" className="link link--quiet" onClick={() => onPlay(x.id, n.t)}>Play</button>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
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
