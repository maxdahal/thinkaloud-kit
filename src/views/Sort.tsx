import { useEffect, useRef, useState } from "react";
import type { Group, Observation, Study } from "../types";
import { uid } from "../store";
import { MoreMenu } from "../ui";
import { SEVERITY, countedSessions, taskStats } from "../logic";
import { outcomeCounts } from "../exporters";
import { Icon, Mark, OUT_LABEL, everyonePassed, isQuote, isSorted, mmss, plural, type Say, type Update } from "../shared";

type Sev = NonNullable<Group["severity"]>;

/* Step 3: Dedicated master-detail workbench for grouping raw session notes into findings,
   rating severity (Cosmetic → Critical), and adding actionable recommendations. */
export function Sort({ study, update, say, initialTaskId, onPlay }: {
  study: Study;
  update: Update;
  say: Say;
  initialTaskId?: string | null;
  onPlay: (sessionId: string, t: number) => void;
}) {
  const sessions = countedSessions(study);
  const N = sessions.length;
  const toSort = (taskId: string) => (everyonePassed(study, taskId) ? [] : study.observations.filter((o) => o.taskId === taskId && !isSorted(study, o)));
  const firstNeedingSort = () => study.tasks.find((t) => toSort(t.id).length > 0)?.id ?? study.tasks[0]?.id ?? null;

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    if (initialTaskId && study.tasks.some((t) => t.id === initialTaskId)) return initialTaskId;
    return firstNeedingSort();
  });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [newSev, setNewSev] = useState<Sev | undefined>(undefined);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [editingRec, setEditingRec] = useState<string | null>(null);
  const nameField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialTaskId && study.tasks.some((t) => t.id === initialTaskId)) {
      setSelectedTaskId(initialTaskId);
      setSel(new Set());
      setName("");
      setNewSev(undefined);
    }
  }, [initialTaskId, study.tasks]);

  useEffect(() => {
    if (!selectedTaskId || !study.tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(firstNeedingSort());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [study.tasks]);

  useEffect(() => {
    if (sel.size === 1) nameField.current?.focus();
  }, [sel.size]);

  const activeTaskIndex = Math.max(0, study.tasks.findIndex((t) => t.id === selectedTaskId));
  const task = study.tasks[activeTaskIndex] ?? null;

  const label = (pid: string) => study.sessions.find((x) => x.id === pid)?.label ?? pid;
  const hasRec = (pid: string) => !!study.sessions.find((x) => x.id === pid)?.recordings?.length;

  const switchTask = (id: string) => {
    setSelectedTaskId(id);
    setSel(new Set());
    setName("");
    setNewSev(undefined);
    setRenaming(null);
    setEditingRec(null);
  };

  const pick = (id: string, on: boolean) => setSel((s) => {
    const n = new Set(s);
    if (on) n.add(id); else n.delete(id);
    return n;
  });

  const makeFinding = (e: React.FormEvent) => {
    e.preventDefault();
    const title = name.trim();
    if (!title || !task) { nameField.current?.focus(); return; }
    const gid = uid();
    update((s) => ({
      ...s,
      groups: [...s.groups, { id: gid, taskId: task.id, title, severity: newSev }],
      observations: s.observations.map((o) => (sel.has(o.id) ? { ...o, groupId: gid } : o)),
    }));
    setSel(new Set());
    setName("");
    setNewSev(undefined);
    say(`Saved finding "${title}".`);
  };

  const addTo = (gid: string) => {
    const target = study.groups.find((g) => g.id === gid);
    update((s) => ({
      ...s,
      observations: s.observations.map((o) => (sel.has(o.id) ? { ...o, groupId: gid } : o)),
    }));
    setSel(new Set());
    setName("");
    setNewSev(undefined);
    if (target) say(`Added to "${target.title}".`);
  };

  const setSeverity = (gid: string, sev: Sev) => update((s) => ({
    ...s,
    groups: s.groups.map((g) => (g.id === gid ? { ...g, severity: g.severity === sev ? undefined : sev } : g)),
  }));

  const saveRecommendation = (gid: string, text: string) => {
    const clean = text.trim();
    update((s) => ({
      ...s,
      groups: s.groups.map((g) => (g.id === gid ? { ...g, recommendation: clean || undefined } : g)),
    }));
    setEditingRec(null);
  };

  const unsort = (oid: string) => update((s) => ({
    ...s,
    observations: s.observations.map((o) => (o.id === oid ? { ...o, groupId: undefined } : o)),
  }));

  const removeFinding = (gid: string) => {
    const before = study;
    update((s) => ({
      ...s,
      groups: s.groups.filter((g) => g.id !== gid),
      observations: s.observations.map((o) => (o.groupId === gid ? { ...o, groupId: undefined } : o)),
    }));
    say("Finding deleted. Its notes are back in the unsorted list.", { label: "Undo", run: () => update(() => before) });
  };

  const rename = (gid: string, title: string) => {
    if (title.trim()) {
      update((s) => ({ ...s, groups: s.groups.map((g) => (g.id === gid ? { ...g, title: title.trim() } : g)) }));
    }
    setRenaming(null);
  };

  const noteLine = (o: Observation, extra?: React.ReactNode) => (
    <>
      <time>{mmss(o.t)}</time>
      <span className={isQuote(o) ? "q" : ""}>{o.note}</span>
      {hasRec(o.participantId) && (
        <button type="button" className="play" onClick={(e) => { e.preventDefault(); onPlay(o.participantId, o.t); }} aria-label={`Play the recording at ${mmss(o.t)}`}>
          <Icon n="play" size={12} />
        </button>
      )}
      {extra}
    </>
  );

  if (!task) {
    return (
      <div className="emptycard">
        <b>No tasks to sort yet</b>
        <span>Add tasks in Script and run at least one session first.</span>
      </div>
    );
  }

  const st = taskStats(study, task.id);
  const c = outcomeCounts(study, task.id);
  const fs = study.groups.filter((g) => g.taskId === task.id);
  const un = study.observations.filter((o) => o.taskId === task.id && !isSorted(study, o));
  const passed = everyonePassed(study, task.id);
  const nextUnsortedTask = study.tasks.find((t) => t.id !== task.id && toSort(t.id).length > 0) ?? null;

  return (
    <div className="workbench">
      <aside className="wb-list" aria-label="Tasks to sort">
        <p className="wb-list__h">Tasks ({study.tasks.length})</p>
        <nav className="wb-list__items" aria-label="Study tasks">
          {study.tasks.map((t, ti) => {
            const count = toSort(t.id).length;
            const allOk = everyonePassed(study, t.id);
            const fCount = study.groups.filter((g) => g.taskId === t.id && study.observations.some((o) => o.groupId === g.id)).length;
            const active = t.id === task.id;
            const statusText = allOk
              ? "All passed"
              : count > 0
                ? `${count} left`
                : fCount > 0
                  ? `${plural(fCount, "finding")}`
                  : "Sorted";
            const statusTone = allOk || count === 0 ? "ok" : "accent";
            return (
              <button
                key={t.id}
                type="button"
                aria-current={active ? "true" : undefined}
                className={"wb-task" + (active ? " is-active" : "")}
                onClick={() => switchTask(t.id)}
              >
                <div className="wb-task__top">
                  <span className="wb-task__n">{ti + 1}</span>
                  <span className="wb-task__title">{t.title}</span>
                </div>
                <div className="wb-task__meta">
                  <span className="wb-task__dots" aria-hidden="true">
                    {sessions.map((x) => <Mark key={x.id} o={x.outcomes[t.id]} />)}
                  </span>
                  <span className={"wb-task__status wb-task__status--" + statusTone}>{statusText}</span>
                </div>
              </button>
            );
          })}
        </nav>
      </aside>

      <section className="wb-pane" aria-labelledby="wb-task-h">
        <div className="wb-pane__head">
          <div>
            <p className="wb-pane__k">Task {activeTaskIndex + 1} of {study.tasks.length}</p>
            <h2 id="wb-task-h">{task.title}</h2>
            <p className="wb-pane__stats">
              {c.pass} passed · {c.struggle} struggled · {c.fail} failed{c.skipped ? ` · ${c.skipped} skipped` : ""}
              {st.seq !== null ? ` · ease ${st.seq}/7` : ""}
            </p>
          </div>
          {!un.length && nextUnsortedTask && (
            <button type="button" className="btn btn--small" onClick={() => switchTask(nextUnsortedTask.id)}>
              Next unsorted task →
            </button>
          )}
        </div>

        {/* Unsorted notes section */}
        <div className="wb-sec">
          <div className="wb-sec__h">
            <h3>{un.length ? `Unsorted notes (${un.length})` : "Unsorted notes"}</h3>
            {un.length > 0 && (
              <span className="muted small">
                {passed ? "All passed; sorting is optional." : "Select related notes to group into a finding."}
              </span>
            )}
          </div>

          {sel.size > 0 && (
            <div className="wb-composer" role="region" aria-label="Create or add to finding">
              <div className="wb-composer__top">
                <b>{plural(sel.size, "note")} selected</b>
                <button type="button" className="link link--quiet" onClick={() => setSel(new Set())}>Clear selection</button>
              </div>
              <form className="wb-composer__form" onSubmit={makeFinding}>
                <label className="sr" htmlFor="fname">Finding name</label>
                <input
                  ref={nameField}
                  className="input"
                  id="fname"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name the finding, e.g. Missed the accessibility filter"
                />
                <button type="submit" className="btn btn--tonal btn--small">Save finding</button>
              </form>
              <div className="sev-row" role="group" aria-label="Optional severity">
                <span className="sev-row__l">Severity:</span>
                {SEVERITY.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={"sev-pill sev-pill--" + s.id + (newSev === s.id ? " is-on" : "")}
                    title={s.help}
                    aria-pressed={newSev === s.id}
                    onClick={() => setNewSev(newSev === s.id ? undefined : s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {fs.length > 0 && (
                <div className="group__or">
                  <span>or add to existing:</span>
                  {fs.map((g) => (
                    <button key={g.id} type="button" className="chipbtn" onClick={() => addTo(g.id)}>+ {g.title}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {un.length > 0 ? (
            <div className="wb-notes">
              {study.sessions.map((x) => {
                const mine = un.filter((o) => o.participantId === x.id).sort((a, b) => a.t - b.t);
                if (!mine.length) return null;
                const o = x.outcomes[task.id];
                return (
                  <div key={x.id} className="wb-person">
                    <div className="who">
                      <Mark o={o} />
                      <span>{x.label}</span>
                      <span className="o">{o ? OUT_LABEL[o] : "Not reached"}{x.seq?.[task.id] ? ` · ease ${x.seq[task.id]}/7` : ""}</span>
                    </div>
                    <ul className="pick">
                      {mine.map((n) => (
                        <li key={n.id} className={sel.has(n.id) ? "is-picked" : ""}>
                          <label>
                            <input type="checkbox" checked={sel.has(n.id)} onChange={(e) => pick(n.id, e.target.checked)} />
                            {noteLine(n)}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="wb-done">
              <Mark o="pass" />
              <span>{passed ? "Everyone passed this task." : "Every note for this task is grouped into a finding."}</span>
            </div>
          )}
        </div>

        {/* Findings already saved for this task */}
        <div className="wb-sec">
          <div className="wb-sec__h">
            <h3>Findings for this task ({fs.length})</h3>
          </div>
          {fs.length > 0 ? (
            <div className="wb-findings">
              {fs.map((g) => {
                const notes = study.observations.filter((o) => o.groupId === g.id);
                const ppl = [...new Set(notes.map((o) => label(o.participantId)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                return (
                  <article className="fcard" key={g.id}>
                    <div className="fcard__head">
                      <div className="fcard__title">
                        {renaming === g.id ? (
                          <form onSubmit={(e) => { e.preventDefault(); rename(g.id, (e.currentTarget.elements.namedItem("t") as HTMLInputElement).value); }}>
                            <input
                              className="input input--sm"
                              name="t"
                              defaultValue={g.title}
                              aria-label="Finding name"
                              autoFocus
                              onBlur={(e) => rename(g.id, e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Escape") setRenaming(null); }}
                            />
                          </form>
                        ) : (
                          <b>{g.title}</b>
                        )}
                        <div className="fcard__meta">
                          <span className="fcard__count">{ppl.length} of {N}</span>
                          <span className="pchips">
                            {ppl.map((p) => <span key={p} className="pchip">{p}</span>)}
                          </span>
                        </div>
                      </div>
                      <div className="fcard__acts">
                        <MoreMenu
                          label={`More options for ${g.title}`}
                          actions={[
                            { label: "Rename", icon: "edit", run: () => setRenaming(g.id) },
                            { label: "Delete finding", icon: "trash", danger: true, run: () => removeFinding(g.id) },
                          ]}
                        />
                      </div>
                    </div>

                    <div className="sev-row sev-row--card" role="group" aria-label={`Severity for ${g.title}`}>
                      {SEVERITY.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className={"sev-pill sev-pill--" + s.id + (g.severity === s.id ? " is-on" : "")}
                          title={s.help}
                          aria-pressed={g.severity === s.id}
                          onClick={() => setSeverity(g.id, s.id)}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>

                    {editingRec === g.id ? (
                      <form
                        className="rec-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveRecommendation(g.id, (e.currentTarget.elements.namedItem("rec") as HTMLInputElement).value);
                        }}
                      >
                        <input
                          className="input input--sm"
                          name="rec"
                          defaultValue={g.recommendation ?? ""}
                          placeholder="Suggested fix, e.g. Move step-free toggle next to search"
                          aria-label="Recommendation"
                          autoFocus
                          onKeyDown={(e) => { if (e.key === "Escape") setEditingRec(null); }}
                        />
                        <button type="submit" className="btn btn--small btn--tonal">Save</button>
                        <button type="button" className="link link--quiet" onClick={() => setEditingRec(null)}>Cancel</button>
                      </form>
                    ) : g.recommendation ? (
                      <div className="rec-box">
                        <span className="rec-box__k">Recommendation</span>
                        <span className="rec-box__v">{g.recommendation}</span>
                        <button type="button" className="link link--quiet" onClick={() => setEditingRec(g.id)}>Edit</button>
                      </div>
                    ) : (
                      <button type="button" className="link link--quiet rec-add" onClick={() => setEditingRec(g.id)}>
                        + Add recommendation
                      </button>
                    )}

                    <ul className="notes notes--fnd">
                      {notes.map((o) => (
                        <li key={o.id}>
                          <span className="who-tag">{label(o.participantId)}</span>
                          {noteLine(o, (
                            <button type="button" className="unsort" onClick={() => unsort(o.id)} aria-label="Take this note out of the finding" title="Move back to unsorted">×</button>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="muted small">Select notes above to create a finding.</p>
          )}
        </div>
      </section>
    </div>
  );
}
