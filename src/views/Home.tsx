import type { Study } from "../types";
import { plural } from "../shared";

/* First visit: what the app does and how to start. With a test: where you are and what's next. */
export function Home({ study, hasTest, liveLabel, next, onCreate, onSample, onRestore, onStart, onResume, onReview, onEdit }: {
  study: Study; hasTest: boolean; liveLabel: string | null; next: string;
  onCreate: () => void; onSample: () => void; onRestore: () => void;
  onStart: () => void; onResume: () => void; onReview: () => void; onEdit: () => void;
}) {
  if (!hasTest) {
    return (
      <>
        <h1>Run a usability test without losing track</h1>
        <p className="lead">Write your tasks once. During each session, the app shows one task at a time so you can keep your eyes on the participant.</p>
        <ol className="how">
          <li><div><b>Create a test</b><span>Name it and add the tasks you'll ask people to try.</span></div></li>
          <li><div><b>Run a session</b><span>Read each task aloud, type notes as they work, then say how it went.</span></div></li>
          <li><div><b>Review</b><span>See every participant's notes side by side and turn them into findings.</span></div></li>
        </ol>
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={onCreate}>Create a test</button>
          <button type="button" className="link" onClick={onSample}>Try it with a sample test</button>
        </div>
        <p className="privacy">Everything stays in this browser. Nothing is uploaded. <button type="button" className="link link--quiet" onClick={onRestore}>Restore from a backup</button></p>
      </>
    );
  }
  const done = study.sessions.filter((x) => x.done).length;
  return (
    <>
      <p className="step">Your test</p>
      <h1>{study.title}</h1>
      {study.goal && <p className="lead">{study.goal}</p>}
      <p className="r-sum">{plural(study.tasks.length, "task")} · {plural(done, "session")} done</p>
      <div className="actions">
        {liveLabel
          ? <button type="button" className="btn btn--primary" onClick={onResume}><span className="rec-dot" aria-hidden="true" />Return to the session with {liveLabel}</button>
          : <button type="button" className="btn btn--primary" onClick={onStart}>Start session {next}</button>}
        {done > 0 && <button type="button" className="link" onClick={onReview}>Review {plural(done, "session")}</button>}
        <button type="button" className="link" onClick={onEdit}>Edit tasks</button>
      </div>
    </>
  );
}
