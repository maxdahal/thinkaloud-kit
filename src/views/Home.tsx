import type { Study } from "../types";
import { Mark, mmss, plural } from "../shared";
import { STEPS } from "../content";

/* Home always explains what the app is and how to start. If a test is underway,
   one slim line offers to carry on; its details live under Sessions. */
export function Home({ study, hasTest, live, next, onNew, onTemplate, onSample, onRestore, onStart, onResume, onOpen }: {
  study: Study; hasTest: boolean; live: { label: string; task: number; elapsed: number } | null; next: string;
  onNew: () => void; onTemplate: () => void; onSample: () => void; onRestore: () => void;
  onStart: () => void; onResume: () => void; onOpen: () => void;
}) {
  const done = study.sessions.filter((x) => x.done).length;
  return (
    <>
      {hasTest && (
        <section className={"resume" + (live ? " resume--live" : study.completedAt ? " resume--done" : "")} aria-label={live ? "Session in progress" : "Your test"}>
          <span className="resume__icon" aria-hidden="true">{live ? <span className="rec-dot rec-dot--pulse" /> : <Mark o="pass" />}</span>
          <span className="resume__b">
            <span className="resume__k">{live ? "Session in progress" : study.completedAt ? "Completed test" : "Your test"}</span>
            <b>{live ? `Session with ${live.label}` : study.title}</b>
            <span>{live ? `${study.title} · task ${live.task} of ${study.tasks.length} · ${mmss(live.elapsed)}` : `${plural(study.tasks.length, "task")} · ${plural(done, "session")} done${study.groups.length ? ` · ${plural(study.groups.length, "finding")}` : ""}`}</span>
          </span>
          {live ? (
            <button type="button" className="btn btn--primary btn--lg" onClick={onResume}>Resume session</button>
          ) : (
            <span className="resume__acts">
              <button type="button" className="btn" onClick={onStart}>Start session {next}</button>
              <button type="button" className="btn btn--primary btn--lg" onClick={onOpen}>{study.completedAt ? "View results" : "Open test"}</button>
            </span>
          )}
        </section>
      )}

      <header className="hero">
        <h1>Run usability tests without losing track</h1>
        <p>Thinkaloud Kit shows one task at a time, so you can watch the person instead of the screen.</p>
      </header>


      <div className="tiles">
        <button type="button" className="tile" onClick={onNew}>
          <span className="tile__art art-new" aria-hidden="true"><span className="plus" /></span>
          <span className="tile__name">New test</span>
        </button>
        <button type="button" className="tile" onClick={onTemplate}>
          <span className="tile__art art-tpl" aria-hidden="true"><TemplateArt /></span>
          <span className="tile__name">From a template</span>
        </button>
        <button type="button" className="tile" onClick={onSample}>
          <span className="tile__art art-sample" aria-hidden="true"><MiniSession /></span>
          <span className="tile__name">Sample test</span>
        </button>
        <button type="button" className="tile" onClick={onRestore}>
          <span className="tile__art art-open" aria-hidden="true"><DocIcon /></span>
          <span className="tile__name">Open a backup</span>
        </button>
      </div>

      <h2 className="home-sub">How it works</h2>
      <div className="steps">
        {STEPS.map((s, i) => (
          <div className="stepcard" key={s.title}>
            <span className="stepcard__art" aria-hidden="true"><StepArt kind={s.art} /></span>
            <span className="stepcard__n">{i + 1}</span>
            <b>{s.title}</b>
            <span>{s.line}</span>
          </div>
        ))}
      </div>

      <p className="home-foot"><LockIcon /> Saved only in this browser. Nothing is uploaded.</p>
    </>
  );
}

/* Small pictures. Built from shapes, so they follow light and dark mode. */
function MiniSession() {
  return (
    <span className="mini">
      <span className="mini__n" />
      <span className="mini__t" />
      <span className="mini__say"><i /><i /></span>
      <span className="mini__line"><i /></span>
      <span className="mini__line mini__line--q"><i /></span>
      <span className="mini__outs"><Mark o="pass" /><Mark o="struggle" /><Mark o="fail" /></span>
    </span>
  );
}

function StepArt({ kind }: { kind: "write" | "run" | "review" }) {
  if (kind === "write") {
    return (
      <span className="sa sa--write">
        {[70, 55, 80].map((w, i) => <span className="sa__card" key={i}><b>{i + 1}</b><i style={{ width: `${w}%` }} /></span>)}
      </span>
    );
  }
  if (kind === "run") {
    return (
      <span className="sa sa--run">
        <span className="sa__done"><Mark o="pass" /><i /></span>
        <span className="sa__open"><span className="mini__n" /><span className="mini__say"><i /></span><span className="mini__outs"><Mark o="pass" /><Mark o="struggle" /><Mark o="fail" /></span></span>
        <span className="sa__todo"><Mark /><i /></span>
      </span>
    );
  }
  return (
    <span className="sa sa--review">
      {[true, true, false].map((on, i) => <span className="sa__pick" key={i}><span className={"sa__box" + (on ? " on" : "")} /><i style={{ width: `${[75, 60, 68][i]}%` }} /></span>)}
      <span className="sa__finding">Missed the filter</span>
    </span>
  );
}

function TemplateArt() {
  return (
    <span className="sa sa--tpl">
      <span className="tplcard tplcard--back" />
      <span className="tplcard"><span className="mini__t" />{[80, 64, 72].map((w, i) => <span className="sa__card" key={i}><b>{i + 1}</b><i style={{ width: `${w}%` }} /></span>)}</span>
    </span>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 48 60" width="44" height="56" fill="none">
      <path d="M6 2h24l14 14v38a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z" fill="var(--card)" stroke="var(--line-strong)" strokeWidth="2" />
      <path d="M30 2v10a4 4 0 0 0 4 4h10" stroke="var(--line-strong)" strokeWidth="2" />
      <path d="M24 26v16m0 0-6-6m6 6 6-6" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ico = { viewBox: "0 0 20 20", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
function LockIcon() { return <svg {...ico} width={13} height={13}><rect x="4" y="9" width="12" height="8.5" rx="2" /><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" /></svg>; }
