import type { Study } from "../types";
import { OUTCOMES, TAGS } from "../types";
import type { View } from "../App";
import { canRun, needsBackup, nextStep, steps, studySus, susGrade, taskStats, SEVERITY } from "../logic";
import { frequency, outcomeCounts } from "../exporters";
import { fmt } from "../store";
import { I, MARK } from "../icons";

interface Props {
  study: Study;
  go: (v: View) => void;
  onStart: (label: string) => void;
  nextLabel: string;
  onBackup: () => void;
  onNew: () => void;
  live: boolean;
}

const COPY = {
  plan: { title: "Plan your test", body: "Write the tasks you'll ask people to try, the scenario you'll read out, and what success looks like.", cta: "Open test plan", view: "script" as View },
  run: { title: "Run sessions", body: "Start the clock, then type what you see. Number keys tag each note, and every note gets a timestamp.", cta: "Start a session", view: "live" as View },
  find: { title: "Find patterns", body: "Sort notes into findings on the rainbow sheet. See how many people hit each one, then copy the brief.", cta: "Open findings", view: "synthesis" as View },
};

const OC_COLOR: Record<string, string> = { pass: "var(--pass)", struggle: "var(--struggle)", fail: "var(--fail)", skipped: "var(--skipped)" };
const SEV_CLASS: Record<number, string> = { 4: "t-fail", 3: "t-friction", 2: "t-struggle", 1: "t-pass" };
const sevLabel = (n?: number) => SEVERITY.find((s) => s.id === n)?.label ?? "";
const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;

