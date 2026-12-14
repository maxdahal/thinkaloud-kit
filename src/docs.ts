/* Docs for the uxlabs npm package (packages/uxlabs). Text only; Docs.tsx renders it with live demos.
   scripts/routes.mjs reads the ids below to write a page at /docs/<id>/. */

export type Prop = { name: string; type: string; def?: string; about: string };
export type DocPage = {
  id: string;
  group: "start" | "components";
  name: string;
  line: string;
  code: string;
  props?: Prop[];
  types?: string[];
  browseId?: string;
};

const cls: Prop = { name: "className", type: "string", about: "Added to the outer element, next to uxl." };

export const INSTALL_COMMANDS = [
  { id: "npm", label: "npm", cmd: "npm install uxlabs" },
  { id: "pnpm", label: "pnpm", cmd: "pnpm add uxlabs" },
  { id: "yarn", label: "yarn", cmd: "yarn add uxlabs" },
] as const;

export const NEXTJS_EXAMPLE = `"use client";

import { ContrastChecker } from "uxlabs";
import "uxlabs/styles.css";

export default function ContrastPage() {
  return <ContrastChecker defaultForeground="#1D2430" defaultBackground="#FFFFFF" />;
}`;

export const TS_EXAMPLE = `import { RiceScorer, type RiceIdea, type SusQuestionnaireProps } from "uxlabs";

const initialIdeas: RiceIdea[] = [
  { id: "1", name: "Shorter signup form", reach: "1200", impact: "2", conf: "80", effort: "1" },
];`;

export const FUNCTION_EXAMPLES: { title: string; about: string; code: string }[] = [
  {
    title: "Color contrast and vision",
    about: "Check WCAG contrast ratios or simulate color blindness in build checks, design-token scripts, or UI previews.",
    code: `import { contrastRatio, contrastChecks, simulateColorVision } from "uxlabs";

const ratio = contrastRatio("#1D2430", "#FFFFFF"); // 15.59
const checks = ratio ? contrastChecks(ratio) : [];
// [{ name: "Body text, AA", need: 4.5, passes: true }, ...]

simulateColorVision("#2459E0", "deutan"); // "#4a5fd6"`,
  },
  {
    title: "Readability and interview questions",
    about: "Score draft copy or lint a list of interview questions before a study.",
    code: `import { readability, checkQuestion } from "uxlabs";

const score = readability("Keep sentences short. Use plain words.");
// { words: 6, sentences: 2, wordsPerSentence: 3, ease: 100.3, grade: -0.9, ... }

checkQuestion("Do you like the new onboarding?");
// [{ kind: "Closed", ... }, { kind: "Jargon", ... }]`,
  },
  {
    title: "Survey scores, A/B tests, and task times",
    about: "Compute NPS, two-proportion z-tests, geometric mean task times, RICE scores, and SUS grades on the server or client.",
    code: `import { nps, abTest, timeOnTask, parseTimes, susScore, susGrade } from "uxlabs";

nps(45, 30, 25); // { nps: 20, marginOfError: 16.05, responses: 100, ... }
abTest(1000, 100, 1000, 160)?.significant; // true
timeOnTask(parseTimes("42, 55, 1:01, 38"))?.geometricMean; // 48.2
susGrade(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])!); // "A"`,
  },
];

