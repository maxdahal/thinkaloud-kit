import { Mark } from "../shared";

/* Spacious, low-text workspace Home: open canvas hero, 4 clear action buttons,
   minimalist visual 4-step workflow strip, and a quiet 1-line footer strip. */
export function Home({ onNew, onTemplate, onSample, onRestore }: {
  onNew: () => void;
  onTemplate: () => void;
  onSample: () => void;
  onRestore: () => void;
}) {
  return (
    <div className="home-canvas">
      <header className="home-hero">
        <h1>Run usability tests without losing track</h1>
        <p>Write tasks, take timestamped notes one task at a time, and turn them into a rainbow sheet.</p>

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
      </header>

      <section className="home-flow" aria-label="How a test works">
        <p className="ws-sec-label">How a test works</p>
        <ol className="hsteps">
          <li className="hstep">
            <div className="hstep__viz" aria-hidden="true">
              <div className="hv-script">
                <span><b>1</b><i style={{ width: "74%" }} /></span>
                <span><b>2</b><i style={{ width: "58%" }} /></span>
                <span><b>3</b><i style={{ width: "66%" }} /></span>
              </div>
            </div>
            <div className="hstep__head">
              <span className="hstep__n">1</span>
              <b>Script</b>
            </div>
            <p>List tasks to read aloud.</p>
          </li>

          <li className="hstep">
            <div className="hstep__viz" aria-hidden="true">
              <div className="hv-sess">
                <div className="hv-sess__line"><time>02:14</time><i style={{ width: "68%" }} /></div>
                <div className="hv-sess__line hv-sess__q"><time>02:41</time><i style={{ width: "52%" }} /></div>
                <div className="hv-sess__outs">
                  <Mark o="pass" /><Mark o="struggle" /><Mark o="fail" />
                </div>
              </div>
            </div>
            <div className="hstep__head">
              <span className="hstep__n">2</span>
              <b>Sessions</b>
            </div>
            <p>Take notes one task at a time.</p>
          </li>

          <li className="hstep">
            <div className="hstep__viz" aria-hidden="true">
              <div className="hv-sort">
                <div className="hv-sort__row"><em className="on" /><i style={{ width: "72%" }} /></div>
                <div className="hv-sort__row"><em className="on" /><i style={{ width: "56%" }} /></div>
                <span className="hv-sort__tag">Finding</span>
              </div>
            </div>
            <div className="hstep__head">
              <span className="hstep__n">3</span>
              <b>Sort notes</b>
            </div>
            <p>Group observations into findings.</p>
          </li>

          <li className="hstep">
            <div className="hstep__viz" aria-hidden="true">
              <div className="hv-res">
                <div className="hv-res__row">
                  <Mark o="pass" /><Mark o="pass" /><Mark o="struggle" />
                  <span className="hv-res__bar"><i style={{ width: "78%" }} /></span>
                </div>
                <div className="hv-res__row">
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="pass" />
                  <span className="hv-res__bar"><i style={{ width: "42%" }} /></span>
                </div>
              </div>
            </div>
            <div className="hstep__head">
              <span className="hstep__n">4</span>
              <b>Results</b>
            </div>
            <p>Share the rainbow sheet and report.</p>
          </li>
        </ol>
      </section>

      <footer className="home-meta" aria-label="Privacy and export">
        <span><LockIcon />Saved only in your browser</span>
        <span><MergeIcon />Merge teammate backups</span>
        <span><ExportIcon />Export Markdown, CSV &amp; HTML</span>
      </footer>
    </div>
  );
}

const ico = { viewBox: "0 0 20 20", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
function PlusIcon() { return <svg {...ico}><path d="M10 4.5v11M4.5 10h11" /></svg>; }
function TemplateIcon() { return <svg {...ico}><rect x="3.5" y="3.5" width="13" height="13" rx="2.5" /><path d="M7 7.5h6M7 10.5h6M7 13.5h3.5" /></svg>; }
function SampleIcon() { return <svg {...ico}><path d="M4 14.5h12M6 11.5v3M10 8v6.5M14 5.5v9" /></svg>; }
function UploadIcon() { return <svg {...ico}><path d="M10 13V4.5M6.5 8 10 4.5 13.5 8" /><path d="M4 13.5v1a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1" /></svg>; }
function LockIcon() { return <svg {...ico} width={14} height={14}><rect x="4.5" y="9" width="11" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>; }
function MergeIcon() { return <svg {...ico} width={14} height={14}><circle cx="6" cy="5.5" r="2" /><circle cx="14" cy="5.5" r="2" /><circle cx="10" cy="14.5" r="2" /><path d="M6 7.5v1.5a3 3 0 0 0 3 3h1M14 7.5v1.5a3 3 0 0 1-3 3h-1" /></svg>; }
function ExportIcon() { return <svg {...ico} width={14} height={14}><path d="M10 3v9M6.5 6.5 10 3l3.5 3.5" /><path d="M4 12.5v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" /></svg>; }
