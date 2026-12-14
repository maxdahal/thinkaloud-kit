/* Pure calculations behind the uxlabs components. No React, no DOM: safe on a server. */

/* ---------- numbers ---------- */

function erf(x: number) {
  // Abramowitz and Stegun 7.1.26
  const s = Math.sign(x);
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
/** Standard normal cumulative distribution. */
export const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

const T95 = [12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05, 2.04];
/** Two-sided 95% t value for the given degrees of freedom. */
export const t95 = (df: number) => (df < 1 ? NaN : df <= 30 ? T95[df - 1] : 1.96 + 2.4 / df);

/** Reads a number typed by a person; accepts a decimal comma. An empty field reads as 0; NaN when it isn't a number. */
export const parseNumber = (s: string) => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

/* ---------- color ---------- */

export type Rgb = [number, number, number];

/** Parses #RGB or #RRGGBB (the # is optional). */
export function parseHex(s: string): Rgb | null {
  let h = s.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
}
const toLin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLin = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const lum = (rgb: number[]) => { const [r, g, b] = rgb.map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const toHex = (rgb: number[]) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");

/** WCAG 2 contrast ratio between two hex colors, 1 to 21. Null when either color can't be read. */
export function contrastRatio(a: string, b: string): number | null {
  const x = parseHex(a), y = parseHex(b);
  if (!x || !y) return null;
  const [l1, l2] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** The four WCAG text checks for a contrast ratio. */
export function contrastChecks(ratio: number) {
  return ([["Body text, AA", 4.5], ["Large text and icons, AA", 3], ["Body text, AAA", 7], ["Large text, AAA", 4.5]] as const)
    .map(([name, need]) => ({ name, need, passes: ratio >= need }));
}

export type ColorVision = "protan" | "deutan" | "tritan" | "achro";
export const COLOR_VISION: Record<ColorVision, string> = {
  protan: "Protanopia (no red cones)",
  deutan: "Deuteranopia (no green cones)",
  tritan: "Tritanopia (no blue cones)",
  achro: "Achromatopsia (no color)",
};
const CVD: Record<ColorVision, number[][] | null> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  achro: null,
};
/** How a color looks with a kind of color blindness (Machado et al. 2009, full severity). */
export function simulateColorVision(hex: string, kind: ColorVision): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const lin = rgb.map(toLin);
  const m = CVD[kind];
  if (!m) { const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]; return toHex([y, y, y].map(fromLin)); }
  return toHex(m.map((row) => fromLin(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])));
}

/* ---------- words ---------- */

export function syllables(word: string) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const s = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, s ? s.length : 1);
}

