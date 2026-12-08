import { useEffect, useRef, useState } from "react";
import type { Session } from "../types";
import { fmt, loadRecording } from "../store";
import { SUS_ITEMS, susGrade, susScore } from "../logic";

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
    <dialog ref={dlg} className="dialog dialog--wide" onClose={onClose} aria-label={`Recording of ${session.label}`}>
      {!seg || missing ? (
        <p className="muted">This recording isn't on this device. Recordings stay in the browser that made them and aren't part of backups.</p>
      ) : !url ? (
        <p className="muted">Loading the recording…</p>
      ) : (
        <video ref={video} src={url} controls playsInline onLoadedMetadata={onMeta} />
      )}
      <div className="dialog__foot">
        <span className="muted small">{session.label} · from {fmt(Math.max(0, t - 3))} session time</span>
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Close</button>
      </div>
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
