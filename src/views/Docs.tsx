import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  AbTestCalculator, ColorBlindPreview, ContrastChecker, NpsCalculator, QuestionChecker, ReadabilityChecker, RiceScorer,
  SusQuestionnaire, TimeOnTaskCalculator,
} from "uxlabs";
import {
  DOC_PAGES, FUNCTIONS, FUNCTION_EXAMPLES, HELPERS, INSTALL_COMMANDS, NEXTJS_EXAMPLE, STYLE_VARS, TS_EXAMPLE,
  docById, type DocPage,
} from "../docs";
import { pathFor, readRoute } from "../route";
import { itemById } from "../catalog";
import { Glyph, ItemIcon, colorOf } from "./Thumbs";

/* Docs for the uxlabs npm package. Same layout as Browse: a plain sidebar on desktop,
   a page switcher on tablets/phones, and live interactive previews on every component page. */

const NPM = "https://www.npmjs.com/package/uxlabs";
const SOURCE = "https://github.com/maxdahal/thinkaloud-kit/tree/usekit/packages/uxlabs";

const ACCENT_PRESETS = [
  { name: "Blue", hex: "#2459e0" },
  { name: "Teal", hex: "#0f766e" },
  { name: "Violet", hex: "#6d28d9" },
  { name: "Rust", hex: "#c2410c" },
  { name: "Ink", hex: "#1f2937" },
] as const;

function Demo({ id }: { id: string }) {
  const [sus, setSus] = useState<string | null>(null);
  switch (id) {
    case "contrast-checker": return <ContrastChecker />;
    case "color-blind-preview": return <ColorBlindPreview />;
    case "readability-checker": return <ReadabilityChecker defaultText="Our app helps you plan trips. However, the configuration of notification preferences necessitates considerable organizational understanding." />;
    case "question-checker": return <QuestionChecker />;
    case "nps-calculator": return <NpsCalculator />;
    case "ab-test-calculator": return <AbTestCalculator />;
    case "time-on-task-calculator": return <TimeOnTaskCalculator />;
    case "rice-scorer": return <RiceScorer />;
    case "sus-questionnaire":
      return sus
        ? <div className="dx-sent" role="status"><p>{sus}</p><button type="button" className="bx-act" onClick={() => setSus(null)}>Fill it in again</button></div>
        : <SusQuestionnaire onSubmit={(a, s) => setSus(`onSubmit got a score of ${s}, from answers [${a.join(", ")}].`)} />;
    default: return null;
  }
}

function Code({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="dx-code">
      <pre tabIndex={0} aria-label={label}><code>{code}</code></pre>
      <button type="button" className="bx-act dx-code__copy" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
    </div>
  );
}