export const DOC_PAGES: DocPage[] = [
  {
    id: "get-started",
    group: "start",
    name: "Get started",
    line: "Install the package, import the styles once, and drop in a component.",
    code: `npm install uxlabs`,
  },
  {
    id: "styling",
    group: "start",
    name: "Styling and dark mode",
    line: "Match your brand with CSS custom properties. Dark mode turns on only when you ask for it.",
    code: `.uxl {\n  --uxl-font: "Your Font", sans-serif;\n  --uxl-accent: #0b57d0;\n  --uxl-radius: 6px;\n}`,
  },
  {
    id: "functions",
    group: "start",
    name: "Functions",
    line: "Every calculation is also exported as a plain TypeScript function with no React or browser dependencies, so it runs on a server too.",
    code: `import { contrastRatio, susScore, abTest } from "uxlabs";\n\ncontrastRatio("#777777", "#ffffff"); // 4.48\nsusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]); // 100\nabTest(1000, 100, 1000, 160)?.significant; // true`,
  },

  {
    id: "contrast-checker",
    group: "components",
    name: "ContrastChecker",
    browseId: "contrast",
    line: "Checks two colors against the WCAG AA and AAA contrast levels, with a live text sample.",
    code: `import { ContrastChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return (\n    <ContrastChecker\n      defaultForeground="#1D2430"\n      defaultBackground="#FFFFFF"\n    />\n  );\n}`,
    types: ["ContrastCheckerProps"],
    props: [
      { name: "defaultForeground", type: "string", def: `"#1D2430"`, about: "Text color to start with, as hex." },
      { name: "defaultBackground", type: "string", def: `"#FFFFFF"`, about: "Background color to start with, as hex." },
      cls,
    ],
  },
  {
    id: "color-blind-preview",
    group: "components",
    name: "ColorBlindPreview",
    browseId: "color-blind",
    line: "Shows a palette as people with four kinds of color blindness see it.",
    code: `import { ColorBlindPreview } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return <ColorBlindPreview defaultColors="#2459E0, #34C759, #FF3B30" />;\n}`,
    types: ["ColorBlindPreviewProps", "ColorVision"],
    props: [
      { name: "defaultColors", type: "string", def: "five sample colors", about: "Hex colors separated by commas or spaces. Up to 12 are shown." },
      cls,
    ],
  },
  {
    id: "readability-checker",
    group: "components",
    name: "ReadabilityChecker",
    browseId: "readability",
    line: "Flesch reading ease and grade level, plus long sentences and long words to fix.",
    code: `import { ReadabilityChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return <ReadabilityChecker defaultText="Paste your copy here." />;\n}`,
    types: ["ReadabilityCheckerProps", "ReadabilityResult"],
    props: [
      { name: "defaultText", type: "string", def: `""`, about: "Text to check when the component first shows." },
      cls,
    ],
  },
  {
    id: "question-checker",
    group: "components",
    name: "QuestionChecker",
    browseId: "question-check",
    line: "Flags closed, leading, predicting, double, jargon-filled and long interview questions.",
    code: `import { QuestionChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return (\n    <QuestionChecker\n      defaultQuestions={"How did you find us?\\nWould you use this?"}\n    />\n  );\n}`,
    types: ["QuestionCheckerProps", "QuestionFlag"],
    props: [
      { name: "defaultQuestions", type: "string", def: "four sample questions", about: "One question per line." },
      cls,
    ],
  },
  {
    id: "nps-calculator",
    group: "components",
    name: "NpsCalculator",
    browseId: "nps",
    line: "Net Promoter Score from counts or raw 0 to 10 scores, with its margin of error.",
    code: `import { NpsCalculator } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return <NpsCalculator />;\n}`,
    types: ["NpsResult"],
    props: [cls],
  },
  {
    id: "ab-test-calculator",
    group: "components",
    name: "AbTestCalculator",
    browseId: "ab-test",
    line: "Whether the difference between two conversion rates is likely real, at 95% confidence.",
    code: `import { AbTestCalculator } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return <AbTestCalculator />;\n}`,
    types: ["AbResult"],
    props: [cls],
  },
  {
    id: "time-on-task-calculator",
    group: "components",
    name: "TimeOnTaskCalculator",
    browseId: "time-on-task",
    line: "Average task time as a geometric mean with a 95% confidence interval, and the median.",
    code: `import { TimeOnTaskCalculator } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return <TimeOnTaskCalculator defaultTimes="42, 55, 1:01, 38" />;\n}`,
    types: ["TimeOnTaskCalculatorProps", "TimeResult"],
    props: [
      { name: "defaultTimes", type: "string", def: "seven sample times", about: "Seconds, or minutes:seconds like 1:20, separated by commas or spaces." },
      cls,
    ],
  },
  {
    id: "rice-scorer",
    group: "components",
    name: "RiceScorer",
    browseId: "rice",
    line: "Ranks ideas by reach, impact, confidence and effort. Downloads as CSV.",
    code: `import { RiceScorer, type RiceIdea } from "uxlabs";\nimport "uxlabs/styles.css";\n\nconst ideas: RiceIdea[] = [\n  { id: "a", name: "Shorten checkout", reach: "800", impact: "2", conf: "80", effort: "1" },\n];\n\nexport default function Example() {\n  return <RiceScorer defaultIdeas={ideas} storageKey="my-app.rice" />;\n}`,
    types: ["RiceScorerProps", "RiceIdea"],
    props: [
      { name: "defaultIdeas", type: "RiceIdea[]", def: "three sample ideas", about: "Ideas to start with when nothing is saved. Each has id, name, reach, impact, conf and effort, all strings." },
      { name: "storageKey", type: "string", about: "Keeps the list in localStorage under this key. Leave it out to keep nothing." },
      cls,
    ],
  },
  {
    id: "sus-questionnaire",
    group: "components",
    name: "SusQuestionnaire",
    line: "The ten-statement System Usability Scale, scored 0 to 100 with a letter grade.",
    code: `import { SusQuestionnaire } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Example() {\n  return (\n    <SusQuestionnaire\n      onSubmit={(answers, score) => console.log(answers, score)}\n      onSkip={() => console.log("skipped")}\n    />\n  );\n}`,
    types: ["SusQuestionnaireProps"],
    props: [
      { name: "onSubmit", type: "(answers: number[], score: number) => void", about: "Called once all ten statements are answered and the form is sent. Required." },
      { name: "onSkip", type: "() => void", about: "Shows a Skip for now button when given." },
      { name: "initial", type: "number[]", about: "Earlier answers: ten numbers from 1 to 5, with 0 for unanswered." },
      { name: "submitLabel", type: "string", def: `"Save answers"`, about: "The text on the send button." },
      cls,
    ],
  },
];

