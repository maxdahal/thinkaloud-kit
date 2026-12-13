/* uxlabs methods other than the think-aloud test. Each piece of work is one method instance,
   stored in this browser like everything else. Think-aloud tests keep their own store (store.ts),
   and personas keep theirs (personas.ts); the library shows all three side by side. */

export type Method = "think" | "affinity" | "heuristic" | "journey" | "personas" | "calc" | "comp";
export type WorkMethod = Exclude<Method, "think" | "personas">;
export type Severity = 1 | 2 | 3 | 4; // cosmetic, minor, major, critical

export const METHODS: { id: Method; name: string; plural: string; line: string }[] = [
  { id: "think", name: "Think-aloud test", plural: "Think-aloud tests", line: "Watch people use it and hear why." },
  { id: "affinity", name: "Affinity map", plural: "Affinity maps", line: "Group every note into themes." },
  { id: "heuristic", name: "Heuristic review", plural: "Heuristic reviews", line: "Check it against 10 rules." },
  { id: "journey", name: "Journey map", plural: "Journey maps", line: "Stages, quotes and pain points." },
  { id: "personas", name: "Personas", plural: "Personas", line: "Built from what people said." },
  { id: "calc", name: "Calculators", plural: "Calculators", line: "SUS, sample size, success rates." },
  { id: "comp", name: "Competitive analysis", plural: "Competitive analysis", line: "See what others do better." },
];
export const methodName = (m: Method) => METHODS.find((x) => x.id === m)!.name;

export const SEVERITY: { id: Severity; label: string }[] = [
  { id: 1, label: "Cosmetic" },
  { id: 2, label: "Minor" },
  { id: 3, label: "Major" },
  { id: 4, label: "Critical" },
];
export const sevLabel = (s?: Severity) => SEVERITY.find((x) => x.id === s)?.label ?? "";

export interface AffinityNote { id: string; text: string; who?: string; groupId?: string }
export interface AffinityGroup { id: string; title: string; severity?: Severity }
export interface HeuristicIssue { id: string; heuristic: number; problem: string; where: string; severity: Severity }
export interface JourneyStage { id: string; name: string; doing: string; thinking: string; feeling: number; pain: string; severity?: Severity; opportunity: string }
export type Has = "y" | "p" | "n";
export interface CompFeature { id: string; name: string; values: Has[]; note: string }

interface Base { id: string; title: string; createdAt: number; savedAt: number; doneAt?: number; sample?: boolean }
export type Work =
  | (Base & { method: "affinity"; notes: AffinityNote[]; groups: AffinityGroup[] })
  | (Base & { method: "heuristic"; issues: HeuristicIssue[]; reviewed: number[]; current: number })
  | (Base & { method: "journey"; persona: string; stages: JourneyStage[] })
  | (Base & { method: "calc"; sus: number[]; passed: number; total: number; problemRate: number; users: number })
  | (Base & { method: "comp"; products: string[]; features: CompFeature[] });

export const HEURISTICS: { name: string; line: string }[] = [
  { name: "Visibility of system status", line: "People always know what's going on, through feedback in good time." },
  { name: "Match with the real world", line: "Words, ideas and order people already know, not system terms." },
  { name: "User control and freedom", line: "A clear way out of a mistake, like undo and cancel." },
  { name: "Consistency and standards", line: "People shouldn't wonder whether different words, icons or actions mean the same thing." },
  { name: "Error prevention", line: "Stop problems before they happen, or ask before risky actions." },
  { name: "Recognition over recall", line: "Show options instead of making people remember them." },
  { name: "Flexibility and efficiency", line: "Shortcuts for experienced people that don't get in the way of new ones." },
  { name: "Minimal design", line: "Nothing that isn't needed. Every extra thing competes with what matters." },
  { name: "Help with errors", line: "Plain error messages that say what went wrong and how to fix it." },
  { name: "Help and documentation", line: "Easy-to-find help focused on the task, when it is needed." },
];

