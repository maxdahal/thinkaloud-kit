import { useState } from "react";
import type { StudyMeta } from "../types";
import type { Persona } from "../personas";
import { METHODS, SAMPLE_TITLES, methodName, type Method, type Work } from "../works";
import { GlyphIcon, MethodIcon, MoreMenu, type MenuAction } from "../ui";
import { plural } from "../shared";

export type Filter = "all" | Method;
type Status = "any" | "ongoing" | "done" | "samples";
const STATUSES: [Status, string][] = [["any", "Any status"], ["ongoing", "In progress"], ["done", "Completed"], ["samples", "Samples"]];

/* One item shape for every piece of work. Rows in every layout read the same way:
   colored method tile · name · summary · progress · status word · date · ⋯ menu. */
export type Item = {
  key: string;
  method: Method;
  title: string;
  meta: string;
  status?: { text: string; tone: "blue" | "grey" | "live" | "done" };
  progress?: { value: number; label: string };
  at: number;
  done: boolean;
  sample: boolean;
  open: () => void;
  actions: MenuAction[];
};

export type ItemHandlers = {
  openStudy: (id: string) => void;
  renameStudy: (id: string, title: string) => void;
  deleteStudy: (id: string) => void;
  openWork: (id: string) => void;
  renameWork: (id: string) => void;
  duplicateWork: (id: string) => void;
  toggleWorkDone: (id: string) => void;
  deleteWork: (id: string) => void;
  openPersonas: () => void;
  deletePersona: (id: string) => void;
};

export function buildItems({ studies, personas, works, activeId, liveLabel, on, sampleStudyTitle, isSamplePersona }: {
  sampleStudyTitle: string;
  isSamplePersona: (p: Persona) => boolean;
  studies: StudyMeta[];
  personas: Persona[];
  works: Work[];
  activeId: string | null;
  liveLabel: string | null;
  on: ItemHandlers;
}): Item[] {
  return [
    ...studies.map((s): Item => {
      const title = s.title || "Untitled study";
      const step = s.completedAt ? 4 : s.complete ? 4 : (s.step ?? 1);
      return {
        key: "s" + s.id,
        method: "think",
        title,
        at: s.savedAt,
        meta: `${plural(s.tasks ?? 0, "task")} · ${plural(s.sessions, "session")} · ${plural(s.notes, "note")}`,
        progress: s.completedAt ? { value: 1, label: "Done" } : { value: step / 4, label: ["Plan", "Run", "Synthesize", "Report"][step - 1] },
        status: s.id === activeId && liveLabel
          ? { text: "● Session running", tone: "live" }
          : s.completedAt
            ? { text: "✓ Done", tone: "done" }
            : s.id === activeId
              ? { text: "Open", tone: "blue" }
              : undefined,
        done: !!s.completedAt,
        sample: s.title === sampleStudyTitle,
        open: () => on.openStudy(s.id),
        actions: [
          { label: "Open", icon: "open", run: () => on.openStudy(s.id) },
          { label: "Rename", icon: "edit", run: () => on.renameStudy(s.id, title) },
          { label: "Delete test", icon: "trash", danger: true, run: () => on.deleteStudy(s.id) },
        ],
      };
    }),
    ...personas.map((p): Item => ({
      key: "p" + p.id, method: "personas", title: p.name || "Unnamed persona", at: p.updatedAt,
      meta: p.role || "Persona",
      progress: { value: [p.bio, p.quote, p.goals.length, p.pains.length].filter(Boolean).length / 4, label: "Profile" },
      done: false,
      sample: isSamplePersona(p),
      open: on.openPersonas,
      actions: [
        { label: "Open", icon: "open", run: on.openPersonas },
        { label: "Delete persona", icon: "trash", danger: true, run: () => on.deletePersona(p.id) },
      ],
    })),
    ...works.map((w): Item => ({
      key: "w" + w.id, method: w.method, title: w.title, at: w.doneAt ?? w.savedAt, meta: workMeta(w),
      status: w.doneAt ? { text: "✓ Done", tone: "done" } : workStatus(w),
      progress: w.doneAt ? { value: 1, label: "Done" } : workProgress(w),
      done: !!w.doneAt,
      sample: !!w.sample || Object.values(SAMPLE_TITLES).includes(w.title),
      open: () => on.openWork(w.id),
      actions: [
        { label: "Open", icon: "open", run: () => on.openWork(w.id) },
        { label: "Rename", icon: "edit", run: () => on.renameWork(w.id) },
        w.doneAt
          ? { label: "Move back to in progress", icon: "switch", run: () => on.toggleWorkDone(w.id) }
          : { label: "Mark as done", icon: "check", run: () => on.toggleWorkDone(w.id) },
        { label: "Duplicate", icon: "copy", run: () => on.duplicateWork(w.id) },
        { label: `Delete ${methodName(w.method).toLowerCase()}`, icon: "trash", danger: true, run: () => on.deleteWork(w.id) },
      ],
    })),
  ].sort((a, b) => b.at - a.at);
}

