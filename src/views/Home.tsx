import { useId, useState, type KeyboardEvent } from "react";
import { AbTestCalculator, ContrastChecker, QuestionChecker, RiceScorer } from "uxlabs";
import type { ShellPage } from "./Workspace";
import { METHODS, methodName, type Method } from "../works";
import { MethodIcon, Wordmark } from "../ui";
import { type Item } from "./Library";
import { CATALOG_COUNTS } from "./Browse";
import { pathFor } from "../route";
import { plural } from "../shared";

/* Homepage — Crisp Vercel / Apple minimalist layout:
   centered monochrome hero → hairline live tool workbench → Continue (only with work)
   → 3-column hairline spec grid → 7 research methods → npm package band → FAQ → footer. */

const EXPORTS: Record<Method, string[]> = {
  think: ["Slides", "Rainbow CSV", "Issues CSV", "Report"],
  affinity: ["Markdown"],
  heuristic: ["Markdown"],
  journey: ["Markdown"],
  personas: ["HTML", "Markdown"],
  calc: [],
  comp: ["Markdown table"],
};

const DEMOS = [
  { id: "contrast", label: "Contrast", browseId: "contrast", docId: "contrast-checker" },
  { id: "questions", label: "Questions", browseId: "question-check", docId: "question-checker" },
  { id: "ab", label: "A/B test", browseId: "ab-test", docId: "ab-test-calculator" },
  { id: "rice", label: "RICE", browseId: "rice", docId: "rice-scorer" },
] as const;

type DemoId = (typeof DEMOS)[number]["id"];

