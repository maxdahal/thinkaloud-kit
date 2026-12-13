import { idbGetValue, idbSetValue, uid } from "./store";
import { normalizeQuoteText } from "./logic";

export interface QuoteRef {
  studyId: string;
  studyTitle?: string;
  sessionId: string;
  participantLabel: string;
  observationId?: string;
  t?: number;
  originalQuote?: string; // verbatim pulled text used to detect manual edits
}

export interface Persona {
  id: string;
  name: string;
  role: string;
  bio: string;
  quote: string;
  quoteSource?: string; // display fallback, e.g. "P2 · Campus Transit Study"
  quoteRef?: QuoteRef; // structured provenance back to original study & observation
  goals: string[];
  pains: string[];
  tools: string[]; // behaviors, devices, or environment tags
  color: "blue" | "green" | "amber" | "violet";
  updatedAt: number;
}

const STORAGE_KEY = "fieldnote_personas_v1";
const STORAGE_TS_KEY = "fieldnote_personas_ts_v1";
const IDB_KEY = "personas:v1";
const IDB_TS_KEY = "personas:ts:v1";

export function isPersona(x: unknown): x is Persona {
  const p = x as Persona;
  return (
    !!p &&
    typeof p === "object" &&
    typeof p.id === "string" &&
    typeof p.name === "string" &&
    Array.isArray(p.goals) &&
    Array.isArray(p.pains)
  );
}

export function normalizePersona(raw: Persona): Persona {
  const colors: Persona["color"][] = ["blue", "green", "amber", "violet"];
  return {
    id: raw.id || uid(),
    name: typeof raw.name === "string" ? raw.name : "",
    role: typeof raw.role === "string" ? raw.role : "",
    bio: typeof raw.bio === "string" ? raw.bio : "",
    quote: typeof raw.quote === "string" ? raw.quote : "",
    quoteSource: typeof raw.quoteSource === "string" ? raw.quoteSource : undefined,
    quoteRef: raw.quoteRef && typeof raw.quoteRef.studyId === "string" ? raw.quoteRef : undefined,
    goals: Array.isArray(raw.goals) && raw.goals.length ? raw.goals.map(String) : [""],
    pains: Array.isArray(raw.pains) && raw.pains.length ? raw.pains.map(String) : [""],
    tools: Array.isArray(raw.tools) ? raw.tools.map(String) : [],
    color: colors.includes(raw.color) ? raw.color : "blue",
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  };
}

export function loadPersonas(): Persona[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isPersona).map(normalizePersona) : [];
  } catch {
    return [];
  }
}

export async function loadPersonasDurable(): Promise<Persona[]> {
  const lsList = loadPersonas();
  let lsTs = 0;
  try { lsTs = Number(localStorage.getItem(STORAGE_TS_KEY) ?? "0") || 0; } catch { /* ignore */ }

  const idbRaw = await idbGetValue<unknown>(IDB_KEY);
  const idbList = Array.isArray(idbRaw) ? idbRaw.filter(isPersona).map(normalizePersona) : null;
  const idbTs = (await idbGetValue<number>(IDB_TS_KEY)) ?? 0;

  if (idbList && lsList.length) {
    if (idbTs || lsTs) return idbTs >= lsTs ? idbList : lsList;
    const idbMax = Math.max(0, ...idbList.map((p) => p.updatedAt));
    const lsMax = Math.max(0, ...lsList.map((p) => p.updatedAt));
    return idbMax >= lsMax ? idbList : lsList;
  }
  if (idbList && idbList.length) return idbList;
  return lsList;
}

/** Save personas to both localStorage (instant) and IndexedDB (durable). Returns false only if both fail. */
export async function savePersonas(list: Persona[]): Promise<boolean> {
  const now = Date.now();
  let lsOk = false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    localStorage.setItem(STORAGE_TS_KEY, String(now));
    lsOk = true;
  } catch { /* private mode or quota */ }

  const idbOk = await idbSetValue(IDB_KEY, list);
  if (idbOk) await idbSetValue(IDB_TS_KEY, now);
  return lsOk || idbOk;
}

