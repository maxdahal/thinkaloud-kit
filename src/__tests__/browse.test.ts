import { describe, expect, it } from "vitest";
import { CATS, ITEMS, fill, placeholders } from "../catalog";
import { checkQuestion, contrastRatio } from "../views/Tools";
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