function Progress({ p }: { p?: Item["progress"] }) {
  if (!p) return <span className="uk-prog" />;
  return (
    <span className="uk-prog" title={`${p.label} · ${Math.round(p.value * 100)}%`}>
      <span className="uk-prog__bar"><span style={{ width: `${Math.round(p.value * 100)}%` }} /></span>
      <span className="uk-prog__lbl"><span>{p.label}</span><span className="uk-mono">{Math.round(p.value * 100)}%</span></span>
    </span>
  );
}

function Status({ s }: { s?: Item["status"] }) {
  return s ? <span className={"uk-tag uk-tag--" + s.tone}>{s.text}</span> : null;
}

/* A row is a link-like area plus a separate ⋯ button, so the menu never opens the item. */
export function WorkRow({ item, showMethod = true, showProgress = false }: { item: Item; showMethod?: boolean; showProgress?: boolean }) {
  return (
    <li className="uk-wrow" data-m={item.method}>
      <button type="button" className="uk-wrow__hit" onClick={item.open} aria-label={`Open ${item.title}`} />
      <span className="uk-mlabel__ic" data-m={item.method}><MethodIcon m={item.method} size={15} /></span>
      <span className="uk-wrow__main">
        <b>{item.title}</b>
        <span>{showMethod ? `${methodName(item.method)} · ` : ""}{item.meta}</span>
      </span>
      {showProgress && <Progress p={item.progress} />}
      <Status s={item.status} />
      <span className="uk-mono uk-wrow__when">{when(item.at)}</span>
      <MoreMenu label={`More options for ${item.title}`} actions={item.actions} />
    </li>
  );
}

/* "Your workspace": a table. Method filters as pills, then work in progress,
   then a folded "Completed" section so finished work stays out of the way. */
