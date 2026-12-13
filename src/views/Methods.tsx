import { useState } from "react";
import {
  HEURISTICS, SEVERITY, adjustedWald, mean, problemsFound, sevLabel, susGrade, uidw,
  type AffinityNote, type CompFeature, type Has, type Severity, type Work,
} from "../works";
import { plural, type Say } from "../shared";
import { download } from "../exporters";
import { TrashButton } from "../ui";

/* The five methods beyond think-aloud tests. Each one edits a single Work and saves as you go.
   Severity and outcomes are words (Critical, Major…; ✓ ≈ ×), never color. */

type Props<M extends Work["method"]> = { work: Extract<Work, { method: M }>; onChange: (w: Work) => void; say: Say };
export type Importable = { title: string; notes: { text: string; who: string }[] } | null;

export function WorkPage({ work, onChange, say, importable }: { work: Work; onChange: (w: Work) => void; say: Say; importable: Importable }) {
  switch (work.method) {
    case "affinity": return <Affinity work={work} onChange={onChange} say={say} importable={importable} />;
    case "heuristic": return <Heuristic work={work} onChange={onChange} say={say} />;
    case "journey": return <Journey work={work} onChange={onChange} say={say} />;
    case "calc": return <Calc work={work} onChange={onChange} say={say} />;
    case "comp": return <Comp work={work} onChange={onChange} say={say} />;
  }
}

function SevTag({ s }: { s?: Severity }) {
  if (!s) return null;
  const cls = s === 4 ? "uk-tag uk-tag--crit" : s === 3 ? "uk-tag uk-tag--major" : s === 2 ? "uk-tag uk-tag--minor" : "uk-tag uk-tag--line";
  return <span className={cls}>{sevLabel(s)}</span>;
}

