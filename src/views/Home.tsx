import { useEffect, useRef, useState } from "react";
import type { Study } from "../types";
import { Mark, mmss, plural } from "../shared";

/* Calm Notion/Linear-style workspace Home: active study card + clean action list + quiet 4-step overview. */
export function Home({ study, hasTest, live, next, onNew, onTemplate, onSample, onRestore, onStart, onResume, onOpen, onBackup, onDelete }: {
  study: Study;
  hasTest: boolean;
  live: { label: string; task: number; elapsed: number } | null;
  next: string;
  onNew: () => void;
  onTemplate: () => void;
  onSample: () => void;
  onRestore: () => void;
  onStart: () => void;
  onResume: () => void;
  onOpen: () => void;
  onBackup: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const done = study.sessions.filter((x) => x.done).length;
  const title = study.title && study.title !== "Untitled study" ? study.title : "Untitled test";

  return (
    <div className="home-ws">
      {hasTest && (
        <section className="ws-section" aria-label="Current test">
          <h2 className="ws-sec-label">Current test</h2>
          <div className={"proj-card" + (live ? " proj-card--live" : study.completedAt ? " proj-card--done" : "")}>
            <div className="proj-card__info">
              <div className="proj-card__top">
                <span className="proj-card__status">
                  {live ? (
                    <><span className="rec-dot rec-dot--pulse" aria-hidden="true" />Live session · {live.label}</>
                  ) : study.completedAt ? (
                    <><Mark o="pass" />Completed</>
                  ) : (
                    "In progress"
                  )}
                </span>
              </div>
              <b className="proj-card__title">{title}</b>
              <p className="proj-card__meta">
                {live
                  ? `Task ${live.task} of ${study.tasks.length} · ${mmss(live.elapsed)}`
                  : `${plural(study.tasks.length, "task")} · ${plural(done, "session")} done${study.groups.length ? ` · ${plural(study.groups.length, "finding")}` : ""}`}
              </p>
            </div>
            <div className="proj-card__acts">
              {live ? (
                <button type="button" className="btn btn--primary" onClick={onResume}>Resume {live.label}</button>
              ) : (
                <>
                  <button type="button" className="btn" onClick={onStart}>+ Start {next}</button>
                  <button type="button" className="btn btn--primary" onClick={onOpen}>
                    {study.completedAt ? "View results" : "Continue"}
                  </button>
                </>
              )}
              <button type="button" className="btn btn--quiet-danger" onClick={() => setConfirmDelete(true)} aria-label="Delete test" title="Delete test">
                <TrashIcon /><span>Delete</span>
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="ws-section" aria-label="Start a test">
        <h2 className="ws-sec-label">{hasTest ? "Start something else" : "Get started"}</h2>
        <div className="qlist">
          <button type="button" className="qrow" onClick={onNew}>
            <span className="qrow__ico qrow__ico--blue" aria-hidden="true"><PlusIcon /></span>
            <span className="qrow__txt">
              <b>New blank test</b>
              <span>Name your study and write the tasks to read aloud.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onTemplate}>
            <span className="qrow__ico" aria-hidden="true"><TemplateIcon /></span>
            <span className="qrow__txt">
              <b>Start from a template</b>
              <span>Pick a ready-made usability script and edit it to fit.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onSample}>
            <span className="qrow__ico" aria-hidden="true"><SampleIcon /></span>
            <span className="qrow__txt">
              <b>Explore sample study</b>
              <span>Load 5 example sessions and findings to see how everything fits.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
          <button type="button" className="qrow" onClick={onRestore}>
            <span className="qrow__ico" aria-hidden="true"><UploadIcon /></span>
            <span className="qrow__txt">
              <b>Open a backup</b>
              <span>Restore a .json study file saved on your computer.</span>
            </span>
            <span className="qrow__go" aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      <section className="ws-section" aria-label="How it works">
        <h2 className="ws-sec-label">How a test flows</h2>
        <ol className="flow-strip">
          <li>
            <span className="flow-strip__n">1</span>
            <b>Script</b>
            <span>Write tasks to read aloud.</span>
          </li>
          <li>
            <span className="flow-strip__n">2</span>
            <b>Sessions</b>
            <span>Take notes one task at a time.</span>
          </li>
          <li>
            <span className="flow-strip__n">3</span>
            <b>Sort notes</b>
            <span>Group notes into findings.</span>
          </li>
          <li>
            <span className="flow-strip__n">4</span>
            <b>Results</b>
            <span>Share the rainbow sheet and report.</span>
          </li>
        </ol>
      </section>
      {confirmDelete && (
        <DeleteConfirmDialog
          title={title}
          onBackup={onBackup}
          onDelete={() => { setConfirmDelete(false); onDelete(); }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}

function DeleteConfirmDialog({ title, onBackup, onDelete, onClose }: {
  title: string; onBackup: () => void; onDelete: () => void; onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog" onClose={onClose} aria-labelledby="del-study-h">
      <h2 id="del-study-h">Delete "{title}"?</h2>
      <p className="muted">This removes the test, its sessions, and all notes from this device. Download a backup first if you might want them later.</p>
      <div className="dialog__foot">
        <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
        <div className="actions actions--tight">
          <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="button" className="btn btn--small btn--danger" onClick={onDelete}>Delete test</button>
        </div>
      </div>
    </dialog>
  );
}

const ico = { viewBox: "0 0 20 20", width: 17, height: 17, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function PlusIcon() { return <svg {...ico}><path d="M10 4.5v11M4.5 10h11" /></svg>; }
function TemplateIcon() { return <svg {...ico}><rect x="3.5" y="3.5" width="13" height="13" rx="2.5" /><path d="M7 7.5h6M7 10.5h6M7 13.5h3.5" /></svg>; }
function SampleIcon() { return <svg {...ico}><path d="M4 14.5h12M6 11.5v3M10 8v6.5M14 5.5v9" /></svg>; }
function UploadIcon() { return <svg {...ico}><path d="M10 13V4.5M6.5 8 10 4.5 13.5 8" /><path d="M4 13.5v1a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1" /></svg>; }
function TrashIcon() { return <svg {...ico} width={15} height={15}><path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" /></svg>; }
