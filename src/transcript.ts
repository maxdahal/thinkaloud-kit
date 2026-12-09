import type { TranscriptCue } from "./types";
import { uid } from "./store";

/* Parse WebVTT (.vtt), SubRip (.srt), or timestamped plain text (.txt) transcripts
   from Zoom, Google Meet, Microsoft Teams, or Otter — 100% locally in the browser. */

function parseTime(raw: string): number | null {
  const clean = raw.trim().replace(",", ".");
  const parts = clean.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 3) return Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.floor(parts[0] * 60 + parts[1]);
  return null;
}

function splitSpeaker(raw: string): { speaker?: string; text: string } {
  // WebVTT voice span: <v Speaker Name>Hello there</v>
  const vTag = raw.match(/^<v\s+([^>]+)>([\s\S]*?)(?:<\/v>)?$/i);
  if (vTag) return { speaker: vTag[1].trim(), text: vTag[2].replace(/<[^>]+>/g, "").trim() };
  // Colon prefix: "Participant 2: I couldn't find it" (avoid splitting URLs or times)
  const stripped = raw.replace(/<[^>]+>/g, "").trim();
  const colon = stripped.match(/^([A-Za-z][A-Za-z0-9 ._-]{0,28}):\s+(.+)$/);
  if (colon) return { speaker: colon[1].trim(), text: colon[2].trim() };
  return { text: stripped };
}

export function parseTranscript(input: string): TranscriptCue[] {
  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  const cues: TranscriptCue[] = [];
  const blocks = normalized.split(/\n{2,}/);

  // Pass 1: WebVTT / SRT cue blocks containing "-->"
  let matchedBlocks = 0;
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const arrowIdx = lines.findIndex((l) => l.includes("-->"));
    if (arrowIdx === -1) continue;
    const startPart = lines[arrowIdx].split("-->")[0]?.trim();
    const t = startPart ? parseTime(startPart) : null;
    if (t === null) continue;
    const body = lines.slice(arrowIdx + 1).join(" ").trim();
    if (!body) continue;
    matchedBlocks++;
    const { speaker, text } = splitSpeaker(body);
    if (text) cues.push({ id: uid(), t, speaker, text });
  }
  if (matchedBlocks > 0) return cues.sort((a, b) => a.t - b.t);

  // Pass 2: Line-by-line timestamped text, e.g. "[02:14] P2: ..." or "02:14 - ..."
  const lineRe = /^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*(?:[-–—]\s*)?(.+)$/;
  let lastT = 0;
  for (const rawLine of normalized.split("\n")) {
    const line = rawLine.trim();
    if (!line || /^WEBVTT/i.test(line)) continue;
    const m = line.match(lineRe);
    if (m) {
      const parsed = parseTime(m[1]);
      if (parsed !== null) lastT = parsed;
      const { speaker, text } = splitSpeaker(m[2]);
      if (text) cues.push({ id: uid(), t: lastT, speaker, text });
    } else if (cues.length > 0 && !/^\d+$/.test(line)) {
      const { speaker, text } = splitSpeaker(line);
      if (speaker) cues.push({ id: uid(), t: lastT, speaker, text });
      else if (text) cues[cues.length - 1].text += " " + text;
    } else if (!/^\d+$/.test(line)) {
      const { speaker, text } = splitSpeaker(line);
      if (text) cues.push({ id: uid(), t: 0, speaker, text });
    }
  }

  return cues;
}
