import type { Study } from "../types";
import type { ShellPage } from "./Workspace";
import { countedSessions } from "../logic";
import { Mark, plural } from "../shared";
import { AppIcon } from "../App";

/* Material Design 3 (M3) Toolkit Hub Homepage:
   - Aligned to one shared container rail with the Top App Bar
   - Plain, anti-slop copy (no eyebrows, no virtue words, verb+object CTAs, concrete nouns)
   - Every card carries an icon or compact live-styled M3 UI fragment */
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
        ? "Step 4 · Results"
        : resumeDone > 0
          ? `Step 2 · ${plural(resumeDone, "session")}`
          : `Step 1 · ${plural(resumeTasks, "task")}`;
  const resumeTone = liveLabel ? "live" : activeStudy?.completedAt ? "ok" : "active";

  return (
    <div className="m3-home">
      {activeStudy && (
        <aside className="home-resume" aria-label="Continue active study">
          <div className="home-resume__info">
            <span className={"sb__status-dot sb__status-dot--" + resumeTone} aria-hidden="true" />
            <b>{resumeTitle}</b>
            <span className="home-resume__meta">{resumeStep}</span>
          </div>
          <button type="button" className="btn btn--tonal btn--small" onClick={onContinue}>Continue study</button>
        </aside>
      )}

      {/* Hero */}
      <header className="m3-hero">
        <h1>Usability testing tools in your browser</h1>
        <p className="m3-hero__sub">
          Write task scripts, log timestamped notes, sort findings, and build quote-backed personas.
          Free, offline-ready, and saved locally in IndexedDB with no account.
        </p>
        <div className="m3-hero__acts">
          <button type="button" className="btn btn--primary" onClick={onNew}>
            Start a study
          </button>
          <button type="button" className="btn" onClick={onSample}>
            Open sample study
          </button>
        </div>
      </header>

      {/* Research Workspaces */}
      <section className="m3-section" aria-labelledby="m3-tools-h">
        <div className="m3-section__head">
          <h2 id="m3-tools-h">Research workspaces</h2>
          <p>Open saved studies or build user personas from session quotes.</p>
        </div>

        <div className="m3-tools-primary">
          <button type="button" className="m3-tool-card" onClick={() => onGo("tests")}>
            <div className="m3-tool-card__top">
              <span className="m3-tool-icon m3-tool-icon--pri" aria-hidden="true">
                <StudiesIcon />
              </span>
              <span className="m3-tool-count">
                {savedCount > 0 ? plural(savedCount, "saved study", "saved studies") : "0 saved"}
              </span>
            </div>
            <div className="m3-tool-card__body">
              <h3>Usability Studies</h3>
              <p>Plan scripts, record live sessions with captions, group findings, and export decks.</p>
            </div>
            <span className="m3-tool-card__foot">Open saved studies</span>
          </button>

          <button type="button" className="m3-tool-card" onClick={() => onGo("personas")}>
            <div className="m3-tool-card__top">
              <span className="m3-tool-icon m3-tool-icon--sec" aria-hidden="true">
                <PersonasIcon />
              </span>
              <span className="m3-tool-count">
                {personaCount > 0 ? plural(personaCount, "persona") : "0 saved"}
              </span>
            </div>
            <div className="m3-tool-card__body">
              <h3>Personas</h3>
              <p>Create user profiles grounded in verbatim quotes pulled from your saved sessions.</p>
            </div>
            <span className="m3-tool-card__foot">Open personas</span>
          </button>
        </div>

        <div className="m3-tools-soon" aria-label="Planned research tools">
          <article className="m3-soon-card">
            <div className="m3-soon-card__head">
              <span className="m3-soon-icon" aria-hidden="true"><AffinityIcon /></span>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <h3>Affinity Mapping</h3>
            <p>Cluster observations from discovery sessions on a spatial board.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__head">
              <span className="m3-soon-icon" aria-hidden="true"><HeuristicIcon /></span>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <h3>Heuristic Evaluation</h3>
            <p>Audit interfaces against Nielsen's 10 heuristics with severity scores.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__head">
              <span className="m3-soon-icon" aria-hidden="true"><JourneyIcon /></span>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <h3>Journey Mapping</h3>
            <p>Map user stages and friction points linked directly to study quotes.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__head">
              <span className="m3-soon-icon" aria-hidden="true"><CalcIcon /></span>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <h3>Usability Calculators</h3>
            <p>Estimate sample sizes and confidence intervals for task pass rates.</p>
          </article>
        </div>
      </section>

      {/* Usability Testing Features */}
      <section className="m3-section" aria-labelledby="m3-feat-h">
        <div className="m3-section__head">
          <h2 id="m3-feat-h">Usability testing features</h2>
          <p>Four connected stages from script to stakeholder deliverables, stored in your browser.</p>
        </div>

        <div className="m3-feat-grid">
          <article className="m3-feat-card">
            <div className="m3-feat-viz" aria-hidden="true">
              <div className="m3-viz-row">
                <span className="m3-viz-mono">TASK 2 OF 4</span>
                <span className="m3-viz-mono">02:14</span>
              </div>
              <div className="m3-viz-pills">
                <span className="m3-viz-tag m3-viz-tag--pass">Passed</span>
                <span className="m3-viz-tag m3-viz-tag--struggle">Struggled</span>
                <span className="m3-viz-tag m3-viz-tag--fail">Failed</span>
              </div>
            </div>
            <h3>Live session notes</h3>
            <p>Keep one task open at a time with timestamped notes, local recording, and 1–7 ease ratings.</p>
          </article>

          <article className="m3-feat-card">
            <div className="m3-feat-viz" aria-hidden="true">
              <div className="m3-viz-row">
                <span className="m3-viz-mono">01:42 · VTT</span>
                <span className="m3-viz-tag m3-viz-tag--quote">Quote</span>
              </div>
              <div className="m3-viz-quote">“I looked in settings before noticing the filter icon.”</div>
            </div>
            <h3>Transcript quoting</h3>
            <p>Import VTT, SRT, or TXT transcripts from Zoom or Meet and save any line as a quote.</p>
          </article>

          <article className="m3-feat-card">
            <div className="m3-feat-viz" aria-hidden="true">
              <div className="m3-viz-matrix">
                <span className="m3-viz-mono">T1</span>
                <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                <span className="m3-viz-mono m3-viz-end">75%</span>
              </div>
              <div className="m3-viz-matrix">
                <span className="m3-viz-mono">T2</span>
                <Mark o="struggle" /><Mark o="fail" /><Mark o="pass" /><Mark o="struggle" />
                <span className="m3-viz-mono m3-viz-end">25%</span>
              </div>
            </div>
            <h3>Rainbow Sheet matrix</h3>
            <p>Group observations into severity-rated findings, run SUS questionnaires, and compare rounds.</p>
          </article>

          <article className="m3-feat-card">
            <div className="m3-feat-viz" aria-hidden="true">
              <div className="m3-viz-pills">
                <span className="m3-viz-chip">16:9 Deck</span>
                <span className="m3-viz-chip">Rainbow CSV</span>
                <span className="m3-viz-chip">Linear / Jira</span>
                <span className="m3-viz-chip">JSON</span>
              </div>
            </div>
            <h3>Report exports</h3>
            <p>Download printable slide decks, spreadsheet CSVs, Markdown briefs, or full workspace backups.</p>
          </article>
        </div>
      </section>

      {/* Questions */}
      <section className="m3-section" aria-labelledby="m3-faq-h">
        <div className="m3-section__head">
          <h2 id="m3-faq-h">Questions</h2>
          <p>How local storage, offline sessions, and teammate backups work.</p>
        </div>

        <div className="m3-faq-card">
          <details className="m3-faq__item">
            <summary>Where is my research data stored?</summary>
            <p>Every study, session, recording, transcript, finding, and persona stays inside your browser using IndexedDB and localStorage. Nothing is uploaded to a server.</p>
          </details>
          <details className="m3-faq__item">
            <summary>Does Thinkaloud Kit work offline?</summary>
            <p>Yes. Once loaded, the app is cached by a service worker so you can write scripts, moderate sessions, sort findings, and export reports offline.</p>
          </details>
          <details className="m3-faq__item">
            <summary>How do teammates combine notes from the same study?</summary>
            <p>Each observer downloads their study JSON backup from Backup &amp; export. Open the main study and pick Merge a teammate's notes to combine sessions safely.</p>
          </details>
          <details className="m3-faq__item">
            <summary>How do I move my workspace to another computer?</summary>
            <p>Open Backup &amp; export in the top bar and download a full workspace backup (.json). Restore it on another browser with conflict protection enabled.</p>
          </details>
          <details className="m3-faq__item">
            <summary>Why is it free?</summary>
            <p>Everything runs locally in your browser, so there are no cloud storage or hosting bills to pass on.</p>
          </details>
        </div>
      </section>

      <footer className="m3-footer">
        <div className="m3-footer__brand">
          <AppIcon />
          <span>Thinkaloud Kit</span>
        </div>
        <div className="m3-footer__meta">
          <span>Stored locally in your browser · Works offline · Nothing uploaded</span>
          <button type="button" className="btn btn--text btn--small" onClick={() => onGo("guide")}>
            Read guide
          </button>
        </div>
      </footer>
    </div>
  );
}