function SevPicker({ value, onPick, label }: { value?: Severity; onPick: (s: Severity) => void; label: string }) {
  return (
    <div className="uk-seg" role="radiogroup" aria-label={label}>
      {[...SEVERITY].reverse().map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={value === s.id} className={value === s.id ? "is-on" : ""} onClick={() => onPick(s.id)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

function TitleField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <>
      <h1 className="uk-vh">{value || "Untitled"}</h1>
      <textarea className="uk-title-input" rows={1} value={value} onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} aria-label="Name" />
    </>
  );
}

/* ---------------- Affinity map ---------------- */

function Affinity({ work, onChange, say, importable }: Props<"affinity"> & { importable: Importable }) {
  const [text, setText] = useState("");
  const [who, setWho] = useState("");
  const set = (patch: Partial<typeof work>) => onChange({ ...work, ...patch, savedAt: Date.now() });
  const loose = work.notes.filter((n) => !n.groupId || !work.groups.some((g) => g.id === n.groupId));
  const add = () => {
    if (!text.trim()) return;
    set({ notes: [...work.notes, { id: uidw(), text: text.trim(), who: who.trim() || undefined }] });
    setText("");
  };
  const move = (id: string, groupId: string) => set({ notes: work.notes.map((n) => (n.id === id ? { ...n, groupId: groupId || undefined } : n)) });
  const importNotes = () => {
    if (!importable) return;
    const have = new Set(work.notes.map((n) => n.text));
    const fresh: AffinityNote[] = importable.notes.filter((n) => !have.has(n.text)).map((n) => ({ id: uidw(), text: n.text, who: n.who }));
    set({ notes: [...work.notes, ...fresh] });
    say(fresh.length ? `Added ${plural(fresh.length, "note")} from “${importable.title}”.` : "Those notes are already here.");
  };
  const md = () => {
    const lines = [`# ${work.title}`, ""];
    for (const g of work.groups) {
      const ns = work.notes.filter((n) => n.groupId === g.id);
      lines.push(`## ${g.title}${g.severity ? ` (${sevLabel(g.severity)})` : ""}`, ...ns.map((n) => `- ${n.text}${n.who ? ` (${n.who})` : ""}`), "");
    }
    if (loose.length) lines.push("## Not grouped yet", ...loose.map((n) => `- ${n.text}`));
    download(`${work.title}.md`, lines.join("\n"), "text/markdown");
  };

  const noteCard = (n: AffinityNote) => (
    <li key={n.id} className="uk-note">
      <span>{n.text}</span>
      {n.who && <span className="uk-small">{n.who}</span>}
      <select value={n.groupId ?? ""} onChange={(e) => move(n.id, e.target.value)} aria-label="Move to group">
        <option value="">Not grouped</option>
        {work.groups.map((g) => <option key={g.id} value={g.id}>{g.title || "Untitled group"}</option>)}
      </select>
    </li>
  );

  return (
    <div className="uk-method-page">
      <div className="uk-mhead">
        <TitleField value={work.title} onChange={(v) => set({ title: v })} />
        <p className="uk-sub">{plural(work.notes.length, "note")} · {plural(work.groups.length, "group")} · {loose.length} not grouped</p>
        <div className="uk-row uk-wrap">
          {importable && <button type="button" className="btn btn--text" onClick={importNotes}>Add notes from “{importable.title}”</button>}
          <button type="button" className="btn btn--text" onClick={md}>Download Markdown</button>
        </div>
      </div>
      <div className="uk-aff">
        <section className="uk-card uk-aff__inbox">
          <h2 className="uk-h3">Notes to sort</h2>
          <form className="uk-stack" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <label className="uk-field"><span>Note</span><textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you hear or see?" /></label>
            <label className="uk-field"><span>Who said it (optional)</span><input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Participant 1" /></label>
            <button type="submit" className="btn btn--tonal" disabled={!text.trim()}>Add note</button>
          </form>
          <ul className="uk-notes">{loose.map(noteCard)}</ul>
          {!loose.length && <p className="uk-small">Every note is in a group.</p>}
        </section>
        <div className="uk-aff__groups">
          {work.groups.map((g) => {
            const ns = work.notes.filter((n) => n.groupId === g.id);
            const ppl = new Set(ns.map((n) => n.who).filter(Boolean)).size;
            return (
              <section key={g.id} className="uk-card uk-group">
                <div className="uk-row">
                  <input className="uk-group__title" value={g.title} onChange={(e) => set({ groups: work.groups.map((x) => (x.id === g.id ? { ...x, title: e.target.value } : x)) })} aria-label="Group name" />
                  <TrashButton label={`Delete group “${g.title || "Untitled group"}” (its notes go back to sorting)`} onClick={() => set({ groups: work.groups.filter((x) => x.id !== g.id), notes: work.notes.map((n) => (n.groupId === g.id ? { ...n, groupId: undefined } : n)) })} />
                </div>
                <div className="uk-row uk-wrap">
                  <SevTag s={g.severity} />
                  <span className="uk-tag">{plural(ns.length, "note")}</span>
                  {ppl > 0 && <span className="uk-tag uk-tag--line">{plural(ppl, "person", "people")}</span>}
                </div>
                <SevPicker label="Severity" value={g.severity} onPick={(s) => set({ groups: work.groups.map((x) => (x.id === g.id ? { ...x, severity: s } : x)) })} />
                <ul className="uk-notes">{ns.map(noteCard)}</ul>

              </section>
            );
          })}
          <button type="button" className="uk-card uk-addcol" onClick={() => set({ groups: [...work.groups, { id: uidw(), title: "Untitled group" }] })}>+ Add a group</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Heuristic review ---------------- */

function Heuristic({ work, onChange }: Props<"heuristic">) {
  const [problem, setProblem] = useState("");
  const [where, setWhere] = useState("");
  const [sev, setSev] = useState<Severity>(3);
  const set = (patch: Partial<typeof work>) => onChange({ ...work, ...patch, savedAt: Date.now() });
  const cur = work.current;
  const h = HEURISTICS[cur];
  const here = work.issues.filter((i) => i.heuristic === cur);
  const add = () => {
    if (!problem.trim()) return;
    set({ issues: [...work.issues, { id: uidw(), heuristic: cur, problem: problem.trim(), where: where.trim(), severity: sev }] });
    setProblem(""); setWhere("");
  };
  const checkAndNext = () => {
    const reviewed = work.reviewed.includes(cur) ? work.reviewed : [...work.reviewed, cur];
    const nextIdx = HEURISTICS.findIndex((_, i) => !reviewed.includes(i));
    set({ reviewed, current: nextIdx === -1 ? cur : nextIdx, ...(nextIdx === -1 && !work.doneAt ? { doneAt: Date.now() } : {}) });
  };
  const bySev = SEVERITY.map((s) => ({ ...s, n: work.issues.filter((i) => i.severity === s.id).length })).reverse();
  const md = () => {
    const lines = [`# ${work.title}`, "", `${work.reviewed.length} of 10 heuristics checked · ${work.issues.length} issues`, ""];
    [...work.issues].sort((a, b) => b.severity - a.severity).forEach((i) => lines.push(`- [${sevLabel(i.severity)}] ${i.problem}${i.where ? ` (${i.where})` : ""} · ${HEURISTICS[i.heuristic].name}`));
    download(`${work.title}.md`, lines.join("\n"), "text/markdown");
  };

  return (
    <div className="uk-method-page">
      <div className="uk-mhead">
        <TitleField value={work.title} onChange={(v) => set({ title: v })} />
        <p className="uk-sub">{work.reviewed.length} of 10 checked · {bySev.filter((s) => s.n).map((s) => `${s.n} ${s.label.toLowerCase()}`).join(" · ") || "no issues yet"}</p>
        <button type="button" className="btn btn--text" onClick={md}>Download Markdown</button>
      </div>
      <div className="uk-split">
        <ol className="uk-card uk-hlist">
          {HEURISTICS.map((x, i) => {
            const n = work.issues.filter((s) => s.heuristic === i).length;
            return (
              <li key={x.name}>
                <button type="button" className={"uk-hlist__item" + (i === cur ? " is-on" : "")} aria-current={i === cur ? "step" : undefined} onClick={() => set({ current: i })}>
                  <span className="uk-mono">{work.reviewed.includes(i) ? "✓" : String(i + 1).padStart(2, "0")}</span>
                  <span className="uk-hlist__name">{x.name}</span>
                  {n > 0 && <span className="uk-mono uk-small">{n}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <section className="uk-card uk-pad">
          <p className="uk-small uk-mono">Heuristic {cur + 1} of 10</p>
          <h2 className="uk-h2">{h.name}</h2>
          <p className="uk-sub">{h.line}</p>
          <ul className="uk-issues">
            {here.map((i) => (
              <li key={i.id} className="uk-issue">
                <SevTag s={i.severity} />
                <span className="uk-issue__text"><b>{i.problem}</b>{i.where && <span className="uk-small">{i.where}</span>}</span>
                <TrashButton label={`Delete issue “${i.problem}”`} onClick={() => set({ issues: work.issues.filter((x) => x.id !== i.id) })} />
              </li>
            ))}
          </ul>
          <form className="uk-stack uk-issue-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <label className="uk-field"><span>Problem</span><input value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="No feedback after tapping Save" /></label>
            <label className="uk-field"><span>Where (optional)</span><input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Route settings screen" /></label>
            <div className="uk-field"><span>Severity</span><SevPicker label="Severity" value={sev} onPick={setSev} /></div>
            <div className="uk-row uk-wrap">
              <button type="submit" className="btn btn--tonal" disabled={!problem.trim()}>Add issue</button>
              <span className="uk-sp" />
              <button type="button" className="btn btn--primary" onClick={checkAndNext}>
                {work.reviewed.length >= 9 && !work.reviewed.includes(cur) ? "Mark checked" : "Mark checked · next rule"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Journey map ---------------- */

const FEEL = ["", "Very low", "Low", "Neutral", "Good", "Very good"];

function Journey({ work, onChange }: Props<"journey">) {
  const set = (patch: Partial<typeof work>) => onChange({ ...work, ...patch, savedAt: Date.now() });
  const edit = (id: string, patch: Partial<(typeof work.stages)[number]>) => set({ stages: work.stages.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const rows: { key: "doing" | "thinking" | "pain" | "opportunity"; label: string; ph: string }[] = [
    { key: "doing", label: "Doing", ph: "Opens the app to plan a trip" },
    { key: "thinking", label: "Thinking", ph: "“Will this route have stairs?”" },
    { key: "pain", label: "Pain points", ph: "Step-free filter is hidden" },
    { key: "opportunity", label: "Opportunities", ph: "Show the filter on the first screen" },
  ];
  const md = () => {
    const lines = [`# ${work.title}`, work.persona ? `Persona: ${work.persona}` : "", ""];
    for (const s of work.stages) {
      lines.push(`## ${s.name}`, `- Doing: ${s.doing}`, `- Thinking: ${s.thinking}`, `- Feeling: ${FEEL[s.feeling]}`, `- Pain: ${s.pain}${s.severity ? ` (${sevLabel(s.severity)})` : ""}`, `- Opportunity: ${s.opportunity}`, "");
    }
    download(`${work.title}.md`, lines.join("\n"), "text/markdown");
  };
  return (
    <div className="uk-method-page">
      <div className="uk-mhead">
        <TitleField value={work.title} onChange={(v) => set({ title: v })} />
        <label className="uk-field uk-field--inline"><span>Persona</span><input value={work.persona} onChange={(e) => set({ persona: e.target.value })} placeholder="Wheelchair user commuting to campus" /></label>
        <div className="uk-row uk-wrap">
          <button type="button" className="btn btn--tonal" onClick={() => set({ stages: [...work.stages, { id: uidw(), name: "New stage", doing: "", thinking: "", feeling: 3, pain: "", opportunity: "" }] })}>+ Add a stage</button>
          <button type="button" className="btn btn--text" onClick={md}>Download Markdown</button>
        </div>
      </div>
      <div className="uk-journey" style={{ gridTemplateColumns: `140px repeat(${work.stages.length}, minmax(200px, 1fr))` }}>
        <span />
        {work.stages.map((s, i) => (
          <div key={s.id} className="uk-journey__stage">
            <span className="uk-mono uk-small">{String(i + 1).padStart(2, "0")}</span>
            <input className="uk-stage-name" value={s.name} onChange={(e) => edit(s.id, { name: e.target.value })} aria-label={`Stage ${i + 1} name`} />
            {work.stages.length > 1 && <TrashButton label={`Delete stage “${s.name}”`} onClick={() => set({ stages: work.stages.filter((x) => x.id !== s.id) })} />}
          </div>
        ))}
        {rows.slice(0, 2).map((r) => (
          <Row key={r.key} label={r.label}>
            {work.stages.map((s, i) => <textarea key={s.id} rows={3} value={s[r.key]} placeholder={i === 0 ? r.ph : undefined} onChange={(e) => edit(s.id, { [r.key]: e.target.value })} aria-label={`${r.label}, ${s.name}`} />)}
          </Row>
        ))}
        <Row label="Feeling">
          {work.stages.map((s) => (
            <label key={s.id} className="uk-feel">
              <input type="range" min={1} max={5} value={s.feeling} style={{ "--v": s.feeling } as React.CSSProperties} onChange={(e) => edit(s.id, { feeling: Number(e.target.value) })} aria-label={`Feeling, ${s.name}`} />
              <span className="uk-small">{FEEL[s.feeling]}</span>
            </label>
          ))}
        </Row>
        <Row label="Pain points">
          {work.stages.map((s, i) => (
            <div key={s.id} className="uk-stack">
              <textarea rows={3} value={s.pain} placeholder={i === 0 ? rows[2].ph : undefined} onChange={(e) => edit(s.id, { pain: e.target.value })} aria-label={`Pain points, ${s.name}`} />
              <select value={s.severity ?? ""} onChange={(e) => edit(s.id, { severity: (Number(e.target.value) || undefined) as Severity | undefined })} aria-label={`Severity, ${s.name}`}>
                <option value="">No severity</option>
                {[...SEVERITY].reverse().map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </div>
          ))}
        </Row>
        <Row label="Opportunities">
          {work.stages.map((s, i) => <textarea key={s.id} rows={3} value={s.opportunity} placeholder={i === 0 ? rows[3].ph : undefined} onChange={(e) => edit(s.id, { opportunity: e.target.value })} aria-label={`Opportunities, ${s.name}`} />)}
        </Row>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <><b className="uk-journey__label">{label}</b>{children}</>;
}

/* ---------------- Calculators ---------------- */

function Calc({ work, onChange }: Props<"calc">) {
  const set = (patch: Partial<typeof work>) => onChange({ ...work, ...patch, savedAt: Date.now() });
  const [raw, setRaw] = useState(work.sus.join(", "));
  const parse = (v: string) => v.split(/[\s,;]+/).map(Number).filter((x) => Number.isFinite(x) && x >= 0 && x <= 100);
  const avg = mean(work.sus);
  const ci = adjustedWald(work.passed, work.total);
  const p = work.problemRate / 100;
  const needed = p > 0 && p < 1 ? Math.ceil(Math.log(1 - 0.85) / Math.log(1 - p)) : null;
  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));

  return (
    <div className="uk-method-page">
      <div className="uk-mhead">
        <TitleField value={work.title} onChange={(v) => set({ title: v })} />
        <p className="uk-sub">Numbers stay with this piece of work, so you can come back to them.</p>
      </div>
      <div className="uk-calcs">
        <section className="uk-card uk-pad uk-stack">
          <h2 className="uk-h3">SUS score</h2>
          <p className="uk-small">Paste each participant’s SUS score (0 to 100), separated by commas.</p>
          <label className="uk-field"><span>Scores</span>
            <textarea rows={2} value={raw} placeholder="72.5, 80, 65" onChange={(e) => { setRaw(e.target.value); set({ sus: parse(e.target.value) }); }} />
          </label>
          <div className="uk-result">
            <span className="uk-mono uk-result__n">{avg === null ? "–" : avg.toFixed(1)}</span>
            <span>{avg === null ? "Add scores to see the average." : <>Average of {plural(work.sus.length, "score")} · grade <b>{susGrade(avg)}</b>{avg >= 68 ? " · above the 68 average" : " · below the 68 average"}</>}</span>
          </div>
        </section>
        <section className="uk-card uk-pad uk-stack">
          <h2 className="uk-h3">Task success rate</h2>
          <p className="uk-small">How many people finished the task, with a 95% range for the real rate.</p>
          <div className="uk-row">
            <label className="uk-field"><span>Passed</span><input inputMode="numeric" value={work.passed} onChange={(e) => set({ passed: num(e.target.value) })} /></label>
            <label className="uk-field"><span>Out of</span><input inputMode="numeric" value={work.total} onChange={(e) => set({ total: num(e.target.value) })} /></label>
          </div>
          <div className="uk-result">
            <span className="uk-mono uk-result__n">{ci ? `${Math.round((work.passed / work.total) * 100)}%` : "–"}</span>
            <span>{ci ? <>Likely between <b className="uk-mono">{Math.round(ci[0])}%</b> and <b className="uk-mono">{Math.round(ci[1])}%</b> (adjusted Wald)</> : work.passed > work.total ? "Passed can’t be more than the total." : "Enter how many passed out of how many."}</span>
          </div>
        </section>
        <section className="uk-card uk-pad uk-stack">
          <h2 className="uk-h3">Sample size</h2>
          <p className="uk-small">How many problems a test with this many people is likely to find.</p>
          <div className="uk-row">
            <label className="uk-field"><span>People</span><input inputMode="numeric" value={work.users} onChange={(e) => set({ users: num(e.target.value) })} /></label>
            <label className="uk-field"><span>Problem affects (%)</span><input inputMode="numeric" value={work.problemRate} onChange={(e) => set({ problemRate: Math.min(99, num(e.target.value)) })} /></label>
          </div>
          <div className="uk-result">
            <span className="uk-mono uk-result__n">{p > 0 ? `${Math.round(problemsFound(p, work.users))}%` : "–"}</span>
            <span>{p > 0 ? <>of problems found{needed ? <> · <b className="uk-mono">{needed}</b> people find 85%</> : null}</> : "Enter how common the problem is."}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Competitive analysis ---------------- */

const HAS: { id: Has; mark: string; word: string }[] = [
  { id: "y", mark: "✓", word: "Has it" },
  { id: "p", mark: "≈", word: "Partly" },
  { id: "n", mark: "×", word: "Missing" },
];

function Comp({ work, onChange }: Props<"comp">) {
  const set = (patch: Partial<typeof work>) => onChange({ ...work, ...patch, savedAt: Date.now() });
  const editF = (id: string, patch: Partial<CompFeature>) => set({ features: work.features.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const named = work.features.filter((f) => f.name.trim());
  const score = (i: number) => named.filter((f) => f.values[i] === "y").length;
  const gaps = named.filter((f) => f.values[0] !== "y" && f.values.slice(1).some((v) => v === "y"));
  const md = () => {
    const head = `| Feature | ${work.products.join(" | ")} | Note |`;
    const sep = `|---|${work.products.map(() => "---").join("|")}|---|`;
    const body = named.map((f) => `| ${f.name} | ${f.values.map((v) => HAS.find((h) => h.id === v)!.mark).join(" | ")} | ${f.note} |`);
    download(`${work.title}.md`, [`# ${work.title}`, "", head, sep, ...body].join("\n"), "text/markdown");
  };
  return (
    <div className="uk-method-page">
      <div className="uk-mhead">
        <TitleField value={work.title} onChange={(v) => set({ title: v })} />
        <p className="uk-sub">{named.length ? work.products.map((p, i) => `${p} ${score(i)} of ${named.length}`).join(" · ") : "Add the features you want to compare."}</p>
        <div className="uk-row uk-wrap">
          <button type="button" className="btn btn--tonal" onClick={() => set({ products: [...work.products, `Competitor ${String.fromCharCode(64 + work.products.length)}`], features: work.features.map((f) => ({ ...f, values: [...f.values, "n"] })) })}>+ Add a product</button>
          <button type="button" className="btn btn--text" onClick={md}>Download Markdown</button>
        </div>
      </div>
      {gaps.length > 0 && (
        <p className="uk-card uk-pad uk-callout"><span className="uk-tag uk-tag--major">Gap</span> Others have {gaps.map((g) => g.name).join(", ")} and {work.products[0]} doesn’t yet.</p>
      )}
      <div className="uk-card uk-tablewrap" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="uk-comp">
          <thead>
            <tr>
              <th>Feature</th>
              {work.products.map((p, i) => (
                <th key={i}>
                  <span className="uk-comp__prod">
                  <input value={p} onChange={(e) => set({ products: work.products.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Product ${i + 1} name`} />
                  {i > 0 && work.products.length > 2 && (
                    <TrashButton label={`Delete product “${p}”`} onClick={() => set({ products: work.products.filter((_, j) => j !== i), features: work.features.map((f) => ({ ...f, values: f.values.filter((_, j) => j !== i) })) })} />
                  )}
                  </span>
                </th>
              ))}
              <th>Note</th>
              <th><span className="uk-vh">Delete</span></th>
            </tr>
          </thead>
          <tbody>
            {work.features.map((f) => (
              <tr key={f.id}>
                <td><input value={f.name} placeholder="Step-free routes" onChange={(e) => editF(f.id, { name: e.target.value })} aria-label="Feature" /></td>
                {f.values.map((v, i) => (
                  <td key={i}>
                    <div className="uk-seg uk-seg--sm" role="radiogroup" aria-label={`${f.name || "Feature"}, ${work.products[i]}`}>
                      {HAS.map((h) => (
                        <button key={h.id} type="button" role="radio" aria-checked={v === h.id} title={h.word} className={v === h.id ? "is-on" : ""}
                          onClick={() => editF(f.id, { values: f.values.map((x, j) => (j === i ? h.id : x)) })}>
                          {h.mark}<span className="uk-vh"> {h.word}</span>
                        </button>
                      ))}
                    </div>
                  </td>
                ))}
                <td><input value={f.note} onChange={(e) => editF(f.id, { note: e.target.value })} aria-label="Note" /></td>
                <td><TrashButton label={`Delete feature “${f.name || "Untitled"}”`} onClick={() => set({ features: work.features.filter((x) => x.id !== f.id) })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="btn btn--text" onClick={() => set({ features: [...work.features, { id: uidw(), name: "", values: work.products.map(() => "n" as Has), note: "" }] })}>+ Add a feature</button>
        <p className="uk-small">✓ has it · ≈ partly · × missing</p>
      </div>
    </div>
  );
}
