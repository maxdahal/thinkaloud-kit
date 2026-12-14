import { useId, useMemo, useState, type ReactNode } from "react";
import {
  COLOR_VISION, SUS_ITEMS, abTest, checkQuestion, contrastChecks, contrastRatio, minutesSeconds, nps, npsCounts,
  parseHex, parseNumber, parseTimes, readability, riceScore, simulateColorVision, susGrade, susScore, timeOnTask, toHex,
  type ColorVision,
} from "./math";

/* Every component renders inside .uxl, and every class starts with uxl-, so nothing leaks into the host page.
   Import "uxlabs/styles.css" once for the look; restyle with the --uxl-* custom properties. */

type Base = { className?: string };
type Tone = "pass" | "struggle" | "fail";
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: 0 }) : "–");

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="uxl-field">
      <span className="uxl-field__label">{label}</span>
      {children}
      {hint && <span className="uxl-hint">{hint}</span>}
    </label>
  );
}

function Result({ big, label, children, tone }: { big: string; label: string; children?: ReactNode; tone?: Tone }) {
  return (
    <div className={cx("uxl-result", tone && "uxl-result--" + tone)} role="status" aria-live="polite">
      <span className="uxl-result__label">{label}</span>
      <b className="uxl-result__big">{big}</b>
      {children && <div className="uxl-result__more">{children}</div>}
    </div>
  );
}

function Tool({ className, children }: Base & { children: ReactNode }) {
  return <div className={cx("uxl", "uxl-tool", className)}>{children}</div>;
}

/* ---------- contrast ---------- */

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const rgb = parseHex(value);
  return (
    <Field label={label} hint={rgb ? undefined : "Use a hex color like #2459E0"}>
      <span className="uxl-color">
        <input type="color" value={rgb ? toHex(rgb) : "#000000"} onChange={(e) => onChange(e.target.value)} aria-label={`${label}, color picker`} />
        <input className="uxl-input uxl-input--mono" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} aria-invalid={!rgb} />
      </span>
    </Field>
  );
}

export type ContrastCheckerProps = Base & { defaultForeground?: string; defaultBackground?: string };

/** Checks two colors against the WCAG AA and AAA contrast levels, with a live text sample. */
export function ContrastChecker({ className, defaultForeground = "#1D2430", defaultBackground = "#FFFFFF" }: ContrastCheckerProps) {
  const [fg, setFg] = useState(defaultForeground);
  const [bg, setBg] = useState(defaultBackground);
  const r = contrastRatio(fg, bg);
  return (
    <Tool className={className}>
      <div className="uxl-cols">
        <ColorInput label="Text color" value={fg} onChange={setFg} />
        <ColorInput label="Background color" value={bg} onChange={setBg} />
      </div>
      <button type="button" className="uxl-btn uxl-btn--text uxl-start" onClick={() => { setFg(bg); setBg(fg); }}>Swap colors</button>
      {r !== null && (
        <div className="uxl-cols">
          <Result big={`${fmt(r, 2)} : 1`} label="Contrast ratio" tone={r >= 4.5 ? "pass" : r >= 3 ? "struggle" : "fail"}>
            <ul className="uxl-checks">
              {contrastChecks(r).map((c) => (
                <li key={c.name} className={c.passes ? "is-ok" : "is-no"}>
                  <span aria-hidden="true">{c.passes ? "✓" : "×"}</span>{c.name} needs {c.need}:1 · {c.passes ? "Passes" : "Fails"}
                </li>
              ))}
            </ul>
          </Result>
          <div className="uxl-swatch" style={{ color: fg, background: bg }}>
            <p className="uxl-swatch__large">Large text sample</p>
            <p className="uxl-swatch__body">Body text sample. The quick brown fox jumps over the lazy dog.</p>
          </div>
        </div>
      )}
    </Tool>
  );
}

/* ---------- color blindness ---------- */

export type ColorBlindPreviewProps = Base & { defaultColors?: string };