function Rows({ head, rows, label }: { head: string[]; rows: ReactNode[][]; label: string }) {
  return (
    <div className="bx-tablewrap" tabIndex={0} role="region" aria-label={label}>
      <table className="bx-props dx-props">
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row"><code>{c}</code></th> : <td key={j} data-label={head[j]}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Keyboard helper for horizontal tablists (Left/Right/Home/End move focus and selection). */
function onTabKey<T extends string>(e: KeyboardEvent<HTMLButtonElement>, items: readonly T[], active: T, select: (v: T) => void) {
  const idx = items.indexOf(active);
  let next = -1;
  if (e.key === "ArrowRight") next = (idx + 1) % items.length;
  else if (e.key === "ArrowLeft") next = (idx - 1 + items.length) % items.length;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = items.length - 1;
  if (next < 0) return;
  e.preventDefault();
  select(items[next]);
  const list = e.currentTarget.parentElement;
  const buttons = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  buttons?.[next]?.focus();
}

function InstallBox() {
  const [pm, setPm] = useState<(typeof INSTALL_COMMANDS)[number]["id"]>("npm");
  const ids = INSTALL_COMMANDS.map((x) => x.id);
  const current = INSTALL_COMMANDS.find((x) => x.id === pm) ?? INSTALL_COMMANDS[0];
  const baseId = useId();
  return (
    <div className="dx-install">
      <div className="uk-seg bx-tabs__seg dx-pmtabs" role="tablist" aria-label="Package manager">
        {INSTALL_COMMANDS.map((item) => (
          <button
            key={item.id}
            id={`${baseId}-${item.id}`}
            type="button"
            role="tab"
            tabIndex={pm === item.id ? 0 : -1}
            aria-selected={pm === item.id}
            className={pm === item.id ? "is-on" : ""}
            onClick={() => setPm(item.id)}
            onKeyDown={(e) => onTabKey(e, ids, pm, setPm)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-labelledby={`${baseId}-${current.id}`}>
        <Code code={current.cmd} label={`${current.label} install command`} />
      </div>
    </div>
  );
}

function ThemeLab() {
  const [accent, setAccent] = useState("#2459e0");
  const [radius, setRadius] = useState("10px");
  const [gap, setGap] = useState("16px");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const radiusId = useId();
  const gapId = useId();
  const modeId = useId();

  const isDefaultAccent = accent.toLowerCase() === "#2459e0";
  const customStyle = {
    ...(isDefaultAccent ? {} : { "--lab-accent": accent }),
    "--lab-radius": radius,
    "--lab-gap": gap,
  } as CSSProperties;

  const lines = [".uxl {"];
  if (accent.toLowerCase() !== "#2459e0") {
    lines.push(`  --uxl-accent: ${accent};`);
    lines.push(`  --uxl-accent-hover: ${accent};`);
    lines.push(`  --uxl-link: ${accent};`);
  }
  if (radius !== "10px") lines.push(`  --uxl-radius: ${radius};`);
  if (gap !== "16px") lines.push(`  --uxl-gap: ${gap};`);
  if (lines.length === 1) {
    lines.push(`  --uxl-accent: ${accent};`);
    lines.push(`  --uxl-radius: ${radius};`);
    lines.push(`  --uxl-gap: ${gap};`);
  }
  lines.push("}");
  const cssCode = lines.join("\n");

  return (
    <div className="dx-lab">
      <div className="dx-lab__controls">
        <div className="dx-lab__group">
          <span className="dx-lab__label">Accent</span>
          <div className="dx-swatches">
            {ACCENT_PRESETS.map((p) => (
              <button
                key={p.hex}
                type="button"
                className={"dx-swatch" + (accent.toLowerCase() === p.hex ? " is-on" : "")}
                style={{ background: p.hex }}
                aria-label={`${p.name} (${p.hex})`}
                aria-pressed={accent.toLowerCase() === p.hex}
                title={p.name}
                onClick={() => setAccent(p.hex)}
              />
            ))}
            <label className="dx-swatch-pick" title="Custom accent color">
              <span className="uk-vh">Custom accent color</span>
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
            </label>
          </div>
        </div>

        <div className="dx-lab__group">
          <span className="dx-lab__label" id={radiusId}>Corners</span>
          <div className="uk-seg uk-seg--sm" role="radiogroup" aria-labelledby={radiusId}>
            {["0px", "6px", "10px", "16px"].map((r) => (
              <button key={r} type="button" role="radio" aria-checked={radius === r} className={radius === r ? "is-on" : ""} onClick={() => setRadius(r)}>{r}</button>
            ))}
          </div>
        </div>

        <div className="dx-lab__group">
          <span className="dx-lab__label" id={gapId}>Spacing</span>
          <div className="uk-seg uk-seg--sm" role="radiogroup" aria-labelledby={gapId}>
            {[["12px", "Tight"], ["16px", "Default"], ["20px", "Roomy"]].map(([v, lbl]) => (
              <button key={v} type="button" role="radio" aria-checked={gap === v} className={gap === v ? "is-on" : ""} onClick={() => setGap(v)}>{lbl}</button>
            ))}
          </div>
        </div>

        <div className="dx-lab__group">
          <span className="dx-lab__label" id={modeId}>Preview</span>
          <div className="uk-seg uk-seg--sm" role="radiogroup" aria-labelledby={modeId}>
            {(["light", "dark"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "is-on" : ""} onClick={() => setMode(m)}>{m === "light" ? "Light" : "Dark"}</button>
            ))}
          </div>
        </div>
      </div>

      <div className={"dx-lab__stage" + (mode === "dark" ? " is-dark" : "")} data-theme={mode}>
        <div className="dx-lab__inner" style={customStyle}>
          <ContrastChecker />
        </div>
      </div>

      <Code code={cssCode} label="Generated CSS overrides" />
    </div>
  );
}

function Start({ page, open }: { page: DocPage; open: (id: string) => void }) {
  if (page.id === "styling") return (
    <>
      <section className="dx-sec" aria-labelledby="dx-lab-h">
        <h2 id="dx-lab-h">Try it live</h2>
        <p>Pick an accent, corner radius, and spacing to preview how a component adapts to your design tokens, then copy the CSS below.</p>
        <ThemeLab />
      </section>
      <section className="dx-sec" aria-labelledby="dx-vars-h">
        <h2 id="dx-vars-h">All custom properties</h2>
        <p>Every rule in <code>uxlabs/styles.css</code> is scoped to <code>.uxl</code>, so it will not override your global styles. Set any variable on <code>.uxl</code> or a parent container.</p>
        <Rows
          label="Custom properties"
          head={["Property", "Light default", "Dark default", "Sets"]}
          rows={STYLE_VARS.map((v) => [v.name, <code key="l">{v.light}</code>, <code key="d">{v.dark}</code>, v.sets])}
        />
      </section>
      <section className="dx-sec" aria-labelledby="dx-dark-h">
        <h2 id="dx-dark-h">Dark mode</h2>
        <p>Add <code>data-theme="dark"</code> or the class <code>dark</code> to a component or any parent element. The stylesheet never follows <code>prefers-color-scheme</code> on its own, so a light site will never end up with light text on a light background.</p>
        <Code code={`<html data-theme="dark">\n<!-- or scope dark mode to one component -->\n<div className="dark">\n  <ContrastChecker />\n</div>`} label="Dark mode example" />
      </section>
      <section className="dx-sec" aria-labelledby="dx-font-h">
        <h2 id="dx-font-h">Fonts</h2>
        <p>Fonts are not bundled. Without Google Sans Flex loaded on your page, components fall back to the system UI font, or whatever you pass to <code>--uxl-font</code>.</p>
      </section>
    </>
  );
  if (page.id === "functions") return (
    <>
      <section className="dx-sec" aria-labelledby="dx-fn-ex-h">
        <h2 id="dx-fn-ex-h">Examples</h2>
        <p>Every calculator and checker is backed by plain TypeScript functions with zero DOM or React imports. Run them in Node, edge functions, Next.js Server Components, or tests.</p>
        {FUNCTION_EXAMPLES.map((ex) => (
          <div key={ex.title} className="dx-ex">
            <h3>{ex.title}</h3>
            <p>{ex.about}</p>
            <Code code={ex.code} label={`${ex.title} example`} />
          </div>
        ))}
      </section>
      <section className="dx-sec" aria-labelledby="dx-fn-h">
        <h2 id="dx-fn-h">Main functions</h2>
        <Rows
          label="Main functions"
          head={["Function", "Returns", "What it does"]}
          rows={FUNCTIONS.map((f) => [f.sig, <code key="r">{f.returns}</code>, f.about])}
        />
      </section>
      <section className="dx-sec" aria-labelledby="dx-help-h">
        <h2 id="dx-help-h">Helpers and constants</h2>
        <p>Supporting utilities exported from the package root for custom UIs and scripts.</p>
        <Rows
          label="Helpers and constants"
          head={["Export", "Type", "What it does"]}
          rows={HELPERS.map((h) => [h.sig, <code key="r">{h.returns}</code>, h.about])}
        />
      </section>
    </>
  );
  const comps = DOC_PAGES.filter((d) => d.group === "components");
  return (
    <>
      <section className="dx-sec" aria-labelledby="dx-install-h">
        <h2 id="dx-install-h">Install</h2>
        <InstallBox />
        <p>Works with React 18 and newer, ships ES modules with TypeScript types under an MIT license, and has no third-party dependencies.</p>
      </section>
      <section className="dx-sec" aria-labelledby="dx-use-h">
        <h2 id="dx-use-h">Use a component</h2>
        <p>Import the stylesheet once anywhere in your app, then render any component.</p>
        <Code label="Usage example" code={`import { ContrastChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Page() {\n  return <ContrastChecker />;\n}`} />
      </section>
      <section className="dx-sec" aria-labelledby="dx-next-h">
        <h2 id="dx-next-h">Next.js and Server Components</h2>
        <p>The UI components use React state, so add <code>"use client"</code> at the top of any App Router file that renders them. The calculation functions (<code>contrastRatio</code>, <code>susScore</code>, <code>abTest</code>, and the rest) have no React or browser dependency and run directly in Server Components and API routes.</p>
        <Code code={NEXTJS_EXAMPLE} label="Next.js client component example" />
      </section>
      <section className="dx-sec" aria-labelledby="dx-ts-h">
        <h2 id="dx-ts-h">TypeScript</h2>
        <p>Type definitions ship inside the package, so no extra <code>@types</code> install is needed. Props and result types are exported from the root entry point.</p>
        <Code code={TS_EXAMPLE} label="TypeScript types example" />
      </section>
      <section className="dx-sec" aria-labelledby="dx-comps-h">
        <h2 id="dx-comps-h">Components</h2>
        <ul className="bx-grid bx-grid--list">
          {comps.map((d) => {
            const item = d.browseId ? itemById(d.browseId) : null;
            return (
              <li key={d.id}>
                <a className="bx-card dx-card" data-m={item ? colorOf(item) : "calc"} href={pathFor("docs", { docId: d.id })} onClick={(e) => { e.preventDefault(); open(d.id); }}>
                  <span className="dx-card__head">
                    <span className="bx-card__ic">{item ? <ItemIcon item={item} size={17} /> : <Glyph name="star" size={17} />}</span>
                    <b className="bx-card__name dx-mono">{d.name}</b>
                  </span>
                  <span className="bx-card__line">{d.line}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function Page({ page, open }: { page: DocPage; open: (id: string) => void }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [stamp, setStamp] = useState(0);
  const h1 = useRef<HTMLHeadingElement>(null);
  const tabId = useId();
  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, []);
  const i = DOC_PAGES.findIndex((d) => d.id === page.id);
  const prev = DOC_PAGES[i - 1], next = DOC_PAGES[i + 1];
  const isComp = page.group === "components";
  const browseHref = page.browseId ? pathFor("browse", { browseId: page.browseId }) : null;
  const goBrowse = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!browseHref || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    history.pushState(null, "", browseHref);
    dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo(0, 0);
  };
  return (
    <article className="bx-detail">
      <header className="bx-dhead">
        <p className="bx-dhead__crumb">{isComp ? "Component" : "Docs"}</p>
        <h1 ref={h1} tabIndex={-1} className={isComp ? "dx-mono" : undefined}>{page.name}</h1>
        <p>{page.line}</p>
        <p className="bx-dhead__meta">
          React · <code>npm install uxlabs</code>
          {browseHref && <> · <a className="uk-link" href={browseHref} onClick={goBrowse}>Try it in Browse</a></>}
        </p>
      </header>

      {isComp ? (
        <>
          <div className="bx-tabs">
            <div className="uk-seg bx-tabs__seg" role="tablist" aria-label={`${page.name} view`}>
              <button
                type="button"
                role="tab"
                id={`${tabId}-p`}
                tabIndex={tab === "preview" ? 0 : -1}
                aria-selected={tab === "preview"}
                className={tab === "preview" ? "is-on" : ""}
                onClick={() => setTab("preview")}
                onKeyDown={(e) => onTabKey(e, ["preview", "code"] as const, tab, setTab)}
              >
                Preview
              </button>
              <button
                type="button"
                role="tab"
                id={`${tabId}-c`}
                tabIndex={tab === "code" ? 0 : -1}
                aria-selected={tab === "code"}
                className={tab === "code" ? "is-on" : ""}
                onClick={() => setTab("code")}
                onKeyDown={(e) => onTabKey(e, ["preview", "code"] as const, tab, setTab)}
              >
                Code
              </button>
            </div>
          </div>
          <div role="tabpanel" aria-labelledby={tab === "preview" ? `${tabId}-p` : `${tabId}-c`}>
            {tab === "preview" ? (
              <section className="bx-stage bx-stage--tool" aria-label="Preview">
                <button type="button" className="bx-stage__reset" onClick={() => setStamp(stamp + 1)} title="Reset" aria-label="Reset the preview">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
                </button>
                <Demo key={stamp} id={page.id} />
              </section>
            ) : (
              <Code code={page.code} label={`${page.name} example`} />
            )}
          </div>
          {page.props && (
            <section className="dx-sec" aria-labelledby="dx-props-h">
              <h2 id="dx-props-h">Props</h2>
              <Rows label={`${page.name} props`} head={["Prop", "Type", "Default", "What it does"]}
                rows={page.props.map((p) => [p.name, <code key="t">{p.type}</code>, p.def ? <code key="d">{p.def}</code> : "–", p.about])} />
              {page.types && page.types.length > 0 && (
                <p className="dx-types">
                  Exported TypeScript types: {page.types.map((t, idx) => <span key={t}>{idx > 0 ? ", " : ""}<code>{t}</code></span>)}
                </p>
              )}
            </section>
          )}
        </>
      ) : (
        <Start page={page} open={open} />
      )}

      <nav className="bx-pager" aria-label="More in the docs">
        {prev ? <button type="button" onClick={() => open(prev.id)}><span>Previous</span><b>← {prev.name}</b></button> : <span />}
        {next ? <button type="button" className="bx-pager__next" onClick={() => open(next.id)}><span>Next</span><b>{next.name} →</b></button> : <span />}
      </nav>
    </article>
  );
}

export function Docs() {
  const [id, setId] = useState<string>(() => readRoute().docId ?? "get-started");
  const selectId = useId();
  useEffect(() => {
    const on = () => { const r = readRoute(); if (r.view === "docs") setId(r.docId ?? "get-started"); };
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const open = (next: string) => {
    const to = pathFor("docs", { docId: next === "get-started" ? undefined : next });
    if (location.pathname !== to) history.pushState(null, "", to);
    setId(next);
    window.scrollTo(0, 0);
  };
  const page = docById(id) ?? DOC_PAGES[0];
  useEffect(() => { document.title = `${page.name} · uxlabs docs`; }, [page.name]);
  const startPages = DOC_PAGES.filter((d) => d.group === "start");
  const compPages = DOC_PAGES.filter((d) => d.group === "components");
  const group = (list: DocPage[], g: DocPage["group"], title: string) => (
    <div className="bx-side__grp">
      <p className="bx-side__h">{title}</p>
      <ul>
        {list.map((d) => (
          <li key={d.id}>
            <button type="button" className={(d.id === page.id ? "is-on" : "") + (g === "components" ? " dx-mono" : "")} aria-current={d.id === page.id ? "page" : undefined} onClick={() => open(d.id)}>{d.name}</button>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className="bx bx--item dx">
      <aside className="bx-side" aria-label="Docs">
        <div className="bx-side__list">
          {group(startPages, "start", "Basics")}
          {group(compPages, "components", "Components")}
          <div className="bx-side__grp">
            <p className="bx-side__h">Links</p>
            <ul>
              <li><a className="dx-ext" href={NPM} target="_blank" rel="noopener noreferrer">npm<span className="uk-vh"> (opens in a new tab)</span></a></li>
              <li><a className="dx-ext" href={SOURCE} target="_blank" rel="noopener noreferrer">Source on GitHub<span className="uk-vh"> (opens in a new tab)</span></a></li>
            </ul>
          </div>
        </div>
      </aside>
      <div className="bx-main">
        <nav className="dx-mnav" aria-label="Docs pages">
          <label className="dx-mnav__label" htmlFor={selectId}>Jump to page</label>
          <div className="dx-mnav__row">
            <div className="bx-select dx-mnav__select">
              <select id={selectId} value={page.id} onChange={(e) => open(e.target.value)}>
                <optgroup label="Basics">
                  {startPages.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </optgroup>
                <optgroup label="Components">
                  {compPages.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </optgroup>
              </select>
            </div>
            <a className="dx-mnav__ext" href={NPM} target="_blank" rel="noopener noreferrer">npm ↗<span className="uk-vh"> (opens in a new tab)</span></a>
          </div>
        </nav>
        <Page key={page.id} page={page} open={open} />
      </div>
    </div>
  );
}
