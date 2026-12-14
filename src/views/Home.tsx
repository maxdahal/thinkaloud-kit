import { useState } from "react";
import type { ShellPage } from "./Workspace";
import { METHODS, type Method } from "../works";
import { CATS, ITEMS } from "../catalog";
import { MethodIcon, Wordmark } from "../ui";
import { WorkRow, type Item } from "./Library";
import { CATALOG_COUNTS, CATALOG_SIZE, FeatureCards } from "./Browse";
import { Glyph } from "./Thumbs";
import { pathFor } from "../route";

/* Homepage, laid out like a component library's front page:
   hero (pill, headline, two buttons, a fact line) → a product showcase → Continue (only with work)
   → What's inside (six cards) → See them in action → the seven methods → questions → closing call → footer.
   Outcomes are words and marks, never color alone. */

const EXPORTS: Record<Method, string[]> = {
  think: ["Slides", "Rainbow CSV", "Issues CSV", "Report"],
  affinity: ["Markdown"],
  heuristic: ["Markdown"],
  journey: ["Markdown"],
  personas: ["HTML", "Markdown"],
  calc: [],
  comp: ["Markdown table"],
};

const RUN: [string, string, number][] = [["Participant 1", "psfp", 3], ["Participant 2", "sspS", 5], ["Participant 3", "ppsp", 4], ["Participant 4", "pfss", 4]];

