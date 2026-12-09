import type { Study } from "../types";
import { countedSessions } from "../logic";
import { Mark, plural } from "../shared";

/* Calm, editorial Apple HIG Homepage: clear primary entry, optional Continue bar for
   returning researchers, tactile product preview, 4-step strip, and 3-column overview. */
export function Home({
  activeStudy, liveLabel, onNew, onSample, onContinue,
}: {
  activeStudy: Study | null;
  liveLabel: string | null;
  onNew: () => void;
  onSample: () => void;
  onContinue: () => void;
}) {
  const resumeTitle = activeStudy?.title && activeStudy.title !== "Untitled study" ? activeStudy.title : "Untitled test";
  const resumeTasks = activeStudy ? activeStudy.tasks.filter((t) => t.title.trim() || t.prompt.trim()).length : 0;
  const resumeDone = activeStudy ? countedSessions(activeStudy).length : 0;
  const resumeStep = !activeStudy
    ? ""
    : liveLabel
      ? `Session ${liveLabel} in progress`
      : activeStudy.completedAt
        ? "Step 4 of 4 · Results"
        : resumeDone > 0
          ? `Step 2 of 4 · ${plural(resumeDone, "session")}`
          : `Step 1 of 4 · ${plural(resumeTasks, "task")}`;
  const resumeTone = liveLabel ? "live" : activeStudy?.completedAt ? "ok" : "active";

  return (
    <div className={"home-canvas" + (activeStudy ? " home-canvas--resume" : "")}>
      {activeStudy && (
        <aside className="home-resume" aria-label="Continue active test">
          <div className="home-resume__info">
            <span className={"sb__status-dot sb__status-dot--" + resumeTone} aria-hidden="true" />
            <b>{resumeTitle}</b>
            <span className="home-resume__meta">{resumeStep}</span>
          </div>
          <button type="button" className="btn btn--small" onClick={onContinue}>Continue →</button>
        </aside>
      )}

      <header className="home-hero-split">
        <div className="home-hero">
          <h1>Run usability tests without losing track</h1>
          <p>
            A free, local workspace for moderated usability research. Plan tasks, capture
            timestamped notes and transcripts, sort findings, and build personas in your browser.
          </p>

          <div className="home-cta">
            <button type="button" className="btn btn--primary" onClick={onNew}>
              + Start a new test
            </button>
            <button type="button" className="btn" onClick={onSample}>
              Explore sample study
            </button>
          </div>
        </div>

        {/* Quiet, tactile product preview using real Light & Dark theme tokens */}
        <div className="hprev" aria-hidden="true">
          <div className="hprev__bar">
            <span className="hprev__dots"><i /><i /><i /></span>
            <span className="hprev__title">Checkout Flow v2</span>
            <span className="hprev__pill">5 sessions</span>
          </div>

          <div className="hprev__body">
            <div className="hprev__kpis">
              <div><b>67%</b><span>Pass rate</span></div>
              <div><b>5</b><span>Participants</span></div>
              <div><b>4</b><span>Findings</span></div>
            </div>

            <div className="hprev__sheet">
              <div className="hprev__srow">
                <span className="hprev__task">1. Find shipping cost</span>
                <span className="hprev__marks">
                  <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" /><Mark o="pass" />
                </span>
                <span className="hprev__pct">80%</span>
              </div>
              <div className="hprev__srow">
                <span className="hprev__task">2. Apply promo code</span>
                <span className="hprev__marks">
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="fail" /><Mark o="pass" /><Mark o="fail" />
                </span>
                <span className="hprev__pct">20%</span>
              </div>
              <div className="hprev__srow">
                <span className="hprev__task">3. Complete checkout</span>
                <span className="hprev__marks">
                  <Mark o="pass" /><Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                </span>
                <span className="hprev__pct">80%</span>
              </div>
            </div>

            <div className="hprev__finding">
              <div className="hprev__fhead">
                <span className="sev-tag sev-tag--4">Critical</span>
                <b>Promo field hidden under order summary</b>
                <span className="hprev__fcnt">4 / 5</span>
              </div>
              <div className="hprev__quote">
                <time>02:14</time>
                <span>“I didn't notice the link under the total.”</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="home-strip" aria-label="Four-step workflow">
        <ol className="home-steps">
          <li className="home-step">
            <div className="home-step__h">
              <span className="home-step__n" aria-hidden="true">1</span>
              <b>Script</b>
              <span className="home-step__arr" aria-hidden="true">→</span>
            </div>
            <p>Write tasks to read aloud.</p>
          </li>
          <li className="home-step">
            <div className="home-step__h">
              <span className="home-step__n" aria-hidden="true">2</span>
              <b>Sessions</b>
              <span className="home-step__arr" aria-hidden="true">→</span>
            </div>
            <p>Log notes one task at a time.</p>
          </li>
          <li className="home-step">
            <div className="home-step__h">
              <span className="home-step__n" aria-hidden="true">3</span>
              <b>Sort notes</b>
              <span className="home-step__arr" aria-hidden="true">→</span>
            </div>
            <p>Group observations into clear findings.</p>
          </li>
          <li className="home-step">
            <div className="home-step__h">
              <span className="home-step__n" aria-hidden="true">4</span>
              <b>Results</b>
            </div>
            <p>Review outcomes and export your report.</p>
          </li>
        </ol>
      </section>

      <section className="home-pillars" aria-label="Core capabilities">
        <div className="home-pillar">
          <h2>Live &amp; post-session capture</h2>
          <p>Timestamped notes, live captions, and VTT/SRT transcript quoting.</p>
        </div>
        <div className="home-pillar">
          <h2>Synthesis &amp; personas</h2>
          <p>Severity ratings, Rainbow Sheets, and quote-backed persona cards.</p>
        </div>
        <div className="home-pillar">
          <h2>Private &amp; export-ready</h2>
          <p>Stays in your browser. Export Markdown, CSV, 16:9 decks, or JSON backups.</p>
        </div>
      </section>

      <footer className="home-meta" aria-label="Privacy and storage">
        <span><LockIcon />Private in your browser</span>
        <span><MergeIcon />Merge teammate backups</span>
        <span><ExportIcon />Free forever, no account needed</span>
      </footer>
    </div>
  );
}

const ico = { viewBox: "0 0 20 20", width: 14, height: 14, fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
function LockIcon() { return <svg {...ico}><rect x="4.5" y="9" width="11" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>; }
function MergeIcon() { return <svg {...ico}><circle cx="6" cy="5.5" r="2" /><circle cx="14" cy="5.5" r="2" /><circle cx="10" cy="14.5" r="2" /><path d="M6 7.5v1.5a3 3 0 0 0 3 3h1M14 7.5v1.5a3 3 0 0 1-3 3h-1" /></svg>; }
function ExportIcon() { return <svg {...ico}><path d="M10 3v9M6.5 6.5 10 3l3.5 3.5" /><path d="M4 12.5v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" /></svg>; }
