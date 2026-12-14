/* Docs for the uxlabs npm package (packages/uxlabs). Text only; Docs.tsx renders it with live demos.
   scripts/routes.mjs reads the ids below to write a page at /docs/<id>/. */

export type Prop = { name: string; type: string; def?: string; about: string };
export type DocPage = { id: string; group: "start" | "components"; name: string; line: string; code: string; props?: Prop[]; browseId?: string };

const cls: Prop = { name: "className", type: "string", about: "Added to the outer element, next to uxl." };

export const DOC_PAGES: DocPage[] = [
  { id: "get-started", group: "start", name: "Get started", line: "Install the package, import the styles once, and drop in a component.",
    code: `npm install uxlabs` },
  { id: "styling", group: "start", name: "Styling and dark mode", line: "Match your brand with a few custom properties. Dark mode turns on only when you ask for it.",
    code: `.uxl {\n  --uxl-font: "Your Font", sans-serif;\n  --uxl-accent: #0b57d0;\n  --uxl-radius: 6px;\n}` },
  { id: "functions", group: "start", name: "Functions", line: "Every calculation is also a plain function. No React, no DOM, so it runs on a server too.",
    code: `import { contrastRatio, susScore, abTest } from "uxlabs";\n\ncontrastRatio("#777777", "#ffffff"); // 4.48\nsusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]); // 100\nabTest(1000, 100, 1000, 160)?.significant; // true` },

  { id: "contrast-checker", group: "components", name: "ContrastChecker", browseId: "contrast",
    line: "Checks two colors against the WCAG AA and AAA contrast levels, with a live text sample.",
    code: `import { ContrastChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\n<ContrastChecker defaultForeground="#1D2430" defaultBackground="#FFFFFF" />`,
    props: [
      { name: "defaultForeground", type: "string", def: `"#1D2430"`, about: "Text color to start with, as hex." },
      { name: "defaultBackground", type: "string", def: `"#FFFFFF"`, about: "Background color to start with, as hex." },
      cls,
    ] },
  { id: "color-blind-preview", group: "components", name: "ColorBlindPreview", browseId: "color-blind",
    line: "Shows a palette as people with four kinds of color blindness see it.",
    code: `import { ColorBlindPreview } from "uxlabs";\n\n<ColorBlindPreview defaultColors="#2459E0, #34C759, #FF3B30" />`,
    props: [
      { name: "defaultColors", type: "string", def: "five sample colors", about: "Hex colors separated by commas or spaces. Up to 12 are shown." },
      cls,
    ] },
  { id: "readability-checker", group: "components", name: "ReadabilityChecker", browseId: "readability",
    line: "Flesch reading ease and grade level, plus long sentences and long words to fix.",
    code: `import { ReadabilityChecker } from "uxlabs";\n\n<ReadabilityChecker defaultText="Paste your copy here." />`,
    props: [
      { name: "defaultText", type: "string", def: `""`, about: "Text to check when the component first shows." },
      cls,
    ] },
  { id: "question-checker", group: "components", name: "QuestionChecker", browseId: "question-check",
    line: "Flags closed, leading, predicting, double, jargon-filled and long interview questions.",
    code: `import { QuestionChecker } from "uxlabs";\n\n<QuestionChecker defaultQuestions={"How did you find us?\\nWould you use this?"} />`,
    props: [
      { name: "defaultQuestions", type: "string", def: "four sample questions", about: "One question per line." },
      cls,
    ] },
  { id: "nps-calculator", group: "components", name: "NpsCalculator", browseId: "nps",
    line: "Net Promoter Score from counts or raw 0 to 10 scores, with its margin of error.",
    code: `import { NpsCalculator } from "uxlabs";\n\n<NpsCalculator />`,
    props: [cls] },
  { id: "ab-test-calculator", group: "components", name: "AbTestCalculator", browseId: "ab-test",
    line: "Whether the difference between two conversion rates is likely real, at 95% confidence.",
    code: `import { AbTestCalculator } from "uxlabs";\n\n<AbTestCalculator />`,
    props: [cls] },
  { id: "time-on-task-calculator", group: "components", name: "TimeOnTaskCalculator", browseId: "time-on-task",
    line: "Average task time as a geometric mean with a 95% confidence interval, and the median.",
    code: `import { TimeOnTaskCalculator } from "uxlabs";\n\n<TimeOnTaskCalculator defaultTimes="42, 55, 1:01, 38" />`,
    props: [
      { name: "defaultTimes", type: "string", def: "seven sample times", about: "Seconds, or minutes:seconds like 1:20, separated by commas or spaces." },
      cls,
    ] },
  { id: "rice-scorer", group: "components", name: "RiceScorer", browseId: "rice",
    line: "Ranks ideas by reach, impact, confidence and effort. Downloads as CSV.",
    code: `import { RiceScorer } from "uxlabs";\n\n<RiceScorer storageKey="my-app.rice" />`,
    props: [
      { name: "defaultIdeas", type: "RiceIdea[]", def: "three sample ideas", about: "Ideas to start with when nothing is saved. Each has id, name, reach, impact, conf and effort, all strings." },
      { name: "storageKey", type: "string", about: "Keeps the list in localStorage under this key. Leave it out to keep nothing." },
      cls,
    ] },
  { id: "sus-questionnaire", group: "components", name: "SusQuestionnaire",
    line: "The ten-statement System Usability Scale, scored 0 to 100 with a letter grade.",
    code: `import { SusQuestionnaire } from "uxlabs";\n\n<SusQuestionnaire\n  onSubmit={(answers, score) => save(answers, score)}\n  onSkip={close}\n/>`,
    props: [
      { name: "onSubmit", type: "(answers: number[], score: number) => void", about: "Called once all ten statements are answered and the form is sent. Required." },
      { name: "onSkip", type: "() => void", about: "Shows a Skip for now button when given." },
      { name: "initial", type: "number[]", about: "Earlier answers: ten numbers from 1 to 5, with 0 for unanswered." },
      { name: "submitLabel", type: "string", def: `"Save answers"`, about: "The text on the send button." },
      cls,
    ] },
];

