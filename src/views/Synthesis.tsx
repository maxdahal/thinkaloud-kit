import { useEffect, useState } from "react";
import type { Group, Observation, Study } from "../types";
import { OUTCOMES, TAGS } from "../types";
import { fmt, uid } from "../store";
import { briefMarkdown, download, frequency, groupCells, outcomeCounts, participants, rainbowCsv, reportHtml, slug } from "../exporters";
import { rankedFindings, SEVERITY, severityLabel, studySus, susGrade, taskStats } from "../logic";
import type { Toast, Update } from "../App";
import { I, MARK } from "../icons";
import { AssistChip, Button, IconButton, Menu, Tabs } from "../ui";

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
  const ps = participants(study);

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") setOpen(null);
        return;
      }
      const el = e.target as HTMLElement;
      if (!el.closest(".pop") && !el.closest(".cell-btn")) setOpen(null);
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
    <div className="page synthesis">
      <header className="page-head syn-top">
        <div>
          <h2 className="md-headline-medium">{study.title}</h2>
          <p className="md-body-large muted">Sort each note into a finding, then read the brief.</p>
        </div>
        <span className="row">
          <Button variant="tonal" icon="content_copy" onClick={copyBrief}>Copy brief</Button>
          <Menu
            label="Export"
            trigger={(open) => <Button variant="filled" trailingIcon="arrow_drop_down" aria-haspopup="menu" onClick={open}>Export</Button>}
            items={[
              { label: "Rainbow sheet (.csv)", icon: "table_view", run: () => { download(`${slug(study.title)}-rainbow-sheet.csv`, rainbowCsv(study), "text/csv"); say({ text: "Rainbow sheet downloaded (.csv)" }); } },
              { label: "Report (.html, printable)", icon: "description", run: () => { download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html"); say({ text: "Report downloaded. Open it to read, print or save as PDF." }); } },
              { label: "Research brief (.md)", icon: "article", run: () => { download(`${slug(study.title)}-brief.md`, md, "text/markdown"); say({ text: "Brief downloaded (.md)" }); } },
              "divider",
              { label: "Full backup (.json)", icon: "backup", run: onBackup },
            ]}
          />
        </span>
      </header>
      {(() => {
        const ts = taskStats(study);
        const sus = studySus(study);
        return (
          <ul className="stats" aria-label="Findings at a glance">
            <li className="card outlined stat"><span className="md-label-large muted">Participants</span><b className="md-display-small">{participants(study).length}</b><small className="md-body-medium muted">{study.sessions.filter((x) => x.done).length} sessions finished</small></li>
            <li className="card stat accent"><span className="md-label-large">Task success</span><b className="md-display-small">{ts.rate === null ? "–" : ts.rate + "%"}</b><small className="md-body-medium">{ts.total ? `${ts.pass} of ${ts.total} attempts passed` : "No outcomes yet"}</small></li>
            <li className="card outlined stat"><span className="md-label-large muted">SUS score</span><b className="md-display-small">{sus ? sus.avg : "–"}</b><small className="md-body-medium muted">{sus ? `Grade ${susGrade(sus.avg)} · ${sus.n} response${sus.n > 1 ? "s" : ""} · 68 is average` : "Asked when a session ends"}</small></li>
            <li className="card outlined stat"><span className="md-label-large muted">Ease (SEQ)</span><b className="md-display-small">{ts.seq ?? "–"}{ts.seq !== null && <em className="md-title-medium"> / 7</em>}</b><small className="md-body-medium muted">{ts.seqN ? `${ts.seqN} ratings · 5.5 is average` : "Rated after each task"}</small></li>
          </ul>
        );
      })()}

      <section className="syn-head">
        <Tabs label="Findings views" value={tab} onValue={setTab} tabs={[{ id: "sheet", label: "Rainbow sheet", icon: "table_view" }, { id: "brief", label: "Research brief", icon: "article" }]} />
      </section>

      {tab === "sheet" ? (
        <>
          <section className="ungrouped">
            <div className="section-head">
              <h3 className="md-title-large">Ungrouped notes <span className="pill accent">{ungrouped.length}</span></h3>
              <span className="md-body-medium muted">Start a new row or add each note to an existing one.</span>
            </div>
            {ungrouped.length === 0 ? (
              <p className="md-body-medium muted">Every note is in a row.</p>
            ) : (
              <ul className="list card outlined">
                {ungrouped.map((o) => {
                  const options = study.groups.filter((g) => g.taskId === o.taskId);
                  const ti = study.tasks.findIndex((t) => t.id === o.taskId);
                  return (
                    <li key={o.id} className="list-item ug-item">
                      <span className={"pill t-" + o.tag}><I n={MARK[o.tag]} size={16} />{tagLabel(o.tag)}</span>
                      <span className="list-text">
                        <span className="md-body-large">{o.note}</span>
                        <span className="md-body-medium muted mono">{o.participantId} · Task {ti + 1} · {fmt(o.t)}{o.observer ? " · " + o.observer : ""}</span>
                      </span>
                      <span className="list-trail">
                        <AssistChip label="New row" icon="add" onClick={() => newRow(o)} />
                        {options.length > 0 && (
                          <Menu
                            label="Add to an existing row"
                            trigger={(open) => <AssistChip label="Add to row" icon="playlist_add" aria-haspopup="menu" onClick={open} />}
                            items={options.map((g) => ({ label: g.title.slice(0, 60), run: () => addTo(o, g.id) }))}
                          />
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
            <p className="key-row md-body-medium" aria-label="Cell key">{TAGS.map((t) => <span key={t.id} className={"pill t-" + t.id}><I n={MARK[t.id]} size={16} />{t.label}</span>)}<span className="muted">Each cell shows when it happened. Select it to read the note.</span></p>
            <div className="card outlined sheet-plate">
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
                      <tr key={t.id + "-h"} className="task-h"><td colSpan={ps.length + 2}><span className="md-title-small">Task {ti + 1} · {t.title}</span></td></tr>,
                      gs.length === 0 ? (
                        <tr key={t.id + "-e"}><td colSpan={ps.length + 2} className="md-body-medium muted empty-row">No rows yet. Use "New row" on a note below.</td></tr>
                      ) : (
                        gs.map((g) => {
                          const cells = groupCells(study, g);
                          const f = Object.keys(cells).length;
                          return (
                            <tr key={g.id}>
                              <td className="f-col">
                                <div className="f-cell">
                                  <textarea className="f-title" rows={1} aria-label="Finding" value={g.title} onChange={(e) => renameGroup(g.id, e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
                                  <Menu
                                    label={`Severity of: ${g.title}`}
                                    trigger={(open) => (
                                      <AssistChip className={"sev sev-" + (g.severity ?? 0)} label={g.severity ? severityLabel(g.severity) : "Severity"} icon="priority_high" title="How bad is it?" aria-haspopup="menu" onClick={open} />
                                    )}
                                    items={[
                                      { label: "No severity", selected: !g.severity, run: () => setSeverity(g.id, 0) },
                                      ...SEVERITY.map((x) => ({ label: `${x.label} · ${x.help}`, selected: g.severity === x.id, run: () => setSeverity(g.id, x.id) })),
                                    ]}
                                  />
                                  <IconButton className="del" icon="close" label={`Remove row: ${g.title}`} onClick={() => deleteGroup(g)} />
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
                                          <I n={MARK[obs[0].tag]} size={16} />{fmt(obs[0].t)}{obs.length > 1 && <sup>+{obs.length - 1}</sup>}
                                        </button>
                                        {open === key && (
                                          <div className="pop card elevated" role="dialog" aria-label={`Notes from ${p}`}>
                                            {obs.map((o) => (
                                              <div key={o.id} className="pop-item">
                                                <div className="pop-top">
                                                  <span className="md-label-large mono muted">{p} · {fmt(o.t)}{o.observer ? " · " + o.observer : ""}</span>
                                                  <span className={"pill t-" + o.tag}><I n={MARK[o.tag]} size={16} />{tagLabel(o.tag)}</span>
                                                </div>
                                                <p className="md-body-large">{o.note}</p>
                                                <span className="row pop-actions">
                                                  {hasVideo(o.participantId, o.t) && <Button variant="text" icon="play_circle" onClick={() => { setOpen(null); onPlay(o.participantId, o.t); }}>Play this moment</Button>}
                                                  <Button variant="text" icon="undo" onClick={() => unGroup(o)}>Move back to Ungrouped</Button>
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
    <div className="brief card outlined">
      {study.goal && <p className="goal">{study.goal}</p>}
      <p className="muted">{ps.length} participants · {study.tasks.length} tasks · {study.observations.length} observations</p>

      {sus && <p className="sus-line">System Usability Scale: <b>{sus.avg}</b> (grade {susGrade(sus.avg)}) from {sus.n} participant{sus.n > 1 ? "s" : ""}. 68 is average.</p>}

      <h3 className="md-title-large">Task outcomes</h3>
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
      <p className="legend md-body-medium">{OUTCOMES.map((o) => <span key={o.id} className={"pill t-" + o.id}><I n={MARK[o.id]} size={16} />{o.label}</span>)}</p>

      <h3 className="md-title-large">Top findings</h3>
      {ranked.length === 0 ? <p className="muted">Group notes into rows on the Rainbow sheet to see findings here.</p> : (
        <ol className="findings">
          {ranked.map((r) => (
            <li key={r.g.id}>
              <span className="fi-title">{r.g.severity ? <span className={"pill sev-" + r.g.severity}>{severityLabel(r.g.severity)}</span> : null}{r.g.title}</span>
              <span className="muted small">{r.t?.title}</span>
              <span className="fq wide"><span className="fq-bar" style={{ width: (r.f / n) * 120 + "px" }} /><b className="mono">{r.f} of {ps.length}</b></span>
            </li>
          ))}
        </ol>
      )}

      {quotes.length > 0 && (
        <>
          <h3 className="md-title-large">Quotes</h3>
          <ul className="quotes">
            {quotes.map((q) => <li key={q.id}><blockquote>{q.note}</blockquote><span className="mono muted small">{q.participantId} · {study.tasks.find((t) => t.id === q.taskId)?.title}</span></li>)}
          </ul>
        </>
      )}
    </div>
  );
}
