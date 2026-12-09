import type { Group, Observation, Outcome, Study } from "./types";
import { OUTCOMES, TAGS } from "./types";
import { fmt, isStudy, uid } from "./store";
import { rankedFindings, severityLabel, studySus, susGrade, taskStats } from "./logic";

export const participants = (s: Study) => s.sessions.map((x) => x.label);
const pLabel = (s: Study, pid: string) => s.sessions.find((x) => x.id === pid)?.label ?? pid;
const isQuoteNote = (o: Pick<Observation, "tag" | "note">) => o.tag === "quote" || /^["“'‘]/.test(o.note);

export function groupCells(s: Study, g: Group) {
  const byP: Record<string, Observation[]> = {};
  for (const o of s.observations) if (o.groupId === g.id) (byP[o.participantId] ||= []).push(o);
  for (const k in byP) byP[k].sort((a, b) => a.t - b.t);
  return byP;
}

export function frequency(s: Study, g: Group) {
  return Object.keys(groupCells(s, g)).length;
}

export function outcomeCounts(s: Study, taskId: string) {
  const c: Record<Outcome, number> = { pass: 0, struggle: 0, fail: 0, skipped: 0 };
  for (const ss of s.sessions) {
    const o = ss.outcomes[taskId];
    if (o) c[o]++;
  }
  return c;
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);

export function rainbowCsv(s: Study): string {
  const ss = s.sessions;
  const head = ["Task", "Finding", "Severity", "Recommendation", ...ss.map((x) => x.label), "Frequency"];
  const lines = [head];
  for (const t of s.tasks) {
    for (const g of s.groups.filter((x) => x.taskId === t.id)) {
      const cells = groupCells(s, g);
      const hitCount = Object.keys(cells).length;
      if (hitCount === 0) continue;
      lines.push([
        t.title,
        g.title,
        g.severity ? severityLabel(g.severity) : "",
        g.recommendation ?? "",
        ...ss.map((x) => (cells[x.id] || []).map((o) => (o.tag === "note" ? `${fmt(o.t)} ${o.note}` : `${fmt(o.t)} ${o.tag}: ${o.note}`)).join(" | ")),
        `${hitCount}/${ss.length}`,
      ]);
    }
  }
  return lines.map((r) => r.map(csvCell).join(",")).join("\n");
}

/* Linear / Jira / GitHub Issues-compatible CSV export for turning usability findings straight into tickets. */
export function issuesCsv(s: Study): string {
  const ps = participants(s);
  const n = ps.length;
  const prioMap: Record<number, string> = { 4: "Urgent", 3: "High", 2: "Medium", 1: "Low" };
  const ranked = rankedFindings(s, (g) => frequency(s, g));
  const head = ["Title", "Description", "Priority", "Labels", "Task", "Affected"];
  const lines: string[][] = [head];
  for (const r of ranked) {
    const notes = s.observations.filter((o) => o.groupId === r.g.id).sort((a, b) => a.t - b.t);
    const parts: string[] = [];
    parts.push(`Observed in ${r.f} of ${n} participants during "${s.title}".`);
    if (r.t) parts.push(`Task: ${r.t.title}`);
    if (r.g.recommendation) parts.push(`\nRecommendation:\n${r.g.recommendation}`);
    if (notes.length) {
      parts.push("\nEvidence:");
      for (const o of notes) parts.push(`- ${pLabel(s, o.participantId)} (${fmt(o.t)}): ${o.note}`);
    }
    const labels = ["usability", r.g.severity ? severityLabel(r.g.severity).toLowerCase() : ""].filter(Boolean).join(", ");
    lines.push([
      r.g.title,
      parts.join("\n"),
      r.g.severity ? prioMap[r.g.severity] : "Medium",
      labels,
      r.t?.title ?? "",
      `${r.f}/${n}`,
    ]);
  }
  return lines.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function briefMarkdown(s: Study): string {
  const ps = participants(s);
  const n = ps.length;
  const out: string[] = [`# ${s.title}`, ""];
  if (s.goal) out.push(s.goal, "");
  const qs = (s.questions ?? "").split("\n").map((q) => q.trim()).filter(Boolean);
  if (qs.length) out.push("## Research questions", "", ...qs.map((q) => `- ${q}`), "");
  out.push(`${n} participant${n === 1 ? "" : "s"} · ${s.tasks.length} task${s.tasks.length === 1 ? "" : "s"} · ${s.observations.length} observations`, "");
  const sus = studySus(s);
  if (sus) out.push(`**System Usability Scale:** ${sus.avg} (grade ${susGrade(sus.avg)}) from ${sus.n} participant${sus.n > 1 ? "s" : ""}. 68 is average.`, "");
  out.push("## Task outcomes", "", "| Task | " + OUTCOMES.map((o) => o.label).join(" | ") + " | Ease (1-7) |", "|---|" + OUTCOMES.map(() => "---:").join("|") + "|---:|");
  for (const t of s.tasks) {
    const c = outcomeCounts(s, t.id);
    out.push(`| ${t.title} | ` + OUTCOMES.map((o) => c[o.id]).join(" | ") + ` | ${taskStats(s, t.id).seq ?? "–"} |`);
  }
  out.push("", "## Top findings", "");
  const ranked = rankedFindings(s, (g) => frequency(s, g));
  if (!ranked.length) out.push("No findings grouped yet.");
  for (const r of ranked) {
    out.push(`- ${r.g.severity ? `[${severityLabel(r.g.severity)}] ` : ""}**${r.g.title}** — ${r.f} of ${n} participants${r.t ? ` (${r.t.title})` : ""}`);
    if (r.g.recommendation) out.push(`  - Recommendation: ${r.g.recommendation}`);
  }
  const quotes = s.observations.filter(isQuoteNote);
  if (quotes.length) {
    out.push("", "## Quotes", "");
    for (const q of quotes) out.push(`- ${q.note} — ${pLabel(s, q.participantId)}, ${s.tasks.find((t) => t.id === q.taskId)?.title ?? ""}`);
  }
  return out.join("\n");
}

export function notesMarkdown(s: Study, participantId: string): string {
  const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;
  const lines = [`# ${s.title} — ${pLabel(s, participantId)}`, ""];
  for (const t of s.tasks) {
    const obs = s.observations.filter((o) => o.participantId === participantId && o.taskId === t.id).sort((a, b) => a.t - b.t);
    if (!obs.length) continue;
    lines.push(`## ${t.title}`, "");
    for (const o of obs) lines.push(o.tag === "note" ? `- ${fmt(o.t)} · ${o.note}` : `- ${fmt(o.t)} · ${tagLabel(o.tag)} · ${o.note}`);
    lines.push("");
  }
  return lines.join("\n");
}

/* Merge another observer's export into this study. Tasks match by title (then by
   position); any extra tasks in the incoming study are appended so notes are never
   silently dropped. Any truly orphaned observations with no task are counted in `skipped`.
   Participants match by label. Incoming groups are not copied so the team groups notes together. */
export function mergeStudy(
  base: Study,
  incoming: unknown,
  fallbackObserver: string,
): { study: Study; added: number; skipped: number; addedTasks: number } {
  if (!isStudy(incoming)) throw new Error("That file isn't a Thinkaloud Kit study.");
  const other = incoming;
  const tasks = [...base.tasks];
  const taskMap = new Map<string, string>();
  let addedTasks = 0;
  other.tasks.forEach((t, i) => {
    const byTitle = tasks.find((b) => b.title.trim().toLowerCase() === t.title.trim().toLowerCase());
    const target = byTitle ?? base.tasks[i];
    if (target) {
      taskMap.set(t.id, target.id);
    } else {
      const freshId = uid();
      tasks.push({ id: freshId, title: t.title || `Task ${tasks.length + 1}`, prompt: t.prompt ?? "", success: t.success ?? "" });
      taskMap.set(t.id, freshId);
      addedTasks++;
    }
  });
  const sessions = base.sessions.map((x) => ({
    ...x,
    outcomes: { ...x.outcomes },
    ...(x.seq ? { seq: { ...x.seq } } : {}),
  }));
  const pMap = new Map<string, string>();
  for (const ss of other.sessions) {
    let mine = sessions.find((x) => x.label === ss.label);
    if (!mine) {
      const mappedOutcomes: Record<string, Outcome> = {};
      for (const [k, v] of Object.entries(ss.outcomes)) { const m = taskMap.get(k); if (m) mappedOutcomes[m] = v; }
      const mappedSeq: Record<string, number> = {};
      for (const [k, v] of Object.entries(ss.seq ?? {})) { const m = taskMap.get(k); if (m) mappedSeq[m] = v; }
      mine = {
        ...ss,
        id: ss.label,
        outcomes: mappedOutcomes,
        ...(Object.keys(mappedSeq).length ? { seq: mappedSeq } : { seq: undefined }),
      };
      sessions.push(mine);
    } else {
      for (const [k, v] of Object.entries(ss.outcomes)) {
        const m = taskMap.get(k);
        if (m && !mine.outcomes[m]) mine.outcomes[m] = v;
      }
      if (ss.seq) {
        for (const [k, v] of Object.entries(ss.seq)) {
          const m = taskMap.get(k);
          if (m && !(mine.seq && mine.seq[m])) {
            mine.seq = { ...(mine.seq ?? {}), [m]: v };
          }
        }
      }
      if (!mine.sus && ss.sus) mine.sus = [...ss.sus];
      if (!mine.transcript?.length && ss.transcript?.length) mine.transcript = [...ss.transcript];
    }
    pMap.set(ss.id, mine.id);
    pMap.set(ss.label, mine.id);
  }
  const seen = new Set(base.observations.map((o) => o.id));
  const who = other.observer || fallbackObserver || "Observer 2";
  const added: Observation[] = [];
  let skipped = 0;
  for (const o of other.observations) {
    if (seen.has(o.id)) continue;
    const taskId = taskMap.get(o.taskId);
    const participantId = pMap.get(o.participantId) ?? o.participantId;
    if (!taskId) { skipped++; continue; }
    if (!sessions.find((x) => x.id === participantId)) sessions.push({ id: participantId, label: participantId, dateISO: new Date().toISOString(), durationSec: 0, outcomes: {}, done: true });
    added.push({ ...o, id: o.id || uid(), taskId, participantId, groupId: undefined, observer: o.observer || who });
  }
  sessions.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  return { study: { ...base, tasks, sessions, observations: [...base.observations, ...added] }, added: added.length, skipped, addedTasks };
}

/* Downloads: work on a normal website; some embedded previews block them, so every
   download sits next to a Copy option. */
export function download(name: string, text: string, type = "text/plain"): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "study";

/* A self-contained report page: open it in any browser, print it, or save it as PDF. */
const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function reportHtml(s: Study): string {
  const ps = participants(s);
  const all = taskStats(s);
  const sus = studySus(s);
  const ranked = rankedFindings(s, (g) => frequency(s, g));
  const quotes = s.observations.filter(isQuoteNote);
  const qs = (s.questions ?? "").split("\n").map((q) => q.trim()).filter(Boolean);
  const stat = (label: string, value: string, note: string) => `<div class="stat"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
  const rows = s.tasks.map((t, i) => {
    const c = outcomeCounts(s, t.id);
    const st = taskStats(s, t.id);
    return `<tr><td>${i + 1}. ${esc(t.title)}</td>${OUTCOMES.map((o) => `<td class="n">${c[o.id] || ""}</td>`).join("")}<td class="n">${st.rate === null ? "–" : st.rate + "%"}</td><td class="n">${st.seq ?? "–"}</td></tr>`;
  }).join("");
  const findings = ranked.length
    ? `<ol class="findings">${ranked.map((r) => `<li><span class="sev s${r.g.severity ?? 0}">${severityLabel(r.g.severity)}</span><b>${esc(r.g.title)}</b><small>${r.f} of ${ps.length} participants${r.t ? " · " + esc(r.t.title) : ""}</small>${r.g.recommendation ? `<p class="rec">Recommendation: ${esc(r.g.recommendation)}</p>` : ""}</li>`).join("")}</ol>`
    : "<p class=muted>No findings grouped yet.</p>";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)} · usability report</title>
<style>
:root{--ink:#161a1a;--mut:#5b6464;--line:#e3e7e7;--teal:#006a6a}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:#fff}
main{max-width:860px;margin:0 auto;padding:48px 28px 64px}
h1{font-size:34px;line-height:1.15;letter-spacing:-.02em;margin:0 0 8px}h2{font-size:19px;margin:36px 0 12px}
.muted,small{color:var(--mut)}.lede{font-size:17px;color:var(--mut);margin:0 0 24px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:24px 0}
.stat{border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:2px}
.stat span{font-size:12px;font-weight:600;color:var(--mut)}.stat b{font-size:26px;letter-spacing:-.02em}.stat small{font-size:12px}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:left}
th{font-size:12px;color:var(--mut);font-weight:600}.n{text-align:right;font-variant-numeric:tabular-nums}
.findings{padding:0;list-style:none;margin:0}.findings li{display:grid;grid-template-columns:96px 1fr;gap:2px 14px;padding:12px 0;border-bottom:1px solid var(--line)}
.findings small{grid-column:2}.findings .rec{grid-column:2;margin:6px 0 0;font-size:13px;color:#0055aa;font-weight:500}.sev{grid-row:span 3;align-self:start;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;text-align:center;background:#eef1f1;color:var(--mut)}
.s4{background:#fde2e1;color:#8c1d18}.s3{background:#fdebd3;color:#7a4300}.s2{background:#fff6cc;color:#5c4b00}.s1{background:#e3f1ec;color:#1d5c46}
blockquote{margin:0 0 12px;padding:12px 16px;background:#f6f7f7;border-radius:10px;font-style:italic}blockquote small{display:block;font-style:normal;margin-top:4px}
footer{margin-top:48px;font-size:12px;color:var(--mut)}
@media print{main{padding:0}.stat,blockquote{break-inside:avoid}h2{break-after:avoid}}
@media (max-width:640px){.stats{grid-template-columns:1fr 1fr}}
</style></head><body><main>
<h1>${esc(s.title)}</h1>${s.goal ? `<p class="lede">${esc(s.goal)}</p>` : ""}
<p class="muted">${ps.length} participants · ${s.tasks.length} tasks · ${s.observations.length} observations · ${new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</p>
<div class="stats">${stat("Task success", all.rate === null ? "–" : all.rate + "%", all.total ? `${all.pass} of ${all.total} attempts` : "No outcomes yet")}${stat("SUS score", sus ? String(sus.avg) : "–", sus ? `Grade ${susGrade(sus.avg)} · 68 is average` : "Not collected")}${stat("Ease (SEQ)", all.seq === null ? "–" : all.seq + " / 7", all.seqN ? "5.5 is average" : "Not collected")}${stat("Findings", String(ranked.length), `${ranked.filter((r) => (r.g.severity ?? 0) >= 3).length} major or critical`)}</div>
${qs.length ? `<h2>Research questions</h2><ul>${qs.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
<h2>Findings, most severe first</h2>${findings}
<h2>Tasks</h2><table><thead><tr><th>Task</th>${OUTCOMES.map((o) => `<th class="n">${o.label}</th>`).join("")}<th class="n">Success</th><th class="n">Ease</th></tr></thead><tbody>${rows}</tbody></table>
${quotes.length ? `<h2>In their words</h2>${quotes.map((q) => `<blockquote>${esc(q.note)}<small>${esc(pLabel(s, q.participantId))} · ${esc(s.tasks.find((t) => t.id === q.taskId)?.title ?? "")}</small></blockquote>`).join("")}` : ""}
<footer>Made with Thinkaloud Kit. Success leaves out skipped tasks. SUS grades follow the Sauro-Lewis curve.</footer>
</main></body></html>`;
}

/* Self-contained 16:9 stakeholder slide deck: keyboard arrow navigation in browser + print-to-PDF slides. */
export function slideDeckHtml(s: Study): string {
  const ps = participants(s);
  const all = taskStats(s);
  const sus = studySus(s);
  const ranked = rankedFindings(s, (g) => frequency(s, g));
  const quotes = s.observations.filter((o) => o.tag === "quote" || /^["“'‘]/.test(o.note));
  const dateStr = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  const slides: string[] = [];

  // Slide 1: Cover
  slides.push(`
    <section class="slide slide--cover">
      <p class="eyebrow">Usability Study Report</p>
      <h1>${esc(s.title)}</h1>
      ${s.goal ? `<p class="lede">${esc(s.goal)}</p>` : ""}
      <div class="cover-meta">
        <span>${ps.length} participant${ps.length === 1 ? "" : "s"}</span>
        <span>${s.tasks.length} task${s.tasks.length === 1 ? "" : "s"}</span>
        <span>${ranked.length} finding${ranked.length === 1 ? "" : "s"}</span>
        <span>${esc(dateStr)}</span>
      </div>
    </section>
  `);

  // Slide 2: Executive KPIs + Rainbow Sheet
  const rows = s.tasks.map((t, i) => {
    const st = taskStats(s, t.id);
    const cells = s.sessions.map((ss) => {
      const o = ss.outcomes[t.id];
      const sym = o === "pass" ? "✓" : o === "struggle" ? "≈" : o === "fail" ? "✕" : "–";
      return `<td><span class="dot d-${o ?? "none"}">${sym}</span></td>`;
    }).join("");
    return `<tr><th scope="row">${i + 1}. ${esc(t.title)}</th>${cells}<td class="num">${st.rate === null ? "–" : st.rate + "%"}</td></tr>`;
  }).join("");

  slides.push(`
    <section class="slide">
      <p class="eyebrow">Overview</p>
      <h2>Study metrics &amp; task outcomes</h2>
      <div class="kpis">
        <div class="kpi"><span>Task pass rate</span><b>${all.rate === null ? "–" : all.rate + "%"}</b><small>${all.pass} of ${all.total} attempts</small></div>
        <div class="kpi"><span>Participants</span><b>${ps.length}</b><small>${s.observations.length} notes logged</small></div>
        <div class="kpi"><span>Findings</span><b>${ranked.length}</b><small>${ranked.filter((r) => (r.g.severity ?? 0) >= 3).length} major or critical</small></div>
        ${sus ? `<div class="kpi"><span>SUS score</span><b>${sus.avg}</b><small>Grade ${susGrade(sus.avg)} (68 avg)</small></div>` : all.seq !== null ? `<div class="kpi"><span>Avg ease</span><b>${all.seq}/7</b><small>Post-task rating</small></div>` : ""}
      </div>
      <table class="matrix">
        <thead><tr><th>Task</th>${s.sessions.map((ss) => `<th>${esc(ss.label)}</th>`).join("")}<th class="num">Pass rate</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `);

  // Slides 3+: Findings (up to 3 per slide)
  for (let i = 0; i < ranked.length; i += 3) {
    const chunk = ranked.slice(i, i + 3);
    const cards = chunk.map((r) => {
      const sampleQuote = s.observations.find((o) => o.groupId === r.g.id && (o.tag === "quote" || /^["“'‘]/.test(o.note)))
        ?? s.observations.find((o) => o.groupId === r.g.id);
      return `
        <div class="fcard">
          <div class="fcard__top">
            <span class="sev s${r.g.severity ?? 0}">${severityLabel(r.g.severity)}</span>
            <span class="freq">${r.f} of ${ps.length} participants${r.t ? " · " + esc(r.t.title) : ""}</span>
          </div>
          <h3>${esc(r.g.title)}</h3>
          ${r.g.recommendation ? `<p class="rec"><strong>Recommendation:</strong> ${esc(r.g.recommendation)}</p>` : ""}
          ${sampleQuote ? `<p class="ev">${esc(sampleQuote.note)} <span>— ${esc(pLabel(s, sampleQuote.participantId))}</span></p>` : ""}
        </div>
      `;
    }).join("");
    slides.push(`
      <section class="slide">
        <p class="eyebrow">Key findings ${ranked.length > 3 ? `(${i + 1}–${Math.min(i + 3, ranked.length)} of ${ranked.length})` : ""}</p>
        <h2>Prioritized findings &amp; recommendations</h2>
        <div class="fcards">${cards}</div>
      </section>
    `);
  }

  // Final Slide: Quotes (if any)
  if (quotes.length) {
    slides.push(`
      <section class="slide">
        <p class="eyebrow">Participant voices</p>
        <h2>In their own words</h2>
        <div class="quotes">
          ${quotes.slice(0, 6).map((q) => `<blockquote>${esc(q.note)}<cite>${esc(pLabel(s, q.participantId))} · ${esc(s.tasks.find((t) => t.id === q.taskId)?.title ?? "")}</cite></blockquote>`).join("")}
        </div>
      </section>
    `);
  }

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)} · Slide Deck</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#111214;color:#1d1d1f;font:400 16px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",system-ui,sans-serif;padding:32px 24px 80px;display:grid;gap:28px;justify-items:center}
.toolbar{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:8px 16px;border-radius:999px;background:rgba(28,28,30,.92);color:#f5f5f7;font-size:13px;backdrop-filter:blur(12px);box-shadow:0 8px 28px rgba(0,0,0,.35);z-index:10}
.toolbar button{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;padding:5px 12px;border-radius:999px;font:600 13px/1 inherit;cursor:pointer}
.toolbar button:hover{background:rgba(255,255,255,.18)}
.slide{width:min(1120px,100%);aspect-ratio:16/9;background:#fff;border-radius:18px;padding:52px 60px;display:flex;flex-direction:column;justify-content:flex-start;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}
.slide--cover{justify-content:center;background:linear-gradient(155deg,#ffffff 0%,#f0f5ff 100%)}
.eyebrow{margin:0 0 10px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#0066cc}
h1{margin:0;font-size:48px;line-height:1.1;letter-spacing:-.03em;max-width:820px}
h2{margin:0 0 24px;font-size:30px;line-height:1.2;letter-spacing:-.02em}
.lede{margin:18px 0 0;font-size:21px;line-height:1.45;color:#515156;max-width:740px}
.cover-meta{margin-top:40px;display:flex;flex-wrap:wrap;gap:24px;font-size:15px;font-weight:600;color:#6e6e73}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:24px}
.kpi{padding:14px 18px;border-radius:12px;background:#f5f5f7;border:1px solid #e5e5ea}
.kpi span{display:block;font-size:12px;font-weight:600;color:#6e6e73}
.kpi b{display:block;font-size:30px;line-height:1.2;letter-spacing:-.02em;margin:2px 0}
.kpi small{font-size:12px;color:#6e6e73}
.matrix{width:100%;border-collapse:collapse;font-size:14px}
.matrix th,.matrix td{padding:9px 8px;border-bottom:1px solid #e5e5ea;text-align:center}
.matrix th:first-child{text-align:left;font-weight:600}
.matrix thead th{font-size:12px;color:#6e6e73;font-weight:600}
.matrix .num{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.dot{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;font-size:12px;font-weight:700}
.d-pass{background:#e3f5e8;color:#1d7a33}.d-struggle{background:#fef1dc;color:#8a5200}.d-fail{background:#fde2e2;color:#b91c1c}.d-skipped,.d-none{background:#f2f2f4;color:#8e8e93}
.fcards{display:grid;gap:14px}
.fcard{padding:16px 20px;border-radius:14px;background:#f8f8fa;border:1px solid #e5e5ea}
.fcard__top{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.sev{font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;background:#e8e8ed;color:#515156}
.s4{background:#fde2e2;color:#b91c1c}.s3{background:#fef1dc;color:#8a5200}.s2{background:#eef4ff;color:#0066cc}.s1{background:#e3f5e8;color:#1d7a33}
.freq{font-size:12px;font-weight:600;color:#6e6e73}
.fcard h3{margin:0;font-size:18px;line-height:1.3}
.rec{margin:6px 0 0;font-size:14px;color:#0055aa}
.ev{margin:6px 0 0;font-size:13px;color:#515156;font-style:italic}
.ev span{font-style:normal;color:#6e6e73}
.quotes{display:grid;grid-template-columns:1fr 1fr;gap:16px}
blockquote{margin:0;padding:18px 20px;border-radius:14px;background:#f7f4ff;border:1px solid #e6dcff;font-size:16px;line-height:1.45;color:#3b1d78;font-style:italic}
blockquote cite{display:block;margin-top:10px;font-style:normal;font-size:12px;font-weight:600;color:#6e6e73}
@page{size:16in 9in landscape;margin:0}
@media print{body{background:#fff;padding:0;gap:0}.toolbar{display:none}.slide{width:100vw;height:100vh;border-radius:0;box-shadow:none;page-break-after:always}}
</style></head><body>
${slides.join("\n")}
<div class="toolbar">
  <button type="button" id="prev-slide" aria-label="Previous slide">← Prev</button>
  <span id="slide-counter">1 / ${slides.length} · Arrow keys to navigate</span>
  <button type="button" id="next-slide" aria-label="Next slide">Next →</button>
  <button type="button" onclick="window.print()">Print / Save PDF</button>
</div>
<script>
(function(){
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var cur = 0;
  var counter = document.getElementById('slide-counter');
  function go(i) {
    if (!slides.length) return;
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides[cur].scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    if (counter) counter.textContent = (cur + 1) + ' / ' + slides.length + ' · Arrow keys to navigate';
  }
  document.getElementById('prev-slide').addEventListener('click', function(){ go(cur - 1); });
  document.getElementById('next-slide').addEventListener('click', function(){ go(cur + 1); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
  });
})();
</script>
</body></html>`;
}