/** Custom properties, for the Styling page. */
export const STYLE_VARS: [string, string][] = [
  ["--uxl-font", "Font for everything"],
  ["--uxl-mono", "Font for hex color fields"],
  ["--uxl-ink, --uxl-ink2", "Main and secondary text"],
  ["--uxl-line", "Borders"],
  ["--uxl-card, --uxl-chip, --uxl-seg", "Field, result and switch backgrounds"],
  ["--uxl-accent, --uxl-accent-hover", "Filled buttons and focus rings"],
  ["--uxl-link", "Text buttons"],
  ["--uxl-tint, --uxl-tint-ink", "Soft buttons and chosen answers"],
  ["--uxl-pass, --uxl-struggle, --uxl-fail", "Result colors, each with a -bg background"],
  ["--uxl-radius", "Corner radius, 10px by default"],
  ["--uxl-gap", "Space between parts, 16px by default"],
  ["--uxl-target", "Smallest button height, 40px (44px on touch screens)"],
];

/** Plain functions, for the Functions page. */
export const FUNCTIONS: [string, string][] = [
  ["contrastRatio(a, b)", "WCAG contrast ratio of two hex colors, 1 to 21, or null"],
  ["contrastChecks(ratio)", "The four AA and AAA text checks for a ratio"],
  ["simulateColorVision(hex, kind)", "A color as seen with protan, deutan, tritan or achro vision"],
  ["readability(text)", "Reading ease, grade, long sentences and long words, or null"],
  ["checkQuestion(question)", "Problems with an interview question; empty when it looks fine"],
  ["nps(promoters, passives, detractors)", "Score and 95% margin of error, or null"],
  ["npsCounts(scores)", "Counts promoters, passives and detractors in 0 to 10 scores"],
  ["abTest(visitorsA, conversionsA, visitorsB, conversionsB)", "Rates, lift, p value and whether it's significant, or null"],
  ["timeOnTask(seconds)", "Geometric mean, 95% interval and median; needs two times or more"],
  ["parseTimes(text)", "Reads 42 or 1:20 style times into seconds"],
  ["riceScore(reach, impact, confidence, effort)", "Reach × impact × confidence ÷ effort"],
  ["susScore(answers)", "SUS score, 0 to 100, from ten answers; null until all are answered"],
  ["susGrade(score)", "Letter grade A to F on the Sauro-Lewis curve"],
  ["SUS_ITEMS", "The ten SUS statements"],
];

export const docById = (id: string | null | undefined) => DOC_PAGES.find((d) => d.id === id) ?? null;
