import { useEffect, useState } from "react";
import type { Study, StudyMeta } from "../types";
import { loadStudy } from "../store";
import { activeGroups, countedSessions, severityLabel, studySus, susGrade, taskStats } from "../logic";
import { outcomeCounts } from "../exporters";
import { Icon, Mark, OUT_LABEL, everyonePassed, isQuote, isSorted, mmss, plural } from "../shared";

/* Step 4: Clean executive Results report.
   Compact metric strip → optional Before/After Round Comparison → Rainbow Sheet matrix →
   Prioritized Key Findings (Severity × People) with Recommendations & Highlight Reel playback. */
export function Review({ study, otherStudies, onPlay, onPlayReel, onEditInSort }: {
  study: Study;
  otherStudies: StudyMeta[];
  onPlay: (sessionId: string, t: number) => void;
  onPlayReel: (groupId: string) => void;
  onEditInSort: (taskId?: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"priority" | "freq">("priority");
  const [compareId, setCompareId] = useState<string>("");
  const [baseline, setBaseline] = useState<Study | null>(null);

  useEffect(() => {
    if (!compareId) { setBaseline(null); return; }
    let cancelled = false;
    loadStudy(compareId).then((loaded) => { if (!cancelled) setBaseline(loaded); });
    return () => { cancelled = true; };
  }, [compareId]);

  const sessions = countedSessions(study);
  const N = sessions.length;
  const toSort = (taskId: string) => (everyonePassed(study, taskId) ? [] : study.observations.filter((o) => o.taskId === taskId && !isSorted(study, o)));
  const left = study.tasks.reduce((a, t) => a + toSort(t.id).length, 0);
  const all = taskStats(study);
  const sus = studySus(study);
  const label = (pid: string) => study.sessions.find((x) => x.id === pid)?.label ?? pid;
  const hasRec = (pid: string) => !!study.sessions.find((x) => x.id === pid)?.recordings?.length;
  const validFindings = activeGroups(study);

  const ranked = validFindings
    .map((g) => {
      const notes = study.observations.filter((o) => o.groupId === g.id).sort((a, b) => a.t - b.t);
      const ppl = [...new Set(notes.map((o) => label(o.participantId)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const taskIdx = study.tasks.findIndex((t) => t.id === g.taskId);
      const task = study.tasks[taskIdx]?.title ?? "";
      const reelClips = notes.filter((o) => hasRec(o.participantId)).length;
      return { g, notes, ppl, count: ppl.length, taskIdx, task, reelClips };
    })
    .sort((a, b) => sortBy === "priority"
      ? (b.g.severity ?? 0) - (a.g.severity ?? 0) || b.count - a.count
      : b.count - a.count || (b.g.severity ?? 0) - (a.g.severity ?? 0));

  const baseAll = baseline ? taskStats(baseline) : null;
  const baseSus = baseline ? studySus(baseline) : null;
  const deltaText = (cur: number | null, prev: number | null, suffix = "") => {
    if (cur === null || prev === null) return null;
    const diff = Math.round((cur - prev) * 10) / 10;
    return { diff, text: `${diff > 0 ? "+" : ""}${diff}${suffix}` };
  };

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
          <b className="kpi__v">{validFindings.length}</b>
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
            <span className="kpi__s">Grade {susGrade(sus.avg)} · {sus.avg >= 68 ? "Above avg" : "Below avg"}</span>
          </div>
        )}
      </section>

      {/* Before/After Round Comparison (when other saved tests exist) */}
      {otherStudies.length > 0 && (
        <section className="panel rsec cmp-panel" aria-label="Round comparison">
          <div className="panel__h panel__h--wrap">
            <div>
              <h2>Compare with an earlier round</h2>
              <p className="panel__sub">Benchmark pass rate, ease, and SUS against any saved test</p>
            </div>
            <div className="cmp-ctrl">
              <label className="sr" htmlFor="cmp-select">Baseline study</label>
              <select
                id="cmp-select"
                className="input cmp-select"
                value={compareId}
                onChange={(e) => setCompareId(e.target.value)}
              >
                <option value="">Select a saved test…</option>
                {otherStudies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title || "Untitled test"} ({plural(m.sessions, "session")})
                  </option>
                ))}
              </select>
              {compareId && (
                <button type="button" className="link link--quiet" onClick={() => setCompareId("")}>Clear</button>
              )}
            </div>
          </div>

          {baseline && baseAll && (
            <div className="cmp-body">
              <div className="cmp-deltas">
                {(() => {
                  const d = deltaText(all.rate, baseAll.rate, "%");
                  return (
                    <div className="cmp-stat">
                      <span>Pass rate</span>
                      <b>{baseAll.rate === null ? "–" : `${baseAll.rate}%`} → {all.rate === null ? "–" : `${all.rate}%`}</b>
                      {d && <em className={"delta " + (d.diff > 0 ? "delta--up" : d.diff < 0 ? "delta--down" : "")}>{d.text}</em>}
                    </div>
                  );
                })()}
                {(all.seq !== null || baseAll.seq !== null) && (() => {
                  const d = deltaText(all.seq, baseAll.seq);
                  return (
                    <div className="cmp-stat">
                      <span>Avg ease (1–7)</span>
                      <b>{baseAll.seq ?? "–"} → {all.seq ?? "–"}</b>
                      {d && <em className={"delta " + (d.diff > 0 ? "delta--up" : d.diff < 0 ? "delta--down" : "")}>{d.text}</em>}
                    </div>
                  );
                })()}
                {(sus || baseSus) && (() => {
                  const d = deltaText(sus ? Math.round(sus.avg) : null, baseSus ? Math.round(baseSus.avg) : null);
                  return (
                    <div className="cmp-stat">
                      <span>SUS score</span>
                      <b>{baseSus ? Math.round(baseSus.avg) : "–"} → {sus ? Math.round(sus.avg) : "–"}</b>
                      {d && <em className={"delta " + (d.diff > 0 ? "delta--up" : d.diff < 0 ? "delta--down" : "")}>{d.text}</em>}
                    </div>
                  );
                })()}
              </div>

              {(() => {
                const matchedRows = study.tasks.map((t, i) => {
                  const key = t.title.trim().toLowerCase();
                  const match = key ? baseline.tasks.find((bt) => bt.title.trim().toLowerCase() === key) : undefined;
                  const curSt = taskStats(study, t.id);
                  const prevSt = match ? taskStats(baseline, match.id) : null;
                  const d = deltaText(curSt.rate, prevSt?.rate ?? null, "%");
                  return { t, i, match, curSt, prevSt, d };
                });
                const anyMatched = matchedRows.some((r) => !!r.match);
                return (
                  <div className="cmp-tasks">
                    {!anyMatched ? (
                      <p className="muted small">Tasks in these two studies have different titles, so only overall study metrics are compared.</p>
                    ) : (
                      matchedRows.map(({ t, i, match, curSt, prevSt, d }) => (
                        <div key={t.id} className="cmp-trow">
                          <span className="cmp-trow__name"><b>{i + 1}.</b> {t.title}</span>
                          <span className="cmp-trow__vals">
                            {match ? (
                              <>
                                <span className="muted">{prevSt?.rate === null || prevSt === null ? "–" : `${prevSt.rate}%`}</span>
                                <span className="muted" aria-hidden="true">→</span>
                                <b>{curSt.rate === null ? "–" : `${curSt.rate}%`}</b>
                              </>
                            ) : (
                              <span className="muted small">No matching task</span>
                            )}
                          </span>
                          <span className="cmp-trow__d">
                            {d ? <em className={"delta " + (d.diff > 0 ? "delta--up" : d.diff < 0 ? "delta--down" : "")}>{d.text}</em> : <span className="muted">–</span>}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </section>
      )}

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
        {N > 0 ? (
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
        ) : (
          <div className="emptycard emptycard--inline">
            <b>No session outcomes yet</b>
            <span>Run at least one session to see task pass rates here.</span>
          </div>
        )}
      </section>

      {/* Section 2: Key Findings */}
      <section className="panel rsec">
        <div className="panel__h panel__h--wrap">
          <div>
            <h2>Key findings</h2>
            <p className="panel__sub">Click any finding to inspect evidence, recommendations, or video clips</p>
          </div>
          <div className="rfnd-tools">
            <div className="seg" role="group" aria-label="Sort findings by">
              <button type="button" className={"seg__b" + (sortBy === "priority" ? " is-on" : "")} aria-pressed={sortBy === "priority"} onClick={() => setSortBy("priority")}>Priority</button>
              <button type="button" className={"seg__b" + (sortBy === "freq" ? " is-on" : "")} aria-pressed={sortBy === "freq"} onClick={() => setSortBy("freq")}>Most frequent</button>
            </div>
            <button type="button" className="link" onClick={() => onEditInSort()}>Edit in Sort</button>
          </div>
        </div>

        {ranked.length > 0 ? (
          <ol className="rlist">
            {ranked.map(({ g, notes, ppl, count, taskIdx, task, reelClips }) => {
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
                      <div className="rfnd__title-row">
                        {g.severity && <span className={"sev-tag sev-tag--" + g.severity}>{severityLabel(g.severity)}</span>}
                        <b>{g.title}</b>
                      </div>
                      <div className="rfnd__sub">
                        {task && <span>Task {taskIdx + 1}: {task}</span>}
                        <span className="pchips">
                          {ppl.map((p) => <span key={p} className="pchip">{p}</span>)}
                        </span>
                        {reelClips > 0 && <span className="reel-chip">▶ {plural(reelClips, "clip")}</span>}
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
                      {g.recommendation && (
                        <div className="rec-box rec-box--report">
                          <span className="rec-box__k">Recommendation</span>
                          <span className="rec-box__v">{g.recommendation}</span>
                        </div>
                      )}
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
                        {reelClips > 0 && (
                          <button type="button" className="btn btn--small btn--primary" onClick={() => onPlayReel(g.id)}>
                            <Icon n="play" size={11} />Play highlight reel ({reelClips})
                          </button>
                        )}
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
    </>
  );
}
