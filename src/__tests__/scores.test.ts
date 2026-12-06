import { describe, expect, it } from "vitest";
import { rankedFindings, studySus, susGrade, susScore, taskStats } from "../logic";
import { demoStudy } from "../demo";
import { frequency, reportHtml } from "../exporters";

describe("SUS", () => {
  it("scores the best and worst possible answers", () => {
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);
    expect(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0);
  });
  it("scores all-neutral answers as 50", () => expect(susScore(Array(10).fill(3))).toBe(50));
  it("refuses incomplete answers", () => {
    expect(susScore([5, 1, 5])).toBeNull();
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 0])).toBeNull();
    expect(susScore(undefined)).toBeNull();
  });
  it("grades on the curve", () => {
    expect(susGrade(85)).toBe("A");
    expect(susGrade(68)).toBe("C");
    expect(susGrade(40)).toBe("F");
  });
  it("averages only complete questionnaires", () => {
    const s = demoStudy();
    s.sessions[0].sus = Array(10).fill(3); // 50
    s.sessions[1].sus = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1]; // 100
    s.sessions[2].sus = [5, 1];
    expect(studySus(s)).toEqual({ avg: 75, n: 2 });
  });
});

describe("taskStats", () => {
  it("leaves skipped tasks out of the success rate and averages ease", () => {
    const s = demoStudy();
    s.sessions = s.sessions.slice(0, 2).map((x, i) => ({ ...x, outcomes: { t1: i ? "skipped" : "pass", t2: "fail" }, seq: { t1: 6, t2: i ? 2 : 4 } }));
    const all = taskStats(s);
    expect(all.total).toBe(3);
    expect(all.pass).toBe(1);
    expect(all.rate).toBe(33);
    expect(taskStats(s, "t2").seq).toBe(3);
  });
});

describe("severity ranking and report", () => {
  it("puts severe findings first, then the most common", () => {
    const s = demoStudy();
    s.groups = s.groups.map((g, i) => ({ ...g, severity: i === 3 ? 4 : undefined }));
    const ranked = rankedFindings(s, (g) => frequency(s, g));
    expect(ranked[0].g.id).toBe(s.groups[3].id);
  });
  it("escapes study text in the HTML report", () => {
    const s = { ...demoStudy(), title: '<script>alert("x")</script>' };
    const html = reportHtml(s);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });
});