export type ReadabilityResult = {
  words: number; sentences: number; wordsPerSentence: number;
  /** Flesch reading ease, roughly 0 (hard) to 100 (easy). */
  ease: number;
  /** Flesch-Kincaid school grade. */
  grade: number;
  longSentences: string[]; longWords: string[]; minutes: number;
};
/** Flesch reading ease and grade, plus sentences over 25 words and words of four syllables or more. */
export function readability(text: string): ReadabilityResult | null {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));
  const words = text.match(/[A-Za-z’']+/g) ?? [];
  if (!words.length || !sentences.length) return null;
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const wps = words.length / sentences.length, spw = syl / words.length;
  return {
    words: words.length,
    sentences: sentences.length,
    wordsPerSentence: wps,
    ease: 206.835 - 1.015 * wps - 84.6 * spw,
    grade: 0.39 * wps + 11.8 * spw - 15.59,
    longSentences: sentences.filter((s) => (s.match(/[A-Za-z’']+/g) ?? []).length > 25),
    longWords: [...new Set(words.filter((w) => syllables(w) >= 4).map((w) => w.toLowerCase()))].slice(0, 20),
    minutes: words.length / 230,
  };
}

export type QuestionFlag = { kind: "Closed" | "Leading" | "Predicting" | "Two in one" | "Jargon" | "Long"; why: string };
/** Flags common problems in an interview or survey question. An empty list means it looks open and neutral. */
export function checkQuestion(q: string): QuestionFlag[] {
  const t = q.trim(), l = " " + t.toLowerCase() + " ";
  const out: QuestionFlag[] = [];
  if (/^(do|does|did|is|are|was|were|can|could|would|will|have|has|had|should|shall|may|might)\b/i.test(t))
    out.push({ kind: "Closed", why: "Invites a yes or no. Try starting with How, What or Tell me about." });
  if (/(don't you|dont you|wouldn't you|isn't it|aren't they|do you agree|how much do you (like|love)|how (easy|great|good|helpful|useful)|\blove\b|\bhate\b|obviously|surely|clearly|right\?)/.test(l))
    out.push({ kind: "Leading", why: "Suggests the answer you hope to hear. Ask neutrally, for example: How was that for you?" });
  if (/(would you (use|pay|buy|like|want)|will you|in the future|if we (built|made|added)|imagine if|how likely)/.test(l))
    out.push({ kind: "Predicting", why: "Asks people to guess what they'd do. Ask about the last time they actually did it." });
  if ((t.match(/\?/g) ?? []).length > 1 || /\b(and|or)\b.*\b(how|what|why|do|did|would)\b/i.test(t))
    out.push({ kind: "Two in one", why: "Asks more than one thing. Split it into separate questions." });
  if (/\b(ui|ux|onboarding|navigation|workflow|interface|feature set|cta|hamburger|modal|toggle|dropdown|usability)\b/.test(l))
    out.push({ kind: "Jargon", why: "Uses team words people may not use. Describe the thing in plain terms." });
  if (t.split(/\s+/).length > 25) out.push({ kind: "Long", why: "Over 25 words. People forget the start by the end." });
  return out;
}

/* ---------- scores ---------- */

export type NpsResult = { nps: number; marginOfError: number; responses: number; promoters: number; passives: number; detractors: number };
/** Net Promoter Score from counts, with a 95% margin of error. Null without valid responses. */
export function nps(promoters: number, passives: number, detractors: number): NpsResult | null {
  const n = promoters + passives + detractors;
  if (!(n > 0) || ![promoters, passives, detractors].every((x) => Number.isFinite(x) && x >= 0)) return null;
  const pp = promoters / n, pd = detractors / n;
  return {
    nps: (pp - pd) * 100,
    marginOfError: 1.96 * Math.sqrt((pp + pd - (pp - pd) ** 2) / n) * 100,
    responses: n, promoters, passives, detractors,
  };
}
/** Counts promoters (9 to 10), passives (7 to 8) and detractors (0 to 6) in raw 0 to 10 scores. */
export function npsCounts(scores: number[]) {
  const s = scores.filter((n) => Number.isInteger(n) && n >= 0 && n <= 10);
  return { promoters: s.filter((n) => n >= 9).length, passives: s.filter((n) => n >= 7 && n <= 8).length, detractors: s.filter((n) => n <= 6).length };
}

export type AbResult = { rateA: number; rateB: number; lift: number; z: number; p: number; significant: boolean };
/** Two-proportion z-test for an A/B test. Null when the numbers don't make sense. */
export function abTest(visitorsA: number, conversionsA: number, visitorsB: number, conversionsB: number, alpha = 0.05): AbResult | null {
  const A = visitorsA, a = conversionsA, B = visitorsB, b = conversionsB;
  if (!(A > 0 && B > 0 && a >= 0 && b >= 0 && a <= A && b <= B)) return null;
  const pa = a / A, pb = b / B, pool = (a + b) / (A + B);
  const se = Math.sqrt(pool * (1 - pool) * (1 / A + 1 / B));
  const z = se ? (pb - pa) / se : 0;
  const p = 2 * (1 - normCdf(Math.abs(z)));
  return { rateA: pa, rateB: pb, lift: pa ? ((pb - pa) / pa) * 100 : NaN, z, p, significant: p < alpha };
}

/** Reads task times as seconds, or minutes:seconds like 1:20. */
export function parseTimes(text: string): number[] {
  return text.split(/[\s,;]+/).map((s) => {
    const m = /^(\d+):(\d{1,2})$/.exec(s);
    return m ? Number(m[1]) * 60 + Number(m[2]) : Number(s);
  }).filter((n) => Number.isFinite(n) && n > 0);
}
export type TimeResult = { n: number; geometricMean: number; low: number; high: number; median: number; fastest: number; slowest: number };
/** Geometric mean with a 95% confidence interval (log-normal), and the median. Needs two times or more. */
export function timeOnTask(times: number[]): TimeResult | null {
  const n = times.length;
  if (n < 2) return null;
  const logs = times.map(Math.log);
  const mean = logs.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(logs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const half = (t95(n - 1) * sd) / Math.sqrt(n);
  const sorted = [...times].sort((x, y) => x - y);
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return { n, geometricMean: Math.exp(mean), low: Math.exp(mean - half), high: Math.exp(mean + half), median, fastest: sorted[0], slowest: sorted[n - 1] };
}
/** 75 → "1:15" */
export const minutesSeconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** RICE: reach × impact × confidence (percent) ÷ effort. NaN without a positive effort. */
export function riceScore(reach: number, impact: number, confidencePercent: number, effort: number): number {
  return effort > 0 ? (reach * impact * (confidencePercent / 100)) / effort : NaN;
}

/* SUS (Brooke, 1986): 10 statements, odd ones positive, even ones negative. Score 0 to 100; 68 is average. */
export const SUS_ITEMS = [
  "I think that I would like to use this product frequently.",
  "I found the product unnecessarily complex.",
  "I thought the product was easy to use.",
  "I think that I would need the support of a technical person to be able to use this product.",
  "I found the various functions in this product were well integrated.",
  "I thought there was too much inconsistency in this product.",
  "I would imagine that most people would learn to use this product very quickly.",
  "I found the product very cumbersome to use.",
  "I felt very confident using the product.",
  "I needed to learn a lot of things before I could get going with this product.",
] as const;

/** System Usability Scale score, 0 to 100, from ten answers of 1 to 5. Null until all ten are answered. */
export function susScore(answers: readonly number[] | undefined): number | null {
  if (!answers || answers.length !== 10 || answers.some((x) => !(x >= 1 && x <= 5))) return null;
  return answers.reduce((sum, x, i) => sum + (i % 2 === 0 ? x - 1 : 5 - x), 0) * 2.5;
}

/** Letter grade on the Sauro-Lewis curve. */
export function susGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 80.8) return "A";
  if (score >= 74.1) return "B";
  if (score >= 65) return "C";
  if (score >= 51.7) return "D";
  return "F";
}
