import { describe, expect, it } from "vitest";
import {
  abTest, checkQuestion, contrastChecks, contrastRatio, minutesSeconds, nps, npsCounts, parseNumber, parseTimes,
  readability, riceScore, simulateColorVision, susGrade, susScore, timeOnTask,
} from "../src/math";

describe("color", () => {
  it("measures WCAG contrast", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
    expect(contrastRatio("nope", "#fff")).toBeNull();
    expect(contrastChecks(4.6).filter((c) => c.passes).map((c) => c.name)).toEqual(["Body text, AA", "Large text and icons, AA", "Large text, AAA"]);
  });
  it("simulates color blindness", () => {
    expect(simulateColorVision("#ffffff", "deutan")).toBe("#ffffff");
    expect(simulateColorVision("#ff0000", "achro")).toBe("#7f7f7f");
    expect(simulateColorVision("nope", "protan")).toBe("nope");
  });
});

describe("words", () => {
  it("scores readability and finds long sentences", () => {
    expect(readability("")).toBeNull();
    const r = readability("The cat sat. The dog ran.")!;
    expect(r.sentences).toBe(2);
    expect(r.ease).toBeGreaterThan(90);
    expect(readability(Array(30).fill("word").join(" ") + ".")!.longSentences).toHaveLength(1);
  });
  it("flags problem questions", () => {
    expect(checkQuestion("Tell me about the last time you booked a trip.")).toEqual([]);
    expect(checkQuestion("Do you like it?").map((f) => f.kind)).toContain("Closed");
    expect(checkQuestion("Would you pay for this?").map((f) => f.kind)).toContain("Predicting");
  });
});

describe("numbers", () => {
  it("reads typed numbers like the old site did", () => {
    expect(parseNumber("1,5")).toBe(1.5);
    expect(parseNumber("")).toBe(0);
    expect(parseNumber("abc")).toBeNaN();
  });
  it("computes NPS with a margin of error", () => {
    expect(nps(45, 30, 25)!.nps).toBeCloseTo(20, 5);
    expect(nps(0, 0, 0)).toBeNull();
    expect(npsCounts([10, 9, 8, 7, 3, 11, 6])).toEqual({ promoters: 2, passives: 2, detractors: 2 });
  });
  it("tests A/B differences", () => {
    const r = abTest(1000, 100, 1000, 125)!;
    expect(r.lift).toBeCloseTo(25, 5);
    expect(r.p).toBeGreaterThan(0.05);
    expect(abTest(1000, 100, 1000, 160)!.significant).toBe(true);
    expect(abTest(10, 20, 10, 5)).toBeNull();
  });
  it("averages task times", () => {
    expect(parseTimes("1:20, 40 x")).toEqual([80, 40]);
    expect(timeOnTask([60])).toBeNull();
    const r = timeOnTask([40, 90])!;
    expect(r.geometricMean).toBeCloseTo(60, 5);
    expect(r.median).toBe(65);
    expect(minutesSeconds(75)).toBe("1:15");
  });
  it("scores RICE", () => {
    expect(riceScore(1000, 2, 50, 2)).toBe(500);
    expect(riceScore(1000, 2, 50, 0)).toBeNaN();
  });
  it("scores SUS", () => {
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);
    expect(susScore(Array(10).fill(3))).toBe(50);
    expect(susScore([5, 1])).toBeNull();
    expect(susGrade(68)).toBe("C");
  });
});
