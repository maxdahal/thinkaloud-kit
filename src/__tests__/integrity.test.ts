import { describe, expect, it } from "vitest";
import type { Study } from "../types";
import { activeGroups, countedSessions, pruneTaskReferences, rankedFindings } from "../logic";
import { briefMarkdown, frequency, issuesCsv, mergeStudy, rainbowCsv, reportHtml, slideDeckHtml } from "../exporters";
import { extractPersonasBackup, mergePersonas, personasBackupJson, samplePersona, type Persona } from "../personas";
import { demoStudy } from "../demo";

describe("referential integrity & counts", () => {
  it("prunes orphaned groups, observations, outcomes, and seq when a task is removed", () => {
    const s = demoStudy();
    s.sessions[0].seq = { t1: 7, t2: 2 };
    const pruned = pruneTaskReferences(s, new Set(["t2"]));

    expect(pruned.tasks.some((t) => t.id === "t2")).toBe(false);
    expect(pruned.groups.some((g) => g.taskId === "t2")).toBe(false);
    expect(pruned.observations.some((o) => o.taskId === "t2")).toBe(false);
    expect(pruned.sessions.every((ss) => ss.outcomes.t2 === undefined)).toBe(true);
    expect(pruned.sessions[0].seq?.t2).toBeUndefined();
    expect(pruned.sessions[0].seq?.t1).toBe(7);
    // Remaining tasks stay intact
    expect(pruned.tasks).toHaveLength(3);
    expect(pruned.groups.length).toBeGreaterThan(0);
  });

  it("excludes empty 0-note findings from activeGroups and rankedFindings", () => {
    const s = demoStudy();
    s.groups.push({ id: "g-empty", taskId: "t1", title: "Empty leftover finding", severity: 4 });
    expect(activeGroups(s).some((g) => g.id === "g-empty")).toBe(false);
    expect(rankedFindings(s, (g) => frequency(s, g)).some((r) => r.g.id === "g-empty")).toBe(false);
    expect(rainbowCsv(s)).not.toContain("Empty leftover finding");
  });

  it("counts sessions with outcomes even if not yet ended", () => {
    const s = demoStudy();
    s.sessions[0].done = false;
    expect(countedSessions(s)).toHaveLength(5);
  });
});

describe("export label resolution & quote consistency", () => {
  it("resolves session.label when session.id differs from session.label across all exports", () => {
    const s = demoStudy();
    // Give session 0 a UUID id distinct from its label "P1"
    s.sessions[0].id = "sess-uuid-001";
    s.observations = s.observations.map((o) => (o.participantId === "P1" ? { ...o, participantId: "sess-uuid-001" } : o));
    // Add a quote written with tag: "note" and leading quotation mark
    s.observations.push({
      id: "obs-q-note",
      participantId: "sess-uuid-001",
      taskId: "t2",
      t: 95,
      tag: "note",
      note: '"Where is the wheelchair toggle?"',
      groupId: "g2",
    });

    const rCsv = rainbowCsv(s);
    expect(rCsv).toContain("Participant 1");
    expect(rCsv).toContain("Scrolled the whole results list");
    expect(rCsv).not.toContain("sess-uuid-001");

    const iCsv = issuesCsv(s);
    expect(iCsv).toContain("Participant 1 (02:14)");
    expect(iCsv).not.toContain("sess-uuid-001");

    const md = briefMarkdown(s);
    expect(md).toContain("Where is the wheelchair toggle?");
    expect(md).toContain("— Participant 1, Accessible filter");
    expect(md).not.toContain("sess-uuid-001");

    const html = reportHtml(s);
    expect(html).toContain("Where is the wheelchair toggle?");
    expect(html).not.toContain("sess-uuid-001");

    const deck = slideDeckHtml(s);
    expect(deck).toContain("ArrowRight");
    expect(deck).toContain("ArrowLeft");
    expect(deck).not.toContain("sess-uuid-001");
  });
});

describe("mergeStudy session & seq remapping", () => {
  it("remaps seq and merges missing outcomes/sus/transcript for existing and new sessions", () => {
    const base = demoStudy();
    base.sessions[0].seq = undefined;
    base.sessions[0].sus = undefined;

    const incoming: Study = {
      ...demoStudy(),
      tasks: base.tasks.map((t, idx) => ({ ...t, id: `other-t${idx + 1}` })),
      sessions: [
        {
          id: "other-p1",
          label: "P1",
          dateISO: new Date().toISOString(),
          durationSec: 300,
          outcomes: { "other-t1": "pass", "other-t2": "struggle" },
          seq: { "other-t2": 3 },
          sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
          done: true,
          transcript: [{ id: "c1", t: 12, text: "Looking for the bus." }],
        },
        {
          id: "other-p6",
          label: "P6",
          dateISO: new Date().toISOString(),
          durationSec: 400,
          outcomes: { "other-t1": "pass" },
          seq: { "other-t1": 6 },
          done: true,
        },
      ],
      observations: [
        { id: "new-obs-p6", participantId: "other-p6", taskId: "other-t1", t: 45, tag: "note", note: "Very quick" },
      ],
    };

    const { study: merged, added } = mergeStudy(base, incoming, "Teammate");
    expect(added).toBe(1);
    const p1 = merged.sessions.find((x) => x.label === "P1")!;
    expect(p1.seq?.t2).toBe(3);
    expect(p1.sus).toHaveLength(10);
    expect(p1.transcript).toHaveLength(1);

    const p6 = merged.sessions.find((x) => x.label === "P6")!;
    expect(p6.outcomes.t1).toBe("pass");
    expect(p6.seq?.t1).toBe(6);
  });
});

describe("personas backup, merge, and quoteRef provenance", () => {
  it("round-trips personas backup and merges newer updates while keeping quoteRef", () => {
    const p1: Persona = {
      ...samplePersona(),
      id: "per-1",
      updatedAt: 1000,
      quoteRef: { studyId: "study-1", studyTitle: "Transit", sessionId: "P2", participantLabel: "P2", observationId: "o1", t: 228 },
    };
    const json = personasBackupJson([p1]);
    const extracted = extractPersonasBackup(JSON.parse(json));
    expect(extracted).toHaveLength(1);
    expect(extracted![0].quoteRef?.studyId).toBe("study-1");

    const newerP1: Persona = { ...p1, name: "Maya Chen (v2)", updatedAt: 2000 };
    const p2: Persona = { ...samplePersona(), id: "per-2", name: "Alex Rivera", updatedAt: 1500 };
    const { list, added, updated } = mergePersonas([p1], [newerP1, p2]);
    expect(added).toBe(1);
    expect(updated).toBe(1);
    expect(list.find((x) => x.id === "per-1")?.name).toBe("Maya Chen (v2)");
    expect(list.find((x) => x.id === "per-1")?.quoteRef?.t).toBe(228);
  });
});
