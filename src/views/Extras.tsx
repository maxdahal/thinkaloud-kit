import { useEffect, useRef, useState } from "react";
import type { Session } from "../types";
import { fmt, loadRecording } from "../store";
import { SUS_ITEMS, susGrade, susScore } from "../logic";
import { Button, Radio } from "../ui";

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
        <span className="md-body-medium muted">{session.label} · from {fmt(Math.max(0, t - 3))} session time</span>
        <Button variant="text" onClick={onClose}>Close</Button>
      </div>
    </div>
  );
}

/* ---------- System Usability Scale, filled in by the participant at the end ---------- */

const SCALE = [1, 2, 3, 4, 5];

export function SusForm({ session, onSave, onSkip, intro = true }: { session: Session; onSave: (answers: number[]) => void; onSkip: () => void; intro?: boolean }) {
  const [a, setA] = useState<number[]>(() => session.sus?.slice() ?? Array(10).fill(0));
  const done = a.filter(Boolean).length;
  const score = susScore(a);
  return (
    <form className="sus" onSubmit={(e) => { e.preventDefault(); if (score !== null) onSave(a); }}>
      {intro && <p className="md-body-medium muted">Hand the screen to {session.label}, or read each line aloud. 1 means strongly disagree, 5 strongly agree. It takes about a minute.</p>}
      <ol className="sus-list">
        {SUS_ITEMS.map((q, i) => (
          <li key={i}>
            <fieldset>
              <legend className="md-body-large"><span className="sus-n md-label-large">{i + 1}</span>{q}</legend>
              <div className="likert">
                <span className="lk-end md-label-medium muted">Disagree</span>
                {SCALE.map((v) => (
                  <label key={v} className="lk-opt md-label-large">
                    <Radio name={"sus" + i} value={String(v)} label={`${v}`} checked={a[i] === v} onCheck={() => setA((x) => x.map((y, j) => (j === i ? v : y)))} />
                    {v}
                  </label>
                ))}
                <span className="lk-end md-label-medium muted">Agree</span>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="row sus-foot">
        <span className="md-body-medium muted">{score !== null ? <>Score <b>{score}</b> · grade {susGrade(score)}</> : `${done} of 10 answered`}</span>
        <span className="grow" />
        <Button variant="text" onClick={onSkip}>Skip for now</Button>
        <Button variant="filled" icon="check" disabled={score === null} onClick={() => { if (score !== null) onSave(a); }}>Save answers</Button>
      </div>
    </form>
  );
}

/* ---------- Single Ease Question, after each task ---------- */


