import { useEffect, useRef, useState } from "react";
import type { Session } from "../types";
import { fmt, loadRecording } from "../store";
import { SUS_ITEMS, susGrade, susScore } from "../logic";
import { I } from "../icons";

/* ---------- play a recording from the moment of a note ---------- */

export function Player({ session, t, onClose }: { session: Session; t: number; onClose: () => void }) {
  const segs = [...(session.recordings ?? [])].sort((a, b) => a.start - b.start);
  // the latest segment that started at or before the note, else the first one
  const seg = [...segs].reverse().find((r) => r.start <= t) ?? segs[0];
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const from = seg ? Math.max(0, t - seg.start - 3) : 0; // start a few seconds early for context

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

  // recordings made in the browser often don't know their own length, which breaks seeking.
  // Jumping far ahead makes the browser work it out, then we come back to the moment.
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
    <div className="player">
      {!seg || missing ? (
        <p className="muted">This recording isn't on this device. Recordings stay in the browser that made them and aren't part of backups.</p>
      ) : !url ? (
        <p className="muted">Loading the recording…</p>
      ) : (
        <video ref={video} src={url} controls playsInline onLoadedMetadata={onMeta} aria-label={`Recording of ${session.label} from ${fmt(t)}`} />
      )}
      <div className="row player-foot">
        <span className="muted small">{session.label} · from {fmt(Math.max(0, t - 3))} session time</span>
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/* ---------- System Usability Scale, filled in by the participant at the end ---------- */

const SCALE = [1, 2, 3, 4, 5];

export function SusForm({ session, onSave, onSkip }: { session: Session; onSave: (answers: number[]) => void; onSkip: () => void }) {
  const [a, setA] = useState<number[]>(() => session.sus?.slice() ?? Array(10).fill(0));
  const done = a.filter(Boolean).length;
  const score = susScore(a);
  return (
    <form className="sus" onSubmit={(e) => { e.preventDefault(); if (score !== null) onSave(a); }}>
      <p className="muted small">Hand the screen to {session.label}, or read each line aloud. 1 means strongly disagree, 5 strongly agree. It takes about a minute.</p>
      <ol className="sus-list">
        {SUS_ITEMS.map((q, i) => (
          <li key={i}>
            <fieldset>
              <legend><span className="sus-n">{i + 1}</span>{q}</legend>
              <div className="likert">
                <span className="lk-end">Disagree</span>
                {SCALE.map((v) => (
                  <label key={v} className={a[i] === v ? "on" : ""}>
                    <input type="radio" name={"sus" + i} value={v} checked={a[i] === v} onChange={() => setA((x) => x.map((y, j) => (j === i ? v : y)))} />
                    {v}
                  </label>
                ))}
                <span className="lk-end">Agree</span>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="row sus-foot">
        <span className="muted small">{score !== null ? <>Score <b>{score}</b> · grade {susGrade(score)}</> : `${done} of 10 answered`}</span>
        <span className="grow" />
        <button type="button" className="btn" onClick={onSkip}>Skip for now</button>
        <button type="submit" className="btn primary" disabled={score === null}><I n="check" size={16} />Save answers</button>
      </div>
    </form>
  );
}

/* ---------- Single Ease Question, after each task ---------- */

export function SeqRow({ value, onChange, n }: { value?: number; onChange: (v: number | undefined) => void; n: number }) {
  return (
    <div className="seq">
      <span className="h-sm" id={"seq-" + n}>How easy was task {n}? <span className="muted small">Ask the participant</span></span>
      <div className="seq-scale" role="radiogroup" aria-labelledby={"seq-" + n}>
        <span className="lk-end">Very hard</span>
        {[1, 2, 3, 4, 5, 6, 7].map((v) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(value === v ? undefined : v)}>{v}</button>
        ))}
        <span className="lk-end">Very easy</span>
      </div>
    </div>
  );
}

