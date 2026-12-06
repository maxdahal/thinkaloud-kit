import { useEffect, useRef, useState } from "react";
import type { Group, Observation, Study } from "../types";
import { OUTCOMES, TAGS } from "../types";
import { fmt, uid } from "../store";
import { briefMarkdown, download, frequency, groupCells, outcomeCounts, participants, rainbowCsv, reportHtml, slug } from "../exporters";
import { rankedFindings, SEVERITY, severityLabel, studySus, susGrade, taskStats } from "../logic";
import type { Toast, Update } from "../App";
import { I, MARK } from "../icons";

interface Props {
  study: Study;
  update: Update;
  say: (t: Toast) => void;
  onBackup: () => void;
  onPlay: (sessionId: string, t: number) => void;
}

const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function SynthesisView({ study, update, say, onBackup, onPlay }: Props) {
  const [tab, setTab] = useState<"sheet" | "brief">("sheet");
  const [open, setOpen] = useState<string | null>(null); // "groupId:participant"
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const ps = participants(study);

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") { setOpen(null); setMenu(false); }
        return;
      }
      const el = e.target as HTMLElement;
      if (!el.closest(".pop") && !el.closest(".cell-btn")) setOpen(null);
      if (menuRef.current && !menuRef.current.contains(el)) setMenu(false);
    };
    addEventListener("mousedown", close);
    addEventListener("keydown", close);
    return () => { removeEventListener("mousedown", close); removeEventListener("keydown", close); };
  }, []);

  const ungrouped = study.observations.filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId)).sort((a, b) => a.taskId.localeCompare(b.taskId) || a.participantId.localeCompare(b.participantId, undefined, { numeric: true }) || a.t - b.t);

  const newRow = (o: Observation) => {
    const g: Group = { id: uid(), taskId: o.taskId, title: o.note.replace(/^"|"$/g, "").slice(0, 80) };
    update((s) => ({ ...s, groups: [...s.groups, g], observations: s.observations.map((x) => (x.id === o.id ? { ...x, groupId: g.id } : x)) }));
  };
  const addTo = (o: Observation, gid: string) => update((s) => ({ ...s, observations: s.observations.map((x) => (x.id === o.id ? { ...x, groupId: gid } : x)) }));
  const unGroup = (o: Observation) => update((s) => ({ ...s, observations: s.observations.map((x) => (x.id === o.id ? { ...x, groupId: undefined } : x)) }));
  const setSeverity = (id: string, v: number) => update((s) => ({ ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, severity: (v || undefined) as typeof g.severity } : g)) }));
  const hasVideo = (pid: string, t: number) => !!study.sessions.find((x) => x.id === pid)?.recordings?.some((r) => r.start <= t);
  const renameGroup = (id: string, title: string) => update((s) => ({ ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, title } : g)) }));
  const deleteGroup = (g: Group) => {
    update((s) => ({ ...s, groups: s.groups.filter((x) => x.id !== g.id), observations: s.observations.map((o) => (o.groupId === g.id ? { ...o, groupId: undefined } : o)) }));
    say({ text: "Row removed. Its notes are back in Ungrouped." });
  };

  const md = briefMarkdown(study);
  const copyBrief = async () => say({ text: (await copy(md)) ? "Brief copied as Markdown" : "Couldn't copy here. Use Export → Brief instead." });

  return (
    <div className="plate-page synthesis">
      <header className="syn-top">
        <h1 className="display">{study.title}</h1>
        <span className="row">
          <div className="menu-wrap" ref={menuRef}>
            <button type="button" className="btn" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu((m) => !m)}>Export <I n="chevron" size={14} /></button>
            {menu && (
              <div className="menu" role="menu">
                <button role="menuitem" type="button" onClick={() => { download(`${slug(study.title)}-rainbow-sheet.csv`, rainbowCsv(study), "text/csv"); setMenu(false); say({ text: "Rainbow sheet downloaded (.csv)" }); }}>Rainbow sheet (.csv)</button>
                <button role="menuitem" type="button" onClick={() => { download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html"); setMenu(false); say({ text: "Report downloaded. Open it to read, print or save as PDF." }); }}>Report (.html, printable)</button>
                <button role="menuitem" type="button" onClick={() => { download(`${slug(study.title)}-brief.md`, md, "text/markdown"); setMenu(false); say({ text: "Brief downloaded (.md)" }); }}>Research brief (.md)</button>
                <button role="menuitem" type="button" onClick={() => { onBackup(); setMenu(false); }}>Full backup (.json)</button>
              </div>
            )}
          </div>
          <button type="button" className="btn" onClick={copyBrief}>Copy brief</button>
        </span>
      </header>
      {(() => {
        const ts = taskStats(study);
        const sus = studySus(study);
        return (
          <div className="stats" role="list" aria-label="Findings at a glance">
            <div className="stat" role="listitem"><span>Participants</span><b>{participants(study).length}</b><small>{study.sessions.filter((x) => x.done).length} sessions finished</small></div>
            <div className="stat accent" role="listitem"><span>Task success</span><b>{ts.rate === null ? "–" : ts.rate + "%"}</b><small>{ts.total ? `${ts.pass} of ${ts.total} attempts passed` : "No outcomes yet"}</small></div>
            <div className="stat" role="listitem"><span>SUS score</span><b>{sus ? sus.avg : "–"}</b><small>{sus ? `Grade ${susGrade(sus.avg)} · ${sus.n} response${sus.n > 1 ? "s" : ""} · 68 is average` : "Asked when a session ends"}</small></div>
            <div className="stat" role="listitem"><span>Ease (SEQ)</span><b>{ts.seq ?? "–"}{ts.seq !== null && <em> / 7</em>}</b><small>{ts.seqN ? `${ts.seqN} ratings · 5.5 is average` : "Rated after each task"}</small></div>
          </div>
        );
      })()}

      <section className="syn-head">
        <div className="tabs" role="tablist" aria-label="Findings views">
          <button type="button" role="tab" aria-selected={tab === "sheet"} onClick={() => setTab("sheet")}>Rainbow sheet</button>
          <button type="button" role="tab" aria-selected={tab === "brief"} onClick={() => setTab("brief")}>Research brief</button>
        </div>
      </section>

      {tab === "sheet" ? (
        <>
          <section className="ungrouped">
            <h2 className="h-md">Ungrouped notes <span className="count">{ungrouped.length}</span></h2>
            <p className="muted small ug-help">Sort each note into a finding row on the rainbow sheet below.</p>
            {ungrouped.length === 0 ? (
              <p className="muted small">Every note is in a row.</p>
            ) : (
              <ul>
                {ungrouped.map((o) => {
                  const options = study.groups.filter((g) => g.taskId === o.taskId);
                  const ti = study.tasks.findIndex((t) => t.id === o.taskId);
                  return (
                    <li key={o.id}>
                      <span className="mono muted small meta">{o.participantId} · T{ti + 1} · {fmt(o.t)}</span>
                      <span className={"tagchip t-" + o.tag}><I n={MARK[o.tag]} size={11} />{tagLabel(o.tag)}</span>
                      <p>{o.note}{o.observer && <span className="muted small"> · {o.observer}</span>}</p>
                      <span className="ug-actions">
                        <button type="button" className="link small" onClick={() => newRow(o)}>New row</button>
                        {options.length > 0 && (
                          <select className="add-to" aria-label="Add to an existing row" value="" onChange={(e) => e.target.value && addTo(o, e.target.value)}>
                            <option value="">Add to row…</option>
                            {options.map((g) => <option key={g.id} value={g.id}>{g.title.slice(0, 48)}</option>)}
                          </select>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {ps.length === 0 ? (
            <p className="muted">Run a session first. Each participant becomes a column here.</p>
          ) : (
            <>
            <p className="key-row" aria-label="Cell key">{TAGS.map((t) => <span key={t.id}><i className={"sw t-" + t.id}><I n={MARK[t.id]} size={11} /></i>{t.label}</span>)}<span className="muted">Each cell shows when it happened. Click it to read the note.</span></p>
            <div className="sheet-plate">
            <div className="sheet-scroll">
              <table className="sheet">
                <thead>
                  <tr>
                    <th scope="col" className="f-col">Finding</th>
                    {ps.map((p) => <th key={p} scope="col" className="mono p-col">{p}</th>)}
                    <th scope="col" className="mono fq-col">Freq</th>
                  </tr>
                </thead>
                <tbody>
                  {study.tasks.map((t, ti) => {
                    const gs = study.groups.filter((g) => g.taskId === t.id).sort((a, b) => frequency(study, b) - frequency(study, a));
                    return [
                      <tr key={t.id + "-h"} className="task-h"><td colSpan={ps.length + 2}><span className="pin">Task {ti + 1} · {t.title}</span></td></tr>,
                      gs.length === 0 ? (
                        <tr key={t.id + "-e"}><td colSpan={ps.length + 2} className="muted small empty-row">No rows yet. Use "New row" on a note below.</td></tr>
                      ) : (
                        gs.map((g) => {
                          const cells = groupCells(study, g);
                          const f = Object.keys(cells).length;
                          return (
                            <tr key={g.id}>
                              <td className="f-col">
                                <div className="f-cell">
                                  <textarea className="f-title" rows={1} aria-label="Finding" value={g.title} onChange={(e) => renameGroup(g.id, e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
                                  <select className={"sev sev-" + (g.severity ?? 0)} aria-label={`Severity of: ${g.title}`} title="How bad is it?" value={g.severity ?? 0} onChange={(e) => setSeverity(g.id, Number(e.target.value))}>
                                    <option value={0}>Severity…</option>
                                    {SEVERITY.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.help}</option>)}
                                  </select>
                                  <button type="button" className="icon-btn del" aria-label={`Remove row: ${g.title}`} onClick={() => deleteGroup(g)}><I n="close" size={14} /></button>
                                </div>
                              </td>
                              {ps.map((p) => {
                                const obs = cells[p] || [];
                                const key = g.id + ":" + p;
                                return (
                                  <td key={p} className={"p-col" + (obs.length === 0 && !study.sessions.find((x) => x.label === p)?.done ? " open" : "")}>
                                    {obs.length > 0 && (
                                      <div className="cell">
                                        <button type="button" className={"cell-btn mono t-" + obs[0].tag} aria-expanded={open === key} aria-label={`${p}: ${tagLabel(obs[0].tag)}, ${obs.length} note${obs.length > 1 ? "s" : ""}, first at ${fmt(obs[0].t)}`} onClick={() => setOpen(open === key ? null : key)}>
                                          <I n={MARK[obs[0].tag]} size={11} />{fmt(obs[0].t)}{obs.length > 1 && <sup>+{obs.length - 1}</sup>}
                                        </button>
                                        {open === key && (
                                          <div className="pop" role="dialog" aria-label={`Notes from ${p}`}>
                                            {obs.map((o) => (
                                              <div key={o.id} className="pop-item">
                                                <div className="pop-top">
                                                  <span className="mono muted small">{p} · {fmt(o.t)}{o.observer ? " · " + o.observer : ""}</span>
                                                  <span className={"tagchip t-" + o.tag}><I n={MARK[o.tag]} size={11} />{tagLabel(o.tag)}</span>
                                                </div>
                                                <p>{o.note}</p>
                                                <span className="row pop-actions">
                                                  {hasVideo(o.participantId, o.t) && <button type="button" className="link small" onClick={() => { setOpen(null); onPlay(o.participantId, o.t); }}><I n="play" size={12} /> Play this moment</button>}
                                                  <button type="button" className="link small" onClick={() => unGroup(o)}>Move back to Ungrouped</button>
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="mono fq-col"><span className="fq"><span className="fq-bar" style={{ width: (f / ps.length) * 40 + "px" }} />{f}/{ps.length}</span></td>
                            </tr>
                          );
                        })
                      ),
                    ];
                  })}
                </tbody>
              </table>
            </div>
            </div>
            </>
          )}

        </>
      ) : (
        <Brief study={study} />
      )}
    </div>
  );
}

function Brief({ study }: { study: Study }) {
  const ps = participants(study);
  const n = ps.length || 1;
  const ranked = rankedFindings(study, (g) => frequency(study, g));
  const sus = studySus(study);
  const quotes = study.observations.filter((o) => o.tag === "quote");
  return (
    <div className="brief">
      {study.goal && <p className="goal">{study.goal}</p>}
      <p className="muted">{ps.length} participants · {study.tasks.length} tasks · {study.observations.length} observations</p>

      {sus && <p className="sus-line">System Usability Scale: <b>{sus.avg}</b> (grade {susGrade(sus.avg)}) from {sus.n} participant{sus.n > 1 ? "s" : ""}. 68 is average.</p>}

      <h2 className="h-md">Task outcomes</h2>
      <ul className="outcomes">
        {study.tasks.map((t, i) => {
          const c = outcomeCounts(study, t.id);
          const total = OUTCOMES.reduce((a, o) => a + c[o.id], 0) || 1;
          return (
            <li key={t.id}>
              <span className="oc-name">{i + 1}. {t.title}{taskStats(study, t.id).seq !== null && <span className="muted small"> · ease {taskStats(study, t.id).seq}/7</span>}</span>
              <span className="stack" aria-label={OUTCOMES.map((o) => `${c[o.id]} ${o.label.toLowerCase()}`).join(", ")}>
                {OUTCOMES.map((o) => c[o.id] > 0 && <span key={o.id} className={"seg t-" + o.id} style={{ width: (c[o.id] / total) * 100 + "%" }}>{c[o.id]}</span>)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="legend small muted">{OUTCOMES.map((o) => <span key={o.id}><i className={"sw t-" + o.id}><I n={MARK[o.id]} size={11} /></i>{o.label}</span>)}</p>

      <h2 className="h-md">Top findings</h2>
      {ranked.length === 0 ? <p className="muted">Group notes into rows on the Rainbow sheet to see findings here.</p> : (
        <ol className="findings">
          {ranked.map((r) => (
            <li key={r.g.id}>
              <span className="fi-title">{r.g.severity ? <span className={"sev-pill sev-" + r.g.severity}>{severityLabel(r.g.severity)}</span> : null}{r.g.title}</span>
              <span className="muted small">{r.t?.title}</span>
              <span className="fq wide"><span className="fq-bar" style={{ width: (r.f / n) * 120 + "px" }} /><b className="mono">{r.f} of {ps.length}</b></span>
            </li>
          ))}
        </ol>
      )}

      {quotes.length > 0 && (
        <>
          <h2 className="h-md">Quotes</h2>
          <ul className="quotes">
            {quotes.map((q) => <li key={q.id}><blockquote>{q.note}</blockquote><span className="mono muted small">{q.participantId} · {study.tasks.find((t) => t.id === q.taskId)?.title}</span></li>)}
          </ul>
        </>
      )}
    </div>
  );
}
