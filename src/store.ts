import type { Study, StudyMeta } from "./types";
import { STUDY_VERSION } from "./types";
import { flow } from "./logic";
import { isPersona, normalizePersona, type Persona } from "./personas";

/* Storage, all on this device.
   IndexedDB is the durable multi-study store: one record per study plus a library index.
   localStorage mirrors ONLY the currently active study (evicting inactive study copies when
   IndexedDB is available so transcripts never exhaust the ~5MB localStorage quota), plus the
   compact library index. When IndexedDB is blocked (some private windows), localStorage acts
   as the multi-study fallback without evicting studies.
   Nothing is ever sent anywhere. */

const DB = "fieldnote";
const STORE = "kv";
const LEGACY_KEY = "fieldnote_study_v1"; // the single-study format before the library
const INDEX_KEY = "fieldnote_index_v2";
const INDEX_TS_KEY = "fieldnote_index_ts_v2";
const CURRENT_KEY = "fieldnote_current";
const STUDY_PREFIX = "study:";
const studyKey = (id: string) => STUDY_PREFIX + id;
const liveKey = (id: string) => "fieldnote_live:" + id;

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const fmt = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
};

/* ---------- validation + migration ---------- */

export function isStudy(x: unknown): x is Study {
  const s = x as Study;
  return (
    !!s && typeof s === "object" && typeof s.id === "string" &&
    Array.isArray(s.tasks) && Array.isArray(s.sessions) && Array.isArray(s.observations)
  );
}

/** Bring any saved or imported study up to the current schema. Never drops data. */
/** "P3" becomes "Participant 3". Other labels (names, codes) are left as they are. */
export const fullLabel = (label: string) => {
  const m = /^p\s*(\d+)$/i.exec((label ?? "").trim());
  return m ? `Participant ${Number(m[1])}` : label;
};

export function migrate(raw: Study): Study {
  const s: Study = { ...raw };
  s.title = typeof s.title === "string" && s.title.trim() ? s.title : "Untitled study";
  s.goal = typeof s.goal === "string" ? s.goal : "";
  s.observer = typeof s.observer === "string" ? s.observer : "";
  s.groups = Array.isArray(s.groups) ? s.groups : [];
  s.questions = typeof s.questions === "string" ? s.questions : "";
  s.tasks = s.tasks.map((t) => ({ ...t, prompt: t.prompt ?? "", success: t.success ?? "" }));
  s.sessions = s.sessions.map((x) => ({
    ...x,
    label: fullLabel(x.label),
    outcomes: x.outcomes ?? {},
    durationSec: x.durationSec ?? 0,
    done: x.done ?? true,
    transcript: x.transcript?.map((c) => (c.speaker ? { ...c, speaker: fullLabel(c.speaker) } : c)),
  }));
  s.savedAt = typeof s.savedAt === "number" ? s.savedAt : Date.now();
  s.version = STUDY_VERSION;
  return s;
}

export const metaOf = (s: Study): StudyMeta => ({
  id: s.id,
  title: s.title,
  savedAt: s.savedAt,
  sessions: s.sessions.length,
  notes: s.observations.length,
  findings: s.groups.filter((g) => s.observations.some((o) => o.groupId === g.id)).length,
  goal: s.goal,
  tasks: s.tasks.length,
  step: flow(s).step,
  complete: flow(s).complete,
  completedAt: s.completedAt,
});

const isEmptyStudy = (s: Study) =>
  s.sessions.length === 0 &&
  s.observations.length === 0 &&
  !s.tasks.some((t) => t.title.trim() || t.prompt.trim()) &&
  (!s.title.trim() || s.title === "Untitled study");

/* ---------- IndexedDB ---------- */

let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB unavailable"));
  dbPromise = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    r.onsuccess = () => resolve(r.result as T | undefined);
    r.onerror = () => reject(r.error);
  });
}

async function idbSet(key: string, val: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Shared durable KV helpers for auxiliary local collections (e.g. personas). */
export async function idbGetValue<T>(key: string): Promise<T | undefined> {
  try { return await idbGet<T>(key); } catch { return undefined; }
}
export async function idbSetValue(key: string, val: unknown): Promise<boolean> {
  try { await idbSet(key, val); return true; } catch { return false; }
}

/* ---------- localStorage helpers ---------- */

function lsGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function lsSet(key: string, val: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch {
    return false;
  }
}
function lsDel(key: string) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

/** Evict mirrored `study:*` copies from localStorage except `keepId`.
    Call ONLY when IndexedDB is confirmed working so private-window fallback never loses data. */
export function evictInactiveLocalStudies(keepId: string | null) {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STUDY_PREFIX) && k !== (keepId ? studyKey(keepId) : "")) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) localStorage.removeItem(k);
  } catch { /* ignore */ }
}

/* ---------- serialized mutation queue (prevents concurrent index clobbering) ---------- */

let writeQueue: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
}

/* ---------- library ---------- */

