import type { Session, Study } from "../types";
import type { View } from "../App";
import { fmt } from "../store";
import { mb } from "../recorder";
import { frequency } from "../exporters";
import { flow, needsBackup, SEVERITY, type StepState, studySus, susGrade, susScore, taskStats } from "../logic";
import { I } from "../icons";
import { AssistChip, Button, IconButton, LinearProgress } from "../ui";

/* The study hub: three stage cards in order. Each card says where that stage stands.
   Exactly one filled button on the page: the next thing to do. Editing happens in the guided flows. */

interface Props {
  study: Study;
  go: (v: View) => void;
  nextLabel: string;
  live: boolean;
  onStart: (label: string) => void;
  onBackup: () => void;
  onSus: (sessionId: string) => void;
  onPlay: (sessionId: string, t: number) => void;
  onDeleteSession: (s: Session) => void;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const sevLabel = (n?: number) => SEVERITY.find((s) => s.id === n)?.label ?? "";
const SEV_TONE: Record<number, string> = { 4: "t-fail", 3: "t-friction", 2: "t-struggle", 1: "t-skipped" };

function Stage({ n, state, title, status, children, actions }: {
  n: number; state: StepState; title: string; status: string; children?: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <section id={["plan", "sessions", "findings"][n - 1]} className={"card stage is-" + state} aria-labelledby={`stage-${n}-h`}>
      <div className="stage-head">
        <span className="stage-mark" aria-hidden="true">{state === "done" ? <I n="check" size={20} /> : state === "locked" ? <I n="lock" size={18} /> : n}</span>
        <div className="stage-titles">
          <h2 id={`stage-${n}-h`} className="md-title-large">{title}</h2>
          <p className="md-body-medium muted">{status}</p>
        </div>
      </div>
      {children && <div className="stage-body">{children}</div>}
      {actions && <div className="stage-actions">{actions}</div>}
    </section>
  );
}

export function StudyView({ study, go, nextLabel, live, onStart, onBackup, onSus, onPlay, onDeleteSession }: Props) {
  const f = flow(study);
  const ts = taskStats(study);
  const sus = studySus(study);
  const ungrouped = study.observations.filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId));
  const finished = study.sessions.filter((x) => x.done).length;
  const ps = study.sessions.map((x) => x.id);
  const top = study.groups
    .map((g) => ({ g, n: frequency(study, g) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => (b.g.severity ?? 0) - (a.g.severity ?? 0) || b.n - a.n)
    .slice(0, 3);

  // the single next action on this page
  const next: "plan" | "live" | "start" | "sort" | "sheet" =
    live ? "live" : f.plan === "current" ? "plan" : f.findings === "locked" ? "start" : ungrouped.length ? "sort" : f.complete ? "sheet" : "start";
  const btn = (kind: typeof next, label: string, icon: string, run: () => void, quiet: "outlined" | "text" = "outlined") =>
    <Button variant={next === kind ? "filled" : quiet} icon={icon} onClick={run}>{label}</Button>;
  const startOrBack = live
    ? btn("live", "Back to session", "radio_button_checked", () => go("live"))
    : btn("start", `Start ${nextLabel}`, "radio_button_checked", () => onStart(nextLabel));

  const stepNo = f.complete ? 3 : f.step;

  return (
    <div className="page hub">
      <header className="hub-head">
        <h1 className="md-headline-medium">{study.title}</h1>
        {study.goal && <p className="md-body-large muted">{study.goal}</p>}
        <div className="hub-prog">
          <LinearProgress value={f.complete ? 1 : (stepNo - 1) / 3 + 1 / 6} aria-label="Study progress" />
          <span className="md-label-large muted">{f.complete ? "All three stages done" : `Stage ${stepNo} of 3`}</span>
        </div>
        {(ts.rate !== null || sus || ts.seq !== null) && (
          <div className="chip-row" aria-label="Results so far">
            {ts.rate !== null && <span className={"pill " + (ts.rate >= 50 ? "t-pass" : "t-struggle")}><I n={ts.rate >= 50 ? "check" : "waves"} size={16} />{ts.rate}% task success</span>}
            {ts.seq !== null && <span className="pill">Ease {ts.seq} / 7</span>}
            {sus && <span className="pill">SUS {sus.avg} · grade {susGrade(sus.avg)}</span>}
          </div>
        )}
      </header>

      {live && (
        <div className="banner live-banner" role="status">
          <span className="rec-dot" aria-hidden="true" />
          <span className="md-body-medium banner-text"><b>A session is running.</b> Your clock and notes are waiting.</span>
        </div>
      )}

      <div className="stages">
        {/* ---------- 1 · Plan ---------- */}
        <Stage
          n={1} state={f.plan} title="Plan your test"
          status={f.plan === "done" ? `${plural(study.tasks.length, "task")} · ready` : study.tasks.length ? `${plural(study.tasks.length, "task")} so far` : "Write the tasks you'll ask people to try"}
          actions={btn("plan", f.plan === "done" ? "Edit plan" : study.tasks.length ? "Continue planning" : "Start planning", f.plan === "done" ? "edit" : "arrow_forward", () => go("plan"), "text")}
        >
          {study.tasks.length > 0 && (
            <ol className="stage-tasks md-body-medium">
              {study.tasks.map((t, i) => <li key={t.id}><span className="stage-n">{i + 1}</span>{t.title || <span className="muted">Untitled task</span>}</li>)}
            </ol>
          )}
        </Stage>

        {/* ---------- 2 · Sessions ---------- */}
        <Stage
          n={2} state={f.sessions} title="Run sessions"
          status={f.sessions === "locked" ? "Opens when your plan is ready" : study.sessions.length ? `${finished} of ${study.sessions.length} finished · ${nextLabel} is next` : "Each participant gets a code. Start with P1."}
          actions={f.sessions !== "locked" ? startOrBack : undefined}
        >
          {study.sessions.length > 0 && (
            <ul className="list stage-list">
              {study.sessions.map((s) => {
                const notes = study.observations.filter((o) => o.participantId === s.id).length;
                const score = susScore(s.sus);
                const size = (s.recordings ?? []).reduce((a, r) => a + (r.bytes ?? 0), 0);
                return (
                  <li key={s.id} className="list-item">
                    <span className="avatar">{s.label}</span>
                    <span className="list-text">
                      <span className="md-body-large">{new Date(s.dateISO).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}{!s.done && <span className="pill accent">In progress</span>}</span>
                      <span className="md-body-medium muted">{plural(notes, "note")} · {fmt(s.durationSec)}</span>
                    </span>
                    <span className="list-trail">
                      <AssistChip label={score !== null ? `SUS ${score}` : "Add SUS"} icon={score !== null ? "checklist" : "add"} onClick={() => onSus(s.id)} />
                      {s.recordings?.length ? <IconButton icon="play_circle" label={`Play ${s.label}'s recording${size ? " · " + mb(size) : ""}`} onClick={() => onPlay(s.id, s.recordings![0].start)} /> : null}
                      <IconButton icon="replay" label={`Continue ${s.label}`} disabled={live} onClick={() => onStart(s.label)} />
                      <IconButton icon="delete" label={`Delete session ${s.label} and its notes`} onClick={() => onDeleteSession(s)} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {needsBackup(study) && (
            <p className="md-body-medium muted stage-note"><I n="backup" size={20} />{study.backedUpAt ? "New notes since your last backup." : "No backup yet."} <button type="button" className="link" onClick={onBackup}>Download backup</button></p>
          )}
        </Stage>

        {/* ---------- 3 · Findings ---------- */}
        <Stage
          n={3} state={f.findings} title="Find patterns"
          status={f.findings === "locked" ? "Opens after your first session" : ungrouped.length ? `${plural(ungrouped.length, "note")} to sort · ${plural(study.groups.length, "finding")}` : study.groups.length ? `${plural(study.groups.length, "finding")} · every note sorted` : "Sort notes into findings as sessions happen"}
          actions={f.findings !== "locked" ? (
            <>
              {ungrouped.length > 0 && btn("sort", `Sort ${plural(ungrouped.length, "note")}`, "low_priority", () => go("sort"))}
              {btn("sheet", "Open rainbow sheet", "table_view", () => go("synthesis"), "text")}
            </>
          ) : undefined}
        >
          {top.length > 0 && (
            <ul className="list stage-list" aria-label="Top findings">
              {top.map(({ g, n }) => {
                const t = study.tasks.find((x) => x.id === g.taskId);
                return (
                  <li key={g.id} className="list-item">
                    <span className="list-text">
                      <span className="md-body-large">{g.title}</span>
                      <span className="md-body-medium muted">{t?.title ?? ""}</span>
                    </span>
                    <span className="list-trail">
                      {g.severity ? <span className={"pill " + (SEV_TONE[g.severity] ?? "")}>{sevLabel(g.severity)}</span> : null}
                      <span className="md-label-large muted hub-freq">{n} of {ps.length}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Stage>
      </div>
    </div>
  );
}
