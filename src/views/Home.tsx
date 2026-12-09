/* Ultra-clean Notion/Linear-style workspace Home: no active-test card clutter,
   just quick ways to start a test and a quiet 4-step overview. */
export function Home({ onNew, onTemplate, onSample, onRestore }: {
  onNew: () => void;
  onTemplate: () => void;
  onSample: () => void;
  onRestore: () => void;
}) {
  return (
    <div className="home-ws">
      <section className="ws-section" aria-label="Start a test">
        <h2 className="ws-sec-label">Get started</h2>
        <div className="qlist">
          <button type="button" className="qrow" onClick={onNew}>
            <span className="qrow__ico qrow__ico--blue" aria-hidden="true"><PlusIcon /></span>
            <span className="qrow__txt">
              <b>New blank test</b>
              <span>Name your study and write the tasks to read aloud.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onTemplate}>
            <span className="qrow__ico" aria-hidden="true"><TemplateIcon /></span>
            <span className="qrow__txt">
              <b>Start from a template</b>
              <span>Pick a ready-made usability script and edit it to fit.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onSample}>
            <span className="qrow__ico" aria-hidden="true"><SampleIcon /></span>
            <span className="qrow__txt">
              <b>Explore sample study</b>
              <span>Load 5 example sessions and findings to see how everything fits.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onRestore}>
            <span className="qrow__ico" aria-hidden="true"><UploadIcon /></span>
            <span className="qrow__txt">
              <b>Open a backup</b>
              <span>Restore a .json study file saved on your computer.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      <section className="ws-section" aria-label="How it works">
        <h2 className="ws-sec-label">How a test flows</h2>
        <ol className="flow-strip">
          <li>
            <span className="flow-strip__n">1</span>
            <b>Script</b>
            <span>Write tasks to read aloud.</span>
          </li>
          <li>
            <span className="flow-strip__n">2</span>
            <b>Sessions</b>
            <span>Take notes one task at a time.</span>
          </li>
          <li>
            <span className="flow-strip__n">3</span>
            <b>Sort notes</b>
            <span>Group notes into findings.</span>
          </li>
          <li>
            <span className="flow-strip__n">4</span>
            <b>Results</b>
            <span>Share the rainbow sheet and report.</span>
          </li>
        </ol>
      </section>
    </div>
  );
}

const ico = { viewBox: "0 0 20 20", width: 17, height: 17, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function PlusIcon() { return <svg {...ico}><path d="M10 4.5v11M4.5 10h11" /></svg>; }
function TemplateIcon() { return <svg {...ico}><rect x="3.5" y="3.5" width="13" height="13" rx="2.5" /><path d="M7 7.5h6M7 10.5h6M7 13.5h3.5" /></svg>; }
function SampleIcon() { return <svg {...ico}><path d="M4 14.5h12M6 11.5v3M10 8v6.5M14 5.5v9" /></svg>; }
function UploadIcon() { return <svg {...ico}><path d="M10 13V4.5M6.5 8 10 4.5 13.5 8" /><path d="M4 13.5v1a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1" /></svg>; }