const ico = { viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const smIco = { viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function StudiesIcon() {
  return <svg {...ico}><path d="M4 6.5A2 2 0 0 1 6 4.5h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" /></svg>;
}
function PersonasIcon() {
  return <svg {...ico}><circle cx="9.5" cy="8" r="3.2" /><path d="M3.5 19c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="9.5" r="2.3" /><path d="M16.8 14.3c1.9.4 3.3 1.7 3.7 4.2" /></svg>;
}
function AffinityIcon() {
  return <svg {...smIco}><rect x="3.5" y="4" width="7" height="7" rx="1.5" /><rect x="13.5" y="4" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;
}
function HeuristicIcon() {
  return <svg {...smIco}><path d="M9 6h11M9 12h11M9 18h11" /><path d="m4 6 1.2 1.2L7 5.2M4 12l1.2 1.2L7 11.2M4 18l1.2 1.2L7 17.2" /></svg>;
}
function JourneyIcon() {
  return <svg {...smIco}><circle cx="5" cy="18" r="2.2" /><circle cx="12" cy="7" r="2.2" /><circle cx="19" cy="14" r="2.2" /><path d="M6.4 16.2 10.6 8.8M13.5 8.6l4 3.8" /></svg>;
}
function CalcIcon() {
  return <svg {...smIco}><rect x="4.5" y="3.5" width="15" height="17" rx="2" /><path d="M8 7.5h8M8.5 12h2M13.5 12h2M8.5 16h2M13.5 16h2" /></svg>;
}
