import { useEffect, useRef, useState } from "react";
import type { Observation, Study } from "../types";
import { uid } from "../store";
import { studySus, taskStats } from "../logic";
import { briefMarkdown, outcomeCounts } from "../exporters";
import { Icon, Mark, OUT_LABEL, everyonePassed, isQuote, isSorted, mmss, plural, type Say, type Update } from "../shared";

/* Review: one task open at a time. Tick notes that describe the same problem and name them:
   that's a finding. Tasks everyone passed fold away, since there's nothing to sort. */
export function Review({ study, update, say, onPlay, onBack }: {
  study: Study; update: Update; say: Say; onPlay: (sessionId: string, t: number) => void; onBack?: () => void;
}) {
  const sessions = study.sessions.filter((x) => x.done || Object.keys(x.outcomes).length);
  const N = sessions.length;
  const toSort = (taskId: string) => (everyonePassed(study, taskId) ? [] : study.observations.filter((o) => o.taskId === taskId && !isSorted(study, o)));
  const firstOpen = () => study.tasks.find((t) => toSort(t.id).length)?.id ?? null;
  const [open, setOpen] = useState<string | null>(firstOpen);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const shown = useRef<string | null>(null);
  const enter = shown.current !== open;
  useEffect(() => { shown.current = open; });
  useEffect(() => { if (sel.size === 1) nameField.current?.focus(); }, [sel.size]);

  const left = study.tasks.reduce((a, t) => a + toSort(t.id).length, 0);
  const all = taskStats(study);
  const sus = studySus(study);
  const label = (pid: string) => study.sessions.find((x) => x.id === pid)?.label ?? pid;
  const hasRec = (pid: string) => !!study.sessions.find((x) => x.id === pid)?.recordings?.length;

  const ranked = study.groups
    .map((g) => ({ g, ppl: new Set(study.observations.filter((o) => o.groupId === g.id).map((o) => o.participantId)).size, task: study.tasks.find((t) => t.id === g.taskId)?.title ?? "" }))
    .sort((a, b) => b.ppl - a.ppl);
  const jump = (taskId: string) => { setOpen(taskId); setSel(new Set()); requestAnimationFrame(() => document.getElementById("sort")?.scrollIntoView({ behavior: "smooth" })); };
  const toggleOpen = (id: string) => { setOpen(open === id ? null : id); setSel(new Set()); setName(""); };
  const pick = (id: string, on: boolean) => setSel((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  const makeFinding = (e: React.FormEvent) => {
    e.preventDefault();
    const title = name.trim();
    if (!title || !open) { nameField.current?.focus(); return; }
    const gid = uid();
    update((s) => ({ ...s, groups: [...s.groups, { id: gid, taskId: open, title }], observations: s.observations.map((o) => (sel.has(o.id) ? { ...o, groupId: gid } : o)) }));
    setSel(new Set()); setName("");
  };
  const addTo = (gid: string) => {
    update((s) => ({ ...s, observations: s.observations.map((o) => (sel.has(o.id) ? { ...o, groupId: gid } : o)) }));
    setSel(new Set()); setName("");
  };
  const unsort = (oid: string) => update((s) => ({ ...s, observations: s.observations.map((o) => (o.id === oid ? { ...o, groupId: undefined } : o)) }));
  const removeFinding = (gid: string) => {
    const before = study;
    update((s) => ({ ...s, groups: s.groups.filter((g) => g.id !== gid), observations: s.observations.map((o) => (o.groupId === gid ? { ...o, groupId: undefined } : o)) }));
    say("Finding removed. Its notes are back in the list.", { label: "Undo", run: () => update(() => before) });
  };
  const rename = (gid: string, title: string) => { if (title.trim()) update((s) => ({ ...s, groups: s.groups.map((g) => (g.id === gid ? { ...g, title: title.trim() } : g)) })); setRenaming(null); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(briefMarkdown(study)); say("Report copied. Paste it into a doc or an email."); }
    catch { say("Couldn't copy here. Use Backup & export to download the report."); }
  };

  const noteLine = (o: Observation, extra?: React.ReactNode) => (
    <>
      <time>{mmss(o.t)}</time>
      <span className={isQuote(o) ? "q" : ""}>{o.note}</span>
      {hasRec(o.participantId) && <button type="button" className="play" onClick={(e) => { e.preventDefault(); onPlay(o.participantId, o.t); }} aria-label={`Play the recording at ${mmss(o.t)}`}><Icon n="play" size={12} /></button>}
      {extra}
    </>
  );

  return (
    <>
      <div className="stats stats--review">
        <Stat n={all.rate === null ? "–" : `${all.rate}%`} label="of tasks passed" sub={`${all.pass} of ${all.total} attempts`} />
        <Stat n={String(N)} label={N === 1 ? "person tested" : "people tested"} sub={`${plural(study.observations.length, "note")}`} />
        <Stat n={String(study.groups.length)} label={study.groups.length === 1 ? "finding" : "findings"} sub={left ? `${left} notes still to sort` : "all notes sorted"} />
        {all.seq !== null && <Stat n={String(all.seq)} label="average ease" sub="out of 7" />}
        {sus && <Stat n={String(Math.round(sus.avg))} label="usability score" sub={sus.avg >= 68 ? "above average (68)" : "below average (68)"} />}
      </div>

      <section className="panel rsec">
        <div className="panel__h"><h2>Top findings</h2><span className="muted small">people who ran into it</span></div>
        {ranked.length ? (
          <ol className="flist">
            {ranked.map(({ g, ppl, task }) => (
              <li key={g.id}>
                <button type="button" className="flist__btn" onClick={() => jump(g.taskId)}>
                  <span className="flist__t"><b>{g.title}</b><span>{task}</span></span>
                  <span className="flist__bar" aria-hidden="true"><i style={{ width: `${(ppl / Math.max(1, N)) * 100}%` }} /></span>
                  <span className="flist__n">{ppl}/{N}</span>
                </button>
              </li>
            ))}
          </ol>
        ) : <p className="empty">No findings yet. Sort notes below to make your first one.</p>}
      </section>

      <section className="panel rsec">
        <div className="panel__h"><h2>Results by task</h2><span className="legend"><Mark o="pass" />Passed <Mark o="struggle" />Struggled <Mark o="fail" />Failed</span></div>
        <div className="rgrid-wrap">
          <table className="rgrid">
            <thead><tr><th scope="col">Task</th>{sessions.map((x) => <th scope="col" key={x.id}>{x.label}</th>)}<th scope="col">Passed</th></tr></thead>
            <tbody>
              {study.tasks.map((t, i) => {
                const st = taskStats(study, t.id);
                return (
                  <tr key={t.id}>
                    <th scope="row"><span className="rgrid__n">{i + 1}</span>{t.title}</th>
                    {sessions.map((x) => <td key={x.id}><Mark o={x.outcomes[t.id]} title={`${x.label}: ${x.outcomes[t.id] ? OUT_LABEL[x.outcomes[t.id]] : "not reached"}`} /></td>)}
                    <td className="rgrid__p">{st.rate === null ? "–" : `${st.rate}%`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <h2 className="sort-h" id="sort">Sort notes into findings</h2>
      <p className="r-sum r-sum--top">{left ? `${plural(left, "note")} to sort. Open a task, tick notes about the same problem, and name it.` : "Every note is in a finding. Open a task to change them."}</p>

      <div className="list list--review">
        {study.tasks.map((t, ti) => {
          const st = taskStats(study, t.id);
          const c = outcomeCounts(study, t.id);
          const fs = study.groups.filter((g) => g.taskId === t.id);
          const un = study.observations.filter((o) => o.taskId === t.id && !isSorted(study, o));
          const passed = everyonePassed(study, t.id);
          const meta = passed ? "Everyone passed ✓" : un.length ? `${plural(un.length, "note")} to sort` : fs.length ? `${plural(fs.length, "finding")} ✓` : "Nothing to sort ✓";
          const isOpen = open === t.id;
          return (
            <div key={t.id}>
              {!isOpen && (
                <button type="button" className="rv-row" aria-expanded={false} onClick={() => toggleOpen(t.id)}>
                  <span className="r-title">{ti + 1}. {t.title}</span>
                  <span className="dots" aria-label={`${c.pass} passed, ${c.struggle} struggled, ${c.fail} failed`}>
                    {sessions.map((x) => <Mark key={x.id} o={x.outcomes[t.id]} title={`${x.label}: ${x.outcomes[t.id] ? OUT_LABEL[x.outcomes[t.id]] : "not reached"}`} />)}
                  </span>
                  <span className={"r-meta" + (passed || !un.length ? " ok" : "")}>{meta}</span>
                </button>
              )}
              {isOpen && (
                <section className={"open" + (enter ? " enter" : "")} aria-labelledby={"rv" + t.id}>
                  <div className="open__top">
                    <p className="open__n">Task {ti + 1} of {study.tasks.length}</p>
                    <button type="button" className="link link--quiet" onClick={() => toggleOpen(t.id)}>Close</button>
                  </div>
                  <h2 id={"rv" + t.id}>{t.title}</h2>
                  <p className="success success--top">
                    {c.pass} passed · {c.struggle} struggled · {c.fail} failed{c.skipped ? ` · ${c.skipped} skipped` : ""}
                    {st.seq !== null && ` · ease ${st.seq} of 7`}
                  </p>

                  {fs.length > 0 && <p className="sub">Findings</p>}
                  {fs.map((g) => {
                    const notes = study.observations.filter((o) => o.groupId === g.id);
                    const ppl = [...new Set(notes.map((o) => label(o.participantId)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                    return (
                      <div className="fnd" key={g.id}>
                        {renaming === g.id
                          ? <form onSubmit={(e) => { e.preventDefault(); rename(g.id, (e.currentTarget.elements.namedItem("t") as HTMLInputElement).value); }}><input className="input input--sm" name="t" defaultValue={g.title} aria-label="Finding name" autoFocus onBlur={(e) => rename(g.id, e.target.value)} /></form>
                          : <b>{g.title}</b>}
                        <span className="fnd__meta">{ppl.length} of {N} people · {ppl.join(", ")} · <button type="button" className="link link--quiet" onClick={() => setRenaming(g.id)}>Rename</button> · <button type="button" className="link link--quiet" onClick={() => removeFinding(g.id)}>Remove</button></span>
                        <ul className="notes notes--fnd">
                          {notes.map((o) => <li key={o.id}><span className="who-tag">{label(o.participantId)}</span>{noteLine(o, <button type="button" className="unsort" onClick={() => unsort(o.id)} aria-label="Take this note out of the finding">×</button>)}</li>)}
                        </ul>
                      </div>
                    );
                  })}

                  {un.length > 0 ? (
                    <>
                      <p className="sub">{fs.length ? "Still to sort" : "Notes from each person"}</p>
                      <p className="hint">{passed ? "Everyone passed, so there's nothing you have to sort here." : "Tick notes that describe the same problem, then name it."}</p>
                      {sessions.map((x) => {
                        const mine = un.filter((o) => o.participantId === x.id).sort((a, b) => a.t - b.t);
                        if (!mine.length) return null;
                        const o = x.outcomes[t.id];
                        return (
                          <div key={x.id}>
                            <div className="who"><Mark o={o} />{x.label}<span className="o">{o ? OUT_LABEL[o] : "Not reached"}{x.seq?.[t.id] ? ` · ease ${x.seq[t.id]}/7` : ""}</span></div>
                            <ul className="pick">
                              {mine.map((n) => <li key={n.id}><label><input type="checkbox" checked={sel.has(n.id)} onChange={(e) => pick(n.id, e.target.checked)} />{noteLine(n)}</label></li>)}
                            </ul>
                          </div>
                        );
                      })}
                    </>
                  ) : <p className="hint hint--done">Every note for this task is in a finding.</p>}

                  {sel.size > 0 && (
                    <div className="group" role="region" aria-label="Make a finding">
                      <p className="group__h">{plural(sel.size, "note")} selected</p>
                      <form onSubmit={makeFinding}>
                        <label className="sr" htmlFor="fname">Finding</label>
                        <input ref={nameField} className="input" id="fname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name the problem, e.g. Missed the filter" />
                        <button type="submit" className="btn btn--primary btn--small">Save finding</button>
                      </form>
                      {fs.length > 0 && <div className="group__or">or add to {fs.map((g) => <button key={g.id} type="button" className="chipbtn" onClick={() => addTo(g.id)}>{g.title}</button>)}</div>}
                    </div>
                  )}

                  {!un.length && firstOpen() && (
                    <div className="finish finish--end"><button type="button" className="btn btn--small" onClick={() => { setOpen(firstOpen()); setSel(new Set()); }}>Next task to sort</button></div>
                  )}
                </section>
              )}
            </div>
          );
        })}
      </div>

      <div className="report-end">
        <p>{left ? "You can copy the report now, or after sorting the rest." : "Everything is sorted. Your report is ready."}</p>
        <div className="actions actions--tight">
          <button type="button" className={"btn" + (left ? "" : " btn--primary")} onClick={copy}>Copy report</button>
          {onBack && <button type="button" className="btn btn--text" onClick={onBack}>Back</button>}
        </div>
      </div>
    </>
  );
}

function Stat({ n, label, sub }: { n: string; label: string; sub: string }) {
  return <div className="stat"><b>{n}</b><span className="stat__l">{label}</span><span className="stat__s">{sub}</span></div>;
}
