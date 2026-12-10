import { useEffect, useRef, useState } from "react";
import type { Study, StudyMeta } from "../types";
import { loadStudy } from "../store";
import { countedSessions, severityLabel } from "../logic";
import { Mark, closeOnBackdrop, isQuote, mmss, plural } from "../shared";

type RepoFilter = "all" | "critical" | "major" | "quotes";

/* Stored tests library + Cross-Study Repository Search:
   Search findings, recommendations, and quotes across every saved study locally in your browser. */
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
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RepoFilter>("all");
  const [loaded, setLoaded] = useState<Study[]>([]);
  const [loading, setLoading] = useState(false);
  const confirmItem = studies.find((s) => s.id === confirmId) ?? null;

  const searching = query.trim().length > 0 || filter !== "all";

  useEffect(() => {
    if (!searching || !studies.length) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    Promise.all(studies.map((m) => loadStudy(m.id))).then((res) => {
      if (!cancelled) {
        setLoaded(res.filter((x): x is Study => x !== null));
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [searching, studies]);

  const completed = studies.filter((s) => !!s.completedAt);
  const inProgress = studies.filter((s) => !s.completedAt);

  if (!studies.length) {
    return (
      <div className="emptycard">
        <b>No saved studies yet</b>
        <span>Studies you create or finish stay stored here in your browser.</span>
        <button type="button" className="btn btn--primary" onClick={onNew}>+ New study</button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const findingHits: { study: Study; title: string; rec?: string; severity?: number; task: string; ppl: number; total: number }[] = [];
  const quoteHits: { study: Study; participant: string; t: number; note: string; quote: boolean; task: string }[] = [];

  if (searching) {
    for (const st of loaded) {
      if (filter !== "quotes") {
        for (const g of st.groups) {
          if (filter === "critical" && g.severity !== 4) continue;
          if (filter === "major" && (g.severity ?? 0) < 3) continue;
          const hay = `${g.title} ${g.recommendation ?? ""} ${st.title}`.toLowerCase();
          if (q && !hay.includes(q)) continue;
          const notes = st.observations.filter((o) => o.groupId === g.id);
          const ppl = new Set(notes.map((o) => o.participantId)).size;
          if (ppl === 0) continue;
          const totalCounted = countedSessions(st).length || st.sessions.length;
          findingHits.push({
            study: st,
            title: g.title,
            rec: g.recommendation,
            severity: g.severity,
            task: st.tasks.find((t) => t.id === g.taskId)?.title ?? "",
            ppl,
            total: totalCounted,
          });
        }
      }
      if (filter === "all" || filter === "quotes") {
        for (const o of st.observations) {
          const quote = isQuote(o);
          if (filter === "quotes" && !quote) continue;
          const hay = `${o.note} ${st.title}`.toLowerCase();
          if (q && !hay.includes(q)) continue;
          if (!q && filter !== "quotes") continue;
          quoteHits.push({
            study: st,
            participant: st.sessions.find((x) => x.id === o.participantId)?.label ?? o.participantId,
            t: o.t,
            note: o.note,
            quote,
            task: st.tasks.find((t) => t.id === o.taskId)?.title ?? "",
          });
        }
      }
    }
    findingHits.sort((a, b) => (b.severity ?? 0) - (a.severity ?? 0) || b.ppl - a.ppl);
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
      {/* Cross-study repository search bar */}
      <div className="repo-bar">
        <div className="repo-search-wrap">
          <SearchIcon />
          <label className="sr" htmlFor="repo-q">Search across all saved tests</label>
          <input
            id="repo-q"
            className="input repo-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search findings, recommendations, and quotes across all tests…"
          />
          {query && (
            <button type="button" className="repo-clear" onClick={() => setQuery("")} aria-label="Clear search">×</button>
          )}
        </div>
        <div className="repo-chips" role="group" aria-label="Filter repository">
          {([
            ["all", "All tests"],
            ["critical", "Critical"],
            ["major", "Major+"],
            ["quotes", "Quotes"],
          ] as [RepoFilter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={"repo-chip" + (filter === id ? " is-on" : "")}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {searching ? (
        <div className="repo-results">
          {findingHits.length > 0 && (
            <section className="ws-section">
              <h2 className="ws-sec-label">Matching findings ({findingHits.length})</h2>
              <div className="tlib">
                {findingHits.map((hit, i) => (
                  <button key={`${hit.study.id}-f-${i}`} type="button" className="repo-hit" onClick={() => onOpen(hit.study.id)}>
                    <div className="repo-hit__top">
                      {hit.severity && <span className={"sev-tag sev-tag--" + hit.severity}>{severityLabel(hit.severity)}</span>}
                      <b>{hit.title}</b>
                      <span className="repo-hit__study">{hit.study.title}</span>
                    </div>
                    {hit.rec && <p className="repo-hit__rec">Recommendation: {hit.rec}</p>}
                    <p className="tlib__meta">{hit.ppl} of {hit.total} participants{hit.task ? ` · ${hit.task}` : ""}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {quoteHits.length > 0 && (
            <section className="ws-section">
              <h2 className="ws-sec-label">
                {filter === "quotes" ? `Participant quotes (${quoteHits.length})` : `Matching notes & quotes (${quoteHits.length})`}
                {quoteHits.length > 40 ? " · showing first 40" : ""}
              </h2>
              <div className="tlib">
                {quoteHits.slice(0, 40).map((hit, i) => (
                  <button key={`${hit.study.id}-q-${i}`} type="button" className="repo-hit" onClick={() => onOpen(hit.study.id)}>
                    <p className={"repo-hit__note" + (hit.quote ? " q" : "")}>{hit.note}</p>
                    <p className="tlib__meta">
                      {hit.participant} · {mmss(hit.t)}{hit.task ? ` · ${hit.task}` : ""} · <b>{hit.study.title}</b>
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {loading ? (
            <p className="muted small" role="status">Searching saved tests…</p>
          ) : findingHits.length === 0 && quoteHits.length === 0 && (
            <div className="emptycard">
              <b>No matches found</b>
              <span>Try another keyword or switch back to All tests.</span>
              <button type="button" className="btn btn--small" onClick={() => { setQuery(""); setFilter("all"); }}>Reset search</button>
            </div>
          )}
        </div>
      ) : (
        <>
          {inProgress.length > 0 && renderGroup("In progress", inProgress)}
          {completed.length > 0 && renderGroup("Completed", completed)}
        </>
      )}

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
    <dialog ref={dlg} className="dialog" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="del-saved-h">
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

function SearchIcon() {
  return (
    <svg className="repo-search-ico" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.3 3.3" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5M8.5 9v5M11.5 9v5" />
    </svg>
  );
}
