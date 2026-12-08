import type { Study } from "../types";
import { Mark, plural } from "../shared";

/* Start screen, like opening Keynote or Pages: pictures to pick from, almost no text.
   With a test underway, that test comes first. */
export function Home({ study, hasTest, liveLabel, next, onCreate, onSample, onRestore, onStart, onResume, onReview, onEdit }: {
  study: Study; hasTest: boolean; liveLabel: string | null; next: string;
  onCreate: () => void; onSample: () => void; onRestore: () => void;
  onStart: () => void; onResume: () => void; onReview: () => void; onEdit: () => void;
}) {
  const done = study.sessions.filter((x) => x.done).length;
  return (
    <>
      <h1 className="home-h">{hasTest ? "Your test" : "Start a usability test"}</h1>

      {hasTest && (
        <section className="current" aria-label={study.title}>
          <button type="button" className="current__thumb" onClick={done ? onReview : onEdit} aria-label={done ? "Review" : "Edit tasks"}>
            <Grid study={study} />
          </button>
          <div className="current__body">
            <h2>{study.title}</h2>
            <p className="current__meta">{plural(study.tasks.length, "task")} · {plural(done, "session")}</p>
            <div className="current__acts">
              {liveLabel
                ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Back to {liveLabel}</button>
                : <button type="button" className="btn btn--primary" onClick={onStart}>Start session {next}</button>}
              {done > 0 && <button type="button" className="btn" onClick={onReview}>Review</button>}
              <button type="button" className="btn btn--plain" onClick={onEdit}>Edit tasks</button>
            </div>
          </div>
        </section>
      )}

      {hasTest && <h2 className="home-sub">Start something else</h2>}
      <div className="tiles">
        <button type="button" className="tile" onClick={onCreate}>
          <span className="tile__art art-new" aria-hidden="true"><span className="plus" /></span>
          <span className="tile__name">New test</span>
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

      <p className="home-foot"><LockIcon /> Saved only in this browser</p>
    </>
  );
}

/* Tasks down, people across: a glance at how the test is going. */
function Grid({ study }: { study: Study }) {
  const ss = study.sessions.slice(-6);
  const ts = study.tasks.slice(0, 5);
  if (!ss.length) {
    return (
      <span className="grid grid--plan">
        {ts.map((t, i) => <span key={t.id} className="grid__task"><b>{i + 1}</b><i style={{ width: `${45 + ((i * 17) % 40)}%` }} /></span>)}
      </span>
    );
  }
  return (
    <span className="grid" style={{ gridTemplateColumns: `repeat(${ss.length}, 1fr)` }}>
      {ts.map((t) => ss.map((x) => <Mark key={t.id + x.id} o={x.outcomes[t.id]} />))}
    </span>
  );
}

/* A tiny picture of a session card. */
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

function DocIcon() {
  return (
    <svg viewBox="0 0 48 60" width="44" height="56" fill="none">
      <path d="M6 2h24l14 14v38a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z" fill="var(--card)" stroke="var(--line-strong)" strokeWidth="2" />
      <path d="M30 2v10a4 4 0 0 0 4 4h10" stroke="var(--line-strong)" strokeWidth="2" />
      <path d="M24 26v16m0 0-6-6m6 6 6-6" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
      <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7h.5Zm1.5 0h4V5a2 2 0 0 0-4 0v2Z" />
    </svg>
  );
}
