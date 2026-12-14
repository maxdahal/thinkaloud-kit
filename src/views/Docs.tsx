import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AbTestCalculator, ColorBlindPreview, ContrastChecker, NpsCalculator, QuestionChecker, ReadabilityChecker, RiceScorer,
  SusQuestionnaire, TimeOnTaskCalculator,
} from "uxlabs";
import { DOC_PAGES, FUNCTIONS, STYLE_VARS, docById, type DocPage } from "../docs";
import { pathFor, readRoute } from "../route";
import { itemById } from "../catalog";
import { Glyph, ItemIcon, colorOf } from "./Thumbs";

/* Docs for the uxlabs npm package. Same layout as Browse: a plain sidebar, then the page.
   Every component page shows the real component, the code to copy and its props. */

const NPM = "https://www.npmjs.com/package/uxlabs";
const SOURCE = "https://github.com/maxdahal/thinkaloud-kit/tree/usekit/packages/uxlabs";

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

function Start({ page, open }: { page: DocPage; open: (id: string) => void }) {
  if (page.id === "styling") return (
    <>
      <section className="dx-sec" aria-labelledby="dx-vars-h">
        <h2 id="dx-vars-h">Custom properties</h2>
        <p>The styles only apply inside <code>.uxl</code>, so they won't touch the rest of your page. Set any of these on <code>.uxl</code> or on a parent.</p>
        <Code code={page.code} label="CSS example" />
        <Rows label="Custom properties" head={["Property", "Sets"]} rows={STYLE_VARS} />
      </section>
      <section className="dx-sec" aria-labelledby="dx-dark-h">
        <h2 id="dx-dark-h">Dark mode</h2>
        <p>Put <code>data-theme="dark"</code> or the class <code>dark</code> on the component or any parent. It never follows the system setting by itself, so it can't put light text on a page that stays light.</p>
        <Code code={`<html data-theme="dark">`} label="Dark mode example" />
      </section>
      <section className="dx-sec" aria-labelledby="dx-font-h">
        <h2 id="dx-font-h">Fonts</h2>
        <p>Fonts aren't bundled. Without Google Sans Flex installed, the components use the system font, or whatever you set in <code>--uxl-font</code>.</p>
      </section>
    </>
  );
  if (page.id === "functions") return (
    <section className="dx-sec" aria-labelledby="dx-fn-h">
      <h2 id="dx-fn-h">Every function</h2>
      <Code code={page.code} label="Functions example" />
      <Rows label="Functions" head={["Function", "Returns"]} rows={FUNCTIONS} />
    </section>
  );
  const comps = DOC_PAGES.filter((d) => d.group === "components");
  return (
    <>
      <section className="dx-sec" aria-labelledby="dx-install-h">
        <h2 id="dx-install-h">Install</h2>
        <Code code={page.code} label="Install command" />
        <p>Needs React 18 or newer. Ships as ES modules with TypeScript types. MIT license.</p>
      </section>
      <section className="dx-sec" aria-labelledby="dx-use-h">
        <h2 id="dx-use-h">Use a component</h2>
        <p>Import the styles once, anywhere in your app, then use any component.</p>
        <Code label="Usage example" code={`import { ContrastChecker } from "uxlabs";\nimport "uxlabs/styles.css";\n\nexport default function Page() {\n  return <ContrastChecker />;\n}`} />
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
  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, []);
  const i = DOC_PAGES.findIndex((d) => d.id === page.id);
  const prev = DOC_PAGES[i - 1], next = DOC_PAGES[i + 1];
  const isComp = page.group === "components";
  return (
    <article className="bx-detail">
      <header className="bx-dhead">
        <p className="bx-dhead__crumb">{isComp ? "Component" : "Docs"}</p>
        <h1 ref={h1} tabIndex={-1} className={isComp ? "dx-mono" : undefined}>{page.name}</h1>
        <p>{page.line}</p>
        <p className="bx-dhead__meta">
          React · <code>npm install uxlabs</code>
          {page.browseId && <> · <a className="uk-link" href={pathFor("browse", { browseId: page.browseId })}>Try it in Browse</a></>}
        </p>
      </header>

      {isComp ? (
        <>
          <div className="bx-tabs">
            <div className="uk-seg bx-tabs__seg" role="tablist" aria-label={`${page.name} view`}>
              <button type="button" role="tab" id="dx-tab-p" aria-selected={tab === "preview"} aria-controls="dx-panel" className={tab === "preview" ? "is-on" : ""} onClick={() => setTab("preview")}>Preview</button>
              <button type="button" role="tab" id="dx-tab-c" aria-selected={tab === "code"} aria-controls="dx-panel" className={tab === "code" ? "is-on" : ""} onClick={() => setTab("code")}>Code</button>
            </div>
          </div>
          <div id="dx-panel" role="tabpanel" aria-labelledby={tab === "preview" ? "dx-tab-p" : "dx-tab-c"}>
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
  const group = (g: DocPage["group"], title: string) => (
    <div className="bx-side__grp">
      <p className="bx-side__h">{title}</p>
      <ul>
        {DOC_PAGES.filter((d) => d.group === g).map((d) => (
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
          {group("start", "Basics")}
          {group("components", "Components")}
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
        <Page key={page.id} page={page} open={open} />
      </div>
    </div>
  );
}
