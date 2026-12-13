import { useMemo, useState } from "react";
import { download } from "../exporters";

/* The small tools in Browse. Each one works on the page and keeps nothing,
   except the RICE list, which stays in this browser so it survives a reload. */

/* ---------- shared math ---------- */

function erf(x: number) {
  // Abramowitz and Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const T95 = [12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05, 2.04];
const t95 = (df: number) => (df < 1 ? NaN : df <= 30 ? T95[df - 1] : 1.96 + 2.4 / df);
const num = (s: string) => { const n = Number(s.replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: 0 }) : "–");

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="field bx-field">
      <span className="field__label">{label}</span>
      {children}
      {hint && <span className="bx-hint">{hint}</span>}
    </label>
  );
}

function Result({ big, label, children, tone }: { big: string; label: string; children?: React.ReactNode; tone?: "pass" | "struggle" | "fail" }) {
  return (
    <div className={"bx-result" + (tone ? " bx-result--" + tone : "")} role="status" aria-live="polite">
      <span className="bx-result__label">{label}</span>
      <b className="bx-result__big">{big}</b>
      {children && <div className="bx-result__more">{children}</div>}
    </div>
  );
}

/* ---------- color ---------- */

function parseHex(s: string): [number, number, number] | null {
  let h = s.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
const toLin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLin = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const lum = (rgb: number[]) => { const [r, g, b] = rgb.map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const toHex = (rgb: number[]) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
export function contrastRatio(a: string, b: string): number | null {
  const x = parseHex(a), y = parseHex(b);
  if (!x || !y) return null;
  const [l1, l2] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const ok = !!parseHex(value);
  return (
    <Field label={label} hint={ok ? undefined : "Use a hex color like #2459E0"}>
      <span className="bx-color">
        <input type="color" value={ok ? toHex(parseHex(value)!) : "#000000"} onChange={(e) => onChange(e.target.value)} aria-label={`${label}, color picker`} />
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} aria-invalid={!ok} />
      </span>
    </Field>
  );
}

function Contrast() {
  const [fg, setFg] = useState("#1D2430");
  const [bg, setBg] = useState("#FFFFFF");
  const r = contrastRatio(fg, bg);
  const rows: [string, number][] = [["Body text, AA", 4.5], ["Large text and icons, AA", 3], ["Body text, AAA", 7], ["Large text, AAA", 4.5]];
  return (
    <div className="bx-tool">
      <div className="bx-cols">
        <ColorInput label="Text color" value={fg} onChange={setFg} />
        <ColorInput label="Background color" value={bg} onChange={setBg} />
      </div>
      <button type="button" className="btn btn--text bx-swap" onClick={() => { setFg(bg); setBg(fg); }}>Swap colors</button>
      {r !== null && (
        <div className="bx-cols">
          <Result big={`${fmt(r, 2)} : 1`} label="Contrast ratio" tone={r >= 4.5 ? "pass" : r >= 3 ? "struggle" : "fail"}>
            <ul className="bx-checks">
              {rows.map(([name, need]) => (
                <li key={name} className={r >= need ? "is-ok" : "is-no"}><span aria-hidden="true">{r >= need ? "✓" : "×"}</span>{name} needs {need}:1 · {r >= need ? "Passes" : "Fails"}</li>
              ))}
            </ul>
          </Result>
          <div className="bx-swatch" style={{ color: fg, background: bg }}>
            <p style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Large text sample</p>
            <p style={{ fontSize: 16, margin: 0 }}>Body text sample. The quick brown fox jumps over the lazy dog.</p>
          </div>
        </div>
      )}
    </div>
  );
}

const CVD: Record<string, { name: string; m: number[][] | null }> = {
  protan: { name: "Protanopia (no red cones)", m: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]] },
  deutan: { name: "Deuteranopia (no green cones)", m: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]] },
  tritan: { name: "Tritanopia (no blue cones)", m: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]] },
  achro: { name: "Achromatopsia (no color)", m: null },
};
function simulate(hex: string, kind: string): string {
  const rgb = parseHex(hex); if (!rgb) return hex;
  const lin = rgb.map(toLin);
  const m = CVD[kind].m;
  if (!m) { const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]; return toHex([y, y, y].map(fromLin)); }
  return toHex(m.map((row) => fromLin(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])));
}

