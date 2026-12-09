import type { Observation, Outcome, Study, Tag, Task } from "./types";
import { OUTCOMES } from "./types";

export const outcomeLabel = (id: string) => OUTCOMES.find((o) => o.id === id)?.label ?? id;
const plural = (n: number, w: string) => `${n} ${w} note${n === 1 ? "" : "s"}`;

/* ---------- outcome suggestion ----------
   A suggestion, never a verdict: any fail note means Fail; otherwise struggle or
   friction notes mean Struggle; otherwise a pass note means Pass. Quotes alone say nothing. */
export function suggestOutcome(notes: Observation[]): { id: Outcome; why: string } | null {
  const n = (t: Tag) => notes.filter((o) => o.tag === t).length;
  const fail = n("fail"), struggle = n("struggle"), friction = n("friction"), pass = n("pass");
  if (fail) return { id: "fail", why: plural(fail, "fail") };
  if (struggle || friction) {
    const parts = [struggle ? plural(struggle, "struggle") : "", friction ? plural(friction, "friction") : ""].filter(Boolean);
    return { id: "struggle", why: parts.join(" and ") };
  }
  if (pass) return { id: "pass", why: plural(pass, "pass") };
  return null;
}

/* ---------- is the test plan ready to run? ---------- */
export interface Check { id: string; label: string; done: boolean; required: boolean }

export function readiness(s: Study): Check[] {
  const named = s.title.trim() !== "" && s.title !== "Untitled study";
  const scenarios = s.tasks.length > 0 && s.tasks.every((t) => t.prompt.trim() !== "");
  const success = s.tasks.length > 0 && s.tasks.every((t) => (t.success ?? "").trim() !== "");
  return [
    { id: "name", label: "Name the study", done: named, required: false },
    { id: "goal", label: "Write what you want to learn", done: s.goal.trim() !== "", required: false },
    { id: "task", label: "Add at least one task", done: s.tasks.length > 0, required: true },
    { id: "scenario", label: "Give every task a scenario", done: scenarios, required: false },
    { id: "success", label: "Say what success looks like for each task", done: success, required: false },
  ];
}
export const canRun = (s: Study) => readiness(s).every((c) => !c.required || c.done);

/* ---------- the three steps on Home ---------- */
export interface Step { id: "plan" | "run" | "find"; done: boolean; summary: string }

export function steps(s: Study): Step[] {
  const checks = readiness(s);
  const planDone = checks.filter((c) => c.done).length >= 3 && canRun(s);
  const done = s.sessions.filter((x) => x.done).length;
  const ungrouped = s.observations.filter((o) => !o.groupId || !s.groups.some((g) => g.id === o.groupId)).length;
  return [
    { id: "plan", done: planDone, summary: `${s.tasks.length} task${s.tasks.length === 1 ? "" : "s"} · ${checks.filter((c) => c.done).length} of ${checks.length} checks` },
    { id: "run", done: done > 0, summary: `${s.sessions.length} session${s.sessions.length === 1 ? "" : "s"} · ${s.observations.length} note${s.observations.length === 1 ? "" : "s"}` },
    { id: "find", done: s.observations.length > 0 && ungrouped === 0 && s.groups.length > 0, summary: `${s.groups.length} finding${s.groups.length === 1 ? "" : "s"} · ${ungrouped} to sort` },
  ];
}
export const nextStep = (s: Study) => steps(s).find((x) => !x.done)?.id ?? "find";

/* ---------- backups ---------- */
const DAY = 24 * 3600 * 1000;
/** Nudge when there is captured research data (notes, outcomes, ease ratings, or SUS) and either no backup exists, or there are changes since a backup over a day old. */
export function needsBackup(s: Study, now = Date.now()): boolean {
  const hasData =
    s.observations.length > 0 ||
    s.sessions.some(
      (x) =>
        Object.keys(x.outcomes).length > 0 ||
        (x.seq && Object.keys(x.seq).length > 0) ||
        (x.sus && x.sus.length > 0),
    );
  if (!hasData) return false;
  if (!s.backedUpAt) return true;
  return s.savedAt > s.backedUpAt && now - s.backedUpAt > DAY;
}

/* ---------- task templates ---------- */
export const TEMPLATES: (Omit<Task, "id"> & { kind: string })[] = [
  { kind: "Find information", title: "Find key information", prompt: "You want to know [the fact]. Use the site to find it.", success: "States the correct answer without help." },
  { kind: "Complete a purchase", title: "Buy an item", prompt: "You need [the item] by Friday. Order it and get to the confirmation screen.", success: "Reaches the confirmation screen with the right item and delivery date." },
  { kind: "Sign up", title: "Create an account", prompt: "You've decided to try the service. Create an account for yourself.", success: "Finishes sign-up and lands on the first screen after it." },
  { kind: "Change a setting", title: "Change a setting", prompt: "You keep getting too many emails. Turn off the ones you don't want.", success: "Finds the right setting and saves the change." },
  { kind: "First impression", title: "First impression", prompt: "Take a look at this page for a moment. Tell me what you think it's for and who it's for.", success: "Describes the product's purpose in their own words." },
  { kind: "Compare options", title: "Compare two options", prompt: "You're choosing between [option A] and [option B]. Decide which fits you better and why.", success: "Picks one and gives a reason based on information on the page." },
];