/** Shows a palette as people with four kinds of color blindness see it. */
export function ColorBlindPreview({ className, defaultColors = "#2459E0, #34C759, #FF9500, #FF3B30, #AF52DE" }: ColorBlindPreviewProps) {
  const [text, setText] = useState(defaultColors);
  const colors = text.split(/[\s,;]+/).filter((c) => parseHex(c)).slice(0, 12);
  const rows: [ColorVision | "normal", string][] = [["normal", "Typical color vision"], ...(Object.entries(COLOR_VISION) as [ColorVision, string][])];
  return (
    <Tool className={className}>
      <Field label="Colors" hint="Paste hex colors separated by commas or spaces. Up to 12.">
        <input className="uxl-input" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <div className="uxl-cb">
        {rows.map(([k, name]) => (
          <div key={k} className="uxl-cb__row">
            <span className="uxl-cb__name">{name}</span>
            <span className="uxl-cb__sw">
              {colors.map((c, i) => {
                const s = k === "normal" ? c : simulateColorVision(c, k);
                return <span key={i} style={{ background: s }} title={`${c} → ${s}`} />;
              })}
            </span>
          </div>
        ))}
      </div>
      <p className="uxl-hint">About 1 in 12 men and 1 in 200 women have some form of color blindness. If two colors look alike in a row, add a label, pattern or icon so color isn't the only cue.</p>
    </Tool>
  );
}

/* ---------- readability ---------- */

export type ReadabilityCheckerProps = Base & { defaultText?: string };

