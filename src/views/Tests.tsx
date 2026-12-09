import { useEffect, useRef, useState } from "react";
import type { StudyMeta } from "../types";
import { Mark, plural } from "../shared";

/* Stored tests library: completed and in-progress studies saved in this browser. */
export function Tests({
  studies, activeId, onOpen, onDelete, onNew,
}: {
  studies: StudyMeta[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirmItem = studies.find((s) => s.id === confirmId) ?? null;

  const completed = studies.filter((s) => !!s.completedAt);
  const inProgress = studies.filter((s) => !s.completedAt);

  if (!studies.length) {
    return (
      <div className="emptycard">
        <b>No saved tests yet</b>
        <span>Tests you create or finish stay stored here in your browser.</span>
        <button type="button" className="btn btn--primary" onClick={onNew}>+ New test</button>
      </div>
    );
  }

  const renderGroup = (heading: string, items: StudyMeta[]) => (
    <section className="ws-section" key={heading}>
      <h2 className="ws-sec-label">{heading} ({items.length})</h2>
      <div className="tlib">
        {items.map((m) => {
          const isOpen = m.id === activeId;
          const date = new Date(m.completedAt ?? m.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
          const metaParts = [
            m.tasks ? plural(m.tasks, "task") : null,
            plural(m.sessions, "session"),
            m.findings ? plural(m.findings, "finding") : m.notes ? plural(m.notes, "note") : null,
            m.completedAt ? `Done ${date}` : `Updated ${date}`,
          ].filter(Boolean);
          return (
            <div key={m.id} className={"tlib__row" + (isOpen ? " is-open" : "")}>
              <div className="tlib__info">
                <div className="tlib__top">
                  <b className="tlib__title">{m.title || "Untitled test"}</b>
                  {isOpen && <span className="tlib__pill tlib__pill--open">Open</span>}
                  {m.completedAt && (
                    <span className="tlib__pill tlib__pill--done">
                      <Mark o="pass" />Completed
                    </span>
                  )}
                </div>
                <p className="tlib__meta">{metaParts.join(" · ")}</p>
              </div>
              <div className="tlib__acts">
                <button
                  type="button"
                  className={"btn btn--small" + (isOpen ? " btn--primary" : "")}
                  onClick={() => onOpen(m.id)}
                >
                  {isOpen ? "Resume" : m.completedAt ? "View results" : "Open"}
                </button>
                <button
                  type="button"
                  className="btn btn--small btn--quiet-danger"
                  onClick={() => setConfirmId(m.id)}
                  aria-label={`Delete ${m.title || "test"}`}
                  title="Delete test"
                >
                  <TrashIcon /><span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="home-ws">
      {inProgress.length > 0 && renderGroup("In progress", inProgress)}
      {completed.length > 0 && renderGroup("Completed", completed)}

      {confirmItem && (
        <ConfirmDeleteSavedDialog
          title={confirmItem.title || "Untitled test"}
          onDelete={() => { setConfirmId(null); onDelete(confirmItem.id); }}
          onClose={() => setConfirmId(null)}
        />
      )}
    </div>
  );
}

function ConfirmDeleteSavedDialog({ title, onDelete, onClose }: {
  title: string; onDelete: () => void; onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog" onClose={onClose} aria-labelledby="del-saved-h">
      <h2 id="del-saved-h">Delete "{title}"?</h2>
      <p className="muted">This permanently removes the test, its sessions, and all notes from this browser.</p>
      <div className="dialog__foot">
        <span />
        <div className="actions actions--tight">
          <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="button" className="btn btn--small btn--danger" onClick={onDelete}>Delete test</button>
        </div>
      </div>
    </dialog>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" />
    </svg>
  );
}