/* ---------- questionnaires ----------
   SUS (Brooke, 1986): 10 statements, odd ones positive, even ones negative. Score 0 to 100; 68 is average.
   SEQ: one question after each task, 1 (very difficult) to 7 (very easy). */
export const SUS_ITEMS = [
  "I think that I would like to use this product frequently.",
  "I found the product unnecessarily complex.",
  "I thought the product was easy to use.",
  "I think that I would need the support of a technical person to be able to use this product.",
  "I found the various functions in this product were well integrated.",
  "I thought there was too much inconsistency in this product.",
  "I would imagine that most people would learn to use this product very quickly.",
  "I found the product very cumbersome to use.",
  "I felt very confident using the product.",
  "I needed to learn a lot of things before I could get going with this product.",
];

export function susScore(a: number[] | undefined): number | null {
  if (!a || a.length !== 10 || a.some((x) => !(x >= 1 && x <= 5))) return null;
  return a.reduce((sum, x, i) => sum + (i % 2 === 0 ? x - 1 : 5 - x), 0) * 2.5;
}

/** Letter grade on the Sauro-Lewis curve. */
export function susGrade(score: number): string {
  if (score >= 80.8) return "A";
  if (score >= 74.1) return "B";
  if (score >= 65) return "C";
  if (score >= 51.7) return "D";
  return "F";
}

export function studySus(s: Study): { avg: number; n: number } | null {
  const scores = s.sessions.map((x) => susScore(x.sus)).filter((x): x is number => x !== null);
  if (!scores.length) return null;
  return { avg: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10, n: scores.length };
}

/** Pass rate (skips left out) and average ease for one task, or for every task when taskId is omitted. */
export function taskStats(s: Study, taskId?: string) {
  let pass = 0, total = 0, seqSum = 0, seqN = 0;
  for (const ss of s.sessions) {
    for (const t of s.tasks) {
      if (taskId && t.id !== taskId) continue;
      const o = ss.outcomes[t.id];
      if (o && o !== "skipped") { total++; if (o === "pass") pass++; }
      const e = ss.seq?.[t.id];
      if (e) { seqSum += e; seqN++; }
    }
  }
  return { pass, total, rate: total ? Math.round((pass / total) * 100) : null, seq: seqN ? Math.round((seqSum / seqN) * 10) / 10 : null, seqN };
}

/* ---------- severity ---------- */
export const SEVERITY = [
  { id: 1, label: "Cosmetic", help: "Fix if there's time" },
  { id: 2, label: "Minor", help: "Slows people down" },
  { id: 3, label: "Major", help: "Blocks some people" },
  { id: 4, label: "Critical", help: "Blocks most people" },
] as const;
export const severityLabel = (n?: number) => SEVERITY.find((x) => x.id === n)?.label ?? "Not rated";

/** Reorder a task up (-1) or down (+1) without changing any task IDs or linked session data. */
export function moveTask(tasks: Task[], id: string, dir: -1 | 1): Task[] {
  const idx = tasks.findIndex((t) => t.id === id);
  const target = idx + dir;
  if (idx === -1 || target < 0 || target >= tasks.length) return tasks;
  const next = [...tasks];
  [next[idx], next[target]] = [next[target], next[idx]];
  return next;
}

