import { useEffect, useRef, useState } from "react";
import type { Observation, Recording, Session, Study } from "../types";
import { fmt, loadRecording } from "../store";
import { SUS_ITEMS, severityLabel, susGrade, susScore } from "../logic";
import { closeOnBackdrop, isQuote } from "../shared";

/* ---------- play a recording from the moment of a note ---------- */

export function Player({ session, t, onClose }: { session: Session; t: number; onClose: () => void }) {
  const segs = [...(session.recordings ?? [])].sort((a, b) => a.start - b.start);
  // the latest segment that started at or before the note, else the first one
  const seg = [...segs].reverse().find((r) => r.start <= t) ?? segs[0];
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const from = seg ? Math.max(0, t - seg.start - 3) : 0; // start a few seconds early for context

  useEffect(() => { dlg.current?.showModal(); }, []);
  useEffect(() => {
    if (!seg) return;
    let u: string | null = null;
    loadRecording(seg.id, seg.mime).then((b) => {
      if (!b) { setMissing(true); return; }
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [seg?.id]);

  // browser recordings often don't know their own length, which breaks seeking:
  // jumping far ahead makes the browser work it out, then we come back to the moment
  const onMeta = () => {
    const v = video.current;
    if (!v) return;
    if (v.duration === Infinity || Number.isNaN(v.duration)) {
      v.currentTime = 1e7;
      v.addEventListener("durationchange", () => { v.currentTime = from; void v.play().catch(() => {}); }, { once: true });
    } else {
      v.currentTime = from;
      void v.play().catch(() => {});
    }
  };

  return (
    <dialog ref={dlg} className="dialog dialog--wide" onClick={closeOnBackdrop} onClose={onClose} aria-label={`Recording of ${session.label}`}>
      {!seg || missing ? (
        <p className="muted">This recording isn't on this device. Recordings stay in the browser that made them and aren't part of backups.</p>
      ) : !url ? (
        <p className="muted">Loading the recording…</p>
      ) : (
        <video ref={video} src={url} controls playsInline onLoadedMetadata={onMeta} className={seg?.mime?.startsWith("audio") ? "is-audio" : undefined} />
      )}
      <div className="dialog__foot">
        <span className="muted small">{session.label} · from {fmt(Math.max(0, t - 3))} session time</span>
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Close</button>
      </div>
    </dialog>
  );
}

/* ---------- Highlight Reel: auto-plays ±10s around every recorded clip for a finding ---------- */

export function HighlightReel({ study, groupId, onClose }: { study: Study; groupId: string; onClose: () => void }) {
  const group = study.groups.find((g) => g.id === groupId);
  const clips: { session: Session; obs: Observation; seg: Recording }[] = [];
  for (const obs of study.observations.filter((o) => o.groupId === groupId).sort((a, b) => a.participantId.localeCompare(b.participantId, undefined, { numeric: true }) || a.t - b.t)) {
    const sess = study.sessions.find((s) => s.id === obs.participantId);
    if (!sess?.recordings?.length) continue;
    const segs = [...sess.recordings].sort((a, b) => a.start - b.start);
    const seg = [...segs].reverse().find((r) => r.start <= obs.t) ?? segs[0];
    if (seg) clips.push({ session: sess, obs, seg });
  }

  const [idx, setIdx] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const clipDone = useRef(false);

  const cur = clips[idx] ?? null;
  const startAt = cur ? Math.max(0, cur.obs.t - cur.seg.start - 5) : 0;
  const endAt = cur ? cur.obs.t - cur.seg.start + 12 : 0;

  useEffect(() => { dlg.current?.showModal(); }, []);
  useEffect(() => {
    clipDone.current = false;
    if (!cur) return;
    setUrl(null);
    setMissing(false);
    let activeUrl: string | null = null;
    loadRecording(cur.seg.id, cur.seg.mime).then((blob) => {
      if (!blob) { setMissing(true); return; }
      activeUrl = URL.createObjectURL(blob);
      setUrl(activeUrl);
    });
    return () => { if (activeUrl) URL.revokeObjectURL(activeUrl); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.seg.id, idx]);

  const onMeta = () => {
    const v = video.current;
    if (!v) return;
    if (v.duration === Infinity || Number.isNaN(v.duration)) {
      v.currentTime = 1e7;
      v.addEventListener("durationchange", () => { v.currentTime = startAt; void v.play().catch(() => {}); }, { once: true });
    } else {
      v.currentTime = startAt;
      void v.play().catch(() => {});
    }
  };

  const onTimeUpdate = () => {
    const v = video.current;
    if (!v || !cur || clipDone.current) return;
    if (v.currentTime >= endAt) {
      clipDone.current = true;
      if (idx < clips.length - 1) setIdx((n) => n + 1);
      else v.pause();
    }
  };

  const downloadClip = () => {
    if (!url || !cur) return;
    const ext = cur.seg.mime.includes("mp4") ? "mp4" : "webm";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cur.session.label}-${fmt(cur.obs.t).replace(":", "m")}s.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <dialog ref={dlg} className="dialog dialog--wide" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="reel-h">
      <div className="reel-head">
        <div>
          <p className="wb-pane__k">Highlight reel · {clips.length} clip{clips.length === 1 ? "" : "s"}</p>
          <h2 id="reel-h">
            {group?.severity && <span className={"sev-tag sev-tag--" + group.severity}>{severityLabel(group.severity)}</span>}
            {" "}{group?.title ?? "Finding reel"}
          </h2>
        </div>
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Close</button>
      </div>

      {!cur ? (
        <p className="muted">No local recordings are attached to this finding.</p>
      ) : missing ? (
        <p className="muted">This recording isn't stored in this browser.</p>
      ) : !url ? (
        <p className="muted">Loading clip {idx + 1} of {clips.length}…</p>
      ) : (
        <video
          key={`${cur.seg.id}-${idx}`}
          ref={video}
          src={url}
          controls
          playsInline
          onLoadedMetadata={onMeta}
          onTimeUpdate={onTimeUpdate}
          className={cur.seg.mime?.startsWith("audio") ? "is-audio" : undefined}
        />
      )}

      {cur && (
        <div className="reel-caption">
          <span className="pchip">{cur.session.label}</span>
          <time>{fmt(cur.obs.t)}</time>
          <span className={isQuote(cur.obs) ? "q" : ""}>{cur.obs.note}</span>
        </div>
      )}

      {clips.length > 0 && (
        <div className="reel-bar">
          <div className="reel-pills" role="group" aria-label="Clips">
            {clips.map((c, n) => (
              <button
                key={c.obs.id}
                type="button"
                aria-pressed={n === idx}
                className={"reel-pill" + (n === idx ? " is-on" : "")}
                onClick={() => setIdx(n)}
              >
                {c.session.label} · {fmt(c.obs.t)}
              </button>
            ))}
          </div>
          <div className="reel-nav">
            <button type="button" className="btn btn--small" disabled={idx === 0} onClick={() => setIdx((n) => n - 1)}>Prev</button>
            <button type="button" className="btn btn--small" disabled={idx >= clips.length - 1} onClick={() => setIdx((n) => n + 1)}>Next</button>
            {url && <button type="button" className="btn btn--small" onClick={downloadClip}>Download recording</button>}
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ---------- System Usability Scale, filled in by the participant at the end ---------- */

export function SusForm({ initial, onSave, onSkip }: { initial?: number[]; onSave: (answers: number[]) => void; onSkip: () => void }) {
  const [a, setA] = useState<number[]>(() => initial?.slice() ?? Array(10).fill(0));
  const answered = a.filter(Boolean).length;
  const score = susScore(a);
  return (
    <form className="sus" onSubmit={(e) => { e.preventDefault(); if (score !== null) onSave(a); }}>
      <ol className="sus-list">
        {SUS_ITEMS.map((q, i) => (
          <li key={i}>
            <fieldset>
              <legend>{q}</legend>
              <div className="likert">
                <span className="likert__end">Disagree</span>
                {[1, 2, 3, 4, 5].map((v) => (
                  <label key={v} className={"likert__opt" + (a[i] === v ? " on" : "")}>
                    <input type="radio" name={"sus" + i} value={v} checked={a[i] === v} onChange={() => setA((x) => x.map((y, j) => (j === i ? v : y)))} />
                    {v}
                  </label>
                ))}
                <span className="likert__end">Agree</span>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="submit" className="btn btn--primary" disabled={score === null}>Save answers</button>
        <button type="button" className="link" onClick={onSkip}>Skip for now</button>
        <span className="muted small push">{score !== null ? `Score ${score} · grade ${susGrade(score)}` : `${answered} of 10 answered`}</span>
      </div>
    </form>
  );
}