export function Home({ items, onNewAny, onSample, onGo, onPick }: {
  items: Item[];
  onNewAny: () => void;
  onSample: () => void;
  onGo: (p: ShellPage) => void;
  onPick: (m: Method) => void;
}) {
  const [copied, setCopied] = useState(false);
  const recent = items.filter((i) => !i.done && !i.sample).slice(0, 3);
  const names = ITEMS.filter((i) => i.kind !== "method").map((i) => i.name);
  const copyInstall = async () => {
    try { await navigator.clipboard.writeText("npm install uxlabs"); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="uk-home hm">
      <section className="hm-hero" aria-labelledby="hm-h1">
        <a className="hm-pill" href={pathFor("docs")} onClick={(e) => { e.preventDefault(); onGo("docs"); }}><span className="hm-pill__new">New</span>uxlabs React package on npm<span aria-hidden="true">→</span></a>
        <h1 id="hm-h1">UX research methods,<br /><span>without the paywall.</span></h1>
        <div className="hm-hero__row">
          <div className="hm-hero__acts">
            <a className="btn btn--primary hm-btn" href={pathFor("browse")}>Browse all components<span aria-hidden="true">→</span></a>
            <button type="button" className="btn btn--outlined hm-btn" onClick={onNewAny}>Start something new</button>
          </div>
          <p className="hm-hero__aside">{CATALOG_COUNTS.tool} tools, {CATALOG_COUNTS.template} templates and {CATALOG_COUNTS.method} research methods. Free, private, and it all stays in your browser.</p>
        </div>

        <div className="hm-show" aria-label="A look at uxlabs" role="img">
          <figure className="hm-win hm-win--run">
            <figcaption>Run · Campus Transit Study</figcaption>
            <div className="hm-run">
              <div className="hm-run__head"><span>Participant</span><span>Tasks 1 to 4</span><span>Notes</span></div>
              {RUN.map(([who, o, n]) => (
                <div key={who} className="hm-run__row">
                  <b>{who}</b>
                  <span className="hm-run__o">{o.toLowerCase().split("").map((c, i) => (
                    <span key={i} className={"uk-tag uk-tag--" + (c === "p" ? "pass" : c === "s" ? "struggle" : "fail")}>{c === "p" ? "✓" : c === "s" ? "≈" : "×"}</span>
                  ))}</span>
                  <span className="hm-run__n">{n}</span>
                </div>
              ))}
            </div>
          </figure>
          <figure className="hm-win hm-win--contrast">
            <figcaption>Contrast checker</figcaption>
            <div className="hm-contrast">
              <span className="hm-sw" style={{ background: "#1D2430" }} />
              <span className="hm-sw hm-sw--line" style={{ background: "#FFFFFF" }} />
              <div><b>15.6 : 1</b><span>✓ AA · ✓ AAA</span></div>
            </div>
          </figure>
          <figure className="hm-win hm-win--tpl">
            <figcaption>Templates</figcaption>
            <ul className="hm-tpl">
              {["research-plan", "consent", "test-script", "observer-sheet", "findings"].map((id, i) => {
                const it = ITEMS.find((x) => x.id === id)!;
                return (
                  <li key={id} className={i === 2 ? "is-on" : ""}>
                    <span className="hm-tpl__ic" data-m={CATS.find((c) => c.id === it.cat)!.m}><Glyph name={it.icon ?? "doc"} size={14} /></span>
                    {it.name}<span className="hm-tpl__ext">.{it.file}</span>
                  </li>
                );
              })}
            </ul>
          </figure>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="uk-sec uk-sec--tight" aria-labelledby="cont-h">
          <div className="uk-sec__row">
            <h2 id="cont-h" className="uk-h2">Continue</h2>
            {items.length > recent.length && <button type="button" className="uk-link" onClick={() => onGo("tests")}>See all {items.length} →</button>}
          </div>
          <ul className="uk-card uk-list">{recent.map((i) => <WorkRow key={i.key} item={i} />)}</ul>
        </section>
      )}

      <section className="hm-sec" aria-labelledby="hm-inside">
        <h2 id="hm-inside" className="hm-h2">What's inside</h2>
        <ul className="hm-bento">
          <li className="hm-b hm-b--5">
            <div className="hm-b__art hm-marquee" aria-hidden="true">
              {[0, 1].map((r) => (
                <div key={r} className={"hm-marquee__row" + (r ? " is-rev" : "")}>
                  {[...names.slice(r * 14, r * 14 + 14), ...names.slice(r * 14, r * 14 + 14)].map((n, i) => <span key={i}>{n}</span>)}
                </div>
              ))}
            </div>
            <h3>{CATALOG_SIZE} tools and templates</h3>
            <p>Plans, scripts, consent forms, checkers and calculators. The pieces every study needs, already written.</p>
          </li>
          <li className="hm-b hm-b--3">
            <div className="hm-b__art hm-tiles" aria-hidden="true">
              {METHODS.map((m) => <span key={m.id} className="uk-mlabel__ic" data-m={m.id}><MethodIcon m={m.id} size={16} /></span>)}
            </div>
            <h3>Seven research methods</h3>
            <p>Think-aloud tests to personas. Everything you make saves to your workspace.</p>
          </li>
          <li className="hm-b hm-b--4">
            <div className="hm-b__art hm-cats" aria-hidden="true">
              {CATS.map((c) => <span key={c.id} data-m={c.m}><i />{c.name}</span>)}
            </div>
            <h3>Organized by step</h3>
            <p>Six categories, from planning to the readout, so you find the right thing fast.</p>
          </li>
          <li className="hm-b hm-b--4">
            <div className="hm-b__art hm-fill" aria-hidden="true">
              <span className="hm-fill__row"><em>Study name</em><b>Campus Transit Study</b></span>
              <span className="hm-fill__row"><em>Your name</em><b>Max</b></span>
              <span className="hm-fill__chips"><i>.md</i><i>.csv</i><i>PDF</i></span>
            </div>
            <h3>Fill in, then download</h3>
            <p>Type your study name once and it fills the whole template. Download, copy or print.</p>
          </li>
          <li className="hm-b hm-b--5">
            <div className="hm-b__art hm-zero" aria-hidden="true">
              <b>0 bytes</b><span>uploaded, ever</span>
            </div>
            <h3>Private by design</h3>
            <p>No account and no server. Notes, recordings and participants stay on your device.</p>
          </li>
          <li className="hm-b hm-b--3">
            <div className="hm-b__art hm-offline" aria-hidden="true">
              <span className="hm-appicon">ux</span><span>Works offline</span>
            </div>
            <h3>Install it like an app</h3>
            <p>Once it loads, it keeps working without internet.</p>
          </li>
        </ul>
      </section>

      <section className="hm-sec" aria-labelledby="hm-action">
        <div className="hm-sec__head">
          <h2 id="hm-action" className="hm-h2">See them in action</h2>
          <a className="uk-link" href={pathFor("browse")}>Browse all components →</a>
        </div>
        <FeatureCards ids={["contrast", "m-think", "question-check", "research-plan", "ab-test"]} big={["contrast", "m-think"]} />
      </section>

      <section className="hm-sec" aria-labelledby="hm-methods">
        <div className="hm-sec__head">
          <div>
            <h2 id="hm-methods" className="hm-h2">Seven methods, one library</h2>
            <p className="hm-sub">Pick one to start. Everything you make lands in your workspace, newest first.</p>
          </div>
          <button type="button" className="uk-link" onClick={onSample}>Try samples of every method →</button>
        </div>
        <ul className="uk-card uk-list uk-mlist">
          {METHODS.map((m) => (
            <li key={m.id}>
              <button type="button" className="uk-wrow" onClick={() => onPick(m.id)}>
                <span className="uk-mlabel__ic" data-m={m.id}><MethodIcon m={m.id} size={15} /></span>
                <span className="uk-wrow__main"><b>{m.name}</b><span>{m.line}</span></span>
                <span className="uk-row uk-wrap uk-mlist__ex">
                  {EXPORTS[m.id].length
                    ? EXPORTS[m.id].map((x) => <span key={x} className="uk-tag uk-tag--line">{x}</span>)
                    : <span className="uk-small">Results on screen</span>}
                </span>
                <span className="uk-wrow__chev" aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="hm-sec hm-pkg" aria-labelledby="hm-pkg">
        <div className="hm-pkg__text">
          <p className="hm-pkg__eyebrow">npm package</p>
          <h2 id="hm-pkg" className="hm-h2">Use these tools in your own React app</h2>
          <p className="hm-sub">All nine checkers and calculators are published as <code>uxlabs</code> on npm. Zero third-party dependencies, TypeScript types included, and every math function runs on the server too.</p>
          <div className="hm-pkg__cmd">
            <code>npm install uxlabs</code>
            <button type="button" className="bx-act" onClick={copyInstall}>{copied ? "Copied" : "Copy"}</button>
          </div>
          <div className="hm-pkg__acts">
            <a className="btn btn--primary" href={pathFor("docs")} onClick={(e) => { e.preventDefault(); onGo("docs"); }}>Read the docs →</a>
            <a className="btn btn--outlined" href="https://www.npmjs.com/package/uxlabs" target="_blank" rel="noopener noreferrer">View on npm ↗<span className="uk-vh"> (opens in a new tab)</span></a>
          </div>
        </div>
        <div className="hm-pkg__code" aria-label="Example code">
          <pre><code>{`import { ContrastChecker, susScore } from "uxlabs";
import "uxlabs/styles.css";

export default function Tool() {
  return <ContrastChecker />;
}`}</code></pre>
        </div>
      </section>

      <section className="hm-sec hm-faq" aria-labelledby="hm-faq">
        <div className="hm-faq__side">
          <h2 id="hm-faq" className="hm-h2">Questions, answered</h2>
          <button type="button" className="btn btn--outlined" onClick={() => onGo("guide")}>Open the Guide</button>
        </div>
        <div className="uk-card uk-faq__list">
          {[
            ["Is it really free?", "Yes. Your data lives in your browser, so there are no servers to pay for, and no paid tier."],
            ["Where is my data stored?", "In your browser, on this device. Nothing is uploaded. Use Back up to save a copy as a file."],
            ["Can I use the templates at work?", "Yes. Download them, change them and share them however you like."],
            ["Does it work offline?", "Yes. Once it has loaded, you can keep working and export without internet."],
            ["What can I record in a session?", "Audio, your screen or the camera. Recordings stay in this browser."],
            ["Can I use these tools in my own React app?", "Yes. Install the uxlabs package from npm to drop any of the nine checkers and calculators into a React project, or import the plain calculation functions on their own."],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}<span aria-hidden="true">+</span></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="hm-cta" aria-labelledby="hm-cta">
        <h2 id="hm-cta">Run research people act on.</h2>
        <p>Start with a template, or run a whole think-aloud test from plan to report.</p>
        <div className="hm-hero__acts">
          <button type="button" className="btn btn--primary hm-btn" onClick={onNewAny}>Start something new</button>
          <a className="btn btn--outlined hm-btn" href={pathFor("browse")}>Browse all components</a>
        </div>
      </section>

      <footer className="hm-foot">
        <div className="hm-foot__brand">
          <Wordmark />
          <p>Free UX research tools.<br />Private by design, works offline.</p>
          <p className="hm-foot__small">© 2026 uxlabs · 100% local</p>
        </div>
        <nav className="hm-foot__cols" aria-label="Footer">
          <div><h3>Product</h3><a href={pathFor("browse")}>Browse</a><a href={pathFor("tests")}>Workspace</a><a href={pathFor("guide")}>Guide</a><a href={pathFor("docs")}>Docs</a><a href="https://github.com/maxdahal" target="_blank" rel="noopener noreferrer">GitHub<span className="uk-vh"> (opens in a new tab)</span></a></div>
          <div><h3>Methods</h3><a href={pathFor("browse", { browseId: "m-think" })}>Think-aloud test</a><a href={pathFor("browse", { browseId: "m-affinity" })}>Affinity map</a><a href={pathFor("browse", { browseId: "m-heuristic" })}>Heuristic review</a><a href={pathFor("browse", { browseId: "m-journey" })}>Journey map</a></div>
          <div><h3>Templates</h3><a href={pathFor("browse", { browseId: "research-plan" })}>Research plan</a><a href={pathFor("browse", { browseId: "consent" })}>Consent form</a><a href={pathFor("browse", { browseId: "test-script" })}>Test script</a><a href={pathFor("browse", { browseId: "findings" })}>Findings report</a></div>
        </nav>
      </footer>
    </div>
  );
}
