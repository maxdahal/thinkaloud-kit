import { useEffect, useRef } from "react";
import { STUDY_TEMPLATES } from "../logic";
import { closeOnBackdrop } from "../shared";

/* Pick a ready-made test. Each one fills in the goal and tasks, which you can then edit. */
export function TemplateDialog({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const list = STUDY_TEMPLATES.filter((t) => t.tasks.length);
  return (
    <dialog ref={dlg} className="dialog dialog--tpl" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="tpl-h">
      <h2 id="tpl-h">Start from a template</h2>
      <p className="muted">Common tests with the tasks already written. You can change anything after.</p>
      <div className="tpls">
        {list.map((t) => (
          <button key={t.id} type="button" className="tpl" onClick={() => { onPick(t.id); dlg.current?.close(); }}>
            <b>{t.title}</b>
            <span className="tpl__goal">{t.goal}</span>
            <ol>{t.tasks.map((k) => <li key={k.title}>{k.title}</li>)}</ol>
          </button>
        ))}
      </div>
      <div className="dialog__foot"><span /><button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button></div>
    </dialog>
  );
}
