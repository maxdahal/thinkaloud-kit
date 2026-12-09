/* Clean workspace Home: plain explanation of what the tool does, 4 real action buttons,
   and a clear 4-step walkthrough of how a study runs. */
export function Home({ onNew, onTemplate, onSample, onRestore }: {
  onNew: () => void;
  onTemplate: () => void;
  onSample: () => void;
  onRestore: () => void;
}) {
  return (
    <div className="home-ws">
      <section className="home-intro" aria-label="About Thinkaloud Kit">
        <h2>Run usability tests without losing track</h2>
        <p>
          Thinkaloud Kit is a free note-taker for moderated usability sessions. Write your tasks,
          take timestamped notes one task at a time while watching your participant, and turn them
          into a rainbow sheet and a short report.
        </p>
        <p className="home-intro__sub">
          Everything stays in your browser with no account, no uploads, and no spreadsheets to build by hand.
        </p>

        <div className="home-btns" role="group" aria-label="Start a test">
          <button type="button" className="btn btn--primary home-btn" onClick={onNew}>
            <PlusIcon /><span>New blank test</span>
          </button>
          <button type="button" className="btn home-btn" onClick={onTemplate}>
            <TemplateIcon /><span>From a template</span>
          </button>
          <button type="button" className="btn home-btn" onClick={onSample}>
            <SampleIcon /><span>Try sample study</span>
          </button>
          <button type="button" className="btn home-btn" onClick={onRestore}>
            <UploadIcon /><span>Open backup</span>
          </button>
        </div>
      </section>

      <section className="ws-section" aria-label="How a test works">
        <h2 className="ws-sec-label">How a test works</h2>
        <ol className="flow-strip flow-strip--2">
          <li>
            <span className="flow-strip__n">1</span>
            <b>Write your script</b>
            <span>Add each task with what you will read aloud and a private note on what success looks like.</span>
          </li>
          <li>
            <span className="flow-strip__n">2</span>
            <b>Run sessions</b>
            <span>Work through one task at a time. Type notes with timestamps, start with a quote mark for quotes, and mark how it went.</span>
          </li>
          <li>
            <span className="flow-strip__n">3</span>
            <b>Sort notes</b>
            <span>Review notes task by task, check observations about the same issue, and save them as a finding.</span>
          </li>
          <li>
            <span className="flow-strip__n">4</span>
            <b>Share results</b>
            <span>Check the rainbow sheet and ranked findings, then copy a Markdown report or download CSV, HTML, and JSON backups.</span>
          </li>
        </ol>
      </section>

      <ul className="home-facts" aria-label="Key details">
        <li>
          <LockIcon />
          <div>
            <b>Private on this device</b>
            <span>Notes and recordings never leave your browser.</span>
          </div>
        </li>
        <li>
          <MergeIcon />
          <div>
            <b>Merge teammate notes</b>
            <span>Combine JSON backups from multiple observers into one study.</span>
          </div>
        </li>
        <li>
          <ExportIcon />
          <div>
            <b>Export anytime</b>
            <span>Copy a Markdown brief or download a rainbow sheet CSV.</span>
          </div>
        </li>
      </ul>
    </div>
  );
}

const ico = { viewBox: "0 0 20 20", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
function PlusIcon() { return <svg {...ico}><path d="M10 4.5v11M4.5 10h11" /></svg>; }
function TemplateIcon() { return <svg {...ico}><rect x="3.5" y="3.5" width="13" height="13" rx="2.5" /><path d="M7 7.5h6M7 10.5h6M7 13.5h3.5" /></svg>; }
function SampleIcon() { return <svg {...ico}><path d="M4 14.5h12M6 11.5v3M10 8v6.5M14 5.5v9" /></svg>; }
function UploadIcon() { return <svg {...ico}><path d="M10 13V4.5M6.5 8 10 4.5 13.5 8" /><path d="M4 13.5v1a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1" /></svg>; }
function LockIcon() { return <svg {...ico}><rect x="4.5" y="9" width="11" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>; }
function MergeIcon() { return <svg {...ico}><circle cx="6" cy="5.5" r="2" /><circle cx="14" cy="5.5" r="2" /><circle cx="10" cy="14.5" r="2" /><path d="M6 7.5v1.5a3 3 0 0 0 3 3h1M14 7.5v1.5a3 3 0 0 1-3 3h-1" /></svg>; }
function ExportIcon() { return <svg {...ico}><path d="M10 3v9M6.5 6.5 10 3l3.5 3.5" /><path d="M4 12.5v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" /></svg>; }
