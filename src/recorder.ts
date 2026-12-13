import { putChunk, uid } from "./store";

/* Screen + microphone recording, entirely in the browser.
   Chunks are written to IndexedDB every few seconds, so a refresh or crash keeps
   everything up to the last chunk. Lives at module level so switching views
   doesn't stop it. */

export type RecState = "off" | "starting" | "on" | "paused";

interface Active {
  id: string;
  rec: MediaRecorder;
  streams: MediaStream[];
  audio?: AudioContext;
  n: number;
  bytes: number;
  sessionId: string;
  mode: RecMode;
}

let active: Active | null = null;
let state: RecState = "off";
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const recState = () => state;
export const recSession = () => active?.sessionId ?? null;
export const recBytes = () => active?.bytes ?? 0;
export function onRec(f: () => void) {
  subs.add(f);
  return () => { subs.delete(f); };
}

export type RecMode = "audio" | "screen" | "camera";

/** Which recording kinds this browser can do. Phones can't share a screen. */
export function canRecordMode(m: RecMode): boolean {
  if (typeof navigator === "undefined" || typeof MediaRecorder === "undefined" || !navigator.mediaDevices) return false;
  return m === "screen" ? !!navigator.mediaDevices.getDisplayMedia : !!navigator.mediaDevices.getUserMedia;
}

let live: MediaStream | null = null;
/** The camera stream while recording with the camera, for the live preview. */
export const liveStream = () => live;
export const recMode = () => active?.mode ?? null;

export const canRecord = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia && typeof MediaRecorder !== "undefined";

function pickMime(audioOnly = false): string {
  const options = audioOnly
    ? ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]
    : ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  return options.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

/** Start recording: audio only, the screen (plus microphone), or the camera (plus microphone).
    Returns the new segment's id and mime type, or throws if the person cancels or blocks access. */
export async function startRecording(sessionId: string, mode: RecMode, onEnded: (bytes: number) => void): Promise<{ id: string; mime: string; mic: boolean }> {
  if (active) throw new Error("Already recording");
  state = "starting";
  emit();
  const streams: MediaStream[] = [];
  const micOpts = { echoCancellation: true, noiseSuppression: true };
  try {
    let visual: MediaStream | null = null;
    let mic: MediaStream | null = null;
    if (mode === "screen") {
      visual = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: true });
      streams.push(visual);
      try {
        mic = await navigator.mediaDevices.getUserMedia({ audio: micOpts });
        streams.push(mic);
      } catch {
        mic = null; // screen recording still works without the microphone
      }
    } else if (mode === "camera") {
      const both = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }, audio: micOpts });
      streams.push(both);
      visual = new MediaStream(both.getVideoTracks());
      mic = both.getAudioTracks().length ? new MediaStream(both.getAudioTracks()) : null;
      live = visual;
    } else {
      mic = await navigator.mediaDevices.getUserMedia({ audio: micOpts });
      streams.push(mic);
    }

    // one video track (if any) plus every audio source mixed into one track
    const tracks: MediaStreamTrack[] = visual ? [...visual.getVideoTracks()] : [];
    let audio: AudioContext | undefined;
    const sources = [visual, mic].filter((x): x is MediaStream => !!x && x.getAudioTracks().length > 0);
    if (sources.length === 1) tracks.push(sources[0].getAudioTracks()[0]);
    else if (sources.length > 1) {
      audio = new AudioContext();
      const dest = audio.createMediaStreamDestination();
      for (const src of sources) audio.createMediaStreamSource(src).connect(dest);
      tracks.push(dest.stream.getAudioTracks()[0]);
    }

    const audioOnly = mode === "audio";
    const mime = pickMime(audioOnly);
    const rec = new MediaRecorder(new MediaStream(tracks), {
      ...(mime ? { mimeType: mime } : {}),
      ...(audioOnly ? { audioBitsPerSecond: 96_000 } : { videoBitsPerSecond: 1_200_000 }),
    });
    const id = uid();
    const me: Active = { id, rec, streams, audio, n: 0, bytes: 0, sessionId, mode };
    rec.ondataavailable = (e) => {
      if (!e.data.size) return;
      me.bytes += e.data.size;
      void putChunk(id, me.n++, e.data);
      emit();
    };
    rec.onstop = () => {
      cleanup(me);
      onEnded(me.bytes);
    };
    // the person can stop sharing from the browser's own bar, or unplug a device
    const first = (visual ?? mic)?.getTracks()[0];
    first?.addEventListener("ended", () => { if (rec.state !== "inactive") rec.stop(); });
    rec.start(4000);
    active = me;
    state = "on";
    emit();
    return { id, mime: rec.mimeType || mime || (audioOnly ? "audio/webm" : "video/webm"), mic: !!mic };
  } catch (err) {
    streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    live = null;
    state = "off";
    emit();
    throw err;
  }
}

function cleanup(me: Active) {
  me.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  void me.audio?.close();
  if (active === me) { active = null; live = null; }
  state = "off";
  emit();
}

export function stopRecording() {
  if (active && active.rec.state !== "inactive") active.rec.stop();
}

/** Keep the video in step with the session clock. */
export function pauseRecording() {
  if (active?.rec.state === "recording") { active.rec.pause(); state = "paused"; emit(); }
}
export function resumeRecording() {
  if (active?.rec.state === "paused") { active.rec.resume(); state = "on"; emit(); }
}

export const mb = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(bytes < 1e8 ? 1 : 0)} MB`);
