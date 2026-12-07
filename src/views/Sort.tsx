import { useState } from "react";
import type { Group, Study } from "../types";
import { TAGS } from "../types";
import type { Update } from "../App";
import { fmt, uid } from "../store";
import { I, MARK } from "../icons";
import { Button, Radio, TextField } from "../ui";
import { Flow } from "./Flow";

/* Sorting, one note at a time: read it, pick the finding it belongs to or start a new one, move on. */

const NEW = "__new";
const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;

export function SortFlow({ study, update, onClose, onSheet, onPlay }: {
  study: Study; update: Update; onClose: () => void; onSheet: () => void; onPlay: (sessionId: string, t: number) => void;
}) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const [sorted, setSorted] = useState(0);
  const [pick, setPick] = useState<string>(NEW);
  const [name, setName] = useState<string | null>(null);

  const ungrouped = study.observations
    .filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId))
    .sort((a, b) => a.taskId.localeCompare(b.taskId) || a.participantId.localeCompare(b.participantId, undefined, { numeric: true }) || a.t - b.t);
  const queue = [...ungrouped.filter((o) => !skipped.includes(o.id)), ...ungrouped.filter((o) => skipped.includes(o.id))];
  const o = queue[0];
  const total = sorted + ungrouped.length;

  if (!o) {
    return (
      <Flow
        title="Sort notes" sub={study.title} step={total || 1} total={total || 1} onClose={onClose}
        headline="Every note is in a finding"
        lede={sorted ? `You sorted ${sorted} note${sorted === 1 ? "" : "s"}. The rainbow sheet shows how often each finding came up.` : "There's nothing left to sort."}
        back={<Button variant="text" onClick={onClose}>Back to study</Button>}
        actions={<Button variant="filled" icon="table_view" onClick={onSheet}>Open rainbow sheet</Button>}
      >
        <div className="flow-done" aria-hidden="true"><I n="task_alt" size={64} /></div>
      </Flow>
    );
  }

  const ti = study.tasks.findIndex((t) => t.id === o.taskId);
  const task = study.tasks[ti];
  const options = study.groups.filter((g) => g.taskId === o.taskId);
  const choice = options.some((g) => g.id === pick) ? pick : NEW;
  const defaultName = o.note.replace(/^"|"$/g, "").slice(0, 80);
  const newName = name ?? defaultName;
  const hasVideo = !!study.sessions.find((x) => x.id === o.participantId)?.recordings?.some((r) => r.start <= o.t);

  const next = () => { setPick(NEW); setName(null); document.querySelector(".flow-body")?.scrollTo(0, 0); };
  const save = () => {
    if (choice === NEW) {
      const g: Group = { id: uid(), taskId: o.taskId, title: newName.trim() || defaultName };
      update((s) => ({ ...s, groups: [...s.groups, g], observations: s.observations.map((x) => (x.id === o.id ? { ...x, groupId: g.id } : x)) }));
    } else {
      update((s) => ({ ...s, observations: s.observations.map((x) => (x.id === o.id ? { ...x, groupId: choice } : x)) }));
    }
    setSkipped((k) => k.filter((x) => x !== o.id));
    setSorted((n) => n + 1);
    next();
  };

  return (
    <Flow
      title="Sort notes" sub={study.title} step={sorted + 1} total={total} onClose={onClose} closeLabel="Stop sorting"
      eyebrow={`Task ${ti + 1} · ${task?.title || "Untitled task"}`}
      headline="Which finding does this note belong to?"
      lede="Group notes that describe the same problem, even when people said it differently."
      back={<Button variant="text" onClick={() => { setSkipped((k) => [...k.filter((x) => x !== o.id), o.id]); next(); }} disabled={queue.length < 2}>Skip for now</Button>}
      actions={<Button variant="filled" trailingIcon="arrow_forward" disabled={choice === NEW && !newName.trim()} onClick={save}>{choice === NEW ? "Create finding" : "Add to finding"}</Button>}
    >
      <article className={"card sort-note t-" + o.tag}>
        <div className="sort-note-top">
          <span className={"pill t-" + o.tag}><I n={MARK[o.tag]} size={16} />{tagLabel(o.tag)}</span>
          <span className="md-label-large mono muted">{o.participantId} · {fmt(o.t)}{o.observer ? " · " + o.observer : ""}</span>
        </div>
        <p className="md-title-large sort-note-text">{o.note}</p>
        {hasVideo && <Button variant="text" icon="play_circle" onClick={() => onPlay(o.participantId, o.t)}>Play this moment</Button>}
      </article>

      <div role="radiogroup" aria-label="Finding" className="list card outlined sort-options">
        {options.map((g) => {
          const n = study.observations.filter((x) => x.groupId === g.id).length;
          return (
            <label key={g.id} className="list-item sort-opt">
              <Radio name="finding" value={g.id} label={g.title} checked={choice === g.id} onCheck={() => setPick(g.id)} />
              <span className="list-text">
                <span className="md-body-large">{g.title}</span>
                <span className="md-body-medium muted">{n} note{n === 1 ? "" : "s"}</span>
              </span>
            </label>
          );
        })}
        <div className="list-item sort-opt sort-new">
          <label className="sort-new-label">
            <Radio name="finding" value={NEW} label="New finding" checked={choice === NEW} onCheck={() => setPick(NEW)} />
            <span className="md-body-large">New finding</span>
          </label>
          {choice === NEW && (
            <TextField key={o.id} label="Name the finding" supportingText="Describe the problem, not the person" value={newName} onValue={setName} />
          )}
        </div>
      </div>
      <p className="md-body-medium muted">{ungrouped.length} note{ungrouped.length === 1 ? "" : "s"} left</p>
    </Flow>
  );
}