export function extractPersonasBackup(data: unknown): Persona[] | null {
  if (Array.isArray(data) && data.length > 0 && data.every(isPersona)) {
    return data.map(normalizePersona);
  }
  if (data && typeof data === "object" && (data as { kind?: string }).kind === "thinkaloud-personas") {
    const arr = (data as { personas?: unknown }).personas;
    if (Array.isArray(arr)) return arr.filter(isPersona).map(normalizePersona);
  }
  return null;
}

export function personasBackupJson(list: Persona[]): string {
  return JSON.stringify({ kind: "thinkaloud-personas", version: 1, exportedAt: Date.now(), personas: list }, null, 2);
}

export function mergePersonas(existing: Persona[], incoming: Persona[]): { list: Persona[]; added: number; updated: number } {
  const map = new Map(existing.map((p) => [p.id, p]));
  let added = 0;
  let updated = 0;
  for (const raw of incoming) {
    const p = normalizePersona(raw);
    const prev = map.get(p.id);
    if (!prev) {
      map.set(p.id, p);
      added++;
    } else if (p.updatedAt > prev.updatedAt) {
      map.set(p.id, p);
      updated++;
    }
  }
  const list = [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  return { list, added, updated };
}

/** Apply a manual edit to a persona's quote, clearing quoteRef/quoteSource if the edited text no longer matches the verbatim pulled quote. */
export function applyPersonaQuoteEdit(persona: Persona, nextQuote: string): Partial<Persona> {
  if (!nextQuote.trim()) {
    return { quote: nextQuote, quoteSource: undefined, quoteRef: undefined };
  }
  const hasAttribution = !!(persona.quoteRef || persona.quoteSource);
  if (!hasAttribution) return { quote: nextQuote };

  const baseline = persona.quoteRef?.originalQuote ?? persona.quote;
  if (normalizeQuoteText(nextQuote) !== normalizeQuoteText(baseline)) {
    return { quote: nextQuote, quoteSource: undefined, quoteRef: undefined };
  }
  return { quote: nextQuote };
}

export function blankPersona(): Persona {
  return {
    id: uid(),
    name: "",
    role: "",
    bio: "",
    quote: "",
    goals: [""],
    pains: [""],
    tools: [],
    color: "blue",
    updatedAt: Date.now(),
  };
}

export function samplePersona(): Persona {
  return {
    id: uid(),
    name: "Maya Chen",
    role: "Daily Campus Commuter",
    bio: "Graduate student balancing morning classes and lab shifts. Checks departure times while walking between buildings and relies on step-free routes when carrying equipment.",
    quote: "I wouldn't have guessed that sliders icon has accessibility options.",
    quoteSource: "Participant 2 · Campus Transit Study (sample)",
    goals: [
      "Check the next bus arrival in under 15 seconds while walking",
      "Filter for step-free boarding without digging through settings",
      "Trust that a departure reminder actually saved before locking the phone",
    ],
    pains: [
      "Accessibility filters are hidden behind an unlabeled icon",
      "Route cards look tappable but do not open stop details",
      "No clear confirmation after setting a departure alert",
    ],
    tools: ["iPhone", "One-handed use", "Bright outdoor glare", "Campus transit app"],
    color: "violet",
    updatedAt: Date.now(),
  };
}

export function personaMarkdown(p: Persona): string {
  const out: string[] = [`# ${p.name || "Untitled persona"}${p.role ? ` — ${p.role}` : ""}`, ""];
  if (p.bio.trim()) out.push(p.bio.trim(), "");
  if (p.quote.trim()) {
    out.push(`> "${p.quote.replace(/^["“]+|["”]+$/g, "")}"${p.quoteSource ? `\n> — ${p.quoteSource}` : ""}`, "");
  }
  const goals = p.goals.map((x) => x.trim()).filter(Boolean);
  if (goals.length) out.push("## Goals", "", ...goals.map((g) => `- ${g}`), "");
  const pains = p.pains.map((x) => x.trim()).filter(Boolean);
  if (pains.length) out.push("## Pain points", "", ...pains.map((g) => `- ${g}`), "");
  if (p.tools.length) out.push("## Context & tools", "", p.tools.join(" · "), "");
  return out.join("\n");
}

const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function personaHtml(p: Persona): string {
  const initials = (p.name.trim() || "P").split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  const goals = p.goals.map((x) => x.trim()).filter(Boolean);
  const pains = p.pains.map((x) => x.trim()).filter(Boolean);
  const accentMap = { blue: "#0b5fd6", green: "#1c7235", amber: "#8c5300", violet: "#6530b8" };
  const accent = accentMap[p.color] ?? accentMap.blue;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.name || "Persona")} · uxlabs</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;background:#f2f1ed;color:#1f1f1d;font:400 15px/1.55 "Google Sans Flex",-apple-system,BlinkMacSystemFont,"Helvetica Neue",sans-serif;padding:40px 24px}