export function currentId(): string | null {
  try { return localStorage.getItem(CURRENT_KEY); } catch { return null; }
}
export function setCurrentId(id: string) {
  try { localStorage.setItem(CURRENT_KEY, id); } catch { /* ignore */ }
}
export function clearCurrentId() {
  try { localStorage.removeItem(CURRENT_KEY); } catch { /* ignore */ }
}

/** The instant, synchronous copy of the current study (localStorage). */
export function loadQuick(): Study | null {
  const id = currentId();
  const s = id ? lsGet<Study>(studyKey(id)) : null;
  return s && isStudy(s) ? migrate(s) : null;
}

/** Synchronous best-effort flush for pagehide / beforeunload so recent edits are never lost. */
export function saveQuick(study: Study): boolean {
  if (isEmptyStudy(study)) return true;
  const ok = lsSet(studyKey(study.id), study);
  if (ok) {
    const ls = lsGet<StudyMeta[]>(INDEX_KEY) ?? [];
    const next = [metaOf(study), ...ls.filter((m) => m.id !== study.id)];
    lsSet(INDEX_KEY, next);
    lsSet(INDEX_TS_KEY, Date.now());
  }
  return ok;
}

export async function loadStudy(id: string): Promise<Study | null> {
  let s: Study | null = null;
  try { s = (await idbGet<Study>(studyKey(id))) ?? null; } catch { /* fall back */ }
  const quick = lsGet<Study>(studyKey(id));
  if (quick && isStudy(quick) && (!s || quick.savedAt > s.savedAt)) s = quick;
  return s && isStudy(s) ? migrate(s) : null;
}

export async function listStudies(): Promise<StudyMeta[]> {
  let idx: StudyMeta[] | undefined;
  let idbTs = 0;
  try {
    idx = await idbGet<StudyMeta[]>(INDEX_KEY);
    idbTs = (await idbGet<number>(INDEX_TS_KEY)) ?? 0;
  } catch { /* fall back */ }
  const ls = lsGet<StudyMeta[]>(INDEX_KEY);
  const lsTs = lsGet<number>(INDEX_TS_KEY) ?? 0;

  let list: StudyMeta[];
  if (idx && ls) {
    if (idbTs || lsTs) list = idbTs >= lsTs ? idx : ls;
    else list = idx.length >= ls.length ? idx : ls;
  } else {
    list = idx ?? ls ?? [];
  }
  return [...list].sort((a, b) => b.savedAt - a.savedAt);
}

/** Load every full study in the library (used for full workspace backup and media reconciliation). */
export async function loadAllStudies(): Promise<Study[]> {
  const metas = await listStudies();
  const loaded = await Promise.all(metas.map((m) => loadStudy(m.id)));
  return loaded.filter((s): s is Study => s !== null);
}

async function writeIndex(list: StudyMeta[]) {
  const now = Date.now();
  lsSet(INDEX_KEY, list);
  lsSet(INDEX_TS_KEY, now);
  try {
    await idbSet(INDEX_KEY, list);
    await idbSet(INDEX_TS_KEY, now);
  } catch { /* localStorage copy is enough */ }
}

/** Save a study and keep the library index in step.
    When IndexedDB succeeds, only the active study is mirrored in localStorage and inactive
    copies are evicted to stay well below the ~5MB localStorage quota.
    When IndexedDB is unavailable, localStorage keeps all studies as a fallback. */
export function save(study: Study): Promise<boolean> {
  if (isEmptyStudy(study)) return Promise.resolve(true);
  return enqueue(async () => {
    let durableOk = false;
    try { await idbSet(studyKey(study.id), study); durableOk = true; } catch { /* private mode */ }

    const active = currentId();
    let quickOk = false;
    if (durableOk) {
      evictInactiveLocalStudies(active);
      if (active === study.id) quickOk = lsSet(studyKey(study.id), study);
    } else {
      quickOk = lsSet(studyKey(study.id), study);
    }

    if (quickOk || durableOk) {
      const list = (await listStudies()).filter((m) => m.id !== study.id);
      await writeIndex([metaOf(study), ...list]);
    }
    return quickOk || durableOk;
  });
}

/** Evict inactive localStorage study copies when switching/closing studies (no-op if IDB is unavailable). */
export async function syncActiveLocalMirror(activeStudy: Study | null): Promise<void> {
  try {
    await openDb();
    const keepId = activeStudy ? activeStudy.id : null;
    evictInactiveLocalStudies(keepId);
    if (activeStudy && !isEmptyStudy(activeStudy)) lsSet(studyKey(activeStudy.id), activeStudy);
  } catch {
    /* IndexedDB unavailable: keep localStorage copies intact */
  }
}

export function deleteStudy(id: string): Promise<void> {
  return enqueue(async () => {
    lsDel(studyKey(id));
    lsDel(liveKey(id));
    try { await idbDelete(studyKey(id)); } catch { /* ignore */ }
    await writeIndex((await listStudies()).filter((m) => m.id !== id));
  });
}

/** Remove studies that were created but never touched (no tasks, no sessions, default name). */
export async function pruneEmpty(keepId: string) {
  for (const m of await listStudies()) {
    if (m.id === keepId || m.title !== "Untitled study" || m.sessions > 0 || m.notes > 0) continue;
    const s = await loadStudy(m.id);
    if (s && s.tasks.length === 0 && !s.goal) await deleteStudy(m.id);
  }
}

