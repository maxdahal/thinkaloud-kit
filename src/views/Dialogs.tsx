import { useState } from "react";
import type { Study } from "../types";
import { Button, Dialog, TextField } from "../ui";

/* Starting a session is a short decision, so it gets a small dialog. Planning uses the large plan dialog (Flow modal). */

export function StartDialog({ code, study, existing, onClose, onStart }: {
  code: string; study: Study; existing: boolean; onClose: () => void; onStart: (label: string, clock: boolean) => void;
}) {
  const [label, setLabel] = useState(code);
  const [clock, setClock] = useState(false);
  const clash = !existing && label.trim() !== code && study.sessions.some((s) => s.label === label.trim());
  const go = () => onStart(label.trim() || code, clock);
  return (
    <Dialog open icon="play_circle" headline={existing ? `Continue session ${code}` : "Start a session"} onClose={onClose}
      actions={<><Button variant="text" onClick={onClose}>Cancel</Button><Button variant="filled" icon="play_arrow" disabled={clash} onClick={go}>{existing ? "Continue" : "Open session"}</Button></>}>
      <form className="dlg-form" onSubmit={(e) => { e.preventDefault(); if (!clash) go(); }}>
        {!existing && (
          <TextField autoFocus label="Participant code" supportingText={clash ? "That code is already used in this study." : "Use a code, not a name, so notes stay anonymous."} value={label} onValue={setLabel} maxLength={12} />
        )}
        <ol className="dlg-steps">
          <li>Read the intro and get consent.</li>
          <li>Ask them to think out loud as they work.</li>
          <li>Read each task, then take notes. {study.tasks.length} task{study.tasks.length === 1 ? "" : "s"} are ready.</li>
        </ol>
        <label className="check-row">
          <input type="checkbox" checked={clock} onChange={(e) => setClock(e.target.checked)} />
          <span><b>Start the timer now</b><small>Leave off to start it yourself once the participant begins.</small></span>
        </label>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