/** Custom properties from packages/uxlabs/src/styles.css, for the Styling page. */
export const STYLE_VARS: { name: string; light: string; dark: string; sets: string }[] = [
  { name: "--uxl-font", light: "Google Sans Flex, system-ui", dark: "Same", sets: "Main text font" },
  { name: "--uxl-mono", light: "IBM Plex Mono, monospace", dark: "Same", sets: "Hex color fields" },
  { name: "--uxl-ink", light: "#14161c", dark: "#eceef2", sets: "Main text" },
  { name: "--uxl-ink2", light: "#5b6475", dark: "#a3abb9", sets: "Secondary text and hints" },
  { name: "--uxl-line", light: "#d9e1ec", dark: "#2c313a", sets: "Borders" },
  { name: "--uxl-card", light: "#ffffff", dark: "#1b1e24", sets: "Input and swatch backgrounds" },
  { name: "--uxl-chip", light: "#e9eef5", dark: "#252a33", sets: "Neutral result cards and hover states" },
  { name: "--uxl-seg", light: "#e3e9f2", dark: "#20242c", sets: "Segmented switch track" },
  { name: "--uxl-accent", light: "#2459e0", dark: "#3a67e0", sets: "Primary buttons and focus rings" },
  { name: "--uxl-accent-hover", light: "#1e4dc6", dark: "#4472e6", sets: "Primary button hover" },
  { name: "--uxl-on-accent", light: "#ffffff", dark: "#ffffff", sets: "Text on primary buttons" },
  { name: "--uxl-link", light: "#2459e0", dark: "#8fb0ff", sets: "Text buttons" },
  { name: "--uxl-tint", light: "#e6edfd", dark: "#1f2c4d", sets: "Soft buttons and chosen answers" },
  { name: "--uxl-tint-ink", light: "#1d46b8", dark: "#c9d8ff", sets: "Text on soft buttons and chosen answers" },
  { name: "--uxl-pass / --uxl-pass-bg", light: "#17723a / #e3f4e8", dark: "#7fdc9a / #163323", sets: "Passing results" },
  { name: "--uxl-struggle / --uxl-struggle-bg", light: "#b25000 / #fdefd9", dark: "#f6bf6a / #3a2a12", sets: "Caution results" },
  { name: "--uxl-fail / --uxl-fail-bg", light: "#b42318 / #fce8e6", dark: "#ff958a / #40201d", sets: "Failing results" },
  { name: "--uxl-radius", light: "10px", dark: "10px", sets: "Corner radius for inputs and buttons" },
  { name: "--uxl-gap", light: "16px", dark: "16px", sets: "Space between parts" },
  { name: "--uxl-target", light: "40px", dark: "40px", sets: "Minimum button height (44px on touch screens)" },
];

