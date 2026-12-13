import { describe, expect, it } from "vitest";
import type { Observation, Task } from "../types";
import { isExactCueQuoted, moveTask, normalizeQuoteText } from "../logic";
import { applyPersonaQuoteEdit, samplePersona, type Persona } from "../personas";
import { notesMarkdown } from "../exporters";
import { demoStudy } from "../demo";

describe("Phase 2: moveTask reordering", () => {
  const tasks: Task[] = [
    { id: "t1", title: "One", prompt: "P1" },
    { id: "t2", title: "Two", prompt: "P2" },
    { id: "t3", title: "Three", prompt: "P3" },
  ];

  it("moves a task up and down while preserving IDs and immutability", () => {
    const up = moveTask(tasks, "t2", -1);
    expect(up.map((t) => t.id)).toEqual(["t2", "t1", "t3"]);
    expect(tasks.map((t) => t.id)).toEqual(["t1", "t2", "t3"]);

    const down = moveTask(tasks, "t2", 1);
    expect(down.map((t) => t.id)).toEqual(["t1", "t3", "t2"]);
  });

  it("is a no-op at list boundaries or for unknown IDs", () => {
    expect(moveTask(tasks, "t1", -1)).toBe(tasks);
    expect(moveTask(tasks, "t3", 1)).toBe(tasks);
    expect(moveTask(tasks, "missing", 1)).toBe(tasks);
  });
});

describe("Phase 2: exact transcript quote matching", () => {
  const obs: Observation[] = [
    { id: "o1", participantId: "P1", taskId: "t1", t: 10, tag: "quote", note: '"Yesterday I checked the okay button."' },
    { id: "o2", participantId: "P1", taskId: "t1", t: 25, tag: "quote", note: "“Where is the wheelchair toggle?”" },
    { id: "o3", participantId: "P2", taskId: "t1", t: 30, tag: "quote", note: '"Yes"' },
  ];

  it("normalizes surrounding quotes, case, and whitespace", () => {
    expect(normalizeQuoteText('  “Hello   world”  ')).toBe("hello world");
  });

  it("does NOT false-positive on short utterances like 'Yes' or 'Okay' inside longer notes", () => {
    expect(isExactCueQuoted(obs, "P1", "Yes")).toBe(false);
    expect(isExactCueQuoted(obs, "P1", "Okay")).toBe(false);
    expect(isExactCueQuoted(obs, "P1", "Where is the wheelchair toggle?")).toBe(true);
    expect(isExactCueQuoted(obs, "P2", "yes")).toBe(true);
  });
});

describe("Phase 2: Persona verbatim quote attribution guard", () => {
  it("clears quoteRef and quoteSource when a pulled quote is manually edited", () => {
    const p: Persona = {
      ...samplePersona(),
      quote: "I wouldn't have guessed that sliders icon has accessibility options.",
      quoteSource: "P2 · 03:48 · Campus Transit Study",
      quoteRef: {
        studyId: "s1",
        studyTitle: "Campus Transit Study",
        sessionId: "P2",
        participantLabel: "P2",
        observationId: "o1",
        t: 228,
        originalQuote: "I wouldn't have guessed that sliders icon has accessibility options.",
      },
    };

    // Identical normalized text (e.g. adding quotes or whitespace) keeps attribution
    const same = applyPersonaQuoteEdit(p, "  “I wouldn't have guessed that sliders icon has accessibility options.” ");
    expect(same).toEqual({ quote: "  “I wouldn't have guessed that sliders icon has accessibility options.” " });

    // Any real wording edit clears quoteRef and quoteSource so it is not misattributed
    const edited = applyPersonaQuoteEdit(p, "I never saw the accessibility icon.");
    expect(edited).toEqual({
      quote: "I never saw the accessibility icon.",
      quoteSource: undefined,
      quoteRef: undefined,
    });
  });

  it("clears attribution when a legacy quoteSource-only persona quote is edited", () => {
    const legacy = samplePersona();
    const edited = applyPersonaQuoteEdit(legacy, "Completely rewritten quote");
    expect(edited.quoteSource).toBeUndefined();
    expect(edited.quoteRef).toBeUndefined();
  });
});

describe("Phase 2: notesMarkdown label resolution", () => {
  it("resolves session.label in heading when session.id differs from label", () => {
    const s = demoStudy();
    s.sessions[0].id = "uuid-p1";
    s.observations = s.observations.map((o) => (o.participantId === "P1" ? { ...o, participantId: "uuid-p1" } : o));
    const md = notesMarkdown(s, "uuid-p1");
    expect(md).toContain("# Campus Transit Study (sample) — Participant 1");
    expect(md).not.toContain("uuid-p1");
  });
});
