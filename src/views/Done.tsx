import { useState } from "react";
import type { Session, Study } from "../types";
import { susGrade, susScore } from "../logic";
import { Mark, OUT_LABEL, mmss, plural } from "../shared";
import { SusForm } from "./Extras";

/* The session is over: a summary, the optional wrap-up questionnaire, then what's next. */
export function Done({ study, session, next, onSus, onNext, onReview }: {
  study: Study; session: Session; next: string;
  onSus: (answers: number[]) => void; onNext: () => void; onReview: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const notes = study.observations.filter((o) => o.participantId === session.id);
  const score = susScore(session.sus);
  const done = study.sessions.filter((x) => x.done).length;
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
    <>
      <div className="done-icon"><Mark o="pass" /></div>
      <h1>Session with {session.label} is done</h1>
      <p className="lead">{mmss(session.durationSec)} · {plural(notes.length, "note")}. Thank the participant. Everything is saved.</p>
      <div className="list summary">
        {study.tasks.map((t, i) => {
          const o = session.outcomes[t.id];
          const n = notes.filter((x) => x.taskId === t.id).length;
          const ease = session.seq?.[t.id];
          return (
            <div className="row row--flat" key={t.id}>
              <Mark o={o} /><span className="r-title">{i + 1}. {t.title}</span>
              <span className="r-meta">{o ? OUT_LABEL[o] : "Not reached"}{ease ? ` · ease ${ease}/7` : ""}{n ? ` · ${plural(n, "note")}` : ""}</span>
            </div>
          );
        })}
      </div>
      <div className="sus-card">
        {score === null ? (
          <>
            <div><b>Wrap-up questionnaire</b><span>The System Usability Scale: 10 quick statements for {session.label} to rate.</span></div>
            <button type="button" className="btn btn--small" onClick={() => setAsking(true)}>Ask now</button>
          </>
        ) : (
          <div><b>Usability score: {score}</b><span>Grade {susGrade(score)}. 68 is average. <button type="button" className="link link--quiet" onClick={() => setAsking(true)}>Change answers</button></span></div>
        )}
      </div>
      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={onNext}>Start next session ({next})</button>
        <button type="button" className="link" onClick={onReview}>Review {plural(done, "session")}</button>
      </div>
    </>
  );
}