export function HomeView({ study, go, onStart, nextLabel, onBackup, onNew, live }: Props) {
  const all = steps(study);
  const next = nextStep(study);
  const fresh = study.tasks.length === 0 && study.sessions.length === 0;

  const act = (id: keyof typeof COPY) => {
    if (id === "run" && !live && canRun(study)) onStart(nextLabel);
    else go(COPY[id].view);
  };

  if (fresh) return <Welcome study={study} all={all} next={next} act={act} live={live} />;

  const ts = taskStats(study);
  const sus = studySus(study);
  const ungrouped = study.observations.filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId));
  const findings = study.groups
    .map((g) => ({ g, n: frequency(study, g) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => (b.g.severity ?? 0) - (a.g.severity ?? 0) || b.n - a.n);
  const finished = study.sessions.filter((x) => x.done).length;
  const order = new Map(study.sessions.map((x, i) => [x.id, i]));
  const latest = [...study.observations].sort((a, b) => (order.get(b.participantId) ?? 0) - (order.get(a.participantId) ?? 0) || b.t - a.t).slice(0, 6);

  const statusText = live
    ? "Session live"
    : !canRun(study)
      ? "Planning"
      : study.sessions.length === 0
        ? "Ready to run"
        : ungrouped.length > 0
          ? "Running sessions"
          : "Findings ready";

  const nudge = live
    ? { icon: "rec", title: "A session is running.", body: "Your clock and notes are waiting.", cta: "Back to session", run: () => go("live") }
    : !canRun(study)
      ? { icon: "doc", title: "Add a task to your test plan.", body: "You need at least one task before you can run a session.", cta: "Open test plan", run: () => go("script") }
      : ungrouped.length > 0 && study.sessions.length > 0
        ? { icon: "grid", title: `${ungrouped.length} note${ungrouped.length === 1 ? " is" : "s are"} waiting to be sorted.`, body: "Sort them before the next session so patterns show up early.", cta: "Sort now", run: () => go("synthesis") }
        : study.observations.length === 0
          ? { icon: "rec", title: `Ready for ${nextLabel}.`, body: "The clock starts when you press Start, and keys 1–5 tag each note.", cta: `Start ${nextLabel}`, run: () => onStart(nextLabel) }
          : { icon: "spark", title: "Every note is sorted.", body: "Rate how severe each finding is, then copy or export the brief.", cta: "Open findings", run: () => go("synthesis") };

  return (
    <article className="doc-page">
      <header className="doc-head">
        <h1 className="doc-title">{study.title}</h1>
        <dl className="doc-props">
          <dt>Goal</dt>
          <dd>
            {study.goal || (
              <button type="button" className="link" onClick={() => go("script")}>Add what you want to learn in the test plan</button>
            )}
          </dd>

          <dt>Status</dt>
          <dd>
            <span className={"doc-chip" + (live ? " t-fail" : " doc-chip--accent")}>{statusText}</span>
            <span className="muted">{study.sessions.length} session{study.sessions.length === 1 ? "" : "s"} ({finished} finished) · {study.tasks.length} task{study.tasks.length === 1 ? "" : "s"}</span>
          </dd>

          {(ts.total > 0 || sus || ts.seq !== null) && (
            <>
              <dt>Results</dt>
              <dd>
                {ts.rate !== null && <span className="doc-chip t-pass">{ts.rate}% success</span>}
                {sus && <span className="doc-chip">SUS {sus.avg} · {susGrade(sus.avg)}</span>}
                {ts.seq !== null && <span className="doc-chip">Ease {ts.seq}/7</span>}
              </dd>
            </>
          )}

          {study.observer && (
            <>
              <dt>Observer</dt>
              <dd>{study.observer}</dd>
            </>
          )}
        </dl>
      </header>

      {needsBackup(study) && (
        <div className="doc-callout doc-callout--neutral" role="status">
          <I n="download" size={18} />
          <div className="doc-callout__text">
            <b>{study.backedUpAt ? "New notes since your last backup." : "No backup downloaded yet."}</b>{" "}
            <span>Browsers can clear site data, so keep a local copy.</span>
          </div>
          <button type="button" className="btn" onClick={onBackup}>Download backup</button>
        </div>
      )}

      <div className={"doc-callout" + (live ? " doc-callout--live" : "")}>
        <span className="doc-callout__ico" aria-hidden="true">{live ? <span className="rec-dot" /> : <I n={nudge.icon} size={18} />}</span>
        <div className="doc-callout__text">
          <b>{nudge.title}</b> <span>{nudge.body}</span>
        </div>
        <button type="button" className="btn primary" onClick={nudge.run}>{nudge.cta}</button>
      </div>

      {findings.length > 0 && (
        <section className="doc-sec" aria-labelledby="findings-h">
          <div className="doc-sec__head">
            <h2 id="findings-h">Findings so far</h2>
            <button type="button" className="link" onClick={() => go("synthesis")}>Open rainbow sheet</button>
          </div>
          <ul className="doc-rows">
            {findings.slice(0, 6).map(({ g, n }, i) => {
              const total = Math.max(1, study.sessions.length);
              const pct = Math.round((n / total) * 100);
              return (
                <li key={g.id} className="doc-row doc-row--bar">
                  <span className="doc-row__n mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="doc-row__main">
                    {g.severity ? <span className={"doc-chip " + (SEV_CLASS[g.severity] ?? "")}>{sevLabel(g.severity)}</span> : null}
                    <span>{g.title}</span>
                  </span>
                  <span className="doc-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                  <span className="doc-row__end mono muted">{n} of {study.sessions.length}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="doc-sec" aria-labelledby="tasks-h">
        <div className="doc-sec__head">
          <h2 id="tasks-h">Tasks</h2>
          <button type="button" className="link" onClick={() => go("script")}>Edit plan</button>
        </div>
        {study.tasks.length === 0 ? (
          <p className="muted">No tasks yet. <button type="button" className="link" onClick={() => go("script")}>Add one in the test plan</button></p>
        ) : (
          <ul className="doc-rows">
            {study.tasks.map((t, i) => {
              const c = outcomeCounts(study, t.id);
              const total = OUTCOMES.reduce((a, o) => a + c[o.id], 0);
              const st = taskStats(study, t.id);
              return (
                <li key={t.id} className="doc-row doc-row--bar">
                  <span className="doc-row__n mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="doc-row__main">{t.title}</span>
                  <span className="doc-bar" aria-label={OUTCOMES.map((o) => `${c[o.id]} ${o.label.toLowerCase()}`).join(", ")}>
                    {total ? OUTCOMES.map((o) => (c[o.id] ? <span key={o.id} style={{ width: `${(c[o.id] / total) * 100}%`, background: OC_COLOR[o.id] }} /> : null)) : null}
                  </span>
                  <span className="doc-row__end mono muted">
                    {st.rate === null ? "–" : `${st.rate}%`}{st.seq !== null ? ` · ${st.seq}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {latest.length > 0 && (
        <section className="doc-sec" aria-labelledby="notes-h">
          <div className="doc-sec__head">
            <h2 id="notes-h">Latest notes</h2>
            <span className="muted">{latest[0].participantId}</span>
          </div>
          <ul className="doc-rows">
            {latest.map((o) => {
              const ti = study.tasks.findIndex((t) => t.id === o.taskId);
              return (
                <li key={o.id} className="doc-row doc-row--note">
                  <span className="doc-row__n mono">{fmt(o.t)}</span>
                  <span className="doc-row__main">
                    <span className={"doc-chip t-" + o.tag}><I n={MARK[o.tag]} size={12} />{tagLabel(o.tag)}</span>
                    <span>{o.note}</span>
                  </span>
                  <span className="doc-row__end muted">{o.participantId} · Task {ti + 1}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <footer className="doc-foot muted">
        Everything stays in this browser. <button type="button" className="link" onClick={onNew}>Start another study</button>
      </footer>
    </article>
  );
}

function Welcome({ study, all, next, act, live }: { study: Study; all: ReturnType<typeof steps>; next: string; act: (id: keyof typeof COPY) => void; live: boolean }) {
  const doneCount = all.filter((s) => s.done).length;
  return (
    <article className="doc-page">
      <header className="doc-head">
        <h1 className="doc-title">{study.title === "Untitled study" ? "Welcome to Thinkaloud Kit" : study.title}</h1>
        <p className="doc-lead">Take notes during usability tests and turn them into findings. Everything stays in this browser, with no account and nothing uploaded.</p>
        <dl className="doc-props">
          <dt>Status</dt>
          <dd>
            <span className="doc-chip doc-chip--accent">Getting started</span>
            <span className="muted">{doneCount} of 3 steps complete</span>
          </dd>
          <dt>Storage</dt>
          <dd>Local browser only. Download a JSON backup anytime to share or merge.</dd>
          <dt>Shortcuts</dt>
          <dd>Keys <kbd>1</kbd>–<kbd>5</kbd> pick a tag, <kbd>Enter</kbd> saves, <kbd>?</kbd> opens all shortcuts</dd>
        </dl>
      </header>

      <div className="doc-callout">
        <span className="doc-callout__ico" aria-hidden="true"><I n="doc" size={18} /></span>
        <div className="doc-callout__text">
          <b>Start with your test plan.</b> <span>Add your study goal and at least one task before running your first session.</span>
        </div>
        <button type="button" className="btn primary" onClick={() => act("plan")}>Open test plan</button>
      </div>

      <section className="doc-sec" aria-labelledby="steps-h">
        <div className="doc-sec__head">
          <h2 id="steps-h">Three steps</h2>
          <span className="muted">{doneCount} of 3 done</span>
        </div>
        <ol className="doc-rows">
          {all.map((s, i) => {
            const c = COPY[s.id];
            const isNext = s.id === next && !s.done;
            const locked = !s.done && all.slice(0, i).some((p) => !p.done) && !(s.id === "run" && live);
            return (
              <li key={s.id} className={"doc-row doc-row--step" + (locked ? " is-locked" : "")}>
                <span className="doc-row__n mono">{String(i + 1).padStart(2, "0")}</span>
                <div className="doc-row__copy">
                  <div className="doc-row__title">
                    <b>{c.title}</b>
                    {isNext && <span className="doc-chip doc-chip--accent">Up next</span>}
                  </div>
                  <p>{c.body}</p>
                  <span className="doc-row__sub muted">{locked ? `Finish step ${all.findIndex((p) => !p.done) + 1} first` : s.summary}</span>
                </div>
                <button type="button" className={"btn" + (isNext ? " primary" : "")} disabled={locked} onClick={() => act(s.id)}>{c.cta}</button>
              </li>
            );
          })}
        </ol>
      </section>
    </article>
  );
}