.card{max-width:820px;margin:0 auto;background:#faf9f6;border:1px solid #dcdad2;border-radius:20px;padding:40px 44px;box-shadow:0 12px 40px rgba(0,0,0,.06)}
.top{display:flex;align-items:center;gap:18px;padding-bottom:24px;border-bottom:1px solid #dcdad2}
.av{width:64px;height:64px;border-radius:16px;background:${accent};color:#fff;display:grid;place-items:center;font-size:24px;font-weight:600;flex:none}
h1{margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-.02em}
.role{margin:4px 0 0;font-size:16px;font-weight:600;color:${accent}}
.bio{margin:20px 0 0;font-size:16px;line-height:1.6;color:#3d3d39}
blockquote{margin:22px 0 0;padding:16px 20px;border-radius:14px;background:#f2eefb;font-size:17px;font-style:italic;color:#3e1d73}blockquote::before{content:"\\201C";display:block;font:700 28px/1 Georgia,serif;color:#6530b8;margin-bottom:2px}
blockquote cite{display:block;margin-top:6px;font-style:normal;font-size:12px;font-weight:600;color:#5e5d58}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px}
h2{margin:0 0 10px;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#5e5d58}
ul{margin:0;padding-left:18px;display:grid;gap:8px}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px;padding-top:20px;border-top:1px solid #dcdad2}
.tag{padding:4px 12px;border-radius:999px;background:#e7e6e0;font-size:13px;font-weight:600;color:#3d3d39}
footer{margin-top:28px;font-size:12px;color:#5e5d58}
@media print{body{background:#fff;padding:0}.card{box-shadow:none;border:0}}
@media (max-width:640px){.cols{grid-template-columns:1fr}.card{padding:24px}}
</style></head><body>
<article class="card">
  <header class="top">
    <div class="av">${esc(initials)}</div>
    <div><h1>${esc(p.name || "Untitled persona")}</h1>${p.role ? `<p class="role">${esc(p.role)}</p>` : ""}</div>
  </header>
  ${p.bio.trim() ? `<p class="bio">${esc(p.bio.trim())}</p>` : ""}
  ${p.quote.trim() ? `<blockquote>“${esc(p.quote.replace(/^["“]+|["”]+$/g, ""))}”${p.quoteSource ? `<cite>— ${esc(p.quoteSource)}</cite>` : ""}</blockquote>` : ""}
  <div class="cols">
    <div><h2>Goals</h2><ul>${goals.length ? goals.map((g) => `<li>${esc(g)}</li>`).join("") : "<li>None listed</li>"}</ul></div>
    <div><h2>Pain points</h2><ul>${pains.length ? pains.map((g) => `<li>${esc(g)}</li>`).join("") : "<li>None listed</li>"}</ul></div>
  </div>
  ${p.tools.length ? `<div class="tags">${p.tools.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
  <footer>Built locally in uxlabs.</footer>
</article></body></html>`;
}
