import { describe, expect, it } from "vitest";
import { parseTranscript } from "../transcript";
import { issuesCsv, slideDeckHtml } from "../exporters";
import { personaHtml, personaMarkdown, samplePersona } from "../personas";
import { demoStudy } from "../demo";

describe("parseTranscript", () => {
  it("parses WebVTT with speaker voice tags", () => {
    const vtt = `WEBVTT

00:01:15.200 --> 00:01:19.000
<v Participant 2>I expected the route card to expand when I tapped it.</v>

00:02:05.000 --> 00:02:09.500
<v Moderator>What were you looking for there?</v>`;
    const cues = parseTranscript(vtt);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toMatchObject({ t: 75, speaker: "Participant 2", text: "I expected the route card to expand when I tapped it." });
    expect(cues[1]).toMatchObject({ t: 125, speaker: "Moderator", text: "What were you looking for there?" });
  });

  it("parses SubRip (.srt) files with comma milliseconds", () => {
    const srt = `1
00:00:42,100 --> 00:00:45,000
P1: Where is the wheelchair toggle?

2
00:03:10,500 --> 00:03:14,000
P1: Oh, it was hidden behind the sliders icon.`;
    const cues = parseTranscript(srt);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toMatchObject({ t: 42, speaker: "P1", text: "Where is the wheelchair toggle?" });
    expect(cues[1]).toMatchObject({ t: 190, speaker: "P1", text: "Oh, it was hidden behind the sliders icon." });
  });

  it("parses timestamped plain text transcripts", () => {
    const txt = `[01:30] P3: Found the bus schedule right away.
[04:12] P3: Not sure if the alert saved.`;
    const cues = parseTranscript(txt);
    expect(cues).toHaveLength(2);
    expect(cues[0].t).toBe(90);
    expect(cues[1].t).toBe(252);
  });
});

describe("pro exporters", () => {
  it("exports Linear/Jira-ready issues CSV with priority and recommendation", () => {
    const s = demoStudy();
    const csv = issuesCsv(s);
    expect(csv).toContain("Title,Description,Priority,Labels,Task,Affected");
    expect(csv).toContain("Missed the accessibility filter behind the sliders icon");
    expect(csv).toContain("Urgent");
    expect(csv).toContain("Step-free toggle");
  });

  it("generates a multi-slide 16:9 HTML slide deck", () => {
    const s = demoStudy();
    const html = slideDeckHtml(s);
    expect(html).toContain("Usability Study Report");
    expect(html).toContain("@page{size:16in 9in landscape");
    expect(html).toContain("Prioritized findings");
    expect(html).toContain("In their own words");
  });

  it("formats research-backed personas as Markdown and printable HTML", () => {
    const p = samplePersona();
    const md = personaMarkdown(p);
    expect(md).toContain("# Maya Chen — Daily Campus Commuter");
    expect(md).toContain("## Goals");
    expect(md).toContain("## Pain points");
    const html = personaHtml(p);
    expect(html).toContain("Maya Chen");
    expect(html).toContain("Daily Campus Commuter");
  });
});
