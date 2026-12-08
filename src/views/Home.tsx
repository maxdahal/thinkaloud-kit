import type { Study } from "../types";
import { studySus, taskStats } from "../logic";
import { Mark, mins, plural } from "../shared";
import { PROMPTS, STEPS } from "../content";

/* Start screen. New here: pick a tile, see how it works, keep some prompts handy.
   With a test underway: how it's going, the latest sessions, and what to do next. */
export function Home({ study, hasTest, liveLabel, next, onCreate, onSample, onRestore, onStart, onResume, onReview, onEdit, onSessions, onGuide }: {
  study: Study; hasTest: boolean; liveLabel: string | null; next: string;
  onCreate: () => void; onSample: () => void; onRestore: () => void;
  onStart: () => void; onResume: () => void; onReview: () => void; onEdit: () => void; onSessions: () => void; onGuide: () => void;
}) {
  const done = study.sessions.filter((x) => x.done);
  const all = taskStats(study);
  const sus = studySus(study);
  const notes = study.observations.length;
  const recent = [...done].sort((a, b) => b.dateISO.localeCompare(a.dateISO)).slice(0, 3);

  const tiles = (
    <div className={"tiles" + (hasTest ? " tiles--small" : "")}>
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
  );

  return (
    <>
      {!hasTest ? (
        <>
          <header className="hero">
            <h1>Run usability tests without losing track</h1>
            <p>Thinkaloud Kit shows one task at a time, so you can watch the person instead of the screen.</p>
          </header>
          {tiles}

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
        </>
      ) : (
        <>
          <header className="hero hero--test">
            <p className="hero__k">Your test</p>
            <h1>{study.title}</h1>
            {study.goal && <p>{study.goal}</p>}
            <div className="current__acts">
              {liveLabel
                ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Back to the session with {liveLabel}</button>
                : <button type="button" className="btn btn--primary" onClick={onStart}>Start session {next}</button>}
              {done.length > 0 && <button type="button" className="btn" onClick={onReview}>Review</button>}
              <button type="button" className="btn btn--plain" onClick={onEdit}>Edit tasks</button>
            </div>
          </header>

          <div className="stats">
            <Stat n={String(done.length)} label={done.length === 1 ? "session" : "sessions"} sub={done.length >= 5 ? "a full first round" : `${5 - done.length} more for a first round`} />
            <Stat n={all.rate === null ? "–" : `${all.rate}%`} label="tasks passed" sub={all.total ? `${all.pass} of ${all.total} attempts` : "no sessions yet"} />
            <Stat n={String(notes)} label={notes === 1 ? "note" : "notes"} sub={`${plural(study.groups.length, "finding")}`} />
            <Stat n={sus ? String(Math.round(sus.avg)) : "–"} label="usability score" sub={sus ? (sus.avg >= 68 ? "above average (68)" : "below average (68)") : "asked at the end"} />
          </div>

          <div className="home-cols">
            <section className="panel">
              <div className="panel__h"><h2>Tasks</h2><button type="button" className="link" onClick={onEdit}>Edit</button></div>
              <ol className="tlist">
                {study.tasks.map((t, i) => {
                  const st = taskStats(study, t.id);
                  return (
                    <li key={t.id}>
                      <span className="tlist__n">{i + 1}</span>
                      <span className="tlist__t">{t.title}</span>
                      <span className="tlist__bar" aria-label={st.rate === null ? "Not run yet" : `${st.rate}% passed`}>
                        {st.rate !== null && <i style={{ width: `${st.rate}%` }} />}
                      </span>
                      <span className="tlist__p">{st.rate === null ? "–" : `${st.rate}%`}</span>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className="panel">
              <div className="panel__h"><h2>Recent sessions</h2>{done.length > 0 && <button type="button" className="link" onClick={onSessions}>See all</button>}</div>
              {recent.length ? (
                <ul className="slist">
                  {recent.map((x) => (
                    <li key={x.id}>
                      <span className="avatar" aria-hidden="true">{x.label.replace(/^P/, "")}</span>
                      <span className="slist__b"><b>{x.label}</b><span>{new Date(x.dateISO).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {mins(x.durationSec)}</span></span>
                      <span className="slist__m">{study.tasks.map((t) => <Mark key={t.id} o={x.outcomes[t.id]} />)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="empty">Sessions you run show up here.</p>}
            </section>
          </div>
        </>
      )}

      <section className="prompts">
        <div className="panel__h"><h2>Keep these handy</h2><button type="button" className="link" onClick={onGuide}>Moderating guide</button></div>
        <p className="prompts__lead">Neutral things to say during a session, so you help without leading.</p>
        <div className="prompts__cols">
          {PROMPTS.map((p) => (
            <div key={p.when}>
              <p className="prompts__when">{p.when}</p>
              {p.lines.map((l) => <p className="bubble" key={l}>{l}</p>)}
            </div>
          ))}
        </div>
      </section>

      {hasTest && (<><h2 className="home-sub">Start something else</h2>{tiles}</>)}

      <ul className="facts">
        <li><LockIcon /><span><b>Private</b>Everything stays in this browser. Nothing is uploaded.</span></li>
        <li><OfflineIcon /><span><b>Works offline</b>After the first visit, no connection is needed.</span></li>
        <li><BackupIcon /><span><b>Yours to keep</b>Download a backup file any time, or merge a teammate's notes.</span></li>
      </ul>
    </>
  );
}

function Stat({ n, label, sub }: { n: string; label: string; sub: string }) {
  return <div className="stat"><b>{n}</b><span className="stat__l">{label}</span><span className="stat__s">{sub}</span></div>;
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
function LockIcon() { return <svg {...ico}><rect x="4" y="9" width="12" height="8.5" rx="2" /><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" /></svg>; }
function OfflineIcon() { return <svg {...ico}><path d="M2.5 7.5a11 11 0 0 1 15 0M5 10.5a7 7 0 0 1 10 0M7.5 13.3a3.5 3.5 0 0 1 5 0" /><circle cx="10" cy="16" r="0.8" fill="currentColor" /></svg>; }
function BackupIcon() { return <svg {...ico}><path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5" /><path d="M3.5 13v2.5A1.5 1.5 0 0 0 5 17h10a1.5 1.5 0 0 0 1.5-1.5V13" /></svg>; }