/** One-time move from the single-study format into the library. The old copy is left in place,
    and a flag stops it being imported again if the user later deletes it. */
const LEGACY_DONE = "fieldnote_legacy_done";
export async function migrateLegacy(): Promise<Study | null> {
  try { if (localStorage.getItem(LEGACY_DONE)) return null; } catch { /* ignore */ }
  let old: Study | null = lsGet<Study>(LEGACY_KEY);
  try {
    const durable = await idbGet<Study>(LEGACY_KEY);
    if (durable && isStudy(durable) && (!old || durable.savedAt > old.savedAt)) old = durable;
  } catch { /* ignore */ }
  try { localStorage.setItem(LEGACY_DONE, "1"); } catch { /* ignore */ }
  if (!old || !isStudy(old)) return null;
  if ((await listStudies()).some((m) => m.id === old!.id)) return null;
  const s = migrate(old);
  await save(s);
  return s;
}

/* ---------- full workspace backup & restore ---------- */

export interface WorkspaceBackup {
  kind: "thinkaloud-workspace";
  version: 1;
  exportedAt: number;
  studies: Study[];
  personas: Persona[];
}

export function workspaceBackupJson(studies: Study[], personas: Persona[]): string {
  const payload: WorkspaceBackup = {
    kind: "thinkaloud-workspace",
    version: 1,
    exportedAt: Date.now(),
    studies,
    personas,
  };
  return JSON.stringify(payload, null, 2);
}

export function extractWorkspaceBackup(data: unknown): { studies: Study[]; personas: Persona[] } | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { kind?: unknown; studies?: unknown; personas?: unknown };
  if (d.kind !== "thinkaloud-workspace") return null;
  if (!Array.isArray(d.studies)) return null;
  const studies = d.studies.filter(isStudy).map(migrate);
  const personas = Array.isArray(d.personas) ? d.personas.filter(isPersona).map(normalizePersona) : [];
  return { studies, personas };
}

/* ---------- recordings: video chunks in IndexedDB, never in backups ---------- */
const mediaKey = (rec: string, n: number) => `media:${rec}:${String(n).padStart(6, "0")}`;

export async function putChunk(rec: string, n: number, blob: Blob) {
  await idbSet(mediaKey(rec, n), blob);
}

async function mediaKeys(rec: string): Promise<IDBValidKey[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE, "readonly").objectStore(STORE).getAllKeys(IDBKeyRange.bound(`media:${rec}:`, `media:${rec}:\uffff`));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function allMediaKeys(): Promise<IDBValidKey[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE, "readonly").objectStore(STORE).getAllKeys(IDBKeyRange.bound("media:", "media:\uffff"));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function loadRecording(rec: string, mime: string): Promise<Blob | null> {
  const db = await openDb();
  const parts: Blob[] = await new Promise((resolve, reject) => {
    const r = db.transaction(STORE, "readonly").objectStore(STORE).getAll(IDBKeyRange.bound(`media:${rec}:`, `media:${rec}:\uffff`));
    r.onsuccess = () => resolve(r.result as Blob[]);
    r.onerror = () => reject(r.error);
  });
  return parts.length ? new Blob(parts, { type: mime }) : null;
}

export async function deleteRecording(rec: string) {
  try { for (const k of await mediaKeys(rec)) await idbDelete(String(k)); } catch { /* ignore */ }
}

export async function deleteRecordings(study: Study) {
  for (const ss of study.sessions) for (const r of ss.recordings ?? []) await deleteRecording(r.id);
}

/** Delete any orphaned `media:<recId>:*` blobs in IndexedDB not referenced by any saved study
    (e.g. if the browser closed during an 8-second delete Undo window). */
export async function reconcileOrphanedMedia(extraKeepRecIds: string[] = []): Promise<number> {
  try {
    const keys = await allMediaKeys();
    if (!keys.length) return 0;
    const studies = await loadAllStudies();
    const validRecIds = new Set<string>(extraKeepRecIds);
    for (const s of studies) {
      for (const ss of s.sessions) {
        for (const r of ss.recordings ?? []) validRecIds.add(r.id);
      }
    }
    let deleted = 0;
    for (const k of keys) {
      const ks = String(k);
      const parts = ks.split(":");
      const recId = parts[1];
      if (recId && !validRecIds.has(recId)) {
        await idbDelete(ks);
        deleted++;
      }
    }
    return deleted;
  } catch {
    return 0;
  }
}

/* ---------- a running session survives a refresh ---------- */

export interface SavedLive { sessionId: string | null; taskIdx: number; base: number; since: number | null; ease?: boolean }

export function loadLive(studyId: string): SavedLive | null {
  return lsGet<SavedLive>(liveKey(studyId));
}
export function saveLive(studyId: string, live: SavedLive) {
  if (live.sessionId) lsSet(liveKey(studyId), live);
  else lsDel(liveKey(studyId));
}

/* ---------- ask the browser not to evict our data ---------- */

export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
