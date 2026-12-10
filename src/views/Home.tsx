import type { Study } from "../types";
import type { ShellPage } from "./Workspace";
import { Mark } from "../shared";
import { AppIcon } from "../App";

/* Visual-first Homepage built strictly with Material Design 3 tokens:
   1. Optional Continue pill (only when an active study has content)
   2. Spacious Centered Hero + Tall 4-Card Visual Strip
   3. Centered Statement + Clean 3x2 Icon Grid
   4. 2x2 Large Visual Deliverables Showcase
   5. Two-Column Comparison ("Free today. Growing with you.")
   6. Compact 2-Column FAQ + Minimal Footer */
export function Home({
  activeStudy, liveLabel, savedCount, personaCount, onNew, onSample, onContinue, onGo,
}: {
  activeStudy: Study | null;
  liveLabel: string | null;
  savedCount: number;
  personaCount: number;
  onNew: () => void;
  onSample: () => void;
  onContinue: () => void;
  onGo: (p: ShellPage) => void;
}) {
  const resumeTitle = activeStudy?.title && activeStudy.title !== "Untitled study" ? activeStudy.title : "Untitled study";
  const resumeTone = liveLabel ? "live" : activeStudy?.completedAt ? "ok" : "active";

  return (
    <div className="home-page">
      {/* 1 & 2. Optional Continue Pill + Spacious Centered Hero + Tall 4-Card Strip */}
      <section className="home-top" aria-label="Overview">
        {activeStudy && (
          <div className="home-continue-wrap">
            <button type="button" className="home-continue" onClick={onContinue}>
              <span className={"sb__status-dot sb__status-dot--" + resumeTone} aria-hidden="true" />
              <span className="home-continue__label">
                Continue &ldquo;{resumeTitle}&rdquo;
              </span>
              <span className="home-continue__arr" aria-hidden="true">→</span>
            </button>
          </div>
        )}

        <header className="home-hero">
          <span className="home-eyebrow">Local-first · Free forever</span>
          <h1 className="home-hero__title">Moderated usability testing, without the paywall.</h1>
          <p className="home-hero__sub">
            Run sessions, sort notes, and export reports privately in your browser.
          </p>
          <div className="home-hero__acts">
            <button type="button" className="btn btn--primary" onClick={onNew}>
              Start a new study
            </button>
            <button type="button" className="btn btn--text" onClick={onSample}>
              Try sample study →
            </button>
          </div>
        </header>

        {/* 3. Tall 4-Card Visual Strip */}
        <div className="home-strip4">
          <article className="home-vcard">
            <div className="home-vcard__stage home-viz-live" aria-hidden="true">
              <span className="home-viz-clock">02:14</span>
              <div className="home-viz-pills">
                <span className="home-tag home-tag--pass">✓ Passed</span>
                <span className="home-tag home-tag--struggle">~ Struggled</span>
                <span className="home-tag home-tag--fail">× Failed</span>
              </div>
            </div>
            <div className="home-vcard__foot">
              <span className="home-pill-label">Live Session</span>
            </div>
          </article>

          <article className="home-vcard">
            <div className="home-vcard__stage home-viz-rainbow" aria-hidden="true">
              <div className="home-matrix">
                <div className="home-matrix__head">
                  <span /><span>P1</span><span>P2</span><span>P3</span><span>P4</span>
                </div>
                <div className="home-matrix__row">
                  <span className="home-matrix__k">T1</span>
                  <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                </div>
                <div className="home-matrix__row">
                  <span className="home-matrix__k">T2</span>
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="fail" /><Mark o="pass" />
                </div>
                <div className="home-matrix__row">
                  <span className="home-matrix__k">T3</span>
                  <Mark o="pass" /><Mark o="struggle" /><Mark o="pass" /><Mark o="pass" />
                </div>
              </div>
            </div>
            <div className="home-vcard__foot">
              <span className="home-pill-label">Rainbow Sheet</span>
            </div>
          </article>

          <article className="home-vcard">
            <div className="home-vcard__stage home-viz-quote" aria-hidden="true">
              <div className="home-quote-card">
                <span className="home-quote-card__time">01:42 · P2</span>
                <span className="home-quote-card__text">
                  “I missed the promo link tucked under the total.”
                </span>
              </div>
            </div>
            <div className="home-vcard__foot">
              <span className="home-pill-label">Quotes</span>
            </div>
          </article>

          <button type="button" className="home-vcard home-vcard--link" onClick={() => onGo("personas")}>
            <div className="home-vcard__stage home-viz-persona" aria-hidden="true">
              <div className="home-per-mock">
                <span className="per-av per-av--violet home-per-mock__av">MC</span>
                <div className="home-per-mock__bars">
                  <span className="home-per-mock__bar home-per-mock__bar--lg" />
                  <span className="home-per-mock__bar home-per-mock__bar--sm" />
                </div>
              </div>
              <span className="home-tag home-tag--quote">3 quotes</span>
            </div>
            <div className="home-vcard__foot">
              <span className="home-pill-label">Personas</span>
              <span className="home-open-arrow" aria-hidden="true">→</span>
            </div>
          </button>
        </div>
      </section>

      {/* 4. Centered Statement + Clean 3x2 Icon Grid */}
      <section className="home-sec" aria-labelledby="home-stmt-h">
        <h2 id="home-stmt-h" className="home-statement">
          From Script to Sessions to Results in one calm workspace.
        </h2>

        <div className="home-icons6">
          <article className="home-icard">
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5v4.5l3 2" />
              </svg>
            </span>
            <h3 className="home-icard__title">Live Sessions</h3>
            <span className="home-icard__cap">One task open at a time.</span>
          </article>

          <article className="home-icard">
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="6" width="13" height="12" rx="2.5" />
                <path d="M16 10l5-3v10l-5-3" />
              </svg>
            </span>
            <h3 className="home-icard__title">Local Recording</h3>
            <span className="home-icard__cap">Screen and mic saved in browser.</span>
          </article>

          <article className="home-icard">
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6h16M4 12h11M4 18h8" />
                <path d="M17 15.5l2 2 3.5-4" />
              </svg>
            </span>
            <h3 className="home-icard__title">Transcripts</h3>
            <span className="home-icard__cap">One-click quotes from VTT or SRT.</span>
          </article>

          <article className="home-icard">
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
                <path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15" />
              </svg>
            </span>
            <h3 className="home-icard__title">Rainbow Sheets</h3>
            <span className="home-icard__cap">Auto-built from your session marks.</span>
          </article>

          <button type="button" className="home-icard home-icard--link" onClick={() => onGo("personas")}>
            {personaCount > 0 && <span className="home-icard__count">{personaCount}</span>}
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8.5" r="3.5" />
                <path d="M5 19c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8" />
              </svg>
            </span>
            <h3 className="home-icard__title">Personas</h3>
            <span className="home-icard__cap">Backed by real participant quotes.</span>
          </button>

          <button type="button" className="home-icard home-icard--link" onClick={() => onGo("tests")}>
            {savedCount > 0 && <span className="home-icard__count">{savedCount}</span>}
            <span className="home-icard__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
              </svg>
            </span>
            <h3 className="home-icard__title">Saved Studies</h3>
            <span className="home-icard__cap">Search findings across every test.</span>
          </button>
        </div>
      </section>

      {/* 5. 2x2 Large Visual Deliverables Showcase */}
      <section className="home-sec" aria-labelledby="home-deliv-h">
        <h2 id="home-deliv-h" className="home-heading">Export-ready deliverables</h2>

        <div className="home-deliv4">
          <article className="home-dcard">
            <div className="home-dcard__stage" aria-hidden="true">
              <div className="home-mock-slide">
                <span className="home-mock-k">SLIDE 02 · RESULTS</span>
                <div className="home-mock-bars">
                  <div className="home-mock-bar-row">
                    <span className="home-mock-bar-track"><span style={{ width: "84%" }} /></span>
                    <span className="home-mock-num">84%</span>
                  </div>
                  <div className="home-mock-bar-row">
                    <span className="home-mock-bar-track"><span style={{ width: "58%" }} /></span>
                    <span className="home-mock-num">58%</span>
                  </div>
                  <div className="home-mock-bar-row">
                    <span className="home-mock-bar-track"><span style={{ width: "92%" }} /></span>
                    <span className="home-mock-num">92%</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="home-dcard__foot">
              <h3 className="home-dcard__title">16:9 Slide Deck</h3>
              <span className="home-fmt-pill">HTML / PDF</span>
            </div>
          </article>

          <article className="home-dcard">
            <div className="home-dcard__stage" aria-hidden="true">
              <div className="home-mock-sheet">
                <div className="home-mock-sheet__head">
                  <span>Task</span><span>P1</span><span>P2</span><span>P3</span><span>Rate</span>
                </div>
                <div className="home-mock-sheet__row">
                  <span>Checkout</span><Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><span className="home-mock-num">2/3</span>
                </div>
                <div className="home-mock-sheet__row">
                  <span>Promo code</span><Mark o="fail" /><Mark o="struggle" /><Mark o="fail" /><span className="home-mock-num">0/3</span>
                </div>
              </div>
            </div>
            <div className="home-dcard__foot">
              <h3 className="home-dcard__title">Rainbow Sheet</h3>
              <span className="home-fmt-pill">CSV</span>
            </div>
          </article>

          <article className="home-dcard">
            <div className="home-dcard__stage" aria-hidden="true">
              <div className="home-mock-issues">
                <div className="home-mock-issue">
                  <span className="home-tag home-tag--fail">Urgent</span>
                  <span className="home-mock-issue__txt">Surface promo code input</span>
                  <span className="home-mock-num">4/5</span>
                </div>
                <div className="home-mock-issue">
                  <span className="home-tag home-tag--struggle">High</span>
                  <span className="home-mock-issue__txt">Clarify guest shipping total</span>
                  <span className="home-mock-num">3/5</span>
                </div>
              </div>
            </div>
            <div className="home-dcard__foot">
              <h3 className="home-dcard__title">Linear &amp; Jira Issues</h3>
              <span className="home-fmt-pill">CSV</span>
            </div>
          </article>

          <article className="home-dcard">
            <div className="home-dcard__stage" aria-hidden="true">
              <div className="home-mock-md">
                <span className="home-mock-md__h"># Checkout Flow Study</span>
                <span className="home-mock-md__line">## Top findings</span>
                <span className="home-mock-md__line">- [Critical] Hidden promo link (4/5)</span>
                <span className="home-mock-md__line">- [Major] Unclear delivery estimate (3/5)</span>
              </div>
            </div>
            <div className="home-dcard__foot">
              <h3 className="home-dcard__title">Markdown Report</h3>
              <span className="home-fmt-pill">MD / HTML</span>
            </div>
          </article>
        </div>
      </section>

      {/* 6. Two-Column Comparison */}
      <section className="home-sec" aria-labelledby="home-cmp-h">
        <h2 id="home-cmp-h" className="home-heading">Free today. Growing with you.</h2>

        <div className="home-compare">
          <article className="home-ccard home-ccard--now">
            <div className="home-ccard__head">
              <h3>Available Now</h3>
              <span className="home-price-pill">$0</span>
            </div>
            <button type="button" className="btn btn--primary home-ccard__cta" onClick={onNew}>
              Start a new study
            </button>
            <ul className="home-checklist">
              <li><CheckMark />Unlimited studies</li>
              <li><CheckMark />Local recording &amp; captions</li>
              <li><CheckMark />Rainbow Sheets &amp; severity</li>
              <li><CheckMark />Evidence-backed personas</li>
              <li><CheckMark />All exports &amp; JSON backups</li>
            </ul>
          </article>

          <article className="home-ccard home-ccard--soon">
            <div className="home-ccard__head">
              <h3>Coming Soon</h3>
              <span className="home-chip">Planned</span>
            </div>
            <ul className="home-planlist">
              <li>Affinity mapping</li>
              <li>Heuristic evaluation</li>
              <li>Journey mapping</li>
              <li>Usability calculators</li>
              <li>Competitive analysis</li>
            </ul>
          </article>
        </div>
      </section>

      {/* 7. Compact 2-Column FAQ + Minimal Footer */}
      <section className="home-sec home-faq" aria-labelledby="home-faq-h">
        <div className="home-faq__left">
          <h2 id="home-faq-h">Questions?</h2>
          <button type="button" className="btn" onClick={() => onGo("guide")}>
            Open Guide
          </button>
        </div>

        <div className="home-faq__list">
          <details className="home-faq__item">
            <summary>Where is data stored?</summary>
            <p>Everything stays locally in your browser using IndexedDB and localStorage, with nothing uploaded.</p>
          </details>
          <details className="home-faq__item">
            <summary>Works offline?</summary>
            <p>Yes, the app caches locally so you can run sessions and export reports without an internet connection.</p>
          </details>
          <details className="home-faq__item">
            <summary>Team sharing?</summary>
            <p>Export a study JSON backup and merge it into the main study to combine teammate notes safely.</p>
          </details>
          <details className="home-faq__item">
            <summary>Why free?</summary>
            <p>Because all data lives in your browser, there are no server bills or monthly subscriptions.</p>
          </details>
        </div>
      </section>

      <footer className="home-footer">
        <div className="home-footer__brand">
          <AppIcon />
          <span>Thinkaloud Kit</span>
        </div>
        <nav className="home-footer__links" aria-label="Footer navigation">
          <button type="button" className="home-footer__link" onClick={() => onGo("home")}>Home</button>
          <button type="button" className="home-footer__link" onClick={() => onGo("tests")}>Saved studies</button>
          <button type="button" className="home-footer__link" onClick={() => onGo("personas")}>Personas</button>
          <button type="button" className="home-footer__link" onClick={() => onGo("guide")}>Guide</button>
        </nav>
        <span className="home-footer__note">100% local · Offline ready</span>
      </footer>
    </div>
  );
}

function CheckMark() {
  return (
    <span className="home-chk" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}
