import { useState } from "react";
import type { Study } from "../types";
import { studySus, taskStats } from "../logic";
import { outcomeCounts } from "../exporters";
import { Icon, Mark, OUT_LABEL, everyonePassed, isQuote, isSorted, mmss, plural } from "../shared";

/* Step 4: Clean executive Results report.
   Compact metric strip → Rainbow Sheet matrix → Ranked Key Findings with expandable evidence.
   Note-sorting lives cleanly in Step 3 (Sort notes), never mixed into the report. */
export function Review({ study, onPlay, onEditInSort }: {
  study: Study;
  onPlay: (sessionId: string, t: number) => void;
  onEditInSort: (taskId?: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const sessions = study.sessions.filter((x) => x.done || Object.keys(x.outcomes).length);
  const N = sessions.length;
  const toSort = (taskId: string) => (everyonePassed(study, taskId) ? [] : study.observations.filter((o) => o.taskId === taskId && !isSorted(study, o)));
  const left = study.tasks.reduce((a, t) => a + toSort(t.id).length, 0);
  const all = taskStats(study);
  const sus = studySus(study);
  const label = (pid: string) => study.sessions.find((x) => x.id === pid)?.label ?? pid;
  const hasRec = (pid: string) => !!study.sessions.find((x) => x.id === pid)?.recordings?.length;

  const ranked = study.groups
    .map((g) => {
      const notes = study.observations.filter((o) => o.groupId === g.id).sort((a, b) => a.t - b.t);
      const ppl = [...new Set(notes.map((o) => label(o.participantId)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const taskIdx = study.tasks.findIndex((t) => t.id === g.taskId);
      const task = study.tasks[taskIdx]?.title ?? "";
      return { g, notes, ppl, count: ppl.length, taskIdx, task };
    })
    .sort((a, b) => b.count - a.count);

  return (
    <>
      {left > 0 && (
        <div className="notice-strip" role="status">
          <span>{plural(left, "note")} still unsorted across your sessions.</span>
          <button type="button" className="link" onClick={() => onEditInSort()}>Open Sort notes →</button>
        </div>
      )}

      {/* Unified compact KPI bar */}
      <section className="kpi-strip" aria-label="Study summary">
        <div className="kpi">
          <span className="kpi__l">Task pass rate</span>
          <b className="kpi__v">{all.rate === null ? "–" : `${all.rate}%`}</b>
          <span className="kpi__s">{all.pass} of {all.total} attempts</span>
        </div>
        <div className="kpi">
          <span className="kpi__l">Participants</span>
          <b className="kpi__v">{N}</b>
          <span className="kpi__s">{plural(study.observations.length, "note")} captured</span>
        </div>
        <div className="kpi">
          <span className="kpi__l">Findings</span>
          <b className="kpi__v">{study.groups.length}</b>
          <span className="kpi__s">{left ? `${plural(left, "note")} unsorted` : "All notes sorted"}</span>
        </div>
        {all.seq !== null && (
          <div className="kpi">
            <span className="kpi__l">Average ease</span>
            <b className="kpi__v">{all.seq}<span className="kpi__unit">/7</span></b>
            <span className="kpi__s">Post-task rating</span>
          </div>
        )}
        {sus && (
          <div className="kpi">
            <span className="kpi__l">Usability score</span>
            <b className="kpi__v">{Math.round(sus.avg)}</b>
            <span className="kpi__s">{sus.avg >= 68 ? "Above average (68)" : "Below average (68)"}</span>
          </div>
        )}
      </section>

      {/* Section 1: Rainbow Sheet — Results by task */}
      <section className="panel rsec">
        <div className="panel__h panel__h--wrap">
          <div>
            <h2>Results by task</h2>
            <p className="panel__sub">How each participant completed every task</p>
          </div>
          <span className="legend">
            <span><Mark o="pass" />Passed</span>
            <span><Mark o="struggle" />Struggled</span>
            <span><Mark o="fail" />Failed</span>
          </span>
        </div>
        <div className="rgrid-wrap">
          <table className="rgrid rgrid--v2">
            <thead>
              <tr>
                <th scope="col">Task</th>
                {sessions.map((x) => <th scope="col" key={x.id}>{x.label}</th>)}
                <th scope="col" className="rgrid__rate-h">Pass rate</th>
              </tr>
            </thead>
            <tbody>
              {study.tasks.map((t, i) => {
                const st = taskStats(study, t.id);
                const c = outcomeCounts(study, t.id);
                const total = Math.max(1, c.pass + c.struggle + c.fail);
                return (
                  <tr key={t.id}>
                    <th scope="row">
                      <span className="rgrid__n">{i + 1}</span>
                      <span className="rgrid__name">{t.title}</span>
                    </th>
                    {sessions.map((x) => (
                      <td key={x.id}>
                        <Mark o={x.outcomes[t.id]} title={`${x.label}: ${x.outcomes[t.id] ? OUT_LABEL[x.outcomes[t.id]] : "not reached"}`} />
                      </td>
                    ))}
                    <td className="rgrid__rate">
                      <div className="rate-cell">
                        <span className="rate-bar" aria-hidden="true">
                          <i className="rate-bar__pass" style={{ width: `${(c.pass / total) * 100}%` }} />
                          <i className="rate-bar__struggle" style={{ width: `${(c.struggle / total) * 100}%` }} />
                          <i className="rate-bar__fail" style={{ width: `${(c.fail / total) * 100}%` }} />
                        </span>
                        <span className="rate-num">{st.rate === null ? "–" : `${st.rate}%`}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Key Findings */}
      <section className="panel rsec">
        <div className="panel__h panel__h--wrap">
          <div>
            <h2>Key findings</h2>
            <p className="panel__sub">Ranked by how many participants experienced each pattern · Click a row to inspect notes</p>
          </div>
          <button type="button" className="link" onClick={() => onEditInSort()}>Edit in Sort notes</button>
        </div>

        {ranked.length > 0 ? (
          <ol className="rlist">
            {ranked.map(({ g, notes, ppl, count, taskIdx, task }) => {
              const isOpen = expanded === g.id;
              const pct = Math.round((count / Math.max(1, N)) * 100);
              return (
                <li key={g.id} className={"rfnd" + (isOpen ? " is-open" : "")}>
                  <button
                    type="button"
                    className="rfnd__btn"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : g.id)}
                  >
                    <div className="rfnd__main">
                      <b>{g.title}</b>
                      <div className="rfnd__sub">
                        {task && <span>Task {taskIdx + 1}: {task}</span>}
                        <span className="pchips">
                          {ppl.map((p) => <span key={p} className="pchip">{p}</span>)}
                        </span>
                      </div>
                    </div>
                    <div className="rfnd__meter">
                      <span className="flist__bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
                      <span className="rfnd__n">{count}/{N}</span>
                      <span className={"acc__chev rfnd__chev" + (isOpen ? " is-open" : "")} aria-hidden="true" />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="rfnd__body">
                      <ul className="notes notes--fnd">
                        {notes.map((o) => (
                          <li key={o.id}>
                            <span className="who-tag">{label(o.participantId)}</span>
                            <time>{mmss(o.t)}</time>
                            <span className={isQuote(o) ? "q" : ""}>{o.note}</span>
                            {hasRec(o.participantId) && (
                              <button type="button" className="play" onClick={() => onPlay(o.participantId, o.t)} aria-label={`Play the recording at ${mmss(o.t)}`}>
                                <Icon n="play" size={12} />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      <div className="rfnd__foot">
                        <button type="button" className="link link--quiet" onClick={() => onEditInSort(g.taskId)}>
                          Edit finding in Sort notes →
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="emptycard emptycard--inline">
            <b>No findings grouped yet</b>
            <span>Sort your session notes into findings so they appear in this report.</span>
            <button type="button" className="btn btn--small btn--primary" onClick={() => onEditInSort()}>Go to Sort notes</button>
          </div>
        )}
      </section>

      <p className="muted small results-foot">
        {study.completedAt
          ? `Marked done on ${new Date(study.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}. Use Done above anytime to export or revisit your wrap-up checklist.`
          : "Everything saves in this browser. Click Done at the top right to export your report or mark this test complete."}
      </p>
    </>
  );
}
