import { useState } from "react";
import type { Study } from "../types";
import { canRecord } from "../recorder";
import { plural, type Update } from "../shared";

/* Step 2: who the session is with, and the two options. The timer starts with the session. */
export function Ready({ study, update, next, onStart, onEdit }: {
  study: Study; update: Update; next: string;
  onStart: (label: string, record: boolean) => void; onEdit: () => void;
}) {
  const [label, setLabel] = useState(next);
  const [record, setRecord] = useState(false);
  const taken = study.sessions.some((x) => x.label === label.trim() && x.done);
  return (
    <>
      <p className="step">Step 2 · New session</p>
      <h1>{study.title}</h1>
      <p className="lead">{plural(study.tasks.length, "task")}. When the participant is ready, start the session. The timer starts with it.</p>
      <div className="field field--short">
        <label htmlFor="pcode">Participant</label>
        <input className="input" id="pcode" value={label} onChange={(e) => setLabel(e.target.value)} aria-describedby={taken ? "pcode-note" : undefined} />
        {taken && <p className="muted small" id="pcode-note">{label.trim()} already has a session. Starting again adds to it.</p>}
      </div>
      <fieldset className="opts">
        <legend className="sr">Options</legend>
        <label className="opt">
          <input type="checkbox" checked={study.askEase !== false} onChange={(e) => update((s) => ({ ...s, askEase: e.target.checked }))} />
          <span><b>Ask how easy each task was</b><span>One question after each task, 1 (very hard) to 7 (very easy).</span></span>
        </label>
        {canRecord() && (
          <label className="opt">
            <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} />
            <span><b>Record the screen and microphone</b><span>Saved in this browser only. You can play any note's moment later.</span></span>
          </label>
        )}
      </fieldset>
      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={() => onStart(label.trim() || next, record)}>Start session</button>
        <button type="button" className="link" onClick={onEdit}>Edit tasks</button>
      </div>
    </>
  );
}
