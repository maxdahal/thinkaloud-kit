import { useEffect, useRef, useState } from "react";
import type { Study } from "../types";
import { canRecord } from "../recorder";
import { closeOnBackdrop, type Update } from "../shared";

/* A small sheet to start a session: who it's with, and two switches. */
export function NewSession({ study, update, next, onStart, onClose }: {
  study: Study; update: Update; next: string;
  onStart: (label: string, record: boolean) => void; onClose: () => void;
}) {
  const [label, setLabel] = useState(next);
  const [record, setRecord] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const taken = study.sessions.some((x) => x.label === label.trim() && x.done);
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(label.trim() || next, record);
    dlg.current?.close();
  };
  return (
    <dialog ref={dlg} className="dialog dialog--sm" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="ns-h">
      <form onSubmit={start}>
        <h2 id="ns-h">New session</h2>
        <div className="ns-row">
          <label htmlFor="pcode">Participant</label>
          <input className="input input--code" id="pcode" value={label} onChange={(e) => setLabel(e.target.value)} autoFocus />
        </div>
        {taken && <p className="muted small">{label.trim()} already has a session. Starting again adds to it.</p>}
        <label className="switch">
          <span>Ask how easy each task was</span>
          <input type="checkbox" role="switch" checked={study.askEase !== false} onChange={(e) => update((s) => ({ ...s, askEase: e.target.checked }))} />
        </label>
        {canRecord() && (
          <label className="switch">
            <span>Record screen and microphone</span>
            <input type="checkbox" role="switch" checked={record} onChange={(e) => setRecord(e.target.checked)} />
          </label>
        )}
        <div className="dialog__foot">
          <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="submit" className="btn btn--primary btn--small">Start session</button>
        </div>
      </form>
    </dialog>
  );
}