export function Home({ items, onNewAny, onSample, onGo, onPick }: {
  items: Item[];
  onNewAny: () => void;
  onSample: () => void;
  onGo: (p: ShellPage) => void;
  onPick: (m: Method) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [demo, setDemo] = useState<DemoId>("contrast");
  const tabBase = useId();
  const ongoing = items.filter((i) => !i.done && !i.sample);
  const recent = ongoing.slice(0, 3);
  const activeDemo = DEMOS.find((d) => d.id === demo) ?? DEMOS[0];

  const copyInstall = async () => {
    try { await navigator.clipboard.writeText("npm install uxlabs"); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };

  const onDemoKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const ids = DEMOS.map((d) => d.id);
    const idx = ids.indexOf(demo);
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % ids.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + ids.length) % ids.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ids.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setDemo(ids[next]);
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')?.[next]?.focus();
  };

  const spaGo = (e: React.MouseEvent<HTMLAnchorElement>, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    history.pushState(null, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo(0, 0);
  };

  return (
    <div className="uk-home hm">
      <section className="hm-hero" aria-labelledby="hm-h1">
        <a className="hm-badge" href={pathFor("docs")} onClick={(e) => { e.preventDefault(); onGo("docs"); }}>
          <span className="hm-badge__ver">uxlabs 0.1</span>
          <span>React package now on npm</span>
          <span aria-hidden="true">→</span>
        </a>

        <h1 id="hm-h1">
          UX research tools.
          <br />
          <span className="hm-hero__muted">No account. Runs locally.</span>
        </h1>

        <p className="hm-hero__sub">
          {CATALOG_COUNTS.tool} interactive tools, {CATALOG_COUNTS.template} templates, and {CATALOG_COUNTS.method} study workflows that run in your browser. Nothing is tracked or uploaded. Your notes, recordings, and studies stay on this device.
        </p>

        <div className="hm-hero__acts">
          <a className="btn btn--primary hm-btn" href={pathFor("browse")} onClick={(e) => spaGo(e, pathFor("browse"))}>
            Browse all components<span aria-hidden="true">→</span>
          </a>
          <button type="button" className="btn btn--outlined hm-btn" onClick={onNewAny}>Start a study</button>
          <button type="button" className="hm-cmdchip" onClick={copyInstall} aria-label="Copy npm install uxlabs">
            <code>$ npm install uxlabs</code>
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>

        <ul className="hm-trust" aria-label="Privacy guarantees">
          <li>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="17" y1="8" x2="22" y2="13" /><line x1="22" y1="8" x2="17" y2="13" /></svg>
            <span>No account needed</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
            <span>No tracking or analytics</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M2 20h20" /></svg>
            <span>Stays on your device</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            <span>Works offline</span>
          </li>
        </ul>

        <div className="hm-bench">
          <div className="hm-bench__bar">
            <div className="hm-bench__tabs" role="tablist" aria-label="Try a live tool">
              {DEMOS.map((d) => (
                <button
                  key={d.id}
                  id={`${tabBase}-${d.id}`}
                  type="button"
                  role="tab"
                  tabIndex={demo === d.id ? 0 : -1}
                  aria-selected={demo === d.id}
                  className={demo === d.id ? "is-on" : ""}
                  onClick={() => setDemo(d.id)}
                  onKeyDown={onDemoKey}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="hm-bench__links">
              <a className="uk-link" href={pathFor("browse", { browseId: activeDemo.browseId })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: activeDemo.browseId }))}>
                Full page
              </a>
              <span aria-hidden="true">·</span>
              <a className="uk-link" href={pathFor("docs", { docId: activeDemo.docId })} onClick={(e) => spaGo(e, pathFor("docs", { docId: activeDemo.docId }))}>
                React docs →
              </a>
            </div>
          </div>
          <div className="hm-bench__body" role="tabpanel" aria-labelledby={`${tabBase}-${activeDemo.id}`}>
            {demo === "contrast" && <ContrastChecker defaultForeground="#0A0A0A" defaultBackground="#FFFFFF" />}
            {demo === "questions" && <QuestionChecker />}
            {demo === "ab" && <AbTestCalculator />}
            {demo === "rice" && <RiceScorer />}
          </div>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="hm-cont" aria-labelledby="cont-h">
          <div className="hm-cont__head">
            <div className="hm-cont__title">
              <span className={"uk-dot " + (recent.some((r) => r.status?.tone === "live") ? "uk-dot--live" : "uk-dot--active")} aria-hidden="true" />
              <h2 id="cont-h">Pick up where you left off</h2>
              <span className="hm-cont__badge">{plural(ongoing.length, "in progress", "in progress")}</span>
            </div>
            <button type="button" className="uk-link" onClick={() => onGo("tests")}>
              {ongoing.length > recent.length ? `All ${ongoing.length} in Workspace →` : "Open Workspace →"}
            </button>
          </div>
          {recent.length === 1 ? (
            <button type="button" className="hm-cont__card hm-cont__card--one" data-m={recent[0].method} onClick={recent[0].open}>
              <span className="uk-mlabel__ic" data-m={recent[0].method}><MethodIcon m={recent[0].method} size={16} /></span>
              <span className="hm-cont__info">
                <b>{recent[0].title}</b>
                <span>{methodName(recent[0].method)} · {recent[0].meta}</span>
              </span>
              {recent[0].progress && (
                <span className="hm-cont__prog">
                  <span className="uk-prog__bar"><span style={{ width: `${Math.round(recent[0].progress.value * 100)}%` }} /></span>
                  <span>{recent[0].progress.label}</span>
                </span>
              )}
              <span className="btn btn--primary btn--small hm-cont__cta" aria-hidden="true">Continue →</span>
            </button>
          ) : (
            <div className={"hm-cont__grid hm-cont__grid--" + recent.length}>
              {recent.map((i) => (
                <button key={i.key} type="button" className="hm-cont__card" data-m={i.method} onClick={i.open}>
                  <span className="hm-cont__top">
                    <span className="uk-mlabel__ic" data-m={i.method}><MethodIcon m={i.method} size={15} /></span>
                    <span className="hm-cont__go" aria-hidden="true">Continue →</span>
                  </span>
                  <b className="hm-cont__name">{i.title}</b>
                  <span className="hm-cont__meta">{i.meta}</span>
                  {i.progress && (
                    <span className="hm-cont__foot">
                      <span className="uk-prog__bar"><span style={{ width: `${Math.round(i.progress.value * 100)}%` }} /></span>
                      <span>{i.progress.label}</span>
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="hm-specs" aria-label="Privacy and offline overview">
        <div className="hm-spec">
          <b className="hm-spec__val">0</b>
          <h2>Accounts or logins</h2>
          <p>Open the site and start working. There is no sign-up form, no trial timer, and no paywall.</p>
        </div>
        <div className="hm-spec">
          <b className="hm-spec__val">0 B</b>
          <h2>Data sent off your device</h2>
          <p>There is no backend database and no analytics script. Notes, transcripts, and session recordings stay in your browser.</p>
        </div>
        <div className="hm-spec">
          <b className="hm-spec__val">100%</b>
          <h2>Local and offline ready</h2>
          <p>Keep working without internet and export studies to HTML reports, slides, CSV, Markdown, or JSON backups whenever you want.</p>
        </div>
      </section>

      <section className="hm-sec" aria-labelledby="hm-methods">
        <div className="hm-sec__head">
          <div>
            <p className="hm-index">Workspace</p>
            <h2 id="hm-methods" className="hm-h2">Seven research methods</h2>
            <p className="hm-sub">Pick a method to start. Your work saves in your browser, newest first.</p>
          </div>
          <button type="button" className="uk-link" onClick={onSample}>Load sample studies →</button>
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
          <p className="hm-index">React package</p>
          <h2 id="hm-pkg" className="hm-h2">Use the tools in your own React app</h2>
          <p className="hm-sub">All nine checkers and calculators are on npm as <code>uxlabs</code>. The package has no third-party dependencies, scopes its styles to <code>.uxl</code>, and exports plain calculation functions that work on the server.</p>
          <div className="hm-pkg__cmd">
            <code>npm install uxlabs</code>
            <button type="button" className="bx-act" onClick={copyInstall}>{copied ? "Copied" : "Copy"}</button>
          </div>
          <div className="hm-pkg__acts">
            <a className="btn btn--primary" href={pathFor("docs")} onClick={(e) => { e.preventDefault(); onGo("docs"); }}>Read the docs →</a>
            <a className="btn btn--outlined" href="https://www.npmjs.com/package/uxlabs" target="_blank" rel="noopener noreferrer">View on npm ↗<span className="uk-vh"> (opens in a new tab)</span></a>
          </div>
        </div>
        <div className="hm-pkg__code hm-pkg__code--term" aria-label="Example code">
          <div className="hm-term__top" aria-hidden="true">
            <span className="hm-term__file">app/contrast/page.tsx</span>
            <span className="hm-term__lang">TSX</span>
          </div>
          <pre><code>{`import { ContrastChecker, susScore } from "uxlabs";
import "uxlabs/styles.css";

export default function Tool() {
  return <ContrastChecker />;
}`}</code></pre>
        </div>
      </section>

      <section className="hm-sec hm-faq" aria-labelledby="hm-faq">
        <div className="hm-faq__side">
          <p className="hm-index">FAQ</p>
          <h2 id="hm-faq" className="hm-h2">Common questions</h2>
          <p className="hm-sub">Details on privacy, offline use, and reusing the templates and components.</p>
          <button type="button" className="btn btn--outlined" onClick={() => onGo("guide")}>Open the Guide</button>
        </div>
        <div className="uk-card uk-faq__list">
          {[
            ["Do you collect or record any of my data?", "No. There is no server behind this site and no analytics script running in the background. Your notes, participant names, and recordings stay in your browser on this device."],
            ["Do I need an account?", "No. Open any tool, template, or study workflow and start using it right away. Everything is free with no paid tier."],
            ["How do I keep a copy or move to another computer?", "Use Back up in the top bar to save your studies as a JSON file, then import that file on another browser whenever you need it."],
            ["Does it work offline?", "Yes. Once the page loads, you can run sessions, take notes, and export reports without an internet connection."],
            ["What can I record in a session?", "Audio, your screen, or the camera. Recordings stay in this browser and are never uploaded anywhere."],
            ["Can I use these tools in my own React app?", "Yes. Install the uxlabs package from npm to drop any of the nine checkers and calculators into a React project, or import the calculation functions on their own."],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}<span aria-hidden="true">+</span></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="hm-foot">
        <div className="hm-foot__brand">
          <Wordmark />
          <p>Free UX research tools.<br />No account, no tracking, stored locally on your device.</p>
          <p className="hm-foot__small">Built by Manahari Dahal · © 2026</p>
        </div>
        <nav className="hm-foot__cols" aria-label="Footer">
          <div><h3>Product</h3><a href={pathFor("browse")} onClick={(e) => spaGo(e, pathFor("browse"))}>Browse</a><a href={pathFor("learn")} onClick={(e) => spaGo(e, pathFor("learn"))}>Learn UX</a><a href={pathFor("tests")} onClick={(e) => { e.preventDefault(); onGo("tests"); }}>Workspace</a><a href={pathFor("guide")} onClick={(e) => { e.preventDefault(); onGo("guide"); }}>Guide</a><a href={pathFor("docs")} onClick={(e) => { e.preventDefault(); onGo("docs"); }}>Docs</a><a href="https://github.com/maxdahal" target="_blank" rel="noopener noreferrer">GitHub<span className="uk-vh"> (opens in a new tab)</span></a></div>
          <div><h3>Methods</h3><a href={pathFor("browse", { browseId: "m-think" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "m-think" }))}>Think-aloud test</a><a href={pathFor("browse", { browseId: "m-affinity" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "m-affinity" }))}>Affinity map</a><a href={pathFor("browse", { browseId: "m-heuristic" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "m-heuristic" }))}>Heuristic review</a><a href={pathFor("browse", { browseId: "m-journey" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "m-journey" }))}>Journey map</a></div>
          <div><h3>Templates</h3><a href={pathFor("browse", { browseId: "research-plan" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "research-plan" }))}>Research plan</a><a href={pathFor("browse", { browseId: "consent" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "consent" }))}>Consent form</a><a href={pathFor("browse", { browseId: "test-script" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "test-script" }))}>Test script</a><a href={pathFor("browse", { browseId: "findings" })} onClick={(e) => spaGo(e, pathFor("browse", { browseId: "findings" }))}>Findings report</a></div>
        </nav>
      </footer>
    </div>
  );
}
