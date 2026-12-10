import type { Study } from "../types";
import type { ShellPage } from "./Workspace";
import { countedSessions } from "../logic";
import { plural } from "../shared";
import { AppIcon } from "../App";

/* Material Design 3 (M3) Toolkit Hub Homepage:
   1. Optional M3 Filled Continue Bar for an active study
   2. Clean M3 Hero (+ New study Filled Button, Explore sample study Outlined Button)
   3. Your Tools Hub (Usability Studies & Personas M3 Filled Cards + 4 Coming Soon Outlined Cards with Assist Chips)
   4. Concise Feature Overview (M3 Filled Cards)
   5. Common Questions (M3 Outlined List with Dividers) + Minimal Footer */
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
          <button type="button" className="btn btn--tonal btn--small" onClick={onContinue}>Continue →</button>
        </aside>
      )}

      {/* Hero */}
      <header className="m3-hero">
        <span className="m3-hero__eyebrow">Local-first UX research toolkit</span>
        <h1>Run usability studies right in your browser</h1>
        <p className="m3-hero__sub">
          Write task scripts, log timestamped notes and transcripts, sort observations into findings,
          and build evidence-backed personas. Everything stays on your device with no account required.
        </p>
        <div className="m3-hero__acts">
          <button type="button" className="btn btn--primary" onClick={onNew}>
            + New study
          </button>
          <button type="button" className="btn" onClick={onSample}>
            Explore sample study
          </button>
        </div>
      </header>

      {/* Your Tools Hub */}
      <section className="m3-section" aria-labelledby="m3-tools-h">
        <div className="m3-section__head">
          <h2 id="m3-tools-h">Your tools</h2>
          <p>Launch a research workspace or pick up where you left off.</p>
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
              <p>Plan scripts, run focused live sessions with recordings and captions, group findings, and export stakeholder decks.</p>
            </div>
            <span className="m3-tool-card__foot">Open saved studies →</span>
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
              <p>Build research-backed user profiles grounded in verbatim quotes pulled straight from your saved sessions.</p>
            </div>
            <span className="m3-tool-card__foot">Open personas →</span>
          </button>
        </div>

        <div className="m3-tools-soon" aria-label="Upcoming tools">
          <article className="m3-soon-card">
            <div className="m3-soon-card__top">
              <h3>Affinity Mapping</h3>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <p>Cluster observations from larger discovery sets on a spatial board.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__top">
              <h3>Heuristic Evaluation</h3>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <p>Audit flows against Nielsen's 10 usability heuristics with severity scores.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__top">
              <h3>Journey Mapping</h3>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <p>Map stages, user goals, friction points, and linked study quotes.</p>
          </article>

          <article className="m3-soon-card">
            <div className="m3-soon-card__top">
              <h3>Usability Calculators</h3>
              <span className="m3-assist-chip">Coming soon</span>
            </div>
            <p>Compute sample size, confidence intervals, and completion benchmarks.</p>
          </article>
        </div>
      </section>

      {/* Concise Feature Overview */}
      <section className="m3-section" aria-labelledby="m3-feat-h">
        <div className="m3-section__head">
          <h2 id="m3-feat-h">What is included today</h2>
          <p>Four stages from script to executive deliverables, all stored locally in your browser.</p>
        </div>

        <div className="m3-feat-grid">
          <article className="m3-feat-card">
            <span className="m3-feat-card__k">01 · LIVE MODERATING</span>
            <h3>Calm session view</h3>
            <p>Only the active task stays open. Capture timestamped notes, optional screen and mic recordings, live captions, and 1–7 ease ratings.</p>
          </article>

          <article className="m3-feat-card">
            <span className="m3-feat-card__k">02 · TRANSCRIPTS</span>
            <h3>VTT, SRT &amp; TXT quoting</h3>
            <p>Import transcripts from Zoom, Google Meet, or Teams and click any spoken line to save a timestamped verbatim quote to a task.</p>
          </article>

          <article className="m3-feat-card">
            <span className="m3-feat-card__k">03 · SYNTHESIS</span>
            <h3>Rainbow Sheet &amp; SUS</h3>
            <p>Group observations into severity-rated findings, attach concrete recommendations, run 10-item SUS questionnaires, and compare rounds.</p>
          </article>

          <article className="m3-feat-card">
            <span className="m3-feat-card__k">04 · DELIVERABLES</span>
            <h3>Export in any format</h3>
            <p>Download 16:9 slide decks, Rainbow Sheet CSVs, Linear or Jira issue CSVs, Markdown summaries, printable HTML reports, or full JSON backups.</p>
          </article>
        </div>
      </section>

      {/* Common Questions */}
      <section className="m3-section" aria-labelledby="m3-faq-h">
        <div className="m3-section__head">
          <h2 id="m3-faq-h">Common questions</h2>
          <p>Need tips for moderating? Open the short field guide in the top bar.</p>
        </div>

        <div className="m3-faq-card">
          <details className="m3-faq__item">
            <summary>Where is my research data stored?</summary>
            <p>Every study, session, recording, transcript, finding, and persona is stored locally inside your browser using IndexedDB and localStorage. Nothing is uploaded to a server.</p>
          </details>
          <details className="m3-faq__item">
            <summary>Does Thinkaloud Kit work offline?</summary>
            <p>Yes. Once loaded, the app is cached by a service worker so you can write scripts, run moderated sessions, sort findings, and export reports without an internet connection.</p>
          </details>
          <details className="m3-faq__item">
            <summary>How do teammates combine notes from the same study?</summary>
            <p>Each observer downloads their study JSON backup from Backup &amp; export. Open the main study and choose Merge another observer's notes to combine sessions without losing tasks.</p>
          </details>
          <details className="m3-faq__item">
            <summary>How do I move my workspace to another computer?</summary>
            <p>Open Backup &amp; export in the top bar and download a full workspace backup (.json). Restore it on another browser with conflict protection so existing studies are never silently overwritten.</p>
          </details>
          <details className="m3-faq__item">
            <summary>Why is it free?</summary>
            <p>Everything runs in your browser, so there are no cloud storage or server hosting bills to pass on. Good usability tools should be accessible to any designer or researcher.</p>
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
            Read moderating guide
          </button>
        </div>
      </footer>
    </div>
  );
}

const ico = { viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function StudiesIcon() {
  return <svg {...ico}><path d="M4 6.5A2 2 0 0 1 6 4.5h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11Z" /></svg>;
}
function PersonasIcon() {
  return <svg {...ico}><circle cx="9.5" cy="8" r="3.2" /><path d="M3.5 19c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="9.5" r="2.3" /><path d="M16.8 14.3c1.9.4 3.3 1.7 3.7 4.2" /></svg>;
}