const KEY = "usekit.works.v1";
export const uidw = () => Math.random().toString(36).slice(2, 10);

export function loadWorks(): Work[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Work[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveWorks(list: Work[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function newWork(method: WorkMethod, title?: string): Work {
  const now = Date.now();
  const base = { id: uidw(), createdAt: now, savedAt: now };
  switch (method) {
    case "affinity":
      return { ...base, method, title: title || "Untitled affinity map", notes: [], groups: [{ id: uidw(), title: "Untitled group" }] };
    case "heuristic":
      return { ...base, method, title: title || "Untitled heuristic review", issues: [], reviewed: [], current: 0 };
    case "journey":
      return {
        ...base, method, title: title || "Untitled journey map", persona: "",
        stages: ["Discover", "Try it", "Use it", "Finish"].map((name) => ({ id: uidw(), name, doing: "", thinking: "", feeling: 3, pain: "", opportunity: "" })),
      };
    case "calc":
      return { ...base, method, title: title || "Study numbers", sus: [], passed: 0, total: 0, problemRate: 31, users: 5 };
    case "comp":
      return {
        ...base, method, title: title || "Untitled comparison", products: ["Ours", "Competitor A", "Competitor B"],
        features: [{ id: uidw(), name: "", values: ["n", "n", "n"], note: "" }],
      };
  }
}

/* ---------- numbers for the calculators (kept pure so they can be tested) ---------- */

/** Score one SUS questionnaire: 10 answers, each 1 to 5. Odd items count up, even items count down. */
export function susFromAnswers(a: number[]): number | null {
  if (a.length !== 10 || a.some((x) => !(x >= 1 && x <= 5))) return null;
  const sum = a.reduce((t, x, i) => t + (i % 2 === 0 ? x - 1 : 5 - x), 0);
  return sum * 2.5;
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Sauro-Lewis curved grading scale for SUS. */
export function susGrade(score: number): string {
  const scale: [number, string][] = [[84.1, "A+"], [80.8, "A"], [78.9, "A−"], [77.2, "B+"], [74.1, "B"], [72.6, "B−"], [71.1, "C+"], [65, "C"], [62.7, "C−"], [51.7, "D"], [0, "F"]];
  return scale.find(([min]) => score >= min)![1];
}

/** Adjusted Wald 95% interval for a completion rate. Returns percentages. */
export function adjustedWald(passed: number, total: number): [number, number] | null {
  if (!(total > 0) || passed < 0 || passed > total) return null;
  const z = 1.96;
  const n = total + z * z;
  const p = (passed + (z * z) / 2) / n;
  const m = z * Math.sqrt((p * (1 - p)) / n);
  return [Math.max(0, (p - m) * 100), Math.min(100, (p + m) * 100)];
}

/** Share of problems found by n users when each problem affects p of users: 1 − (1 − p)^n. */
export const problemsFound = (p: number, n: number) => (1 - Math.pow(1 - p, n)) * 100;

/* ---------- samples: one per method, all about the same Campus Transit app ---------- */

export const SAMPLE_TITLES: Record<WorkMethod, string> = {
  affinity: "Campus Transit themes (sample)",
  heuristic: "Campus Transit app review (sample)",
  journey: "Getting to a morning class (sample)",
  calc: "Campus Transit numbers (sample)",
  comp: "Transit apps compared (sample)",
};

export function sampleWork(method: WorkMethod): Work {
  const now = Date.now();
  const base = { id: uidw(), title: SAMPLE_TITLES[method], createdAt: now, savedAt: now, sample: true };
  switch (method) {
    case "affinity": {
      const g = [uidw(), uidw(), uidw()];
      const n = (text: string, who: string, groupId?: string): AffinityNote => ({ id: uidw(), text, who, groupId });
      return {
        ...base, method,
        groups: [
          { id: g[0], title: "Can’t find the step-free filter", severity: 4 },
          { id: g[1], title: "Unsure if alerts saved", severity: 3 },
          { id: g[2], title: "Fast at checking the next bus", severity: 1 },
        ],
        notes: [
          n("“Where’s the step-free option?”", "Participant 1", g[0]),
          n("Scrolled past the sliders icon twice", "Participant 2", g[0]),
          n("Wouldn’t have guessed that sliders icon has accessibility options", "Participant 2", g[0]),
          n("Opened settings looking for accessibility", "Participant 4", g[0]),
          n("Locked the phone, then asked if the reminder saved", "Participant 3", g[1]),
          n("Set the same alert twice to be sure", "Participant 5", g[1]),
          n("Found the next departure in under 10 seconds", "Participant 1", g[2]),
          n("Liked seeing minutes, not clock times", "Participant 3", g[2]),
          n("Tapped a route card expecting stop details", "Participant 4"),
          n("Wanted a bigger map on a small phone", "Participant 5"),
        ],
      };
    }
    case "heuristic":
      return {
        ...base, method, current: 5, reviewed: [0, 1, 2, 3, 4],
        issues: [
          { id: uidw(), heuristic: 0, problem: "No confirmation after setting a departure alert", where: "Alert sheet", severity: 4 },
          { id: uidw(), heuristic: 1, problem: "“Accessible” is shown as an unlabeled sliders icon", where: "Route search", severity: 3 },
          { id: uidw(), heuristic: 2, problem: "No way to undo deleting a saved stop", where: "Saved stops", severity: 2 },
          { id: uidw(), heuristic: 3, problem: "Route cards look tappable but don’t open", where: "Results list", severity: 3 },
          { id: uidw(), heuristic: 4, problem: "Alert time can be set in the past", where: "Alert sheet", severity: 2 },
          { id: uidw(), heuristic: 3, problem: "Two different icons for “favorite”", where: "Stops and routes", severity: 1 },
        ],
      };
    case "journey":
      return {
        ...base, method, persona: "Maya, a graduate student who needs step-free routes",
        stages: [
          { id: uidw(), name: "Plan the night before", doing: "Checks tomorrow’s first bus from home", thinking: "“Will the lift at Union stop be working?”", feeling: 3, pain: "Lift outages aren’t shown until you pick a route", severity: 3, opportunity: "Show station lift status on the stop page" },
          { id: uidw(), name: "Leave home", doing: "Sets a departure alert and locks the phone", thinking: "“Did that actually save?”", feeling: 2, pain: "No confirmation after saving the alert", severity: 4, opportunity: "Confirm with a short message and a sound" },
          { id: uidw(), name: "Find a step-free route", doing: "Searches for routes to the library", thinking: "“Where’s the step-free option?”", feeling: 1, pain: "Filter is hidden behind the sliders icon", severity: 4, opportunity: "Put a “Step-free” switch on the search screen" },
          { id: uidw(), name: "Ride and arrive", doing: "Follows live arrival times on the bus", thinking: "“Nice, two minutes early.”", feeling: 5, pain: "", opportunity: "Offer the same route as a one-tap favorite" },
        ],
      };
    case "calc":
      return { ...base, method, sus: [72.5, 80, 65, 57.5, 85], passed: 4, total: 5, problemRate: 31, users: 5 };
    case "comp":
      return {
        ...base, method, products: ["Campus Transit", "Competitor A", "Competitor B"],
        features: [
          { id: uidw(), name: "Step-free route filter", values: ["p", "y", "y"], note: "Ours is hidden behind an icon" },
          { id: uidw(), name: "Live arrival times", values: ["y", "y", "y"], note: "" },
          { id: uidw(), name: "Alert confirmation", values: ["n", "y", "p"], note: "Competitor A vibrates and shows a banner" },
          { id: uidw(), name: "Station lift status", values: ["n", "y", "n"], note: "" },
          { id: uidw(), name: "Works offline", values: ["y", "n", "p"], note: "Our clear advantage" },
        ],
      };
  }
}
