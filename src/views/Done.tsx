import { useState } from "react";
import type { Session, Study } from "../types";
import { susGrade, susScore } from "../logic";
import { Mark, OUT_LABEL, mmss, plural } from "../shared";
import { SusForm } from "./Extras";

/* Clean, intuitive post-session summary: shows how each task went for this participant,
   offers the optional wrap-up questionnaire, and returns cleanly to Step 2 (Sessions)
   or starts the next participant. */
export function Done({ study, session, next, onSus, onNext, onSessions }: {
  study: Study;
  session: Session;
  next: string;
  onSus: (answers: number[]) => void;
  onNext: () => void;
  onSessions: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const notes = study.observations.filter((o) => o.participantId === session.id);
  const score = susScore(session.sus);

  if (asking) {
    return (
      <>
        <p className="step">Session with {session.label}</p>
        <h1>Wrap-up questionnaire</h1>
        <p className="lead">Hand the screen to {session.label}, or read each line aloud. 1 means strongly disagree, 5 strongly agree. It takes about a minute.</p>
        <SusForm initial={session.sus} onSave={(a) => { onSus(a); setAsking(false); }} onSkip={() => setAsking(false)} />
      </>
    );
  }

  return (
    <div className="sd-wrap">
      <header className="sd-head">
        <span className="sd-head__icon" aria-hidden="true"><Mark o="pass" /></span>
        <div>
          <h1>{session.label} session saved</h1>
          <p className="sd-head__meta">
            {mmss(session.durationSec)} · {plural(notes.length, "note")} · Thank the participant before moving on.
          </p>
        </div>
      </header>

      <section className="panel sd-card" aria-label="Task outcomes">
        <div className="sd-card__h">
          <h2>Task outcomes</h2>
          <span className="muted small">{plural(study.tasks.length, "task")}</span>
        </div>
        <ol className="sd-list">
          {study.tasks.map((t, i) => {
            const o = session.outcomes[t.id];
            const n = notes.filter((x) => x.taskId === t.id).length;
            const ease = session.seq?.[t.id];
            return (
              <li className="sd-row" key={t.id}>
                <Mark o={o} />
                <span className="sd-row__title">
                  <span className="sd-row__n">{i + 1}.</span> {t.title}
                </span>
                <span className="sd-row__meta">
                  <span className={"sd-out" + (o ? ` sd-out--${o}` : "")}>{o ? OUT_LABEL[o] : "Not reached"}</span>
                  {ease ? <span>· ease {ease}/7</span> : null}
                  {n > 0 ? <span>· {plural(n, "note")}</span> : null}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="sus-card sd-sus" aria-label="Optional questionnaire">
        {score === null ? (
          <>
            <div>
              <b>Optional: Wrap-up questionnaire</b>
              <span>10 quick SUS statements for {session.label} to rate (~1 min).</span>
            </div>
            <button type="button" className="btn btn--small" onClick={() => setAsking(true)}>Ask now</button>
          </>
        ) : (
          <div>
            <b>Usability score: {score}</b>
            <span>
              Grade {susGrade(score)} (68 is average).{" "}
              <button type="button" className="link link--quiet" onClick={() => setAsking(true)}>Edit answers</button>
            </span>
          </div>
        )}
      </section>

      <div className="sd-acts">
        <button type="button" className="btn" onClick={onNext}>+ Start {next}</button>
        <button type="button" className="btn btn--primary" onClick={onSessions}>Done — Back to Sessions</button>
      </div>
    </div>
  );
}
