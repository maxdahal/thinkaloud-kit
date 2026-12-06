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

export const canRecord = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia && typeof MediaRecorder !== "undefined";

function pickMime(): string {
  const options = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  return options.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

/** Ask for a screen (and the microphone), then start recording.
    Returns the new segment's id and mime type, or throws if the person cancels. */
export async function startRecording(sessionId: string, onEnded: (bytes: number) => void): Promise<{ id: string; mime: string; mic: boolean }> {
  if (active) throw new Error("Already recording");
  state = "starting";
  emit();
  const streams: MediaStream[] = [];
  try {
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: true });
    streams.push(screen);
    let mic: MediaStream | null = null;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streams.push(mic);
    } catch {
      mic = null; // recording still works without the microphone
    }

    // mix screen audio and microphone into one track
    const tracks: MediaStreamTrack[] = [...screen.getVideoTracks()];
    let audio: AudioContext | undefined;
    const sources = [screen, mic].filter((x): x is MediaStream => !!x && x.getAudioTracks().length > 0);
    if (sources.length === 1) tracks.push(sources[0].getAudioTracks()[0]);
    else if (sources.length > 1) {
      audio = new AudioContext();
      const dest = audio.createMediaStreamDestination();
      for (const src of sources) audio.createMediaStreamSource(src).connect(dest);
      tracks.push(dest.stream.getAudioTracks()[0]);
    }

    const mime = pickMime();
    const rec = new MediaRecorder(new MediaStream(tracks), { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 1_200_000 });
    const id = uid();
    const me: Active = { id, rec, streams, audio, n: 0, bytes: 0, sessionId };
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
    // the person can stop sharing from the browser's own bar
    screen.getVideoTracks()[0].addEventListener("ended", () => { if (rec.state !== "inactive") rec.stop(); });
    rec.start(4000);
    active = me;
    state = "on";
    emit();
    return { id, mime: rec.mimeType || mime || "video/webm", mic: !!mic };
  } catch (err) {
    streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    state = "off";
    emit();
    throw err;
  }
}

function cleanup(me: Active) {
  me.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  void me.audio?.close();
  if (active === me) active = null;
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
