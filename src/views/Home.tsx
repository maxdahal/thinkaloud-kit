import type { Study } from "../types";
import type { ShellPage } from "./Workspace";
import { countedSessions } from "../logic";
import { Mark, plural } from "../shared";
import { AppIcon } from "../App";

/* Editorial Bento Homepage styled strictly with Material Design 3 tokens:
   1. Optional slim M3 tonal Continue bar
   2. Centered Hero + 4-Card Visual Showcase Strip + monospace metadata & quick jumps
   3. Editorial Statement with inline tonal pills + 3x2 Mixed Bento Grid
   4. Built for real usability workflows (3x2 Feature Grid)
   5. Export-ready research deliverables (2x2 Showcase)
   6. Free today. Growing with you. (2-column comparison)
   7. 2-Column FAQ + Minimal Footer */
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
    <div className="bento-home">
      {/* 1. Optional Continue Bar */}
      {activeStudy && (
        <aside className="home-resume" aria-label="Continue active study">
          <div className="home-resume__info">
            <span className={"sb__status-dot sb__status-dot--" + resumeTone} aria-hidden="true" />
            <b>{resumeTitle}</b>
            <span className="home-resume__meta">{resumeStep}</span>
          </div>
          <button type="button" className="btn btn--tonal btn--small" onClick={onContinue}>Continue</button>
        </aside>
      )}

      {/* 2. Centered Hero + 4-Card Showcase Strip */}
      <section className="bh-sec bh-hero-sec" aria-label="Overview">
        <header className="bh-hero">
          <span className="bh-pill">100% Local-First · Free Forever</span>
          <h1>Run moderated usability tests without the enterprise paywall</h1>
          <p className="bh-hero__sub">
            Plan tasks, log timestamped notes and transcripts, sort observations into findings,
            and build evidence-backed personas right in your browser.
          </p>
          <div className="bh-hero__acts">
            <button type="button" className="btn btn--primary" onClick={onNew}>
              Start a new study
            </button>
            <button type="button" className="btn btn--text" onClick={onSample}>
              Explore sample study →
            </button>
          </div>
        </header>

        <div className="bh-show4">
          <article className="bh-card bh-scard">
            <div className="bh-scard__viz" aria-hidden="true">
              <div className="bh-mini-top">
                <span className="bh-mono-k">TASK 2 OF 4</span>
                <span className="bh-mono-t">02:14</span>
              </div>
              <p className="bh-mini-title">Apply promo code at checkout</p>
              <div className="bh-mini-badges">
                <span className="bh-tag bh-tag--pass">Passed</span>
                <span className="bh-tag bh-tag--struggle">Struggled</span>
                <span className="bh-tag bh-tag--fail">Failed</span>
              </div>
            </div>
            <div className="bh-scard__foot">
              <span className="bh-label-pill">Live Session</span>
            </div>
          </article>

          <article className="bh-card bh-scard">
            <div className="bh-scard__viz" aria-hidden="true">
              <div className="bh-mini-matrix">
                <div className="bh-mm-head">
                  <span /><span>P1</span><span>P2</span><span>P3</span><span>P4</span>
                </div>
                <div className="bh-mm-row">
                  <span className="bh-mono-k">T1</span>
                  <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                </div>
                <div className="bh-mm-row">
                  <span className="bh-mono-k">T2</span>
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="fail" /><Mark o="pass" />
                </div>
              </div>
            </div>
            <div className="bh-scard__foot">
              <span className="bh-label-pill">Rainbow Sheet</span>
            </div>
          </article>

          <article className="bh-card bh-scard">
            <div className="bh-scard__viz" aria-hidden="true">
              <div className="bh-mini-tr">
                <span className="bh-mono-t">01:42</span>
                <span>P2 · Zoom VTT</span>
              </div>
              <div className="bh-mini-quote">
                “I did not notice the promo link tucked under the order total.”
              </div>
            </div>
            <div className="bh-scard__foot">
              <span className="bh-label-pill">Transcripts &amp; Quotes</span>
            </div>
          </article>

          <button type="button" className="bh-card bh-scard bh-scard--link" onClick={() => onGo("personas")}>
            <div className="bh-scard__viz" aria-hidden="true">
              <div className="bh-mini-per">
                <span className="per-av per-av--violet bh-mini-av">MC</span>
                <div className="bh-mini-per__txt">
                  <b>Maya Chen</b>
                  <span className="bh-mono-k">3 VERBATIM QUOTES</span>
                </div>
              </div>
              <p className="bh-mini-per__q">“I check shipping before I ever sign in.”</p>
            </div>
            <div className="bh-scard__foot">
              <span className="bh-label-pill">Evidence-Backed Personas</span>
              <span className="bh-open-cue">Open →</span>
            </div>
          </button>
        </div>

        <p className="bh-meta-line">
          No account required · IndexedDB local storage · Works offline · Merge teammate JSON
        </p>

        {(savedCount > 0 || personaCount > 0) && (
          <div className="bh-jumps" aria-label="Your saved work">
            {savedCount > 0 && (
              <button type="button" className="btn btn--text btn--small" onClick={() => onGo("tests")}>
                Open {plural(savedCount, "saved study", "saved studies")} →
              </button>
            )}
            {personaCount > 0 && (
              <button type="button" className="btn btn--text btn--small" onClick={() => onGo("personas")}>
                Open {plural(personaCount, "persona")} →
              </button>
            )}
          </div>
        )}
      </section>

      {/* 3. Editorial Statement + 3x2 Mixed Bento Grid */}
      <section className="bh-sec" aria-labelledby="bh-stmt-h">
        <h2 id="bh-stmt-h" className="bh-statement">
          Everything you need to go from{" "}
          <span className="bh-inline-pill bh-inline-pill--pri">Script</span> to{" "}
          <span className="bh-inline-pill bh-inline-pill--pass">Sessions</span> to{" "}
          <span className="bh-inline-pill bh-inline-pill--quote">Results</span> without juggling spreadsheets.
        </h2>

        <div className="bh-bento6">
          <article className="bh-card bh-bcard">
            <div className="bh-bcard__head">
              <span className="bh-live-k"><span className="rec-dot rec-dot--pulse" aria-hidden="true" />Live Captions</span>
              <span className="bh-tag bh-tag--quote">+ Quote</span>
            </div>
            <div className="bh-bcard__preview" aria-hidden="true">
              <div className="bh-cap-row">
                <span className="bh-mono-t">03:18</span>
                <span>“Where do I switch to step-free routes?”</span>
              </div>
              <div className="bh-cap-row bh-cap-row--dim">
                <span className="bh-mono-t">03:24</span>
                <span>“Oh, it was hidden behind the sliders icon.”</span>
              </div>
            </div>
            <p className="bh-bcard__foot">Browser-native speech-to-text with one-click quote capture.</p>
          </article>

          <article className="bh-card bh-bcard bh-bcard--stat">
            <span className="bh-big-mono">$0</span>
            <h3>Forever free</h3>
            <p>No seat limits, monthly tiers, or locked exports. Run as many studies as you need.</p>
          </article>

          <article className="bh-card bh-bcard">
            <div className="bh-bcard__head">
              <span className="bh-bcard__label">Round Comparison</span>
              <span className="bh-tag bh-tag--pass bh-mono-num">+30%</span>
            </div>
            <div className="bh-bcard__preview" aria-hidden="true">
              <div className="bh-cmp-big">
                <span className="bh-mono-num">55%</span>
                <span className="bh-cmp-arr">→</span>
                <strong className="bh-mono-num">85%</strong>
              </div>
              <div className="bh-cmp-mini">
                <span>Accessible filter</span>
                <span className="bh-mono-num bh-txt-pass">20% → 80%</span>
              </div>
              <div className="bh-cmp-mini">
                <span>Departure alert</span>
                <span className="bh-mono-num bh-txt-pass">40% → 100%</span>
              </div>
            </div>
            <p className="bh-bcard__foot">Compare task success, SEQ, and SUS across design rounds.</p>
          </article>

          <article className="bh-card bh-bcard bh-bcard--stat">
            <span className="bh-big-mono">4-Step</span>
            <h3>Guided workflow</h3>
            <p>Move sequentially from script to live session, note sorting, and executive results.</p>
          </article>

          <article className="bh-card bh-bcard">
            <div className="bh-bcard__head">
              <span className="bh-bcard__label">Highlight Reel</span>
              <span className="bh-tag bh-tag--pri bh-mono-num">3 clips</span>
            </div>
            <div className="bh-bcard__preview" aria-hidden="true">
              <div className="bh-reel-row">
                <span className="bh-reel-chip is-on">▶ P1 · 02:14</span>
                <span className="bh-reel-chip">P2 · 03:48</span>
                <span className="bh-reel-chip">P4 · 01:55</span>
              </div>
              <div className="bh-mini-quote">
                “I scrolled the whole list looking for a wheelchair toggle.”
              </div>
            </div>
            <p className="bh-bcard__foot">Jump straight to the exact timestamp of every finding.</p>
          </article>

          <article className="bh-card bh-bcard bh-bcard--stat">
            <span className="bh-big-mono">100%</span>
            <h3>Private in browser</h3>
            <p>Recordings, notes, and transcripts stay on your device. Nothing is uploaded.</p>
          </article>
        </div>
      </section>

      {/* 4. Built for real usability workflows (3x2 Feature Grid) */}
      <section className="bh-sec" aria-labelledby="bh-wf-h">
        <div className="bh-sec__head">
          <h2 id="bh-wf-h">Built for real usability workflows</h2>
          <p>Focused while you moderate and fast when you turn raw notes into findings.</p>
        </div>
        <div className="bh-grid3">
          <article className="bh-fcard">
            <span className="bh-idx-pill">01 · SESSIONS</span>
            <h3>Focused live moderating</h3>
            <p>Only the active task stays open. Log notes, record screen and mic locally, mark outcomes, and capture optional 1–7 ease ratings.</p>
          </article>
          <article className="bh-fcard">
            <span className="bh-idx-pill">02 · TRANSCRIPTS</span>
            <h3>VTT, SRT &amp; TXT quoting</h3>
            <p>Import transcripts from Zoom, Meet, or Teams and click any spoken line to save a timestamped verbatim quote to a task.</p>
          </article>
          <article className="bh-fcard">
            <span className="bh-idx-pill">03 · SYNTHESIS</span>
            <h3>Severity &amp; recommendations</h3>
            <p>Group observations into findings in a master-detail workbench, rate severity from Cosmetic to Critical, and attach concrete fixes.</p>
          </article>
          <article className="bh-fcard">
            <span className="bh-idx-pill">04 · BENCHMARKS</span>
            <h3>SUS, SEQ &amp; round deltas</h3>
            <p>Run the built-in 10-item SUS questionnaire, track post-task ease, and compare pass rates against earlier test rounds.</p>
          </article>
          <button type="button" className="bh-fcard bh-fcard--link" onClick={() => onGo("personas")}>
            <div className="bh-fcard__top">
              <span className="bh-idx-pill">05 · PERSONAS</span>
              <span className="bh-open-cue">Open →</span>
            </div>
            <h3>Evidence-backed profiles</h3>
            <p>Build research personas grounded in verbatim quotes pulled straight from saved studies, with direct links back to the source session.</p>
          </button>
          <button type="button" className="bh-fcard bh-fcard--link" onClick={() => onGo("tests")}>
            <div className="bh-fcard__top">
              <span className="bh-idx-pill">06 · SEARCH</span>
              <span className="bh-open-cue">Open →</span>
            </div>
            <h3>Cross-study repository</h3>
            <p>Search findings, recommendations, and participant quotes across every study stored in your browser without setting up a database.</p>
          </button>
        </div>
      </section>

      {/* 5. Export-ready research deliverables (2x2 Showcase) */}
      <section className="bh-sec" aria-labelledby="bh-deliv-h">
        <div className="bh-sec__head">
          <h2 id="bh-deliv-h">Export-ready research deliverables</h2>
          <p>Share findings with designers, engineers, and stakeholders in the formats they already use.</p>
        </div>
        <div className="bh-grid2">
          <article className="bh-card bh-dcard">
            <div className="bh-dcard__top">
              <h3>16:9 Stakeholder Slide Deck</h3>
              <span className="bh-fmt-pill">HTML / PDF</span>
            </div>
            <p>Self-contained presentation with cover, executive KPIs, Rainbow Sheet, prioritized findings, and participant quotes. Print straight to PDF.</p>
            <div className="bh-dcard__viz" aria-hidden="true">
              <div className="bh-mini-slide">
                <span className="bh-mono-k">SLIDE 02 · OVERVIEW</span>
                <div className="bh-ms-bars">
                  <span style={{ width: "80%" }} /><span style={{ width: "45%" }} /><span style={{ width: "68%" }} />
                </div>
              </div>
            </div>
          </article>

          <article className="bh-card bh-dcard">
            <div className="bh-dcard__top">
              <h3>Rainbow Sheet Matrix</h3>
              <span className="bh-fmt-pill">CSV</span>
            </div>
            <p>Every task, finding, severity rating, recommendation, participant observation, and frequency ratio formatted cleanly for spreadsheets.</p>
            <div className="bh-dcard__viz" aria-hidden="true">
              <div className="bh-mini-csv">
                <span>Task,Finding,Severity,P1,P2,Frequency</span>
                <span>Filter,Hidden behind icon,Critical,02:14,04:12,4/5</span>
              </div>
            </div>
          </article>

          <article className="bh-card bh-dcard">
            <div className="bh-dcard__top">
              <h3>Linear &amp; Jira Issues</h3>
              <span className="bh-fmt-pill">CSV</span>
            </div>
            <p>Turn prioritized usability issues directly into engineering tickets complete with priority, labels, recommendations, and timestamped evidence.</p>
            <div className="bh-dcard__viz" aria-hidden="true">
              <div className="bh-mini-issue">
                <span className="bh-tag bh-tag--fail">Urgent</span>
                <b>Surface step-free toggle in search bar</b>
                <span className="bh-mono-k">4/5</span>
              </div>
            </div>
          </article>

          <article className="bh-card bh-dcard">
            <div className="bh-dcard__top">
              <h3>Markdown &amp; Printable Report</h3>
              <span className="bh-fmt-pill">MD / HTML</span>
            </div>
            <p>Copy a structured research brief to Notion, Slack, or email in one click, or download a standalone print-ready HTML report.</p>
            <div className="bh-dcard__viz" aria-hidden="true">
              <div className="bh-mini-csv">
                <span># Campus Transit Study</span>
                <span>- [Critical] Missed accessibility filter (4/5)</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 6. Two-Column Comparison */}
      <section className="bh-sec" aria-labelledby="bh-cmp-h">
        <div className="bh-sec__head">
          <h2 id="bh-cmp-h">Free today. Growing with you.</h2>
          <p>Everything you need to run moderated tests ships today, with more local research tools planned.</p>
        </div>
        <div className="bh-grid2">
          <article className="bh-card bh-pcard bh-pcard--now">
            <div className="bh-pcard__top">
              <div>
                <h3>Available Now</h3>
                <p className="bh-pcard__sub">Full moderated testing &amp; synthesis toolkit</p>
              </div>
              <span className="bh-price-pill">$0 / forever</span>
            </div>
            <button type="button" className="btn btn--primary bh-pcard__cta" onClick={onNew}>
              Start a new study
            </button>
            <ul className="bh-checklist">
              <li><CheckMark />Unlimited local studies, tasks, and sessions</li>
              <li><CheckMark />Local screen &amp; microphone recording with Highlight Reels</li>
              <li><CheckMark />Live browser captions &amp; VTT / SRT / TXT transcript import</li>
              <li><CheckMark />Rainbow Sheet matrix, SUS &amp; SEQ scoring, round comparison</li>
              <li><CheckMark />Severity ratings, recommendations, and evidence-backed personas</li>
              <li><CheckMark />16:9 slide decks, Linear/Jira CSV, HTML/Markdown reports &amp; JSON backups</li>
            </ul>
          </article>

          <article className="bh-card bh-pcard">
            <div className="bh-pcard__top">
              <div>
                <h3>Coming Soon</h3>
                <p className="bh-pcard__sub">Planned local-first research modules</p>
              </div>
              <span className="m3-assist-chip">Planned</span>
            </div>
            <ul className="bh-planlist">
              <li><b>Affinity mapping</b><span>Spatial clustering board for larger discovery sets</span></li>
              <li><b>Heuristic evaluation</b><span>Nielsen 10-heuristic audit templates with severity scoring</span></li>
              <li><b>Journey mapping</b><span>Stage-by-stage user flows linked to study evidence</span></li>
              <li><b>Usability metrics calculators</b><span>Confidence intervals, sample size, and completion benchmarks</span></li>
              <li><b>Competitive analysis</b><span>Side-by-side task matrix across competing products</span></li>
            </ul>
          </article>
        </div>
      </section>

      {/* 7. 2-Column FAQ + Minimal Footer */}
      <section className="bh-sec bh-faq" aria-labelledby="bh-faq-h">
        <div className="bh-faq__left">
          <h2 id="bh-faq-h">Your questions, answered</h2>
          <p>New to running think-aloud sessions? Read the short moderating guide before your first participant.</p>
          <button type="button" className="btn" onClick={() => onGo("guide")}>
            Open Guide
          </button>
        </div>

        <div className="bh-faq__list">
          <details className="bh-faq__item">
            <summary>Where is my research data stored?</summary>
            <p>Every study, session, recording, transcript, finding, and persona is stored locally inside your browser using IndexedDB and localStorage. Nothing is sent to an external server.</p>
          </details>
          <details className="bh-faq__item">
            <summary>Does Thinkaloud Kit work offline?</summary>
            <p>Yes. Once loaded, the app is cached by a service worker so you can write scripts, run moderated sessions, sort findings, and export reports without an internet connection.</p>
          </details>
          <details className="bh-faq__item">
            <summary>How do teammates combine notes from the same study?</summary>
            <p>Each observer exports their study JSON backup from Backup &amp; export. Open the main study and pick Merge a teammate's notes to combine sessions without losing tasks.</p>
          </details>
          <details className="bh-faq__item">
            <summary>How do I back up or move my workspace to another computer?</summary>
            <p>Open Backup &amp; export in the top bar and download a full workspace backup (.json). Restore it on another browser with conflict protection so existing studies are never overwritten silently.</p>
          </details>
          <details className="bh-faq__item">
            <summary>Why is Thinkaloud Kit completely free?</summary>
            <p>Because everything runs locally in your browser, there are no cloud storage or server bills to pass on. Good usability research tools should not require a $400/month enterprise subscription.</p>
          </details>
        </div>
      </section>

      <footer className="bh-footer">
        <div className="bh-footer__brand">
          <AppIcon />
          <span>Thinkaloud Kit</span>
        </div>
        <nav className="bh-footer__links" aria-label="Footer navigation">
          <button type="button" className="bh-footer__link" onClick={() => onGo("home")}>Home</button>
          <button type="button" className="bh-footer__link" onClick={() => onGo("tests")}>Saved studies</button>
          <button type="button" className="bh-footer__link" onClick={() => onGo("personas")}>Personas</button>
          <button type="button" className="bh-footer__link" onClick={() => onGo("guide")}>Guide</button>
        </nav>
        <p className="bh-footer__note">Stored locally in your browser · Nothing uploaded</p>
      </footer>
    </div>
  );
}

function CheckMark() {
  return (
    <span className="bh-chk" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}
