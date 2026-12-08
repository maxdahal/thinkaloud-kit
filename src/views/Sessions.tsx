import { useState } from "react";
import type { Study } from "../types";
import { studySus, susScore, taskStats } from "../logic";
import { Mark, OUT_LABEL, isQuote, mins, mmss, plural } from "../shared";

/* Every session in one list. Open one to read its notes, task by task. */
export function Sessions({ study, liveId, onStart, onResume, onDelete, onPlay }: { study: Study; liveId: string | null; onStart: () => void; onResume: (label: string) => void; onDelete: (sid: string) => void; onPlay: (sid: string, t: number) => void }) {
  const [del, setDel] = useState<string | null>(null);
  const list = [...study.sessions].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  const [open, setOpen] = useState<string | null>(null);
  const done = list.filter((x) => x.done).length;
  const all = taskStats(study);
  const sus = studySus(study);
  return (
    <>
      {done > 0 && (
        <>
          <div className="stats">
            <Stat n={all.rate === null ? "–" : `${all.rate}%`} label="tasks passed" sub={`${all.pass} of ${all.total} attempts`} />
            <Stat n={String(study.observations.length)} label="notes" sub={plural(study.groups.length, "finding")} />
            {all.seq !== null && <Stat n={String(all.seq)} label="average ease" sub="out of 7" />}
            {sus && <Stat n={String(Math.round(sus.avg))} label="usability score" sub={sus.avg >= 68 ? "above average (68)" : "below average (68)"} />}
          </div>
          <section className="panel panel--tasks">
            <div className="panel__h"><h2>How each task went</h2></div>
            <ol className="tlist">
              {study.tasks.map((t, i) => {
                const st = taskStats(study, t.id);
                return (
                  <li key={t.id}>
                    <span className="tlist__n">{i + 1}</span>
                    <span className="tlist__t">{t.title}</span>
                    <span className="tlist__bar" aria-label={st.rate === null ? "Not run yet" : `${st.rate}% passed`}>{st.rate !== null && <i style={{ width: `${st.rate}%` }} />}</span>
                    <span className="tlist__p">{st.rate === null ? "–" : `${st.rate}%`}</span>
                  </li>
                );
              })}
            </ol>
          </section>
          <h2 className="home-sub home-sub--sm">People</h2>
        </>
      )}
      {!list.length ? (
        <div className="emptycard">
          <span className="avatar avatar--lg" aria-hidden="true">P1</span>
          <b>No sessions yet</b>
          <span>Each person you test with gets a row here, with how every task went.</span>
          <button type="button" className="btn btn--primary" onClick={onStart}>Start the first session</button>
        </div>
      ) : (
        <div className={"slist slist--page" + (done ? " slist--after" : "")}>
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

function Stat({ n, label, sub }: { n: string; label: string; sub: string }) {
  return <div className="stat"><b>{n}</b><span className="stat__l">{label}</span><span className="stat__s">{sub}</span></div>;
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" />
    </svg>
  );
}
