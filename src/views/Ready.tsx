import { useEffect, useRef, useState } from "react";
import type { Study } from "../types";
import { canRecordMode, type RecMode } from "../recorder";
import { closeOnBackdrop, type Update } from "../shared";

/* A small sheet to start a session: who it's with, and two switches. */
export function NewSession({ study, update, next, onStart, onClose }: {
  study: Study; update: Update; next: string;
  onStart: (label: string, record: RecMode | null) => void; onClose: () => void;
}) {
  const [label, setLabel] = useState(next);
  const modes = (["audio", "screen", "camera"] as RecMode[]).filter(canRecordMode);
  const saved = (typeof localStorage !== "undefined" ? localStorage.getItem("usekit.recMode") : null) as RecMode | "off" | null;
  const [record, setRecord] = useState<RecMode | "off">(saved && (saved === "off" || modes.includes(saved)) ? saved : "off");
  const pickRec = (m: RecMode | "off") => { setRecord(m); try { localStorage.setItem("usekit.recMode", m); } catch { /* private mode */ } };
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const taken = study.sessions.some((x) => x.label === label.trim() && x.done);
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(label.trim() || next, record === "off" ? null : record);
    dlg.current?.close();
  };
  return (
    <dialog ref={dlg} className="dialog dialog--sm" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="ns-h">
      <form onSubmit={start}>
        <h2 id="ns-h">Add participant</h2>
        <div className="ns-row">
          <label htmlFor="pcode">Participant</label>
          <input className="input input--code" id="pcode" value={label} onChange={(e) => setLabel(e.target.value)} autoFocus />
        </div>
        {taken && <p className="muted small">{label.trim()} already has a session. Starting again adds to it.</p>}
        <label className="switch">
          <span>Ask how easy each task was</span>
          <input type="checkbox" role="switch" checked={study.askEase !== false} onChange={(e) => update((s) => ({ ...s, askEase: e.target.checked }))} />
        </label>
        {modes.length > 0 && (
          <fieldset className="uk-recpick">
            <legend>Record this session</legend>
            <div className="uk-seg uk-recpick__seg">
              {([["off", "Don’t record"], ["audio", "Audio"], ["screen", "Screen"], ["camera", "Camera"]] as [RecMode | "off", string][])
                .filter(([m]) => m === "off" || modes.includes(m as RecMode))
                .map(([m, text]) => (
                  <label key={m} className={record === m ? "is-on" : ""}>
                    <input type="radio" name="recmode" value={m} checked={record === m} onChange={() => pickRec(m)} />
                    {text}
                  </label>
                ))}
            </div>
            <p className="muted small uk-recpick__note">
              {record === "off" && "Only your notes are kept."}
              {record === "audio" && "Records the microphone. Ask the participant first."}
              {record === "screen" && "Records a screen or tab you share, plus the microphone. Ask the participant first."}
              {record === "camera" && "Records live video and the microphone, with a small preview during the session. Ask the participant first."}
              {record !== "off" && " Stays in this browser and isn’t uploaded anywhere."}
            </p>
          </fieldset>
        )}
        <div className="dialog__foot">
          <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="submit" className="btn btn--primary btn--small">Start session</button>
        </div>
      </form>
    </dialog>
  );
}
