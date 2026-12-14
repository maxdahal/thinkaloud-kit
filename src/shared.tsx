import type { Observation, Outcome, Study } from "./types";

/* Shared bits for the step-by-step screens. */

export type View = "home" | "tests" | "personas" | "create" | "ready" | "session" | "done" | "sort" | "review" | "sessions" | "guide" | "work" | "browse" | "learn" | "docs";
export type Update = (fn: (s: Study) => Study) => void;
export type Say = (text: string, action?: { label: string; run: () => void }) => void;
export interface LiveState {
  sessionId: string | null;
  taskIdx: number;
  base: number; // seconds counted before the clock last started
  since: number | null; // when the clock last started (ms), null while paused
  ease?: boolean; // the current task is done and we're asking the ease question
}
export const IDLE: LiveState = { sessionId: null, taskIdx: 0, base: 0, since: null };

export const OUT_LABEL: Record<Outcome, string> = { pass: "Passed", struggle: "Struggled", fail: "Failed", skipped: "Skipped" };
export const plural = (n: number, w: string, many?: string) => `${n} ${n === 1 ? w : (many ?? `${w}s`)}`;
export const mins = (sec: number) => (sec < 60 ? `${Math.max(0, Math.round(sec))} sec` : `${Math.round(sec / 60)} min`);
export const mmss = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** A note that starts with a quotation mark is a quote. Everything else is a plain note. */
export const isQuote = (o: Pick<Observation, "tag" | "note">) => o.tag === "quote" || /^["“'‘]/.test(o.note);
export const tagFor = (text: string): Observation["tag"] => (/^["“'‘]/.test(text) ? "quote" : "note");

/** Notes not yet in a finding. */
export const isSorted = (s: Study, o: Observation) => !!o.groupId && s.groups.some((g) => g.id === o.groupId);

/** Every finished session passed this task, so there's nothing to sort. */
export const everyonePassed = (s: Study, taskId: string) => {
  const done = s.sessions.filter((x) => x.outcomes[taskId]);
  return done.length > 0 && done.every((x) => x.outcomes[taskId] === "pass");
};

export const nextLabel = (s: Study) => "Participant " + (Math.max(0, ...s.sessions.map((x) => Number(x.label.replace(/\D/g, "")) || 0)) + 1);

const PATHS: Record<string, string> = {
  pass: "M5 12.5l4.5 4.5L19 7.5",
  struggle: "M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0",
  fail: "M6 6l12 12M18 6L6 18",
  skipped: "M5 12h14",
  chevron: "M9 6l6 6-6 6",
  play: "M8 5v14l11-7z",
};
export function Icon({ n, size = 16 }: { n: string; size?: number }) {
  if (n === "todo") return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="currentColor" /></svg>;
  const filled = n === "play";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[n]} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"} strokeWidth={n === "struggle" ? 2.4 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Close a native <dialog> when clicking its dimmed backdrop. */
export function closeOnBackdrop(e: React.MouseEvent<HTMLDialogElement>) {
  if (e.target === e.currentTarget) e.currentTarget.close();
}

/** The small round outcome mark: ✓ ≈ ✕ – or a dot for a task not reached yet. */
export function Mark({ o, title }: { o?: Outcome; title?: string }) {
  return (
    <span
      className={"mark m-" + (o ?? "todo")}
      title={title}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <Icon n={o ?? "todo"} size={12} />
    </span>
  );
}
