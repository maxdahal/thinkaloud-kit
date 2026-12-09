import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Study } from "../types";
import { blankStudy, demoStudy } from "../demo";
import { needsBackup, prepareSessionStart } from "../logic";
import { mergeStudy } from "../exporters";
import { samplePersona } from "../personas";
import {
  clearCurrentId,
  evictInactiveLocalStudies,
  extractWorkspaceBackup,
  loadLive,
  loadQuick,
  save,
  saveLive,
  setCurrentId,
  workspaceBackupJson,
} from "../store";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
    key(i: number) { return [...map.keys()][i] ?? null; },
    removeItem(k: string) { map.delete(k); },
    setItem(k: string, v: string) { map.set(k, String(v)); },
  };
}

describe("Phase 1: localStorage active-study mirroring & fallback", () => {
  const origLs = globalThis.localStorage;

  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: createMemoryStorage(), configurable: true, writable: true });
  });
  afterEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: origLs, configurable: true, writable: true });
  });

  it("evicts inactive study:* keys from localStorage while keeping active study and index", () => {
    const a = { ...demoStudy(), id: "study-a", title: "Study A" };
    const b = { ...demoStudy(), id: "study-b", title: "Study B" };
    localStorage.setItem("study:study-a", JSON.stringify(a));
    localStorage.setItem("study:study-b", JSON.stringify(b));
    localStorage.setItem("fieldnote_index_v2", JSON.stringify([{ id: "study-a" }, { id: "study-b" }]));

    evictInactiveLocalStudies("study-b");
    expect(localStorage.getItem("study:study-a")).toBeNull();
    expect(localStorage.getItem("study:study-b")).not.toBeNull();
    expect(localStorage.getItem("fieldnote_index_v2")).not.toBeNull();

    evictInactiveLocalStudies(null);
    expect(localStorage.getItem("study:study-b")).toBeNull();
  });

  it("preserves all studies in localStorage fallback mode when IndexedDB is unavailable", async () => {
    const a = { ...demoStudy(), id: "fallback-a", title: "Fallback A" };
    const b = { ...demoStudy(), id: "fallback-b", title: "Fallback B" };
    setCurrentId(a.id);
    expect(await save(a)).toBe(true);
    setCurrentId(b.id);
    expect(await save(b)).toBe(true);

    // Without IndexedDB in Node test env, fallback mode keeps both studies in localStorage
    expect(localStorage.getItem("study:fallback-a")).not.toBeNull();
    expect(localStorage.getItem("study:fallback-b")).not.toBeNull();
    expect(loadQuick()?.id).toBe("fallback-b");
    clearCurrentId();
  });

  it("persists ease state in SavedLive via saveLive / loadLive", () => {
    saveLive("study-x", { sessionId: "P1", taskIdx: 2, base: 142, since: null, ease: true });
    expect(loadLive("study-x")).toEqual({ sessionId: "P1", taskIdx: 2, base: 142, since: null, ease: true });
  });
});

describe("Phase 1: prepareSessionStart (stale-closure fix)", () => {
  it("blocks starting a session when zero valid tasks exist", () => {
    const empty: Study = { ...blankStudy(), tasks: [{ id: "t0", title: "   ", prompt: "", success: "" }] };
    expect(prepareSessionStart(empty, "P1")).toBeNull();
  });

  it("filters empty leading tasks and computes starting taskIdx against the filtered list", () => {
    const s: Study = {
      ...blankStudy(),
      title: "Checkout",
      tasks: [
        { id: "blank-1", title: "", prompt: "", success: "" },
        { id: "t1", title: "Find shipping", prompt: "Find cost", success: "" },
        { id: "blank-2", title: " ", prompt: " ", success: "" },
        { id: "t2", title: "", prompt: "Apply a promo code", success: "" },
      ],
      sessions: [
        { id: "P1", label: "P1", dateISO: "2026-12-09T00:00:00Z", durationSec: 90, outcomes: { t1: "pass" }, done: true },
      ],
    };

    const res = prepareSessionStart(s, "P1");
    expect(res).not.toBeNull();
    expect(res!.study.tasks).toHaveLength(2);
    expect(res!.study.tasks[0].id).toBe("t1");
    expect(res!.study.tasks[1]).toMatchObject({ id: "t2", title: "Task 2" });
    // Pre-filter index of t2 was 3; post-filter index MUST be 1
    expect(res!.taskIdx).toBe(1);
    expect(res!.base).toBe(90);
    expect(res!.study.sessions[0].done).toBe(false);
  });
});

describe("Phase 1: mergeStudy unmatched tasks & skipped observations", () => {
  it("appends unmatched tasks from incoming study and reports truly orphaned notes as skipped", () => {
    const base: Study = {
      ...blankStudy(),
      id: "base",
      title: "Base",
      tasks: [{ id: "t1", title: "Task One", prompt: "Do 1", success: "" }],
    };
    const incoming: Study = {
      ...blankStudy(),
      id: "other",
      title: "Other",
      observer: "Sam",
      tasks: [
        { id: "ot1", title: "Task One", prompt: "Do 1", success: "" },
        { id: "ot2", title: "Bonus Task", prompt: "Do bonus", success: "" },
      ],
      sessions: [{ id: "P1", label: "P1", dateISO: "2026-12-09T00:00:00Z", durationSec: 60, outcomes: { ot2: "struggle" }, done: true }],
      observations: [
        { id: "o-bonus", participantId: "P1", taskId: "ot2", t: 30, tag: "note", note: "Hesitated on bonus" },
        { id: "o-orphan", participantId: "P1", taskId: "deleted-task-id", t: 45, tag: "note", note: "Dangling" },
      ],
    };

    const res = mergeStudy(base, incoming, "");
    expect(res.addedTasks).toBe(1);
    expect(res.added).toBe(1);
    expect(res.skipped).toBe(1);
    expect(res.study.tasks).toHaveLength(2);
    expect(res.study.tasks[1].title).toBe("Bonus Task");
    expect(res.study.observations[0].note).toBe("Hesitated on bonus");
    expect(res.study.observations[0].taskId).toBe(res.study.tasks[1].id);
  });
});

describe("Phase 1: workspace backup & needsBackup", () => {
  it("round-trips a full workspace backup containing studies and personas", () => {
    const s1 = demoStudy();
    const p1 = samplePersona();
    const json = workspaceBackupJson([s1], [p1]);
    const parsed = extractWorkspaceBackup(JSON.parse(json));
    expect(parsed).not.toBeNull();
    expect(parsed!.studies).toHaveLength(1);
    expect(parsed!.studies[0].id).toBe(s1.id);
    expect(parsed!.personas).toHaveLength(1);
    expect(parsed!.personas[0].name).toBe("Maya Chen");
    expect(extractWorkspaceBackup(s1)).toBeNull();
  });

  it("nudges backup when outcomes, ease ratings, or SUS exist even without observations", () => {
    const withOutcome: Study = {
      ...blankStudy(),
      tasks: [{ id: "t1", title: "T1", prompt: "P1" }],
      sessions: [{ id: "P1", label: "P1", dateISO: "", durationSec: 30, outcomes: { t1: "pass" }, done: true }],
    };
    expect(needsBackup(withOutcome)).toBe(true);

    const withSus: Study = {
      ...blankStudy(),
      sessions: [{ id: "P1", label: "P1", dateISO: "", durationSec: 30, outcomes: {}, sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2], done: true }],
    };
    expect(needsBackup(withSus)).toBe(true);
  });
});
