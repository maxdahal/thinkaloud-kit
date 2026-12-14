import { describe, expect, it } from "vitest";
import { CATS, ITEMS, fill, placeholders } from "../catalog";
import { checkQuestion, contrastRatio } from "uxlabs";
import { mdToHtml } from "../views/Browse";

describe("Browse catalog", () => {
  it("has unique ids, a known category for each item, and a body for each template", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(CATS.some((c) => c.id === i.cat)).toBe(true);
      if (i.kind === "template") { expect(i.body?.length).toBeGreaterThan(100); expect(i.file).toBeTruthy(); }
      if (i.kind === "method") expect(i.method).toBeTruthy();
    }
  });
  it("never says P1 in a template", () => {
    for (const i of ITEMS) expect(i.body ?? "").not.toMatch(/\bP\d\b/);
  });
  it("fills placeholders everywhere and leaves blank ones alone", () => {
    const body = "Hi [Your name]. [Your name] runs [Study name]. [ ] box.";
    expect(placeholders(body)).toEqual(["Your name", "Study name"]);
    expect(fill(body, { "Your name": "Max" })).toBe("Hi Max. Max runs [Study name]. [ ] box.");
  });
});

describe("tools", () => {
  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
    expect(contrastRatio("nope", "#fff")).toBeNull();
  });
  it("flags closed, leading and predicting questions, and passes open ones", () => {
    expect(checkQuestion("Tell me about the last time you booked a trip.")).toEqual([]);
    expect(checkQuestion("Do you like it?").map((f) => f.kind)).toContain("Closed");
    expect(checkQuestion("How easy was that?").map((f) => f.kind)).toContain("Leading");
    expect(checkQuestion("Would you pay for this?").map((f) => f.kind)).toContain("Predicting");
  });
});

describe("template preview", () => {
  it("escapes HTML and renders lists, checkboxes and tables", () => {
    const h = mdToHtml("# T\n<script>x</script>\n- [ ] one\n- two\n\n| a | b |\n| --- | --- |\n| 1 | 2 |", false);
    expect(h).not.toContain("<script>");
    expect(h).toContain("&lt;script&gt;");
    expect(h).toContain("☐");
    expect(h).toContain("<table>");
  });
});

import { BASE, allPaths, pathFor, readRoute } from "../route";
import { LEARN_CATS, LEARN_TOPICS, OFFICIAL_CREDITS } from "../learn";
describe("readable addresses", () => {
  it("maps think-aloud steps to /thinkaloud/ paths", () => {
    expect(pathFor("sessions")).toBe(BASE + "thinkaloud/run/");
    expect(pathFor("sort")).toBe(BASE + "thinkaloud/synthesize/");
    expect(pathFor("review")).toBe(BASE + "thinkaloud/report/");
    expect(pathFor("create")).toBe(BASE + "thinkaloud/plan/");
  });
  it("round-trips every page", () => {
    for (const p of allPaths(ITEMS.map((i) => i.id), [], LEARN_TOPICS.map((t) => t.id))) {
      const r = readRoute({ pathname: BASE + "" + p });
      const back = r.view === "browse"
        ? pathFor("browse", { browseId: r.browseId })
        : r.view === "learn"
          ? pathFor("learn", { learnId: r.learnId })
          : pathFor(r.view, { method: r.method });
      expect(back).toBe(BASE + "" + p);
    }
  });
  it("sends unknown addresses home", () => expect(readRoute({ pathname: BASE + "nope/" }).view).toBe("home"));
});

describe("Learn UX library", () => {
  it("has unique topic ids, valid categories, sections, and verified https official sources", () => {
    expect(LEARN_TOPICS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(LEARN_TOPICS.map((t) => t.id)).size).toBe(LEARN_TOPICS.length);
    for (const t of LEARN_TOPICS) {
      expect(LEARN_CATS.some((c) => c.id === t.cat)).toBe(true);
      expect(t.sections.length).toBeGreaterThan(0);
      expect(t.sources.length).toBeGreaterThan(0);
      for (const s of t.sources) {
        expect(s.url).toMatch(/^https:\/\//);
        expect(s.org.length).toBeGreaterThan(1);
      }
    }
    expect(OFFICIAL_CREDITS.length).toBeGreaterThanOrEqual(8);
  });
});
