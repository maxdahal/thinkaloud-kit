import type { Study } from "../types";
import type { ShellPage } from "./Workspace";
import { countedSessions } from "../logic";
import { Mark, plural } from "../shared";
import { AppIcon } from "../App";

/* Editorial Bento Homepage:
   1. Optional Continue bar for returning researchers
   2. Centered Editorial Hero
   3. Horizontal 4-Card Showcase Strip + quiet monospace metadata line
   4. Editorial Statement + 3x2 Mixed Bento Grid
   5. Built for real usability workflows (3x2 numbered feature grid)
   6. Export-ready research deliverables (2x2 showcase)
   7. Free today. Growing with you. (2-column comparison)
   8. 2-Column Native <details> FAQ + Minimal Footer */
export function Home({
  activeStudy, liveLabel, onNew, onSample, onContinue, onGo,
}: {
  activeStudy: Study | null;
  liveLabel: string | null;
  onNew: () => void;
  onSample: () => void;
  onContinue: () => void;
  onGo: (p: ShellPage) => void;
}) {
  const resumeTitle = activeStudy?.title && activeStudy.title !== "Untitled study" ? activeStudy.title : "Untitled study";
  const resumeTasks = activeStudy ? activeStudy.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length : 0;
  const resumeDone = activeStudy ? countedSessions(activeStudy).length : 0;
  const resumeStep = !activeStudy
    ? ""
    : liveLabel
      ? `Live session · ${liveLabel}`
      : activeStudy.completedAt
        ? "04 Results · Done"
        : resumeDone > 0
          ? `02 Sessions · ${plural(resumeDone, "session")}`
          : `01 Script · ${plural(resumeTasks, "task")}`;
  const resumeTone = liveLabel ? "live" : activeStudy?.completedAt ? "ok" : "active";

  return (
    <div className={"ed-home" + (activeStudy ? " ed-home--resume" : "")}>
      {/* 1. Optional Continue Bar */}
      {activeStudy && (
        <aside className="home-resume" aria-label="Continue active study">
          <div className="home-resume__info">
            <span className={"sb__status-dot sb__status-dot--" + resumeTone} aria-hidden="true" />
            <b>{resumeTitle}</b>
            <span className="home-resume__meta">{resumeStep}</span>
          </div>
          <button type="button" className="btn btn--tonal btn--small" onClick={onContinue}>Continue →</button>
        </aside>
      )}

      {/* 2. Centered Editorial Hero */}
      <header className="ed-hero">
        <span className="ed-pill">100% Local-First · Free Forever</span>
        <h1>Run moderated usability tests without the enterprise paywall</h1>
        <p className="ed-hero__sub">
          Plan tasks, log timestamped notes and transcripts, sort observations into findings,
          and build evidence-backed personas right in your browser.
        </p>
        <div className="ed-hero__acts">
          <button type="button" className="btn btn--primary" onClick={onNew}>
            Start a new study
          </button>
          <button type="button" className="btn btn--text" onClick={onSample}>
            Explore sample study →
          </button>
        </div>
      </header>

      {/* 3. Horizontal 4-Card Showcase Strip */}
      <section className="ed-sec" aria-label="Core workspace views">
        <div className="ed-show4">
          {/* Card 1: Live Session */}
          <article className="ed-card ed-scard">
            <div className="ed-scard__viz" aria-hidden="true">
              <div className="ed-mini-top">
                <span className="ed-mono-k">TASK 2 OF 4</span>
                <span className="ed-mono-t">02:14</span>
              </div>
              <p className="ed-mini-title">Apply promo code at checkout</p>
              <div className="ed-mini-badges">
                <span className="ed-tag ed-tag--pass">Passed</span>
                <span className="ed-tag ed-tag--struggle">Struggled</span>
                <span className="ed-tag ed-tag--fail">Failed</span>
              </div>
            </div>
            <div className="ed-scard__foot">
              <span className="ed-label-pill">Live Session</span>
            </div>
          </article>

          {/* Card 2: Rainbow Sheet */}
          <article className="ed-card ed-scard">
            <div className="ed-scard__viz" aria-hidden="true">
              <div className="ed-mini-matrix">
                <div className="ed-mm-head">
                  <span /><span>P1</span><span>P2</span><span>P3</span><span>P4</span>
                </div>
                <div className="ed-mm-row">
                  <span className="ed-mono-k">T1</span>
                  <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                </div>
                <div className="ed-mm-row">
                  <span className="ed-mono-k">T2</span>
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="fail" /><Mark o="pass" />
                </div>
              </div>
            </div>
            <div className="ed-scard__foot">
              <span className="ed-label-pill">Rainbow Sheet</span>
            </div>
          </article>

          {/* Card 3: Transcripts & Quotes */}
          <article className="ed-card ed-scard">
            <div className="ed-scard__viz" aria-hidden="true">
              <div className="ed-mini-tr">
                <span className="ed-mono-t">01:42</span>
                <span>P2 · Zoom VTT</span>
              </div>
              <div className="ed-mini-quote">
                “I didn't notice the promo link tucked under the order total.”
              </div>
            </div>
            <div className="ed-scard__foot">
              <span className="ed-label-pill">Transcripts &amp; Quotes</span>
            </div>
          </article>

          {/* Card 4: Evidence-Backed Personas */}
          <article className="ed-card ed-scard">
            <div className="ed-scard__viz" aria-hidden="true">
              <div className="ed-mini-per">
                <span className="per-av per-av--violet ed-mini-av">MC</span>
                <div className="ed-mini-per__txt">
                  <b>Maya Chen</b>
                  <span className="ed-mono-k">3 VERBATIM QUOTES</span>
                </div>
              </div>
              <p className="ed-mini-per__q">“I check shipping before I ever sign in.”</p>
            </div>
            <div className="ed-scard__foot">
              <span className="ed-label-pill">Evidence-Backed Personas</span>
            </div>
          </article>
        </div>

        <p className="ed-meta-line">
          No account required · IndexedDB local storage · Works offline · Merge teammate JSON
        </p>
      </section>

      {/* 4. Editorial Statement + 3x2 Mixed Bento Grid */}
      <section className="ed-sec" aria-labelledby="ed-stmt-h">
        <h2 id="ed-stmt-h" className="ed-statement">
          Move from <span className="ed-inline-pill ed-inline-pill--pri">Script</span> and{" "}
          <span className="ed-inline-pill ed-inline-pill--pass">Sessions</span> to{" "}
          <span className="ed-inline-pill ed-inline-pill--quote">Results</span> in one calm workspace.
        </h2>

        <div className="ed-bento6">
          {/* UI Preview 1: Live Captions */}
          <article className="ed-card ed-bcard">
            <div className="ed-bcard__head">
              <span className="ed-live-k"><span className="rec-dot rec-dot--pulse" aria-hidden="true" />Live Captions</span>
              <span className="ed-tag ed-tag--quote">+ Quote</span>
            </div>
            <div className="ed-bcard__preview" aria-hidden="true">
              <div className="ed-cap-row">
                <span className="ed-mono-t">03:18</span>
                <span>“Where do I switch to step-free routes?”</span>
              </div>
              <div className="ed-cap-row ed-cap-row--dim">
                <span className="ed-mono-t">03:24</span>
                <span>“Oh, it was hidden behind the sliders icon.”</span>
              </div>
            </div>
            <p className="ed-bcard__foot">Browser-native speech-to-text with one-click quote capture.</p>
          </article>

          {/* Principle 1: $0 Forever free */}
          <article className="ed-card ed-bcard ed-bcard--stat">
            <span className="ed-big-mono">$0</span>
            <h3>Forever free</h3>
            <p>No seat limits, monthly tiers, or locked exports. Run as many studies as you need.</p>
          </article>

          {/* UI Preview 2: Round Comparison */}
          <article className="ed-card ed-bcard">
            <div className="ed-bcard__head">
              <span className="ed-bcard__label">Round Comparison</span>
              <span className="ed-tag ed-tag--pass ed-mono-num">+30%</span>
            </div>
            <div className="ed-bcard__preview" aria-hidden="true">
              <div className="ed-cmp-big">
                <span className="ed-mono-num">55%</span>
                <span className="ed-cmp-arr">→</span>
                <strong className="ed-mono-num">85%</strong>
              </div>
              <div className="ed-cmp-mini">
                <span>Accessible filter</span>
                <span className="ed-mono-num ed-txt-pass">20% → 80%</span>
              </div>
              <div className="ed-cmp-mini">
                <span>Departure alert</span>
                <span className="ed-mono-num ed-txt-pass">40% → 100%</span>
              </div>
            </div>
            <p className="ed-bcard__foot">Compare task success, SEQ, and SUS across design rounds.</p>
          </article>

          {/* Principle 2: 4-Step Guided workflow */}
          <article className="ed-card ed-bcard ed-bcard--stat">
            <span className="ed-big-mono">4-Step</span>
            <h3>Guided workflow</h3>
            <p>Move sequentially from script to live session, note sorting, and executive results.</p>
          </article>

          {/* UI Preview 3: Highlight Reel */}
          <article className="ed-card ed-bcard">
            <div className="ed-bcard__head">
              <span className="ed-bcard__label">Highlight Reel</span>
              <span className="ed-tag ed-tag--pri ed-mono-num">3 clips</span>
            </div>
            <div className="ed-bcard__preview" aria-hidden="true">
              <div className="ed-reel-row">
                <span className="ed-reel-chip is-on">▶ P1 · 02:14</span>
                <span className="ed-reel-chip">P2 · 03:48</span>
                <span className="ed-reel-chip">P4 · 01:55</span>
              </div>
              <div className="ed-mini-quote">
                “I scrolled the whole list looking for a wheelchair toggle.”
              </div>
            </div>
            <p className="ed-bcard__foot">Jump straight to the exact timestamp of every finding.</p>
          </article>

          {/* Principle 3: 100% Private in browser */}
          <article className="ed-card ed-bcard ed-bcard--stat">
            <span className="ed-big-mono">100%</span>
            <h3>Private in browser</h3>
            <p>Recordings, notes, and transcripts stay on your device. Nothing is uploaded.</p>
          </article>
        </div>
      </section>

      {/* 5. Built for real usability workflows (3x2 Feature Grid) */}
      <section className="ed-sec" aria-labelledby="ed-wf-h">
        <div className="ed-sec__head">
          <h2 id="ed-wf-h">Built for real usability workflows</h2>
          <p>Every feature is designed to stay quiet while you moderate and fast when you synthesize.</p>
        </div>
        <div className="ed-grid3">
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">01 · SESSIONS</span>
            <h3>Focused live moderating</h3>
            <p>Only the active task stays open. Log notes, record screen and mic locally, mark outcomes, and capture optional 1–7 ease ratings.</p>
          </article>
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">02 · TRANSCRIPTS</span>
            <h3>VTT, SRT &amp; TXT quoting</h3>
            <p>Import transcripts from Zoom, Meet, or Teams and click any spoken line to save a timestamped verbatim quote to a task.</p>
          </article>
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">03 · SYNTHESIS</span>
            <h3>Severity &amp; recommendations</h3>
            <p>Group observations into findings in a master-detail workbench, rate severity from Cosmetic to Critical, and attach concrete fixes.</p>
          </article>
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">04 · PERSONAS</span>
            <h3>Evidence-backed profiles</h3>
            <p>Build research personas grounded in verbatim quotes pulled straight from saved studies, with direct links back to the source session.</p>
          </article>
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">05 · BENCHMARKS</span>
            <h3>SUS, SEQ &amp; round deltas</h3>
            <p>Run the built-in 10-item SUS questionnaire, track post-task ease, and compare pass rates against earlier test rounds.</p>
          </article>
          <article className="ed-card ed-fcard">
            <span className="ed-idx-pill">06 · SEARCH</span>
            <h3>Cross-study repository</h3>
            <p>Search findings, recommendations, and participant quotes across every study stored in your browser without setting up a database.</p>
          </article>
        </div>
      </section>

      {/* 6. Export-ready research deliverables (2x2 Showcase) */}
      <section className="ed-sec" aria-labelledby="ed-deliv-h">
        <div className="ed-sec__head">
          <h2 id="ed-deliv-h">Export-ready research deliverables</h2>
          <p>Share findings with designers, engineers, and stakeholders in the formats they already use.</p>
        </div>
        <div className="ed-grid2">
          <article className="ed-card ed-dcard">
            <div className="ed-dcard__top">
              <h3>16:9 Stakeholder Slide Deck</h3>
              <span className="ed-fmt-pill">HTML / PDF</span>
            </div>
            <p>Self-contained presentation with cover, executive KPIs, Rainbow Sheet, prioritized findings, and participant quotes. Print straight to PDF.</p>
            <div className="ed-dcard__viz" aria-hidden="true">
              <div className="ed-mini-slide">
                <span className="ed-mono-k">SLIDE 02 · OVERVIEW</span>
                <div className="ed-ms-bars">
                  <span style={{ width: "80%" }} /><span style={{ width: "45%" }} /><span style={{ width: "68%" }} />
                </div>
              </div>
            </div>
          </article>

          <article className="ed-card ed-dcard">
            <div className="ed-dcard__top">
              <h3>Rainbow Sheet Matrix</h3>
              <span className="ed-fmt-pill">CSV</span>
            </div>
            <p>Every task, finding, severity rating, recommendation, participant observation, and frequency ratio formatted cleanly for spreadsheets.</p>
            <div className="ed-dcard__viz" aria-hidden="true">
              <div className="ed-mini-csv">
                <span>Task,Finding,Severity,P1,P2,Frequency</span>
                <span>Filter,Hidden behind icon,Critical,02:14,04:12,4/5</span>
              </div>
            </div>
          </article>

          <article className="ed-card ed-dcard">
            <div className="ed-dcard__top">
              <h3>Linear &amp; Jira Issues</h3>
              <span className="ed-fmt-pill">CSV</span>
            </div>
            <p>Turn prioritized usability issues directly into engineering tickets complete with priority, labels, recommendations, and timestamped evidence.</p>
            <div className="ed-dcard__viz" aria-hidden="true">
              <div className="ed-mini-issue">
                <span className="ed-tag ed-tag--fail">Urgent</span>
                <b>Surface step-free toggle in search bar</b>
                <span className="ed-mono-k">4/5</span>
              </div>
            </div>
          </article>

          <article className="ed-card ed-dcard">
            <div className="ed-dcard__top">
              <h3>Markdown &amp; Printable Report</h3>
              <span className="ed-fmt-pill">MD / HTML</span>
            </div>
            <p>Copy a structured research brief to Notion, Slack, or email in one click, or download a standalone print-ready HTML report.</p>
            <div className="ed-dcard__viz" aria-hidden="true">
              <div className="ed-mini-csv">
                <span># Campus Transit Study</span>
                <span>- [Critical] Missed accessibility filter (4/5)</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 7. Two-Column Comparison */}
      <section className="ed-sec" aria-labelledby="ed-cmp-h">
        <div className="ed-sec__head">
          <h2 id="ed-cmp-h">Free today. Growing with you.</h2>
          <p>Everything you need to run moderated tests ships today, with more local research tools planned.</p>
        </div>
        <div className="ed-grid2">
          <article className="ed-card ed-pcard ed-pcard--now">
            <div className="ed-pcard__top">
              <div>
                <h3>Available Now</h3>
                <p className="ed-pcard__sub">Full moderated testing &amp; synthesis toolkit</p>
              </div>
              <span className="ed-price-pill">$0 / forever</span>
            </div>
            <button type="button" className="btn btn--primary ed-pcard__cta" onClick={onNew}>
              Start a new study
            </button>
            <ul className="ed-checklist">
              <li><CheckMark />Unlimited local studies, tasks, and sessions</li>
              <li><CheckMark />Local screen &amp; microphone recording with Highlight Reels</li>
              <li><CheckMark />Live browser captions &amp; VTT / SRT / TXT transcript import</li>
              <li><CheckMark />Rainbow Sheet matrix, SUS &amp; SEQ scoring, round comparison</li>
              <li><CheckMark />Severity ratings, recommendations, and evidence-backed personas</li>
              <li><CheckMark />16:9 slide decks, Linear/Jira CSV, HTML/Markdown reports &amp; JSON backups</li>
            </ul>
          </article>

          <article className="ed-card ed-pcard">
            <div className="ed-pcard__top">
              <div>
                <h3>Coming Soon</h3>
                <p className="ed-pcard__sub">Planned local-first research modules</p>
              </div>
              <span className="ed-fmt-pill">Planned</span>
            </div>
            <ul className="ed-planlist">
              <li><b>Affinity mapping</b><span>Spatial clustering board for larger discovery sets</span></li>
              <li><b>Heuristic evaluation</b><span>Nielsen 10-heuristic audit templates with severity scoring</span></li>
              <li><b>Journey mapping</b><span>Stage-by-stage user flows linked to study evidence</span></li>
              <li><b>Usability metrics calculators</b><span>Confidence intervals, sample size, and completion benchmarks</span></li>
              <li><b>Competitive analysis</b><span>Side-by-side task matrix across competing products</span></li>
            </ul>
          </article>
        </div>
      </section>

      {/* 8. Clean 2-Column FAQ + Minimal Footer */}
      <section className="ed-sec ed-faq" aria-labelledby="ed-faq-h">
        <div className="ed-faq__left">
          <h2 id="ed-faq-h">Your questions, answered</h2>
          <p>New to running think-aloud sessions? Read the short moderating guide before your first participant.</p>
          <button type="button" className="btn" onClick={() => onGo("guide")}>
            Open Guide
          </button>
        </div>

        <div className="ed-faq__list">
          <details className="ed-faq__item">
            <summary>Where is my research data stored?</summary>
            <p>Every study, session, recording, transcript, finding, and persona is stored locally inside your browser using IndexedDB and localStorage. Nothing is sent to an external server.</p>
          </details>
          <details className="ed-faq__item">
            <summary>Does Thinkaloud Kit work offline?</summary>
            <p>Yes. Once loaded, the app is cached by a service worker so you can write scripts, run moderated sessions, sort findings, and export reports without an internet connection.</p>
          </details>
          <details className="ed-faq__item">
            <summary>How do teammates combine notes from the same study?</summary>
            <p>Each observer exports their study JSON backup from Backup &amp; export. Open the main study and pick Merge another observer's notes to combine sessions and observations without losing tasks.</p>
          </details>
          <details className="ed-faq__item">
            <summary>How do I back up or move my workspace to another computer?</summary>
            <p>Open Backup &amp; export in the top bar and download a full workspace backup (.json). You can restore it on another device or browser with conflict protection so existing studies are never silently overwritten.</p>
          </details>
          <details className="ed-faq__item">
            <summary>Why is Thinkaloud Kit completely free?</summary>
            <p>Because everything runs locally in your browser, there are no cloud storage or server bills to pass on. Good usability research tools should not require a $400/month enterprise subscription.</p>
          </details>
        </div>
      </section>

      <footer className="ed-footer">
        <div className="ed-footer__brand">
          <AppIcon />
          <span>Thinkaloud Kit</span>
        </div>
        <nav className="ed-footer__links" aria-label="Footer navigation">
          <button type="button" className="ed-footer__link" onClick={() => onGo("home")}>Home</button>
          <button type="button" className="ed-footer__link" onClick={() => onGo("tests")}>Saved studies</button>
          <button type="button" className="ed-footer__link" onClick={() => onGo("personas")}>Personas</button>
          <button type="button" className="ed-footer__link" onClick={() => onGo("guide")}>Guide</button>
        </nav>
        <p className="ed-footer__note">Stored locally in your browser · Nothing uploaded</p>
      </footer>
    </div>
  );
}

function CheckMark() {
  return (
    <span className="ed-chk" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}
