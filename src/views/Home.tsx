import { Mark } from "../shared";

/* Clean, visual, purely informative Homepage: shows what Thinkaloud Kit produces at a glance
   and what you can build locally. Starting a new test lives in the top bar's "+ New test" button. */
export function Home({ onSample }: {
  onSample: () => void;
}) {
  return (
    <div className="home-canvas">
      <header className="home-hero-split">
        <div className="home-hero">
          <h1>Run usability tests without losing track</h1>
          <p>
            Thinkaloud Kit is a free, local workspace for moderated usability research. Plan tasks,
            capture timestamped notes and transcripts, sort findings, and build personas right in your browser.
          </p>

          <div className="home-cta">
            <button type="button" className="btn home-sample-btn" onClick={onSample}>
              Explore sample study →
            </button>
          </div>
        </div>

        {/* Live CSS/SVG product preview using the app's real Light & Dark theme tokens */}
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
                <span className="hprev__barwrap">
                  <span className="hprev__mbar"><i className="is-pass" style={{ width: "80%" }} /><i className="is-str" style={{ width: "20%" }} /></span>
                  <em>80%</em>
                </span>
              </div>
              <div className="hprev__srow">
                <span className="hprev__task">2. Apply promo code</span>
                <span className="hprev__marks">
                  <Mark o="struggle" /><Mark o="fail" /><Mark o="fail" /><Mark o="pass" /><Mark o="fail" />
                </span>
                <span className="hprev__barwrap">
                  <span className="hprev__mbar"><i className="is-pass" style={{ width: "20%" }} /><i className="is-str" style={{ width: "20%" }} /><i className="is-fail" style={{ width: "60%" }} /></span>
                  <em>20%</em>
                </span>
              </div>
              <div className="hprev__srow">
                <span className="hprev__task">3. Complete checkout</span>
                <span className="hprev__marks">
                  <Mark o="pass" /><Mark o="pass" /><Mark o="pass" /><Mark o="struggle" /><Mark o="pass" />
                </span>
                <span className="hprev__barwrap">
                  <span className="hprev__mbar"><i className="is-pass" style={{ width: "80%" }} /><i className="is-str" style={{ width: "20%" }} /></span>
                  <em>80%</em>
                </span>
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
                <div className="hv-sess__line hv-sess__q"><time>02:41</time><i style={{ width: "56%" }} /></div>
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
                <div className="hv-sort__row"><em className="on" /><i style={{ width: "74%" }} /></div>
                <div className="hv-sort__row"><em className="on" /><i style={{ width: "56%" }} /></div>
                <div className="hv-sort__tags">
                  <span className="hv-sort__tag">Finding</span>
                  <span className="sev-tag sev-tag--4">Critical</span>
                </div>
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
                <div className="hv-res__row">
                  <Mark o="pass" /><Mark o="pass" /><Mark o="pass" />
                  <span className="hv-res__bar"><i style={{ width: "92%" }} /></span>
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

      <section className="home-flow" aria-label="What you can do">
        <p className="ws-sec-label">What you can do here</p>
        <div className="cap-grid">
          <div className="cap-item cap-card">
            <div className="cap-viz" aria-hidden="true">
              <div className="cv-tr">
                <time>01:42</time>
                <span className="cv-tr__txt">“Where do I enter the discount?”</span>
                <span className="cv-chip cv-chip--q">+ Quote</span>
              </div>
            </div>
            <b>Transcripts &amp; live captions</b>
            <span>Import Zoom or Meet files and turn spoken lines into timestamped quotes.</span>
          </div>

          <div className="cap-item cap-card">
            <div className="cap-viz" aria-hidden="true">
              <div className="cv-sev">
                <span className="sev-tag sev-tag--4">Critical</span>
                <span className="sev-tag sev-tag--3">Major</span>
                <span className="sev-tag sev-tag--2">Minor</span>
                <span className="cv-chip">Linear / Jira CSV</span>
              </div>
            </div>
            <b>Severity &amp; ticket export</b>
            <span>Rate findings from cosmetic to critical and export Linear or Jira CSVs.</span>
          </div>

          <div className="cap-item cap-card">
            <div className="cap-viz" aria-hidden="true">
              <div className="cv-per">
                <span className="per-av per-av--blue cv-per__av">MC</span>
                <div className="cv-per__info">
                  <strong>Maya Chen</strong>
                  <span>“I check shipping before I sign in.”</span>
                </div>
              </div>
            </div>
            <b>Evidence-backed personas</b>
            <span>Build printable persona cards linked to real quotes from your sessions.</span>
          </div>

          <div className="cap-item cap-card">
            <div className="cap-viz" aria-hidden="true">
              <div className="cv-bench">
                <span className="cv-bench__val">55% → 85%</span>
                <span className="delta delta--up">+30%</span>
                <span className="cv-bench__chips">
                  <span className="cv-chip">16:9 PDF</span>
                  <span className="cv-chip cv-chip--blue">▶ Reel</span>
                </span>
              </div>
            </div>
            <b>Decks, reels &amp; benchmarks</b>
            <span>Export 16:9 slide decks, play video highlight reels, and compare rounds.</span>
          </div>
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

const ico = { viewBox: "0 0 20 20", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
function LockIcon() { return <svg {...ico} width={14} height={14}><rect x="4.5" y="9" width="11" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>; }
function MergeIcon() { return <svg {...ico} width={14} height={14}><circle cx="6" cy="5.5" r="2" /><circle cx="14" cy="5.5" r="2" /><circle cx="10" cy="14.5" r="2" /><path d="M6 7.5v1.5a3 3 0 0 0 3 3h1M14 7.5v1.5a3 3 0 0 1-3 3h-1" /></svg>; }
function ExportIcon() { return <svg {...ico} width={14} height={14}><path d="M10 3v9M6.5 6.5 10 3l3.5 3.5" /><path d="M4 12.5v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2" /></svg>; }