/** Flesch reading ease and grade level, long sentences and long words. */
export function ReadabilityChecker({ className, defaultText = "" }: ReadabilityCheckerProps) {
  const [text, setText] = useState(defaultText);
  const r = useMemo(() => readability(text), [text]);
  const band = (e: number): [string, Tone] => (e >= 70 ? ["Easy to read", "pass"] : e >= 60 ? ["Plain English", "pass"] : e >= 50 ? ["Fairly hard", "struggle"] : ["Hard to read", "fail"]);
  return (
    <Tool className={className}>
      <Field label="Your text" hint="Paste a page, an email or interface copy. Nothing leaves this browser.">
        <textarea className="uxl-input uxl-area" value={text} onChange={(e) => setText(e.target.value)} rows={8} />
      </Field>
      {r && (
        <>
          <div className="uxl-stats">
            <Result big={fmt(r.ease, 0)} label="Reading ease (0 to 100)" tone={band(r.ease)[1]}><span>{band(r.ease)[0]}. Aim for 60 or higher.</span></Result>
            <Result big={fmt(Math.max(0, r.grade), 1)} label="School grade level"><span>Aim for grade 8 or lower for most audiences.</span></Result>
            <Result big={fmt(r.wordsPerSentence, 1)} label="Words per sentence"><span>{r.words} words · {r.sentences} sentences · about {Math.max(1, Math.round(r.minutes))} min to read</span></Result>
          </div>
          {r.longSentences.length > 0 && (
            <div className="uxl-list">
              <h3>Long sentences ({r.longSentences.length})</h3>
              <p className="uxl-hint">Over 25 words. Try splitting each one in two.</p>
              <ul>{r.longSentences.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
          {r.longWords.length > 0 && (
            <div className="uxl-list">
              <h3>Long words</h3>
              <p className="uxl-hint">Four syllables or more. See if a shorter word works.</p>
              <p className="uxl-tags">{r.longWords.map((w) => <span key={w} className="uxl-tag">{w}</span>)}</p>
            </div>
          )}
        </>
      )}
    </Tool>
  );
}

/* ---------- questions ---------- */

export type QuestionCheckerProps = Base & { defaultQuestions?: string };

/** Flags closed, leading, predicting, double, jargon-filled and long interview questions. */
export function QuestionChecker({
  className,
  defaultQuestions = "Do you like the new checkout?\nTell me about the last time you booked a trip.\nWould you pay for this feature and how much?\nHow easy was the onboarding?",
}: QuestionCheckerProps) {
  const [text, setText] = useState(defaultQuestions);
  const qs = text.split("\n").map((s) => s.trim()).filter(Boolean);
  const total = qs.filter((q) => checkQuestion(q).length).length;
  return (
    <Tool className={className}>
      <Field label="Your questions" hint="One question per line.">
        <textarea className="uxl-input uxl-area" value={text} onChange={(e) => setText(e.target.value)} rows={6} />
      </Field>
      {qs.length > 0 && (
        <>
          <p className="uxl-summary" role="status">{total === 0 ? "No problems found." : `${total} of ${qs.length} questions could be better.`}</p>
          <ol className="uxl-qs">
            {qs.map((q, i) => {
              const f = checkQuestion(q);
              return (
                <li key={i}>
                  <p className="uxl-qs__q">{q}</p>
                  {f.length === 0 ? (
                    <p className="uxl-qs__ok"><span aria-hidden="true">✓ </span>Looks open and neutral</p>
                  ) : (
                    <ul>{f.map((x) => <li key={x.kind}><b>{x.kind}.</b> {x.why}</li>)}</ul>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Tool>
  );
}

/* ---------- NPS ---------- */

/** Net Promoter Score from counts or raw 0 to 10 scores, with its margin of error. */
export function NpsCalculator({ className }: Base) {
  const [mode, setMode] = useState<"counts" | "scores">("counts");
  const [p, setP] = useState("45"), [pa, setPa] = useState("30"), [d, setD] = useState("25");
  const [scores, setScores] = useState("");
  const c = mode === "scores"
    ? npsCounts(scores.split(/[\s,;]+/).filter(Boolean).map(Number))
    : { promoters: parseNumber(p), passives: parseNumber(pa), detractors: parseNumber(d) };
  const r = nps(c.promoters, c.passives, c.detractors);
  const pct = (x: number) => fmt((x / (r?.responses || 1)) * 100, 0);
  return (
    <Tool className={className}>
      <div className="uxl-seg uxl-start" role="radiogroup" aria-label="Enter">
        <button type="button" role="radio" aria-checked={mode === "counts"} className={mode === "counts" ? "is-on" : ""} onClick={() => setMode("counts")}>Counts</button>
        <button type="button" role="radio" aria-checked={mode === "scores"} className={mode === "scores" ? "is-on" : ""} onClick={() => setMode("scores")}>Raw scores</button>
      </div>
      {mode === "counts" ? (
        <div className="uxl-cols uxl-cols--3">
          <Field label="Promoters (9 to 10)"><input className="uxl-input" inputMode="numeric" value={p} onChange={(e) => setP(e.target.value)} /></Field>
          <Field label="Passives (7 to 8)"><input className="uxl-input" inputMode="numeric" value={pa} onChange={(e) => setPa(e.target.value)} /></Field>
          <Field label="Detractors (0 to 6)"><input className="uxl-input" inputMode="numeric" value={d} onChange={(e) => setD(e.target.value)} /></Field>
        </div>
      ) : (
        <Field label="Scores from 0 to 10" hint="Paste them separated by commas, spaces or new lines.">
          <textarea className="uxl-input uxl-area" rows={4} value={scores} onChange={(e) => setScores(e.target.value)} />
        </Field>
      )}
      {r && (
        <Result big={fmt(r.nps, 0)} label="Net Promoter Score" tone={r.nps >= 30 ? "pass" : r.nps >= 0 ? "struggle" : "fail"}>
          <span>Margin of error ±{fmt(r.marginOfError, 0)} points (95%), so the true score is likely between {fmt(r.nps - r.marginOfError, 0)} and {fmt(r.nps + r.marginOfError, 0)}.</span>
          <span>{r.responses} responses · {pct(r.promoters)}% promoters · {pct(r.passives)}% passives · {pct(r.detractors)}% detractors</span>
        </Result>
      )}
    </Tool>
  );
}

/* ---------- A/B test ---------- */

/** Is the difference between two conversion rates real? A two-proportion z-test at 95%. */
export function AbTestCalculator({ className }: Base) {
  const [na, setNa] = useState("1000"), [ca, setCa] = useState("100"), [nb, setNb] = useState("1000"), [cb, setCb] = useState("125");
  const r = abTest(parseNumber(na), parseNumber(ca), parseNumber(nb), parseNumber(cb));
  return (
    <Tool className={className}>
      <div className="uxl-cols">
        <fieldset className="uxl-set"><legend>Version A</legend>
          <Field label="Visitors"><input className="uxl-input" inputMode="numeric" value={na} onChange={(e) => setNa(e.target.value)} /></Field>
          <Field label="Conversions"><input className="uxl-input" inputMode="numeric" value={ca} onChange={(e) => setCa(e.target.value)} /></Field>
        </fieldset>
        <fieldset className="uxl-set"><legend>Version B</legend>
          <Field label="Visitors"><input className="uxl-input" inputMode="numeric" value={nb} onChange={(e) => setNb(e.target.value)} /></Field>
          <Field label="Conversions"><input className="uxl-input" inputMode="numeric" value={cb} onChange={(e) => setCb(e.target.value)} /></Field>
        </fieldset>
      </div>
      {r ? (
        <Result big={r.significant ? "Significant" : "Not significant yet"} label="Result at 95% confidence" tone={r.significant ? "pass" : "struggle"}>
          <span>A converts at {fmt(r.rateA * 100, 2)}%, B at {fmt(r.rateB * 100, 2)}%. B is {fmt(Math.abs(r.lift), 1)}% {r.lift >= 0 ? "higher" : "lower"}.</span>
          <span>p = {r.p < 0.001 ? "< 0.001" : fmt(r.p, 3)}. {r.significant ? "A difference this big is unlikely to be chance." : "This difference could be chance. Keep the test running or collect more visitors."}</span>
        </Result>
      ) : <p className="uxl-hint">Conversions can't be more than visitors.</p>}
    </Tool>
  );
}

/* ---------- time on task ---------- */

export type TimeOnTaskCalculatorProps = Base & { defaultTimes?: string };

/** Average task time as a geometric mean with a 95% confidence interval, plus the median. */
export function TimeOnTaskCalculator({ className, defaultTimes = "42, 55, 61, 38, 120, 47, 52" }: TimeOnTaskCalculatorProps) {
  const [text, setText] = useState(defaultTimes);
  const r = timeOnTask(parseTimes(text));
  return (
    <Tool className={className}>
      <Field label="Task times" hint="Seconds, or minutes:seconds like 1:20. Only include people who completed the task.">
        <textarea className="uxl-input uxl-area" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      {r ? (
        <div className="uxl-stats">
          <Result big={minutesSeconds(r.geometricMean)} label="Average time (geometric mean)"><span>95% confidence interval: {minutesSeconds(r.low)} to {minutesSeconds(r.high)}</span></Result>
          <Result big={minutesSeconds(r.median)} label="Median"><span>{r.n} times · fastest {minutesSeconds(r.fastest)} · slowest {minutesSeconds(r.slowest)}</span></Result>
        </div>
      ) : <p className="uxl-hint">Enter at least two times.</p>}
      <p className="uxl-hint">Task times are usually skewed by a few slow attempts, so the geometric mean is a better average than the plain mean for small samples.</p>
    </Tool>
  );
}

/* ---------- RICE ---------- */

export type RiceIdea = { id: string; name: string; reach: string; impact: string; conf: string; effort: string };
export type RiceScorerProps = Base & {
  /** Ideas to start with when nothing is saved. */
  defaultIdeas?: RiceIdea[];
  /** Keep the list in localStorage under this key. Leave it out to keep nothing. */
  storageKey?: string;
};

const SAMPLE_IDEAS: RiceIdea[] = [
  { id: "a", name: "Show lift status on stop pages", reach: "800", impact: "2", conf: "80", effort: "2" },
  { id: "b", name: "Step-free switch on search", reach: "1200", impact: "3", conf: "100", effort: "3" },
  { id: "c", name: "Sound when an alert saves", reach: "500", impact: "1", conf: "50", effort: "0.5" },
];
const ideaScore = (r: RiceIdea) => riceScore(parseNumber(r.reach), parseNumber(r.impact), parseNumber(r.conf), parseNumber(r.effort));

function csvCell(v: string) {
  const safe = /^(?:\s*[=+\-@]|[\t\r])/.test(v) && !Number.isFinite(Number(v)) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ranks ideas by reach, impact, confidence and effort. Downloads as CSV. */
export function RiceScorer({ className, defaultIdeas = SAMPLE_IDEAS, storageKey }: RiceScorerProps) {
  const [rows, setRows] = useState<RiceIdea[]>(() => {
    if (storageKey) {
      try { const s = JSON.parse(localStorage.getItem(storageKey) ?? "null"); if (Array.isArray(s) && s.length) return s; } catch { /* nothing saved */ }
    }
    return defaultIdeas;
  });
  const save = (next: RiceIdea[]) => {
    setRows(next);
    if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  };
  const edit = (id: string, patch: Partial<RiceIdea>) => save(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const ranked = [...rows].sort((a, b) => (ideaScore(b) || 0) - (ideaScore(a) || 0));
  const csv = () => download("rice-scores.csv", ["Idea,Reach,Impact,Confidence %,Effort,Score", ...ranked.map((r) => {
    const s = ideaScore(r);
    return [r.name, r.reach, r.impact, r.conf, r.effort, Number.isFinite(s) ? String(Math.round(s * 10) / 10) : ""].map(csvCell).join(",");
  })].join("\n"), "text/csv;charset=utf-8");
  return (
    <Tool className={className}>
      <p className="uxl-hint">Reach: people per quarter. Impact: 3 massive, 2 high, 1 medium, 0.5 low, 0.25 minimal. Confidence: how sure you are, in percent. Effort: person-months.{storageKey ? " Saved in this browser." : ""}</p>
      <div className="uxl-rice" role="group" aria-label="RICE scores">
        <div className="uxl-rice__row uxl-rice__head" aria-hidden="true">
          {["Idea", "Reach", "Impact", "Confidence %", "Effort", "Score", ""].map((h, i) => <span key={i}>{h}</span>)}
        </div>
        {ranked.map((r) => (
          <div key={r.id} className="uxl-rice__row">
            <input className="uxl-input" aria-label="Idea" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} />
            <input className="uxl-input" aria-label={`Reach for ${r.name}`} inputMode="numeric" value={r.reach} onChange={(e) => edit(r.id, { reach: e.target.value })} />
            <select className="uxl-input" aria-label={`Impact for ${r.name}`} value={r.impact} onChange={(e) => edit(r.id, { impact: e.target.value })}>
              {["3", "2", "1", "0.5", "0.25"].map((v) => <option key={v}>{v}</option>)}
            </select>
            <select className="uxl-input" aria-label={`Confidence for ${r.name}`} value={r.conf} onChange={(e) => edit(r.id, { conf: e.target.value })}>
              {["100", "80", "50", "20"].map((v) => <option key={v}>{v}</option>)}
            </select>
            <input className="uxl-input" aria-label={`Effort for ${r.name}`} inputMode="decimal" value={r.effort} onChange={(e) => edit(r.id, { effort: e.target.value })} />
            <b className="uxl-rice__score" aria-label={`Score ${fmt(ideaScore(r), 0)}`}>{fmt(ideaScore(r), 0)}</b>
            <button type="button" className="uxl-iconbtn" aria-label={`Delete ${r.name || "idea"}`} title="Delete" onClick={() => save(rows.filter((x) => x.id !== r.id))}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
            </button>
          </div>
        ))}
      </div>
      <div className="uxl-acts">
        <button type="button" className="uxl-btn uxl-btn--tonal" onClick={() => save([...rows, { id: Math.random().toString(36).slice(2, 8), name: "", reach: "", impact: "1", conf: "80", effort: "1" }])}>+ Add idea</button>
        <button type="button" className="uxl-btn uxl-btn--text" onClick={csv}>Download CSV</button>
      </div>
    </Tool>
  );
}

/* ---------- SUS ---------- */

export type SusQuestionnaireProps = Base & {
  /** Earlier answers, ten numbers from 1 to 5 (0 for unanswered). */
  initial?: number[];
  /** Called with the ten answers and the 0 to 100 score once every statement is answered. */
  onSubmit: (answers: number[], score: number) => void;
  /** Shows a "Skip for now" link when given. */
  onSkip?: () => void;
  submitLabel?: string;
};

/** The ten-statement System Usability Scale, scored 0 to 100 with a letter grade. */
export function SusQuestionnaire({ className, initial, onSubmit, onSkip, submitLabel = "Save answers" }: SusQuestionnaireProps) {
  const [a, setA] = useState<number[]>(() => (initial?.length === 10 ? initial.slice() : Array(10).fill(0)));
  const answered = a.filter(Boolean).length;
  const score = susScore(a);
  const name = useId();
  return (
    <form className={cx("uxl", "uxl-sus", className)} onSubmit={(e) => { e.preventDefault(); if (score !== null) onSubmit(a, score); }}>
      <ol className="uxl-sus__list">
        {SUS_ITEMS.map((q, i) => (
          <li key={i}>
            <fieldset>
              <legend>{q}</legend>
              <div className="uxl-likert">
                <span className="uxl-likert__end">Disagree</span>
                {[1, 2, 3, 4, 5].map((v) => (
                  <label key={v} className={cx("uxl-likert__opt", a[i] === v && "is-on")}>
                    <input type="radio" name={name + i} value={v} checked={a[i] === v} onChange={() => setA((x) => x.map((y, j) => (j === i ? v : y)))} />
                    {v}
                  </label>
                ))}
                <span className="uxl-likert__end">Agree</span>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="uxl-acts">
        <button type="submit" className="uxl-btn uxl-btn--primary" disabled={score === null}>{submitLabel}</button>
        {onSkip && <button type="button" className="uxl-btn uxl-btn--text" onClick={onSkip}>Skip for now</button>}
        <span className="uxl-sus__status" role="status">{score !== null ? `Score ${score} · grade ${susGrade(score)}` : `${answered} of 10 answered`}</span>
      </div>
    </form>
  );
}