/** Normalize quote text (strip surrounding straight/curly quotes, collapse whitespace, lowercase) for exact matching. */
export function normalizeQuoteText(text: string): string {
  return text
    .trim()
    .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Exact normalized check for whether a transcript cue has already been saved as a note/quote for this session. */
export function isExactCueQuoted(observations: Observation[], sessionId: string, cueText: string): boolean {
  const target = normalizeQuoteText(cueText);
  if (!target) return false;
  return observations.some((o) => o.participantId === sessionId && normalizeQuoteText(o.note) === target);
}

/** Synchronously clean empty tasks, name untitled ones, add/reopen the session, and compute the starting task index against the filtered task list. Returns null if no valid tasks exist. */
export function prepareSessionStart(
  study: Study,
  label: string,
  nowISO = new Date().toISOString(),
): { study: Study; sessionId: string; taskIdx: number; base: number } | null {
  const validTasks = study.tasks
    .filter((t) => t.title.trim() || t.prompt.trim())
    .map((t, i) => ({ ...t, title: t.title.trim() || `Task ${i + 1}` }));
  if (validTasks.length === 0) return null;

  const cleanLabel = label.trim() || "P1";
  const existing = study.sessions.find((x) => x.label === cleanLabel);
  const sessionId = existing?.id ?? cleanLabel;
  const sessions = existing
    ? study.sessions.map((x) => (x.id === sessionId ? { ...x, done: false } : x))
    : [...study.sessions, { id: sessionId, label: cleanLabel, dateISO: nowISO, durationSec: 0, outcomes: {}, done: false }];

  const nextIdx = existing ? validTasks.findIndex((t) => !existing.outcomes[t.id]) : 0;
  const taskIdx = nextIdx === -1 ? 0 : nextIdx;

  const nextStudy: Study = {
    ...study,
    title: study.title.trim() && study.title !== "Untitled study" ? study.title : "Untitled test",
    tasks: validTasks,
    sessions,
    savedAt: Date.now(),
  };

  return { study: nextStudy, sessionId, taskIdx, base: existing?.durationSec ?? 0 };
}

/** Findings that still belong to an existing task and have at least one observation. */
export function rankedFindings(s: Study, freq: (g: Study["groups"][number]) => number) {
  const validTasks = new Set(s.tasks.map((t) => t.id));
  return s.groups
    .filter((g) => validTasks.has(g.taskId))
    .map((g) => ({ g, f: freq(g), t: s.tasks.find((t) => t.id === g.taskId) }))
    .filter((x) => x.f > 0)
    .sort((a, b) => (b.g.severity ?? 0) - (a.g.severity ?? 0) || b.f - a.f);
}

/** Remove all references to deleted task IDs (observations, findings, outcomes, ease ratings) to preserve referential integrity. */
export function pruneTaskReferences(s: Study, removedIds: Set<string>): Study {
  if (!removedIds.size) return s;
  const keptGroups = s.groups.filter((g) => !removedIds.has(g.taskId));
  const keptGroupIds = new Set(keptGroups.map((g) => g.id));
  return {
    ...s,
    tasks: s.tasks.filter((t) => !removedIds.has(t.id)),
    groups: keptGroups,
    observations: s.observations
      .filter((o) => !removedIds.has(o.taskId))
      .map((o) => (o.groupId && !keptGroupIds.has(o.groupId) ? { ...o, groupId: undefined } : o)),
    sessions: s.sessions.map((ss) => {
      const outcomes = { ...ss.outcomes };
      const seq = ss.seq ? { ...ss.seq } : undefined;
      for (const tid of removedIds) {
        delete outcomes[tid];
        if (seq) delete seq[tid];
      }
      return { ...ss, outcomes, ...(seq ? { seq } : {}) };
    }),
  };
}

/** Sessions that have finished or recorded at least one task outcome. */
export function countedSessions(s: Study) {
  return s.sessions.filter((x) => x.done || Object.keys(x.outcomes).length > 0);
}

/** Findings that still have at least one observation attached on an existing task. */
export function activeGroups(s: Study) {
  const validTasks = new Set(s.tasks.map((t) => t.id));
  return s.groups.filter((g) => validTasks.has(g.taskId) && s.observations.some((o) => o.groupId === g.id));
}

/* ---------- the three steps, one state each ----------
   Plan opens Sessions once marked ready (or once a session exists, for older studies).
   Sessions opens Findings after the first finished session. */
export type StepState = "done" | "current" | "locked";
export interface Flow {
  plan: StepState;
  sessions: StepState;
  findings: StepState;
  step: 1 | 2 | 3;
  complete: boolean;
}

export function flow(s: Study): Flow {
  const planReady = (!!s.planReady && canRun(s)) || s.sessions.length > 0;
  const finished = s.sessions.some((x) => x.done);
  const ungrouped = s.observations.filter((o) => !o.groupId || !s.groups.some((g) => g.id === o.groupId)).length;
  const complete = finished && s.groups.length > 0 && ungrouped === 0;
  if (!planReady) return { plan: "current", sessions: "locked", findings: "locked", step: 1, complete: false };
  if (!finished) return { plan: "done", sessions: "current", findings: "locked", step: 2, complete: false };
  return { plan: "done", sessions: "done", findings: complete ? "done" : "current", step: 3, complete };
}

/* ---------- study templates for the home page ---------- */
const T = (kind: string) => {
  const t = TEMPLATES.find((x) => x.kind === kind)!;
  return { title: t.title, prompt: t.prompt, success: t.success };
};
export const STUDY_TEMPLATES: { id: string; title: string; about: string; goal: string; tasks: Omit<Task, "id">[] }[] = [
  { id: "shop", title: "Shopping flow", about: "3 tasks · find, compare, buy", goal: "Can people find, choose and buy a product on their own?", tasks: [T("Find information"), T("Compare options"), T("Complete a purchase")] },
  { id: "onboard", title: "Sign-up and first use", about: "3 tasks · first impression to settings", goal: "Do new people understand the product and get set up without help?", tasks: [T("First impression"), T("Sign up"), T("Change a setting")] },
  { id: "blank", title: "Blank study", about: "Write your own tasks", goal: "", tasks: [] },
];
