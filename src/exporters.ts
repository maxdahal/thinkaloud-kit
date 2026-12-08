import type { Group, Observation, Outcome, Study } from "./types";
import { OUTCOMES, TAGS } from "./types";
import { fmt, isStudy, uid } from "./store";
import { rankedFindings, severityLabel, studySus, susGrade, taskStats } from "./logic";

export const participants = (s: Study) => s.sessions.map((x) => x.label);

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
  const ps = participants(s);
  const head = ["Task", "Finding", ...ps, "Frequency"];
  const lines = [head];
  for (const t of s.tasks) {
    for (const g of s.groups.filter((x) => x.taskId === t.id)) {
      const cells = groupCells(s, g);
      lines.push([t.title, g.title, ...ps.map((p) => (cells[p] || []).map((o) => (o.tag === "note" ? `${fmt(o.t)} ${o.note}` : `${fmt(o.t)} ${o.tag}: ${o.note}`)).join(" | ")), `${Object.keys(cells).length}/${ps.length}`]);
    }
  }
  return lines.map((r) => r.map(csvCell).join(",")).join("\n");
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
  for (const r of ranked) out.push(`- ${r.g.severity ? `[${severityLabel(r.g.severity)}] ` : ""}**${r.g.title}** — ${r.f} of ${n} participants${r.t ? ` (${r.t.title})` : ""}`);
  const quotes = s.observations.filter((o) => o.tag === "quote");
  if (quotes.length) {
    out.push("", "## Quotes", "");
    for (const q of quotes) out.push(`- ${q.note} — ${q.participantId}, ${s.tasks.find((t) => t.id === q.taskId)?.title ?? ""}`);
  }
  return out.join("\n");
}

export function notesMarkdown(s: Study, participantId: string): string {
  const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;
  const lines = [`# ${s.title} — ${participantId}`, ""];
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
   position), participants by label. Their groups are not copied: their notes arrive
   ungrouped so the team groups them together. Returns how many notes were added. */
export function mergeStudy(base: Study, incoming: unknown, fallbackObserver: string): { study: Study; added: number } {
  if (!isStudy(incoming)) throw new Error("That file isn't a Thinkaloud Kit study.");
  const other = incoming;
  const taskMap = new Map<string, string>();
  other.tasks.forEach((t, i) => {
    const byTitle = base.tasks.find((b) => b.title.trim().toLowerCase() === t.title.trim().toLowerCase());
    const target = byTitle ?? base.tasks[i];
    if (target) taskMap.set(t.id, target.id);
  });
  const sessions = [...base.sessions];
  const pMap = new Map<string, string>();
  for (const ss of other.sessions) {
    let mine = sessions.find((x) => x.label === ss.label);
    if (!mine) {
      mine = { ...ss, id: ss.label, outcomes: {} };
      for (const [k, v] of Object.entries(ss.outcomes)) { const m = taskMap.get(k); if (m) mine.outcomes[m] = v; }
      sessions.push(mine);
    }
    pMap.set(ss.id, mine.id);
    pMap.set(ss.label, mine.id);
  }
  const seen = new Set(base.observations.map((o) => o.id));
  const who = other.observer || fallbackObserver || "Observer 2";
  const added: Observation[] = [];
  for (const o of other.observations) {
    if (seen.has(o.id)) continue;
    const taskId = taskMap.get(o.taskId);
    const participantId = pMap.get(o.participantId) ?? o.participantId;
    if (!taskId) continue;
    if (!sessions.find((x) => x.id === participantId)) sessions.push({ id: participantId, label: participantId, dateISO: new Date().toISOString(), durationSec: 0, outcomes: {}, done: true });
    added.push({ ...o, id: o.id || uid(), taskId, participantId, groupId: undefined, observer: o.observer || who });
  }
  sessions.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  return { study: { ...base, sessions, observations: [...base.observations, ...added] }, added: added.length };
}

/* Downloads: work on a normal website; some embedded previews block them, so every
   download sits next to a Copy option. */
export function download(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "study";

/* A self-contained report page: open it in any browser, print it, or save it as PDF. */
const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function reportHtml(s: Study): string {
  const ps = participants(s);
  const all = taskStats(s);
  const sus = studySus(s);
  const ranked = rankedFindings(s, (g) => frequency(s, g));
  const quotes = s.observations.filter((o) => o.tag === "quote");
  const qs = (s.questions ?? "").split("\n").map((q) => q.trim()).filter(Boolean);
  const stat = (label: string, value: string, note: string) => `<div class="stat"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
  const rows = s.tasks.map((t, i) => {
    const c = outcomeCounts(s, t.id);
    const st = taskStats(s, t.id);
    return `<tr><td>${i + 1}. ${esc(t.title)}</td>${OUTCOMES.map((o) => `<td class="n">${c[o.id] || ""}</td>`).join("")}<td class="n">${st.rate === null ? "–" : st.rate + "%"}</td><td class="n">${st.seq ?? "–"}</td></tr>`;
  }).join("");
  const findings = ranked.length
    ? `<ol class="findings">${ranked.map((r) => `<li><span class="sev s${r.g.severity ?? 0}">${severityLabel(r.g.severity)}</span><b>${esc(r.g.title)}</b><small>${r.f} of ${ps.length} participants${r.t ? " · " + esc(r.t.title) : ""}</small></li>`).join("")}</ol>`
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
.findings small{grid-column:2}.sev{grid-row:span 2;align-self:start;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;text-align:center;background:#eef1f1;color:var(--mut)}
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
${quotes.length ? `<h2>In their words</h2>${quotes.map((q) => `<blockquote>${esc(q.note)}<small>${esc(q.participantId)} · ${esc(s.tasks.find((t) => t.id === q.taskId)?.title ?? "")}</small></blockquote>`).join("")}` : ""}
<footer>Made with Thinkaloud Kit. Success leaves out skipped tasks. SUS grades follow the Sauro-Lewis curve.</footer>
</main></body></html>`;
}
