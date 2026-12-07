import { useEffect, useRef, type ReactNode } from "react";
import { IconButton, LinearProgress } from "../ui";
import { I } from "../icons";

export type RailStep = { label: string; sub?: string; state: "done" | "current" | "todo"; onClick?: () => void };

/* The frame every guided flow uses (plan, session, sorting):
   ✕ and a title on top with a progress bar, one focused question in the middle,
   Back on the left and the next step on the right at the bottom.
   modal: the same frame as a large dialog over the page, with an optional step list (rail)
   on the left so you always see every step, where you are and what's finished. */
export function Flow({ title, sub, step, total, onClose, closeLabel = "Close", tools, eyebrow, headline, lede, children, back, actions, modal, rail }: {
  title: string; sub?: string; step: number; total: number; onClose: () => void; closeLabel?: string; tools?: ReactNode;
  eyebrow?: string; headline: ReactNode; lede?: ReactNode; children?: ReactNode; back?: ReactNode; actions?: ReactNode;
  modal?: boolean; rail?: RailStep[];
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);

  const shown = Math.min(step, total);
  const frame = (
    <>
      <header className="flow-bar">
        {!modal && <IconButton icon="close" label={closeLabel} onClick={onClose} />}
        <div className="flow-bar-title">
          <span className="md-title-medium" id={modal ? "flow-title" : undefined}>{title}</span>
          {sub && <span className="md-body-medium muted">{sub}</span>}
        </div>
        {tools && <div className="flow-tools">{tools}</div>}
        <span className="md-label-large muted flow-count">Step {shown} of {total}</span>
        {modal && <IconButton icon="close" label={closeLabel} onClick={onClose} />}
      </header>
      <LinearProgress className="flow-prog" value={total ? shown / total : 0} aria-label={`Step ${shown} of ${total}`} />

      <div className="flow-main">
        {rail && (
          <nav className="flow-rail" aria-label="Steps">
            <ol>
              {rail.map((r, i) => (
                <li key={i}>
                  <button type="button" className={"rail-step is-" + r.state} aria-current={r.state === "current" ? "step" : undefined} disabled={!r.onClick} onClick={r.onClick}>
                    <span className="rail-dot" aria-hidden="true">{r.state === "done" ? <I n="check" size={13} /> : i + 1}</span>
                    <span className="rail-text"><b>{r.label}</b>{r.sub && <small>{r.sub}</small>}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <main className="flow-body">
          <div className="flow-inner">
            {eyebrow && <span className="md-label-large flow-eyebrow">{eyebrow}</span>}
            <h1 className="md-headline-medium flow-h">{headline}</h1>
            {lede && <p className="md-body-large muted flow-lede">{lede}</p>}
            <div className="flow-content">{children}</div>
          </div>
        </main>
      </div>

      <footer className="flow-foot">
        <div className="flow-foot-inner">
          <div className="flow-back">{back}</div>
          <div className="flow-actions">{actions}</div>
        </div>
      </footer>
    </>
  );

  if (modal) {
    return (
      <dialog ref={dlg} className="flow flow--modal" aria-labelledby="flow-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
        {frame}
      </dialog>
    );
  }
  return <div className="flow">{frame}</div>;
}
