import { describe, expect, it } from "vitest";
import type { Observation, Study } from "../types";
import { STUDY_VERSION } from "../types";
import { canRun, needsBackup, nextStep, readiness, steps, suggestOutcome } from "../logic";
import { isStudy, migrate } from "../store";
import { blankStudy, demoStudy } from "../demo";
import { briefMarkdown, frequency, mergeStudy, rainbowCsv } from "../exporters";

const note = (tag: Observation["tag"], extra: Partial<Observation> = {}): Observation =>
  ({ id: Math.random().toString(36), participantId: "P1", taskId: "t1", t: 10, tag, note: "x", ...extra });

describe("suggestOutcome", () => {
  it("says nothing without notes, or with quotes only", () => {
    expect(suggestOutcome([])).toBeNull();
    expect(suggestOutcome([note("quote")])).toBeNull();
  });
  it("lets any fail win", () => {
    expect(suggestOutcome([note("pass"), note("struggle"), note("fail")])?.id).toBe("fail");
  });
  it("treats struggle and friction as struggle, and explains why", () => {
    const s = suggestOutcome([note("pass"), note("struggle"), note("friction"), note("friction")]);
    expect(s?.id).toBe("struggle");
    expect(s?.why).toBe("1 struggle note and 2 friction notes");
  });
  it("suggests pass when only pass notes exist", () => {
    expect(suggestOutcome([note("pass"), note("quote")])).toEqual({ id: "pass", why: "1 pass note" });
  });
});

describe("readiness and steps", () => {
  it("blocks running a study with no tasks", () => {
    const s = blankStudy();
    expect(canRun(s)).toBe(false);
    expect(readiness(s).find((c) => c.id === "task")?.done).toBe(false);
    expect(nextStep(s)).toBe("plan");
  });
  it("moves on to running once the plan is in shape", () => {
    const s: Study = { ...blankStudy(), title: "Checkout test", goal: "Learn", tasks: [{ id: "a", title: "Buy", prompt: "Buy a thing", success: "" }] };
    expect(canRun(s)).toBe(true);
    expect(steps(s)[0].done).toBe(true);
    expect(nextStep(s)).toBe("run");
  });
  it("counts the sample study's sorting work", () => {
    const s = demoStudy();
    const find = steps(s).find((x) => x.id === "find")!;
    expect(find.summary).toMatch(/to sort/);
    expect(find.done).toBe(false); // the sample leaves two notes ungrouped on purpose
  });
});

describe("needsBackup", () => {
  const base = { ...demoStudy(), savedAt: 1_000_000 };
  it("nudges when there is no backup", () => expect(needsBackup({ ...base, backedUpAt: undefined })).toBe(true));
  it("stays quiet right after a backup", () => expect(needsBackup({ ...base, backedUpAt: 1_000_000 }, 1_000_100)).toBe(false));
  it("nudges when changes are over a day newer than the backup", () =>
    expect(needsBackup({ ...base, savedAt: 2_000_000, backedUpAt: 1_000_000 }, 1_000_000 + 2 * 86_400_000)).toBe(true));
  it("stays quiet for an empty study", () => expect(needsBackup(blankStudy())).toBe(false));
});

describe("migrate", () => {
  it("upgrades a version 1 study without losing anything", () => {
    const v1 = { version: 1, id: "old", title: "", goal: "g", observer: "", tasks: [{ id: "t1", title: "A", prompt: "p" }], sessions: [{ id: "P1", label: "P1", dateISO: "", durationSec: 5, outcomes: { t1: "pass" }, done: true }], observations: [note("pass")], groups: [], savedAt: 5 } as unknown as Study;
    const s = migrate(v1);
    expect(s.version).toBe(STUDY_VERSION);
    expect(s.title).toBe("Untitled study");
    expect(s.tasks[0].success).toBe("");
    expect(s.questions).toBe("");
    expect(s.observations).toHaveLength(1);
    expect(s.sessions[0].outcomes.t1).toBe("pass");
  });
  it("rejects things that aren't studies", () => {
    expect(isStudy({ hello: 1 })).toBe(false);
    expect(isStudy(null)).toBe(false);
    expect(isStudy(demoStudy())).toBe(true);
  });
});

describe("exports and merge", () => {
  it("writes a rainbow sheet with one column per participant", () => {
    const csv = rainbowCsv(demoStudy()).split("\n");
    expect(csv[0]).toContain("Participant 1");
    expect(csv[0]).toContain("Participant 5");
  });
  it("puts research questions in the brief", () => {
    const md = briefMarkdown(demoStudy());
    expect(md).toContain("## Research questions");
    expect(md).toContain("step-free");
  });
  it("merges a teammate's notes ungrouped, and skips duplicates", () => {
    const mine = demoStudy();
    const theirs: Study = { ...mine, observer: "Sam", observations: [...mine.observations, note("struggle", { id: "new-1", taskId: "t2", participantId: "P2", groupId: "g2" })] };
    const { study, added } = mergeStudy(mine, theirs, "");
    expect(added).toBe(1);
    const merged = study.observations.find((o) => o.id === "new-1")!;
    expect(merged.groupId).toBeUndefined();
    expect(merged.observer).toBe("Sam");
    expect(mergeStudy(study, theirs, "").added).toBe(0);
  });
  it("counts frequency by distinct participants", () => {
    const s = demoStudy();
    expect(frequency(s, s.groups[0])).toBe(5);
  });
});

describe("participant labels", () => {
  it("turns P1-style labels into Participant 1 on load, and leaves other labels alone", async () => {
    const { fullLabel } = await import("../store");
    expect(fullLabel("P1")).toBe("Participant 1");
    expect(fullLabel("p 12")).toBe("Participant 12");
    expect(fullLabel("Participant 3")).toBe("Participant 3");
    expect(fullLabel("Maya")).toBe("Maya");
    expect(fullLabel("PX7")).toBe("PX7");
  });
});