/** Plain functions, for the Functions page. */
export const FUNCTIONS: { sig: string; returns: string; about: string }[] = [
  { sig: "contrastRatio(a, b)", returns: "number | null", about: "WCAG 2 contrast ratio of two hex colors, 1 to 21, or null when invalid." },
  { sig: "contrastChecks(ratio)", returns: "{ name, need, passes }[]", about: "The four WCAG AA and AAA checks for a contrast ratio." },
  { sig: "simulateColorVision(hex, kind)", returns: "string", about: "Simulates protan, deutan, tritan or achro vision (Machado et al. 2009)." },
  { sig: "readability(text)", returns: "ReadabilityResult | null", about: "Flesch reading ease, grade level, long sentences and long words." },
  { sig: "checkQuestion(question)", returns: "QuestionFlag[]", about: "Flags problems in an interview question; empty array when it looks neutral." },
  { sig: "nps(promoters, passives, detractors)", returns: "NpsResult | null", about: "Net Promoter Score and 95% margin of error from counts." },
  { sig: "npsCounts(scores)", returns: "{ promoters, passives, detractors }", about: "Counts promoters (9-10), passives (7-8) and detractors (0-6) from raw scores." },
  { sig: "abTest(visitorsA, convA, visitorsB, convB, alpha?)", returns: "AbResult | null", about: "Two-proportion z-test returning rates, lift, z, p and significance (default alpha 0.05)." },
  { sig: "timeOnTask(seconds)", returns: "TimeResult | null", about: "Geometric mean, 95% confidence interval and median; needs two or more times." },
  { sig: "parseTimes(text)", returns: "number[]", about: "Parses seconds or minutes:seconds like 1:20 into numbers." },
  { sig: "riceScore(reach, impact, confidence, effort)", returns: "number", about: "Reach × impact × (confidence ÷ 100) ÷ effort, or NaN if effort <= 0." },
  { sig: "susScore(answers)", returns: "number | null", about: "SUS score from 0 to 100 for ten 1-to-5 answers; null until all ten are valid." },
  { sig: "susGrade(score)", returns: `"A" | "B" | "C" | "D" | "F"`, about: "Letter grade on the Sauro-Lewis curve." },
];

/** Lower-level helpers and constants exported alongside the main functions. */
export const HELPERS: { sig: string; returns: string; about: string }[] = [
  { sig: "parseHex(hex)", returns: "Rgb | null", about: "Parses #RGB or #RRGGBB (# optional) into [r, g, b]." },
  { sig: "toHex(rgb)", returns: "string", about: "Formats an [r, g, b] array as #rrggbb." },
  { sig: "parseNumber(text)", returns: "number", about: "Parses a typed number and accepts a decimal comma; returns NaN if invalid." },
  { sig: "syllables(word)", returns: "number", about: "Estimates English syllable count for a single word." },
  { sig: "minutesSeconds(seconds)", returns: "string", about: `Formats seconds as m:ss, for example 75 becomes "1:15".` },
  { sig: "normCdf(z)", returns: "number", about: "Standard normal cumulative distribution function." },
  { sig: "t95(df)", returns: "number", about: "Two-sided 95% t critical value for the given degrees of freedom." },
  { sig: "SUS_ITEMS", returns: "readonly string[]", about: "The ten standard System Usability Scale statements." },
  { sig: "COLOR_VISION", returns: "Record<ColorVision, string>", about: "Display labels for protan, deutan, tritan and achro." },
];

export const docById = (id: string | null | undefined) => DOC_PAGES.find((d) => d.id === id) ?? null;
