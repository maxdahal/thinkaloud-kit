import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { Study, StudyMeta } from "./types";
import {
  deleteRecordings, deleteStudy, isStudy, listStudies, pruneEmpty, loadLive, loadQuick, loadStudy, migrate, migrateLegacy,
  requestPersistence, save, saveLive, setCurrentId, uid,
} from "./store";
import { blankStudy } from "./demo";
import { download, mergeStudy, reportHtml, slug } from "./exporters";
import { canRun } from "./logic";
import { HomeView } from "./views/Home";
import { ScriptView } from "./views/Script";
import { LiveView } from "./views/Live";
import { SynthesisView } from "./views/Synthesis";
import { Player, SusForm } from "./views/Extras";
import { pauseRecording, recSession, recState, resumeRecording, startRecording, stopRecording } from "./recorder";
import { I } from "./icons";

export type View = "home" | "script" | "live" | "synthesis";
export type Toast = { text: string; action?: { label: string; run: () => void } } | null;
export interface LiveState {
  sessionId: string | null;
  taskIdx: number;
  base: number; // seconds counted before the current run
  since: number | null; // ms timestamp when the clock last started, null when paused
}
export type Update = (fn: (s: Study) => Study) => void;

const VIEWS: { id: View; label: string; icon: string }[] = [
  { id: "home", label: "Overview", icon: "home" },
  { id: "script", label: "Test plan", icon: "doc" },
  { id: "live", label: "Run session", icon: "rec" },
  { id: "synthesis", label: "Findings", icon: "grid" },
];

export function Modal({ title, children, onClose, wide }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={"modal" + (wide ? " wide" : "")} onClose={onClose} onCancel={onClose} aria-labelledby="modal-title">
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><I n="close" size={18} /></button>
      </div>
      {children}
    </dialog>
  );
}

/* If anything throws while rendering, show a way out instead of a blank page. Data is already saved. */
class Boundary extends Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="crash" role="alert">
        <h1 className="display">Something went wrong on this page.</h1>
        <p className="lede">Your notes are saved on this device. Reload to carry on.</p>
        <p className="muted small">{this.state.err.message}</p>
        <button type="button" className="btn primary" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}