export function Library({ filter, onFilter, items, onPick, onSample, onDeleteSamples, onNewStudy }: {
  filter: Filter;
  onFilter: (f: Filter) => void;
  items: Item[];
  onPick: (m: Method) => void;
  onSample: (m: Method) => void;
  onDeleteSamples: () => void;
  onNewStudy: () => void;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status>("any");
  const [sort, setSort] = useState<"new" | "old" | "name" | "progress">("new");
  const count = (m: Method) => items.filter((i) => i.method === m).length;
  const query = q.trim().toLowerCase();
  const matches = (i: Item) => !query || `${i.title} ${i.meta} ${methodName(i.method)}`.toLowerCase().includes(query);
  const sorter = (a: Item, b: Item) =>
    sort === "old" ? a.at - b.at
    : sort === "name" ? a.title.localeCompare(b.title)
    : sort === "progress" ? (b.progress?.value ?? 0) - (a.progress?.value ?? 0)
    : b.at - a.at;
  const byMethod = items.filter((i) => filter === "all" || i.method === filter);
  const statusOf = (i: Item): Status => (i.sample ? "samples" : i.done ? "done" : "ongoing");
  const statusCount = (st: Status) => byMethod.filter((i) => statusOf(i) === st).length;
  const shown = byMethod.filter((i) => matches(i) && (status === "any" || statusOf(i) === status)).sort(sorter);
  const ongoing = shown.filter((i) => !i.done && !i.sample);
  const done = shown.filter((i) => i.done && !i.sample);
  const samples = shown.filter((i) => i.sample);
  const allSamples = items.filter((i) => i.sample).length;
  const m = filter === "all" ? null : METHODS.find((x) => x.id === filter)!;
  const allDone = items.filter((i) => i.done && !i.sample).length;

  return (
    <div className="uk-lib2">
      <nav className="uk-side" aria-label="Filter work">
        <h2 className="uk-side__h">Methods</h2>
        <ul>
          <li>
            <button type="button" className={"uk-side__item" + (filter === "all" ? " is-on" : "")} aria-current={filter === "all" ? "page" : undefined} onClick={() => onFilter("all")}>
              <span className="uk-side__ic uk-side__ic--all" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 4h10M3 8h10M3 12h10" /></svg>
              </span>
              <span className="uk-side__name">Everything</span>
              <span className="uk-mono uk-side__n">{items.length}</span>
            </button>
          </li>
        </ul>
        <ul>
          {METHODS.map((x) => (
            <li key={x.id}>
              <button type="button" className={"uk-side__item" + (filter === x.id ? " is-on" : "")} aria-current={filter === x.id ? "page" : undefined} onClick={() => onFilter(x.id)}>
                <span className="uk-side__ic" data-m={x.id} aria-hidden="true"><MethodIcon m={x.id} size={14} /></span>
                <span className="uk-side__name">{x.plural}</span>
                <span className="uk-mono uk-side__n">{count(x.id) || ""}</span>
              </button>
            </li>
          ))}
        </ul>
        <h2 className="uk-side__h uk-side__h--status">Status</h2>
        <ul className="uk-side__status">
          {STATUSES.map(([id, label]) => (
            <li key={id}>
              <button type="button" className={"uk-side__item uk-side__item--st" + (status === id ? " is-on" : "")} aria-pressed={status === id} onClick={() => setStatus(id)}>
                <span className={"uk-side__dot uk-side__dot--" + id} aria-hidden="true" />
                <span className="uk-side__name">{label}</span>
                <span className="uk-mono uk-side__n">{id === "any" ? byMethod.length : statusCount(id) || ""}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="uk-lib2__main uk-lib1">
      <div className="uk-pagehead">
        <div>
          <h1>{m ? m.plural : "Your workspace"}</h1>
          <p className="uk-sub">{m ? m.line : `${items.length - allDone - allSamples} in progress · ${allDone} completed${allSamples ? ` · ${allSamples} samples` : ""}. Everything stays in this browser.`}</p>
        </div>
        {m && <button type="button" className="btn btn--tonal" onClick={() => onPick(m.id)}>+ New {m.name.toLowerCase()}</button>}
      </div>

      {items.length > 0 && (
        <div className="bx-bar uk-libbar">
          <label className="bx-search">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <span className="uk-vh">Search</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={m ? `Search ${m.plural.toLowerCase()}` : "Search your workspace"} />
          </label>
          <label className="bx-select">
            <span className="uk-vh">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="name">Name, A to Z</option>
              <option value="progress">Most progress</option>
            </select>
          </label>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="uk-card uk-empty">
          <b>{query ? "Nothing matches that search" : status !== "any" && byMethod.length ? `Nothing ${STATUSES.find(([id]) => id === status)![1].toLowerCase()}` : m ? `No ${m.plural.toLowerCase()} yet` : "Nothing here yet"}</b>
          <span>{query ? "Try another word, or clear the search." : status !== "any" && byMethod.length ? "Pick another status on the left." : "Start one and it will show up here."}</span>
          {!query && status !== "any" && byMethod.length > 0 && <button type="button" className="btn btn--tonal" onClick={() => setStatus("any")}>Show every status</button>}
          {!query && !(status !== "any" && byMethod.length) && (
            <button type="button" className="btn btn--primary" onClick={() => (m ? onPick(m.id) : onNewStudy())}>
              {m ? startLabel(m.id) : "Start something new"}
            </button>
          )}
          {!query && m && status === "any" && <button type="button" className="uk-link" onClick={() => onSample(m.id)}>or try a sample →</button>}
        </div>
      ) : (
        <>
          {(ongoing.length > 0 || (samples.length === 0 && done.length === 0) || (query && status === "any")) && <section className="uk-tsec" aria-labelledby="ip-h">
            <h2 id="ip-h" className="uk-tsec__h">In progress <span className="uk-mono">{ongoing.length}</span></h2>
            {ongoing.length ? <WorkTable rows={ongoing} label="In progress" /> : <p className="uk-card uk-pad uk-small">Nothing in progress{query ? " matches that search" : ""}. Start something with + New.</p>}
          </section>}
          {done.length > 0 && (
            <details className="uk-tsec uk-tsec--done" open={status === "done" || undefined}>
              <summary className="uk-tsec__h">Completed <span className="uk-mono">{done.length}</span><span className="uk-tsec__chev" aria-hidden="true">›</span></summary>
              <WorkTable rows={done} label="Completed" />
            </details>
          )}
          {samples.length > 0 && (
            <div className="uk-samplewrap">
            <details className="uk-tsec uk-tsec--done uk-tsec--samples" open={ongoing.length + done.length === 0 || status === "samples" || undefined}>
              <summary className="uk-tsec__h">
                Samples <span className="uk-mono">{samples.length}</span><span className="uk-tsec__chev" aria-hidden="true">›</span>
              </summary>
              <p className="uk-small uk-tsec__note">Made-up examples for trying each method. Nothing in them is real.</p>
              <WorkTable rows={samples} label="Samples" />
            </details>
            <button type="button" className="uk-delall" onClick={onDeleteSamples} aria-label="Delete all samples">
              <GlyphIcon name="trash" /><span>Delete all<span className="uk-delall__more"> samples</span></span>
            </button>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}

function WorkTable({ rows, label }: { rows: Item[]; label: string }) {
  return (
    <div className="uk-card uk-table" role="table" aria-label={label}>
      <div className="uk-trow uk-trow--head" role="row">
        <span role="columnheader">Name</span><span role="columnheader">Method</span><span role="columnheader">Progress</span><span role="columnheader">Status</span><span role="columnheader" className="uk-trow__when">Updated</span><span role="columnheader"><span className="uk-vh">Options</span></span>
      </div>
      {rows.map((i) => (
        <div key={i.key} className="uk-trow" role="row" data-m={i.method}>
          <span role="cell" className="uk-trow__name">
            <button type="button" className="uk-wrow__hit" onClick={i.open} aria-label={`Open ${i.title}`} />
            <b>{i.title}</b><span>{i.meta}</span>
          </span>
          <span role="cell" className="uk-trow__m"><span className="uk-filter__ic" data-m={i.method}><MethodIcon m={i.method} size={12} /></span><span className="uk-trow__mname" title={methodName(i.method)}>{methodName(i.method)}</span></span>
          <span role="cell"><Progress p={i.progress} /></span>
          <span role="cell"><Status s={i.status} /></span>
          <span role="cell" className="uk-trow__when"><time dateTime={new Date(i.at).toISOString()}>{when(i.at)}</time></span>
          <span role="cell"><MoreMenu label={`More options for ${i.title}`} actions={i.actions} /></span>
        </div>
      ))}
    </div>
  );
}

function startLabel(m: Method) {
  if (m === "personas") return "Start a persona";
  if (m === "calc") return "Open the calculators";
  const n = methodName(m).toLowerCase();
  return `Start ${/^[aeiou]/.test(n) ? "an" : "a"} ${n}`;
}

function when(t: number) {
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function workStatus(w: Work): Item["status"] {
  if (w.method === "affinity" && w.notes.length && w.notes.every((n) => n.groupId && w.groups.some((g) => g.id === n.groupId))) return { text: "✓ All sorted", tone: "done" };
  return undefined;
}

function workProgress(w: Work): Item["progress"] {
  switch (w.method) {
    case "affinity": {
      const sorted = w.notes.filter((n) => n.groupId && w.groups.some((g) => g.id === n.groupId)).length;
      return { value: w.notes.length ? sorted / w.notes.length : 0, label: w.notes.length ? `${sorted} of ${w.notes.length} sorted` : "No notes yet" };
    }
    case "heuristic": return { value: w.reviewed.length / 10, label: `${w.reviewed.length} of 10 rules` };
    case "journey": {
      const filled = w.stages.filter((s) => s.doing.trim() || s.pain.trim()).length;
      return { value: w.stages.length ? filled / w.stages.length : 0, label: `${filled} of ${w.stages.length} stages` };
    }
    case "calc": {
      const n = [w.sus.length > 0, w.total > 0, w.users > 0].filter(Boolean).length;
      return { value: n / 3, label: `${n} of 3 tools` };
    }
    case "comp": {
      const named = w.features.filter((f) => f.name.trim()).length;
      return { value: Math.min(1, named / 5), label: named ? plural(named, "feature") : "No features yet" };
    }
  }
}

export function workMeta(w: Work): string {
  switch (w.method) {
    case "affinity": return `${plural(w.notes.length, "note")} · ${plural(w.groups.length, "group")}`;
    case "heuristic": return `${w.reviewed.length} of 10 rules checked · ${plural(w.issues.length, "issue")}`;
    case "journey": return `${plural(w.stages.length, "stage")}${w.persona ? ` · ${w.persona}` : ""}`;
    case "calc": return `${plural(w.sus.length, "SUS score")}${w.total ? ` · ${w.passed} of ${w.total} passed` : ""}`;
    case "comp": return `${plural(w.products.length, "product")} · ${plural(w.features.filter((f) => f.name.trim()).length, "feature")}`;
  }
}