function ColorBlind() {
  const [text, setText] = useState("#2459E0, #34C759, #FF9500, #FF3B30, #AF52DE");
  const colors = text.split(/[\s,;]+/).filter((c) => parseHex(c)).slice(0, 12);
  return (
    <div className="bx-tool">
      <Field label="Colors" hint="Paste hex colors separated by commas or spaces. Up to 12.">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <div className="bx-cb">
        {[["normal", "Typical color vision"], ...Object.entries(CVD).map(([k, v]) => [k, v.name])].map(([k, name]) => (
          <div key={k} className="bx-cb__row">
            <span className="bx-cb__name">{name}</span>
            <span className="bx-cb__sw">
              {colors.map((c, i) => {
                const s = k === "normal" ? c : simulate(c, k);
                return <span key={i} style={{ background: s }} title={`${c} → ${s}`} />;
              })}
            </span>
          </div>
        ))}
      </div>
      <p className="bx-hint">About 1 in 12 men and 1 in 200 women have some form of color blindness. If two colors look alike in a row, add a label, pattern or icon so color isn't the only cue.</p>
    </div>
  );
}

/* ---------- words ---------- */

function syllables(word: string) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const s = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, s ? s.length : 1);
}

function Readability() {
  const [text, setText] = useState("");
  const r = useMemo(() => {
    const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));
    const words = text.match(/[A-Za-z’']+/g) ?? [];
    if (!words.length || !sentences.length) return null;
    const syl = words.reduce((n, w) => n + syllables(w), 0);
    const wps = words.length / sentences.length, spw = syl / words.length;
    const ease = 206.835 - 1.015 * wps - 84.6 * spw;
    const grade = 0.39 * wps + 11.8 * spw - 15.59;
    const long = sentences.filter((s) => (s.match(/[A-Za-z’']+/g) ?? []).length > 25);
    const hard = [...new Set(words.filter((w) => syllables(w) >= 4).map((w) => w.toLowerCase()))].slice(0, 20);
    return { words: words.length, sentences: sentences.length, wps, ease, grade, long, hard, minutes: words.length / 230 };
  }, [text]);
  const band = (e: number) => (e >= 70 ? ["Easy to read", "pass"] : e >= 60 ? ["Plain English", "pass"] : e >= 50 ? ["Fairly hard", "struggle"] : ["Hard to read", "fail"]) as [string, "pass" | "struggle" | "fail"];
  return (
    <div className="bx-tool">
      <Field label="Your text" hint="Paste a page, an email or interface copy. Nothing leaves this browser.">
        <textarea className="input bx-area" value={text} onChange={(e) => setText(e.target.value)} rows={8} />
      </Field>
      {r && (
        <>
          <div className="bx-stats">
            <Result big={fmt(r.ease, 0)} label="Reading ease (0 to 100)" tone={band(r.ease)[1]}><span>{band(r.ease)[0]}. Aim for 60 or higher.</span></Result>
            <Result big={fmt(Math.max(0, r.grade), 1)} label="School grade level"><span>Aim for grade 8 or lower for most audiences.</span></Result>
            <Result big={fmt(r.wps, 1)} label="Words per sentence"><span>{r.words} words · {r.sentences} sentences · about {Math.max(1, Math.round(r.minutes))} min to read</span></Result>
          </div>
          {r.long.length > 0 && (
            <div className="bx-list">
              <h3>Long sentences ({r.long.length})</h3>
              <p className="bx-hint">Over 25 words. Try splitting each one in two.</p>
              <ul>{r.long.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
          {r.hard.length > 0 && (
            <div className="bx-list">
              <h3>Long words</h3>
              <p className="bx-hint">Four syllables or more. See if a shorter word works.</p>
              <p className="bx-tags">{r.hard.map((w) => <span key={w} className="uk-tag uk-tag--line">{w}</span>)}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type Flag = { kind: string; why: string };
export function checkQuestion(q: string): Flag[] {
  const t = q.trim(), l = " " + t.toLowerCase() + " ";
  const out: Flag[] = [];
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

function QuestionCheck() {
  const [text, setText] = useState("Do you like the new checkout?\nTell me about the last time you booked a trip.\nWould you pay for this feature and how much?\nHow easy was the onboarding?");
  const qs = text.split("\n").map((s) => s.trim()).filter(Boolean);
  const total = qs.filter((q) => checkQuestion(q).length).length;
  return (
    <div className="bx-tool">
      <Field label="Your questions" hint="One question per line.">
        <textarea className="input bx-area" value={text} onChange={(e) => setText(e.target.value)} rows={6} />
      </Field>
      {qs.length > 0 && (
        <>
          <p className="bx-summary" role="status">{total === 0 ? "No problems found." : `${total} of ${qs.length} questions could be better.`}</p>
          <ol className="bx-qs">
            {qs.map((q, i) => {
              const f = checkQuestion(q);
              return (
                <li key={i} className={f.length ? "has-flags" : "is-ok"}>
                  <p className="bx-qs__q">{q}</p>
                  {f.length === 0 ? (
                    <p className="bx-qs__ok"><span aria-hidden="true">✓ </span>Looks open and neutral</p>
                  ) : (
                    <ul>{f.map((x) => <li key={x.kind}><b>{x.kind}.</b> {x.why}</li>)}</ul>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

/* ---------- numbers ---------- */

function Nps() {
  const [mode, setMode] = useState<"counts" | "scores">("counts");
  const [p, setP] = useState("45"), [pa, setPa] = useState("30"), [d, setD] = useState("25");
  const [scores, setScores] = useState("");
  let P = num(p), Pa = num(pa), D = num(d);
  if (mode === "scores") {
    const s = scores.split(/[\s,;]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 10);
    P = s.filter((n) => n >= 9).length; Pa = s.filter((n) => n >= 7 && n <= 8).length; D = s.filter((n) => n <= 6).length;
  }
  const n = P + Pa + D;
  const ok = n > 0 && [P, Pa, D].every((x) => Number.isFinite(x) && x >= 0);
  const pp = P / n, pd = D / n, nps = (pp - pd) * 100;
  const moe = 1.96 * Math.sqrt((pp + pd - (pp - pd) ** 2) / n) * 100;
  return (
    <div className="bx-tool">
      <div className="uk-seg bx-seg" role="radiogroup" aria-label="Enter">
        <button type="button" role="radio" aria-checked={mode === "counts"} className={mode === "counts" ? "is-on" : ""} onClick={() => setMode("counts")}>Counts</button>
        <button type="button" role="radio" aria-checked={mode === "scores"} className={mode === "scores" ? "is-on" : ""} onClick={() => setMode("scores")}>Raw scores</button>
      </div>
      {mode === "counts" ? (
        <div className="bx-cols bx-cols--3">
          <Field label="Promoters (9 to 10)"><input className="input" inputMode="numeric" value={p} onChange={(e) => setP(e.target.value)} /></Field>
          <Field label="Passives (7 to 8)"><input className="input" inputMode="numeric" value={pa} onChange={(e) => setPa(e.target.value)} /></Field>
          <Field label="Detractors (0 to 6)"><input className="input" inputMode="numeric" value={d} onChange={(e) => setD(e.target.value)} /></Field>
        </div>
      ) : (
        <Field label="Scores from 0 to 10" hint="Paste them separated by commas, spaces or new lines.">
          <textarea className="input bx-area" rows={4} value={scores} onChange={(e) => setScores(e.target.value)} />
        </Field>
      )}
      {ok && (
        <Result big={fmt(nps, 0)} label="Net Promoter Score" tone={nps >= 30 ? "pass" : nps >= 0 ? "struggle" : "fail"}>
          <span>Margin of error ±{fmt(moe, 0)} points (95%), so the true score is likely between {fmt(nps - moe, 0)} and {fmt(nps + moe, 0)}.</span>
          <span>{n} responses · {fmt(pp * 100, 0)}% promoters · {fmt((Pa / n) * 100, 0)}% passives · {fmt(pd * 100, 0)}% detractors</span>
        </Result>
      )}
    </div>
  );
}

function AbTest() {
  const [na, setNa] = useState("1000"), [ca, setCa] = useState("100"), [nb, setNb] = useState("1000"), [cb, setCb] = useState("125");
  const A = num(na), a = num(ca), B = num(nb), b = num(cb);
  const ok = A > 0 && B > 0 && a >= 0 && b >= 0 && a <= A && b <= B;
  const pa = a / A, pb = b / B, pool = (a + b) / (A + B);
  const se = Math.sqrt(pool * (1 - pool) * (1 / A + 1 / B));
  const z = se ? (pb - pa) / se : 0;
  const pval = 2 * (1 - normCdf(Math.abs(z)));
  const lift = pa ? ((pb - pa) / pa) * 100 : NaN;
  const sig = pval < 0.05;
  return (
    <div className="bx-tool">
      <div className="bx-cols">
        <fieldset className="bx-set"><legend>Version A</legend>
          <Field label="Visitors"><input className="input" inputMode="numeric" value={na} onChange={(e) => setNa(e.target.value)} /></Field>
          <Field label="Conversions"><input className="input" inputMode="numeric" value={ca} onChange={(e) => setCa(e.target.value)} /></Field>
        </fieldset>
        <fieldset className="bx-set"><legend>Version B</legend>
          <Field label="Visitors"><input className="input" inputMode="numeric" value={nb} onChange={(e) => setNb(e.target.value)} /></Field>
          <Field label="Conversions"><input className="input" inputMode="numeric" value={cb} onChange={(e) => setCb(e.target.value)} /></Field>
        </fieldset>
      </div>
      {ok ? (
        <Result big={sig ? "Significant" : "Not significant yet"} label="Result at 95% confidence" tone={sig ? "pass" : "struggle"}>
          <span>A converts at {fmt(pa * 100, 2)}%, B at {fmt(pb * 100, 2)}%. B is {fmt(Math.abs(lift), 1)}% {lift >= 0 ? "higher" : "lower"}.</span>
          <span>p = {pval < 0.001 ? "< 0.001" : fmt(pval, 3)}. {sig ? "A difference this big is unlikely to be chance." : "This difference could be chance. Keep the test running or collect more visitors."}</span>
        </Result>
      ) : <p className="bx-hint">Conversions can't be more than visitors.</p>}
    </div>
  );
}

function TimeOnTask() {
  const [text, setText] = useState("42, 55, 61, 38, 120, 47, 52");
  const times = text.split(/[\s,;]+/).map((s) => {
    const m = /^(\d+):(\d{1,2})$/.exec(s);
    return m ? Number(m[1]) * 60 + Number(m[2]) : Number(s);
  }).filter((n) => Number.isFinite(n) && n > 0);
  const n = times.length;
  const logs = times.map(Math.log);
  const mean = logs.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(logs.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1));
  const t = t95(n - 1);
  const geo = Math.exp(mean), lo = Math.exp(mean - t * sd / Math.sqrt(n)), hi = Math.exp(mean + t * sd / Math.sqrt(n));
  const sorted = [...times].sort((x, y) => x - y);
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  return (
    <div className="bx-tool">
      <Field label="Task times" hint="Seconds, or minutes:seconds like 1:20. Only include people who completed the task.">
        <textarea className="input bx-area" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      {n >= 2 ? (
        <div className="bx-stats">
          <Result big={mmss(geo)} label="Average time (geometric mean)"><span>95% confidence interval: {mmss(lo)} to {mmss(hi)}</span></Result>
          <Result big={mmss(median)} label="Median"><span>{n} times · fastest {mmss(sorted[0])} · slowest {mmss(sorted[n - 1])}</span></Result>
        </div>
      ) : <p className="bx-hint">Enter at least two times.</p>}
      <p className="bx-hint">Task times are usually skewed by a few slow attempts, so the geometric mean is a better average than the plain mean for small samples.</p>
    </div>
  );
}

type RiceRow = { id: string; name: string; reach: string; impact: string; conf: string; effort: string };
const RICE_KEY = "uxlabs.rice.v1";
const riceScore = (r: RiceRow) => { const e = num(r.effort); return e > 0 ? (num(r.reach) * num(r.impact) * (num(r.conf) / 100)) / e : NaN; };

function Rice() {
  const [rows, setRows] = useState<RiceRow[]>(() => {
    try { const s = JSON.parse(localStorage.getItem(RICE_KEY) ?? "null"); if (Array.isArray(s) && s.length) return s; } catch { /* first visit */ }
    return [
      { id: "a", name: "Show lift status on stop pages", reach: "800", impact: "2", conf: "80", effort: "2" },
      { id: "b", name: "Step-free switch on search", reach: "1200", impact: "3", conf: "100", effort: "3" },
      { id: "c", name: "Sound when an alert saves", reach: "500", impact: "1", conf: "50", effort: "0.5" },
    ];
  });
  const save = (next: RiceRow[]) => { setRows(next); try { localStorage.setItem(RICE_KEY, JSON.stringify(next)); } catch { /* storage full */ } };
  const edit = (id: string, patch: Partial<RiceRow>) => save(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const ranked = [...rows].sort((a, b) => (riceScore(b) || 0) - (riceScore(a) || 0));
  const csv = () => download("rice-scores.csv", ["Idea,Reach,Impact,Confidence %,Effort,Score", ...ranked.map((r) => [`"${r.name.replace(/"/g, '""')}"`, r.reach, r.impact, r.conf, r.effort, fmt(riceScore(r), 1)].join(","))].join("\n"), "text/csv");
  return (
    <div className="bx-tool">
      <p className="bx-hint">Reach: people per quarter. Impact: 3 massive, 2 high, 1 medium, 0.5 low, 0.25 minimal. Confidence: how sure you are, in percent. Effort: person-months. Saved in this browser.</p>
      <div className="bx-rice" role="group" aria-label="RICE scores">
        <div className="bx-rice__row bx-rice__head" aria-hidden="true">
          {["Idea", "Reach", "Impact", "Confidence %", "Effort", "Score", ""].map((h, i) => <span key={i}>{h}</span>)}
        </div>
        {ranked.map((r) => (
          <div key={r.id} className="bx-rice__row">
            <input className="input" aria-label="Idea" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} />
            <input className="input" aria-label={`Reach for ${r.name}`} inputMode="numeric" value={r.reach} onChange={(e) => edit(r.id, { reach: e.target.value })} />
            <select className="input" aria-label={`Impact for ${r.name}`} value={r.impact} onChange={(e) => edit(r.id, { impact: e.target.value })}>
              {["3", "2", "1", "0.5", "0.25"].map((v) => <option key={v}>{v}</option>)}
            </select>
            <select className="input" aria-label={`Confidence for ${r.name}`} value={r.conf} onChange={(e) => edit(r.id, { conf: e.target.value })}>
              {["100", "80", "50", "20"].map((v) => <option key={v}>{v}</option>)}
            </select>
            <input className="input" aria-label={`Effort for ${r.name}`} inputMode="decimal" value={r.effort} onChange={(e) => edit(r.id, { effort: e.target.value })} />
            <b className="bx-rice__score" aria-label={`Score ${fmt(riceScore(r), 0)}`}>{fmt(riceScore(r), 0)}</b>
            <button type="button" className="iconbtn" aria-label={`Delete ${r.name || "idea"}`} title="Delete" onClick={() => save(rows.filter((x) => x.id !== r.id))}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
            </button>
          </div>
        ))}
      </div>
      <div className="bx-acts">
        <button type="button" className="btn btn--tonal" onClick={() => save([...rows, { id: Math.random().toString(36).slice(2, 8), name: "", reach: "", impact: "1", conf: "80", effort: "1" }])}>+ Add idea</button>
        <button type="button" className="btn btn--text" onClick={csv}>Download CSV</button>
      </div>
    </div>
  );
}

/* ---------- method picker ---------- */

const NEEDS: { id: string; label: string; picks: [string, string][] }[] = [
  { id: "needs", label: "Understand people and their needs", picks: [["interview-guide", "Talk to 5 to 8 people about the last time they did the thing."], ["diary-kit", "When behavior happens over days or weeks."], ["empathy-map", "To make sense of what you heard."]] },
  { id: "usable", label: "See if people can use a design", picks: [["m-think", "Watch 5 people try real tasks. Finds most big problems."], ["test-script", "The words to say in each session."], ["post-task", "Add a number to how hard each task felt."]] },
  { id: "notes", label: "Make sense of notes I already have", picks: [["m-affinity", "Group notes into themes, then name each theme."], ["m-journey", "When the notes follow steps in a process."], ["m-personas", "When the notes describe different kinds of people."]] },
  { id: "quick", label: "Check a design quickly, without users", picks: [["m-heuristic", "Review it against ten usability rules."], ["a11y-checklist", "Catch the most common accessibility problems."], ["contrast", "Check text colors."]] },
  { id: "measure", label: "Measure and compare with numbers", picks: [["m-calc", "SUS scores, success rates and how many people you need."], ["ab-test", "Compare two live versions."], ["nps", "Track loyalty over time."]] },
  { id: "compete", label: "See what other products do", picks: [["m-comp", "Compare features side by side."], ["m-heuristic", "Review a competitor the same way you'd review your own."]] },
  { id: "decide", label: "Decide what to build next", picks: [["rice", "Score ideas so the team can agree."], ["critique", "Get useful feedback on a design."], ["findings", "Share what you learned so others can act."]] },
];

function MethodPicker({ onOpen, names }: { onOpen: (id: string) => void; names: (id: string) => string }) {
  const [need, setNeed] = useState<string | null>(null);
  const pick = NEEDS.find((n) => n.id === need);
  return (
    <div className="bx-tool">
      <fieldset className="bx-set bx-set--plain">
        <legend>What do you need to do?</legend>
        <div className="bx-choices">
          {NEEDS.map((n) => (
            <label key={n.id} className={"bx-choice" + (need === n.id ? " is-on" : "")}>
              <input type="radio" name="need" checked={need === n.id} onChange={() => setNeed(n.id)} />
              {n.label}
            </label>
          ))}
        </div>
      </fieldset>
      {pick && (
        <div className="bx-picks" role="status">
          <h3>Start with</h3>
          <ol>
            {pick.picks.map(([id, why]) => (
              <li key={id}>
                <button type="button" className="bx-pick" onClick={() => onOpen(id)}>
                  <b>{names(id)}</b><span>{why}</span><span className="bx-pick__go" aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export function ToolView({ id, onOpen, names }: { id: string; onOpen: (id: string) => void; names: (id: string) => string }) {
  switch (id) {
    case "contrast": return <Contrast />;
    case "color-blind": return <ColorBlind />;
    case "readability": return <Readability />;
    case "question-check": return <QuestionCheck />;
    case "nps": return <Nps />;
    case "ab-test": return <AbTest />;
    case "time-on-task": return <TimeOnTask />;
    case "rice": return <Rice />;
    case "method-picker": return <MethodPicker onOpen={onOpen} names={names} />;
    default: return null;
  }
}