const PALETTE = ["#0071e3", "#ff9500", "#8944ab", "#ff2d55", "#30b0c7", "#34c759"];
export const studyColor = (id: string) => PALETTE[[...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
const initials = (t: string) => t.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "S";
const ago = (ms: number) => {
  const d = (Date.now() - ms) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (new Date(ms).toDateString() === new Date().toDateString()) return "today";
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const hashView = (): View => {
  const h = location.hash.slice(1);
  return h === "home" || h === "script" || h === "live" || h === "synthesis" ? h : "home";
};

const IDLE: LiveState = { sessionId: null, taskIdx: 0, base: 0, since: null };

function firstStudy(): Study {
  const s = loadQuick() ?? blankStudy();
  setCurrentId(s.id);
  return s;
}

export default function App() {
  return <Boundary><Shell /></Boundary>;
}

function Shell() {
  const [study, setStudy] = useState<Study>(firstStudy);
  const [library, setLibrary] = useState<StudyMeta[]>([]);
  const [view, setView] = useState<View>(hashView);
  const [live, setLive] = useState<LiveState>(() => loadLive(study.id) ?? IDLE);
  const [toast, setToast] = useState<Toast>(null);
  const [saved, setSaved] = useState<"saved" | "failed" | "idle">("idle");
  const [modal, setModal] = useState<"new" | "studies" | "keys" | "data" | null>(null);
  const [susFor, setSusFor] = useState<string | null>(null); // session id whose questionnaire is open
  const [play, setPlay] = useState<{ sid: string; t: number } | null>(null);
  const [theme, setTheme] = useState<string>(() => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const fileRef = useRef<HTMLInputElement>(null);
  const fileMode = useRef<"restore" | "merge">("restore");
  const toastTimer = useRef<number | undefined>(undefined);

  const say = useCallback((t: Toast, ms = 3200) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    if (t) toastTimer.current = window.setTimeout(() => setToast(null), t.action ? 7000 : ms);
  }, []);

  const update: Update = useCallback((fn) => setStudy((s) => ({ ...fn(s), savedAt: Date.now() })), []);
  const refreshLibrary = useCallback(() => listStudies().then(setLibrary), []);

  // on start: move an old single-study save into the library, prefer the durable copy, ask the browser to keep our data
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return; // React dev mode runs effects twice; start-up must run once
    booted.current = true;
    (async () => {
      await pruneEmpty(study.id);
      const legacy = await migrateLegacy();
      if (legacy) {
        // open the carried-over study; drop the empty placeholder made on first paint
        const placeholder = study;
        setCurrentId(legacy.id);
        setStudy(legacy);
        setLive(loadLive(legacy.id) ?? IDLE);
        if (placeholder.id !== legacy.id && placeholder.tasks.length === 0 && placeholder.sessions.length === 0) await deleteStudy(placeholder.id);
      } else {
        const durable = await loadStudy(study.id);
        if (durable) setStudy((cur) => (durable.savedAt > cur.savedAt ? durable : cur));
        // an untouched blank shouldn't hide real work: open the most recent study that has something in it
        if (study.tasks.length === 0 && study.sessions.length === 0 && !study.goal) {
          const other = (await listStudies()).find((m) => m.id !== study.id && (m.notes > 0 || m.sessions > 0));
          const s = other && (await loadStudy(other.id));
          if (s) {
            setCurrentId(s.id);
            setStudy(s);
            setLive(loadLive(s.id) ?? IDLE);
            await deleteStudy(study.id);
          }
        }
      }
      await refreshLibrary();
      requestPersistence();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => save(study).then((ok) => { setSaved(ok ? "saved" : "failed"); refreshLibrary(); }), 300);
    return () => clearTimeout(id);
  }, [study, refreshLibrary]);

  useEffect(() => saveLive(study.id, live), [study.id, live]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("fieldnote_theme", theme); } catch { /* ignore */ }
  }, [theme]);

  useEffect(() => {
    const on = () => setView(hashView());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  // "?" opens the shortcut list when you're not typing
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if (e.key === "?" && !typing) { e.preventDefault(); setModal("keys"); }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  useEffect(() => {
    document.title = view === "home" ? `Thinkaloud Kit · ${study.title}` : `${VIEWS.find((v) => v.id === view)?.label} · ${study.title} · Thinkaloud Kit`;
  }, [view, study.title]);

  const go = (v: View) => {
    setView(v);
    if (location.hash.slice(1) !== v) history.replaceState(null, "", "#" + v);
    window.scrollTo(0, 0);
  };

  const elapsed = (l: LiveState = live) => l.base + (l.since ? (Date.now() - l.since) / 1000 : 0);

  const backup = () => {
    download(`thinkaloud-${slug(study.title)}.json`, JSON.stringify(study, null, 2), "application/json");
    update((s) => ({ ...s, backedUpAt: Date.now() }));
    say({ text: "Backup downloaded. Keep it somewhere safe." });
  };

  /* switching studies: save the current one first, then load the other with its own running session */
  const openStudy = async (next: Study) => {
    await save(study);
    const s = migrate(next);
    setCurrentId(s.id);
    setStudy(s);
    setLive(loadLive(s.id) ?? IDLE);
    setModal(null);
    await save(s);
    refreshLibrary();
  };
  const openById = async (id: string) => {
    const s = await loadStudy(id);
    if (s) openStudy(s);
    else say({ text: "Couldn't open that study." });
  };
  const newStudy = async () => {
    await openStudy(blankStudy());
    go("script");
    say({ text: "New study started. Add your tasks." });
  };
  const duplicate = async (id: string) => {
    const s = await loadStudy(id);
    if (!s) return;
    const copy: Study = { ...s, id: uid(), title: s.title + " (copy)", sessions: [], observations: [], groups: [], backedUpAt: undefined, savedAt: Date.now() };
    await save(copy);
    refreshLibrary();
    say({ text: `Copied the plan of "${s.title}" without its sessions` });
  };
  const remove = async (meta: StudyMeta) => {
    const s = await loadStudy(meta.id);
    await deleteStudy(meta.id);
    await refreshLibrary();
    let undone = false;
    say({ text: `Deleted "${meta.title}"`, action: s ? { label: "Undo", run: () => { undone = true; save(s).then(refreshLibrary); } } : undefined });
    // recordings go once the undo has had its chance
    if (s) setTimeout(() => { if (!undone) void deleteRecordings(s); }, 9000);
  };

  const startSession = (label: string) => {
    const existing = study.sessions.find((s) => s.label === label);
    if (existing) {
      update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === existing.id ? { ...x, done: false } : x)) }));
      setLive({ sessionId: existing.id, taskIdx: 0, base: existing.durationSec, since: Date.now() });
    } else {
      update((s) => ({ ...s, sessions: [...s.sessions, { id: label, label, dateISO: new Date().toISOString(), durationSec: 0, outcomes: {}, done: false }] }));
      setLive({ sessionId: label, taskIdx: 0, base: 0, since: Date.now() });
    }
    go("live");
  };

  const finishSession = () => {
    if (!live.sessionId) return;
    stopRecording();
    setSusFor(live.sessionId);
    const dur = Math.round(elapsed());
    const id = live.sessionId;
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, done: true, durationSec: dur } : x)) }));
    setLive(IDLE);
    say({ text: `${id} saved on this device`, action: { label: "Download backup", run: backup } });
  };

  /* recording: one segment per Record press, lined up with the session clock */
  const record = async () => {
    const sid = live.sessionId;
    if (!sid) return;
    const start = Math.round(elapsed());
    try {
      const r = await startRecording(sid, (bytes) =>
        update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: (x.recordings ?? []).map((y) => (y.id === r.id ? { ...y, bytes } : y)) } : x)) })));
      update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: [...(x.recordings ?? []), { id: r.id, start, mime: r.mime }] } : x)) }));
      if (!live.since) pauseRecording();
      say({ text: r.mic ? "Recording screen and microphone. Saved on this device only." : "Recording the screen without the microphone (no mic access)." });
    } catch {
      say({ text: "Recording didn't start. Pick a screen or tab to share to record." });
    }
  };
  // the video pauses and resumes with the clock
  useEffect(() => {
    if (recSession() !== live.sessionId) return;
    if (!live.since && recState() === "on") pauseRecording();
    if (live.since && recState() === "paused") resumeRecording();
  }, [live.since, live.sessionId]);

  const saveSus = (sid: string, answers: number[] | undefined) =>
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, sus: answers } : x)) }));

  const nextLabel = () => {
    const nums = study.sessions.map((s) => Number(s.label.replace(/\D/g, "")) || 0);
    return "P" + (Math.max(0, ...nums) + 1);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (fileMode.current === "restore") {
        if (!isStudy(data)) throw new Error("That file isn't a Thinkaloud Kit study.");
        await openStudy({ ...data, savedAt: Date.now() });
        go("home");
        say({ text: `Restored "${data.title}"` });
      } else {
        const { study: merged, added } = mergeStudy(study, data, "");
        setStudy({ ...merged, savedAt: Date.now() });
        say({ text: added ? `Merged ${added} note${added === 1 ? "" : "s"}. Sort them in Findings.` : "No new notes in that file" });
      }
    } catch (err) {
      say({ text: err instanceof Error && err.message.includes("study.") ? err.message : "Couldn't read that file. Pick a Thinkaloud Kit .json backup." });
    }
  };

  const pick = (mode: "restore" | "merge") => {
    fileMode.current = mode;
    fileRef.current?.click();
  };

  const activeSession = study.sessions.find((s) => s.id === live.sessionId) ?? null;

  const navMeta = (v: View) => {
    if (v === "script") return study.tasks.length ? `${study.tasks.length} task${study.tasks.length === 1 ? "" : "s"}` : "";
    if (v === "live") return study.tasks.length ? `${nextLabel()} next` : "";
    if (v === "synthesis") {
      const n = study.observations.filter((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId)).length;
      return n ? `${n} to sort` : "";
    }
    return "";
  };

  return (
    <div className="app">
      <aside className="bar" aria-label="Thinkaloud Kit">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">tk</span>
          <span className="word" aria-label="Thinkaloud Kit">thinkaloud<i>.</i>kit<i>.</i></span>
        </div>
        <button type="button" className="study-switch" onClick={() => setModal("studies")} aria-label={`Current study: ${study.title}. Switch study`}>
          <span className="av" style={{ background: studyColor(study.id) }} aria-hidden="true">{initials(study.title)}</span>
          <span className="sw-text">
            <span className="study-name">{study.title}</span>
            <span className="sw-meta">{study.sessions.length} session{study.sessions.length === 1 ? "" : "s"} · edited {ago(study.savedAt)}</span>
          </span>
          <I n="chevron" size={16} />
        </button>
        <nav aria-label="Views" className="views">
          {VIEWS.map((v) => (
            <a key={v.id} href={"#" + v.id} aria-current={view === v.id ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(v.id); }}>
              <I n={v.icon} size={20} />
              <span className="v-label">{v.label}</span>
              {v.id === "live" && activeSession ? (
                <span className={"now-dot" + (live.since ? "" : " held")} aria-label={live.since ? "session running" : "session paused"} />
              ) : (
                <span className="v-meta">{navMeta(v.id)}</span>
              )}
            </a>
          ))}
        </nav>
        <h2 className="side-h" id="studies-h">Studies</h2>
        <nav className="studies" aria-labelledby="studies-h">
          {[study, ...library.filter((m) => m.id !== study.id)].slice(0, 6).map((m) => (
            <button key={m.id} type="button" className={"study-link" + (m.id === study.id ? " on" : "")} aria-current={m.id === study.id ? "true" : undefined} onClick={() => m.id !== study.id && openById(m.id)}>
              <i style={{ background: studyColor(m.id) }} aria-hidden="true" /><span>{m.title}</span>
            </button>
          ))}
          {library.length > 6 && <button type="button" className="study-link more" onClick={() => setModal("studies")}>All {library.length} studies</button>}
          <button type="button" className="study-link add" onClick={() => setModal("new")}><I n="plus" size={14} /><span>New study</span></button>
        </nav>
        <div className="side-foot">
          <button type="button" className="drawer-item" onClick={() => setModal("data")}><I n="download" size={18} /><span>Backup &amp; merge</span></button>
          <button type="button" className="drawer-item" onClick={() => setModal("keys")}><I n="keyboard" size={18} /><span>Shortcuts</span><kbd className="v-meta">?</kbd></button>
          <p className="saved">{saved === "failed" ? "Not saved. Download a backup." : "Saved on this device. Nothing is uploaded."}</p>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar__crumb">
            <span>{study.title}</span>
            <span className="topbar__sep" aria-hidden="true">/</span>
            <b>{VIEWS.find((v) => v.id === view)?.label ?? "Overview"}</b>
          </div>
          <div className="topbar__right">
            {(study.tasks.length > 0 || study.sessions.length > 0) && (
              <button
                type="button"
                className="btn topbar__btn"
                onClick={() => download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html")}
              >
                <I n="download" size={15} />Export
              </button>
            )}
            {activeSession ? (
              <button type="button" className="btn primary topbar__btn" onClick={() => go("live")}>
                <I n="rec" size={15} />Back to session
              </button>
            ) : canRun(study) ? (
              <button type="button" className="btn primary topbar__btn" onClick={() => startSession(nextLabel())}>
                <I n="rec" size={15} />Start {nextLabel()}
              </button>
            ) : view !== "script" ? (
              <button type="button" className="btn primary topbar__btn" onClick={() => go("script")}>
                Open test plan
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn topbar__theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <I n={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
          </div>
        </header>
        {view === "home" && <HomeView study={study} go={go} onStart={startSession} nextLabel={nextLabel()} onBackup={backup} onNew={() => setModal("new")} live={!!activeSession} />}
        {view === "script" && <ScriptView study={study} update={update} onBackup={backup} onMerge={() => pick("merge")} go={go} />}
        {view === "live" && (
          <LiveView study={study} update={update} live={live} setLive={setLive} elapsed={elapsed} session={activeSession} onStart={startSession} onFinish={finishSession} nextLabel={nextLabel()} say={say} go={go} onRecord={record} onPlay={(sid, t) => setPlay({ sid, t })} onSus={setSusFor} />
        )}
        {view === "synthesis" && <SynthesisView study={study} update={update} say={say} onBackup={backup} onPlay={(sid, t) => setPlay({ sid, t })} />}
      </main>

      {modal === "new" && (
        <Modal title="Start a new study" onClose={() => setModal(null)}>
          <p>"{study.title}" stays in your library. You can switch back any time from All studies.</p>
          <div className="modal-actions">
            <button type="button" className="btn primary" onClick={() => newStudy()}>Start a blank study</button>
          </div>
        </Modal>
      )}

      {modal === "studies" && (
        <Modal title="All studies" wide onClose={() => setModal(null)}>
          <p>Every study lives on this device. Open one to work on it.</p>
          <ul className="lib">
            {library.map((m) => (
              <li key={m.id} className={m.id === study.id ? "current" : ""}>
                <span className="lib-main">
                  <span className="lib-title">{m.title}</span>
                  <span className="muted small">{m.sessions} session{m.sessions === 1 ? "" : "s"} · {m.notes} note{m.notes === 1 ? "" : "s"} · edited {new Date(m.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                </span>
                {m.id === study.id ? <span className="count">Open</span> : <button type="button" className="btn tonal" onClick={() => openById(m.id)}>Open</button>}
                <button type="button" className="icon-btn" aria-label={`Copy the plan of ${m.title}`} title="Copy plan" onClick={() => duplicate(m.id)}><I n="copy" size={18} /></button>
                <button type="button" className="icon-btn" aria-label={`Delete ${m.title}`} title={m.id === study.id ? "Open another study before deleting this one" : "Delete"} disabled={m.id === study.id} onClick={() => remove(m)}><I n="trash" size={18} /></button>
              </li>
            ))}
          </ul>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => pick("restore")}>Restore from backup</button>
            <button type="button" className="btn primary" onClick={() => newStudy()}><I n="plus" size={18} />New study</button>
          </div>
        </Modal>
      )}

      {susFor && study.sessions.find((x) => x.id === susFor) && (
        <Modal title={`Wrap-up questionnaire · ${susFor}`} wide onClose={() => setSusFor(null)}>
          <SusForm
            session={study.sessions.find((x) => x.id === susFor)!}
            onSave={(a) => { saveSus(susFor, a); setSusFor(null); say({ text: `Saved ${susFor}'s answers` }); }}
            onSkip={() => setSusFor(null)}
          />
        </Modal>
      )}

      {play && study.sessions.find((x) => x.id === play.sid) && (
        <Modal title={`Recording · ${play.sid}`} wide onClose={() => setPlay(null)}>
          <Player session={study.sessions.find((x) => x.id === play.sid)!} t={play.t} onClose={() => setPlay(null)} />
        </Modal>
      )}

      {modal === "data" && (
        <Modal title="Backup & merge" onClose={() => setModal(null)}>
          <p>Everything is stored in this browser. A backup is a .json file you can keep, move to another computer or send to a teammate. Recordings stay on this device.</p>
          <div className="data-list">
            <button type="button" className="data-item" onClick={() => { setModal(null); backup(); }}><I n="download" size={20} /><span><b>Download backup</b><small>Save this study as a file</small></span></button>
            <button type="button" className="data-item" onClick={() => { setModal(null); pick("merge"); }}><I n="merge" size={20} /><span><b>Merge a teammate's notes</b><small>Add their notes to this study, ungrouped</small></span></button>
            <button type="button" className="data-item" onClick={() => { setModal(null); pick("restore"); }}><I n="upload" size={20} /><span><b>Restore from backup</b><small>Open a backup file as a study</small></span></button>
            <button type="button" className="data-item" onClick={() => setModal("studies")}><I n="stack" size={20} /><span><b>All studies</b><small>Open, copy or delete studies</small></span></button>
          </div>
        </Modal>
      )}

      {modal === "keys" && (
        <Modal title="Keyboard shortcuts" onClose={() => setModal(null)}>
          <dl className="keys">
            <dt><kbd>1</kbd>–<kbd>5</kbd></dt><dd>Pick a tag: Pass, Struggle, Fail, Quote, Friction</dd>
            <dt><kbd>Alt</kbd> + <kbd>1</kbd>–<kbd>5</kbd></dt><dd>Pick a tag while you're typing</dd>
            <dt><kbd>Enter</kbd></dt><dd>Save the note</dd>
            <dt><kbd>Esc</kbd></dt><dd>Clear the note</dd>
            <dt><kbd>?</kbd></dt><dd>Show this list</dd>
          </dl>
          <p className="muted small">The time on a note is when you started typing it, not when you pressed Enter.</p>
        </Modal>
      )}

      <div className="toast-wrap" aria-live="polite">
        {toast && (
          <div className="toast">
            <span>{toast.text}</span>
            {toast.action && <button type="button" className="link" onClick={() => { toast.action?.run(); setToast(null); }}>{toast.action.label}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
