import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { Session, Study, StudyMeta } from "./types";
import {
  deleteRecording, deleteRecordings, deleteStudy, isStudy, listStudies, pruneEmpty, loadLive, loadQuick, loadStudy, migrate, migrateLegacy,
  requestPersistence, save, saveLive, setCurrentId, uid,
} from "./store";
import { blankStudy } from "./demo";
import { download, mergeStudy, reportHtml, slug } from "./exporters";
import { flow, STUDY_TEMPLATES } from "./logic";
import { StudyView } from "./views/Study";
import { HomeView } from "./views/Home";
import { LiveView } from "./views/Live";
import { SynthesisView } from "./views/Synthesis";
import { PlanFlow } from "./views/Plan";
import { SortFlow } from "./views/Sort";
import { Player, SusForm } from "./views/Extras";
import { pauseRecording, recSession, recState, resumeRecording, startRecording, stopRecording } from "./recorder";
import { I } from "./icons";
import { Button, Dialog, IconButton, Menu, Ripple, type MenuItem } from "./ui";
import { StartDialog } from "./views/Dialogs";

export type View = "home" | "study" | "plan" | "live" | "sort" | "synthesis";
export type Toast = { text: string; action?: { label: string; run: () => void } } | null;
export interface LiveState {
  sessionId: string | null;
  taskIdx: number;
  base: number; // seconds counted before the current run
  since: number | null; // ms timestamp when the clock last started, null when paused
}
export type Update = (fn: (s: Study) => Study) => void;

export function Modal({ title, children, onClose, wide, icon, actions }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean; icon?: string; actions?: React.ReactNode }) {
  return <Dialog open onClose={onClose} headline={title} icon={icon} wide={wide} actions={actions}>{children}</Dialog>;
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
        <Button onClick={() => location.reload()}>Reload</Button>
      </div>
    );
  }
}

const PALETTE = ["#0071e3", "#ff9500", "#8944ab", "#ff2d55", "#30b0c7", "#34c759"]; // Apple system accents
export const studyColor = (id: string) => PALETTE[[...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
const VIEWS: View[] = ["home", "study", "plan", "live", "sort", "synthesis"];
const hashView = (): View => {
  const h = location.hash.slice(1);
  if (h === "script") return "study";
  return (VIEWS as string[]).includes(h) ? (h as View) : "home";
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
  const [modal, setModal] = useState<"studies" | "keys" | "data" | null>(null);
  const [startFor, setStartFor] = useState<string | null>(null); // participant code in the Start session dialog
  const [confirmDel, setConfirmDel] = useState<StudyMeta | null>(null);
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
    document.title = view === "home" ? "Thinkaloud Kit" : view === "live" ? `Session · ${study.title} · Thinkaloud Kit` : view === "synthesis" ? `Rainbow sheet · ${study.title} · Thinkaloud Kit` : `${study.title} · Thinkaloud Kit`;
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
    if (id === study.id) { go("study"); return; }
    const s = await loadStudy(id);
    if (s) { await openStudy(s); go("study"); }
    else say({ text: "Couldn't open that study." });
  };
  const newStudy = async (templateId?: string, title?: string, goal?: string) => {
    const t = STUDY_TEMPLATES.find((x) => x.id === templateId);
    const s = blankStudy();
    if (t && t.tasks.length) { s.title = t.title; s.goal = t.goal; s.tasks = t.tasks.map((x) => ({ ...x, id: uid() })); }
    if (title?.trim()) s.title = title.trim();
    if (goal?.trim()) s.goal = goal.trim();
    await openStudy(s);
    go("plan");
    if (t && t.tasks.length) say({ text: `Started from "${t.title}". Replace the words in brackets.` });
  };
  /* closing the plan dialog: a brand-new study you never typed into is thrown away, not left as "Untitled study" */
  const closePlan = async () => {
    const untouched = (!study.title.trim() || study.title === "Untitled study") && !study.goal.trim() && study.sessions.length === 0
      && study.tasks.every((t) => !t.title.trim() && !t.prompt.trim());
    if (!untouched) return go("study");
    const gone = study.id;
    const other = library.find((m) => m.id !== gone);
    await openStudy((other && (await loadStudy(other.id))) || blankStudy());
    await deleteStudy(gone);
    await refreshLibrary();
    go("home");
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
    setConfirmDel(null);
    // deleting the open study: move to another one first (or a fresh blank)
    if (meta.id === study.id) {
      if (activeSession) { say({ text: "Finish the running session before deleting this study." }); return; }
      const other = library.find((m) => m.id !== meta.id);
      const next = (other && (await loadStudy(other.id))) || blankStudy();
      await openStudy(next);
      go("home");
    }
    const s = await loadStudy(meta.id);
    await deleteStudy(meta.id);
    await refreshLibrary();
    let undone = false;
    say({ text: `Deleted "${meta.title}"`, action: s ? { label: "Undo", run: () => { undone = true; save(s).then(refreshLibrary); } } : undefined });
    // recordings go once the undo has had its chance
    if (s) setTimeout(() => { if (!undone) void deleteRecordings(s); }, 9000);
  };

  /* the clock waits for you: it only runs when "Start the timer now" is ticked or you press Start timer */
  const startSession = (label: string, clock = false) => {
    const existing = study.sessions.find((s) => s.label === label);
    const since = clock ? Date.now() : null;
    if (existing) {
      update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === existing.id ? { ...x, done: false } : x)) }));
      setLive({ sessionId: existing.id, taskIdx: 0, base: existing.durationSec, since });
    } else {
      update((s) => ({ ...s, sessions: [...s.sessions, { id: label, label, dateISO: new Date().toISOString(), durationSec: 0, outcomes: {}, done: false }] }));
      setLive({ sessionId: label, taskIdx: 0, base: 0, since });
    }
    setStartFor(null);
    go("live");
  };

  const finishSession = (sus?: number[]) => {
    if (!live.sessionId) return;
    stopRecording();
    const dur = Math.round(elapsed());
    const id = live.sessionId;
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, done: true, durationSec: dur, sus: sus ?? x.sus } : x)) }));
    setLive(IDLE);
    go("study");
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

  const deleteSession = (x: Session) => {
    const notes = study.observations.filter((o) => o.participantId === x.id);
    update((s) => ({ ...s, sessions: s.sessions.filter((y) => y.id !== x.id), observations: s.observations.filter((o) => o.participantId !== x.id) }));
    let undone = false;
    say({
      text: `Deleted ${x.label} and ${notes.length} note${notes.length === 1 ? "" : "s"}`,
      action: { label: "Undo", run: () => { undone = true; update((s) => ({ ...s, sessions: [...s.sessions, x].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })), observations: [...s.observations, ...notes] })); } },
    });
    if (x.recordings?.length) setTimeout(() => { if (!undone) x.recordings!.forEach((r) => void deleteRecording(r.id)); }, 9000);
  };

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
        go("study");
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

  const themeButton = (
    <IconButton icon={theme === "dark" ? "light_mode" : "dark_mode"} label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
  );
  const sessionView = view === "live" && !!activeSession;
  const page: View = view === "live" && !activeSession ? "study" : view;
  const inFlow = sessionView || page === "sort";
  const upTo: View | null = page === "synthesis" ? "study" : page === "study" || page === "plan" ? "home" : null;
  const currentMeta: StudyMeta = library.find((m) => m.id === study.id) ?? ({ id: study.id, title: study.title } as StudyMeta);
  const menuItems: MenuItem[] = [
    ...(page !== "home" && (study.tasks.length > 0 || study.sessions.length > 0) ? [{ label: "Download report", icon: "description", run: () => { download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html"); say({ text: "Report downloaded. Open it to read, print or save as PDF." }); } }] : []),
    { label: "Backup & merge", icon: "backup", run: () => setModal("data") },
    { label: "All studies", icon: "stacks", run: () => setModal("studies") },
    { label: "Keyboard shortcuts", icon: "keyboard", run: () => setModal("keys") },
    ...(page === "study" || page === "plan" || page === "synthesis" ? ["divider" as const, { label: "Delete study", icon: "delete", danger: true, run: () => setConfirmDel(currentMeta) }] : []),
  ];
  const askStart = (label: string) => setStartFor(label);
  // the empty study made on a first visit stays out of the sidebar until you put something in it
  const currentBlank = (!study.title.trim() || study.title === "Untitled study") && study.tasks.length === 0 && study.sessions.length === 0 && !study.goal.trim();

  return (
    <div className="app">
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      <aside className="bar" aria-label="Thinkaloud Kit">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">tk</span>
          <span className="word">thinkaloud<i>.</i>kit<i>.</i></span>
        </div>
        <nav className="side-top" aria-label="Main">
          <button type="button" className={"nav-item" + (page === "home" ? " active" : "")} aria-current={page === "home" ? "page" : undefined} onClick={() => go("home")}><I n="home" size={18} /><span>Home</span></button>
        </nav>
        <h2 className="side-h" id="studies-h">Studies</h2>
        <nav className="studies" aria-labelledby="studies-h">
          {[...(currentBlank ? [] : [currentMeta]), ...library.filter((m) => m.id !== study.id)].slice(0, 8).map((m) => {
            const on = m.id === study.id && page !== "home";
            return (
              <button key={m.id} type="button" className={"nav-item" + (on ? " active" : "")} aria-current={on ? "page" : undefined} onClick={() => openById(m.id)}>
                <span className="study-dot" style={{ background: studyColor(m.id) }} aria-hidden="true" />
                <span className="nav-label">{m.id === study.id ? study.title : m.title}</span>
                {m.id === study.id && activeSession && <span className={"now-dot" + (live.since ? "" : " held")} aria-label={live.since ? "session running" : "session paused"} />}
              </button>
            );
          })}
          {library.length > 8 && <button type="button" className="nav-item" onClick={() => setModal("studies")}><I n="stacks" size={18} /><span>All {library.length} studies</span></button>}
          <button type="button" className="nav-item nav-add" onClick={() => void newStudy()}><I n="add" size={18} /><span>New study</span></button>
        </nav>
        <div className="side-foot">
          <button type="button" className="nav-item" onClick={() => setModal("data")}><I n="backup" size={18} /><span>Backup &amp; merge</span></button>
          <button type="button" className="nav-item" onClick={() => setModal("keys")}><I n="keyboard" size={18} /><span>Shortcuts</span><kbd className="nav-meta">?</kbd></button>
          <p className="saved">{saved === "failed" ? "Not saved. Download a backup." : "Saved on this device. Nothing is uploaded."}</p>
        </div>
      </aside>

      <main className={"main" + (inFlow ? " in-flow" : "")}>
        {!inFlow && (
          <header className="topbar">
            {upTo && <IconButton icon="arrow_back" label={upTo === "home" ? "Back to Home" : `Back to ${study.title}`} onClick={() => go(upTo)} />}
            <div className="topbar__crumb">
              {page === "home" ? <b>Home</b> : (
                <>
                  <button type="button" className="link" onClick={() => go("home")}>Home</button>
                  <span className="topbar__sep" aria-hidden="true">/</span>
                  {page === "synthesis" ? (
                    <><button type="button" className="link" onClick={() => go("study")}>{study.title}</button><span className="topbar__sep" aria-hidden="true">/</span><b>Rainbow sheet</b></>
                  ) : <b>{study.title}</b>}
                </>
              )}
            </div>
            <div className="topbar__right">
                            {activeSession && page !== "home" && <Button variant="filled" onClick={() => go("live")}><span className="rec-dot" aria-hidden="true" />Back to session</Button>}
              <Menu label="More options" items={menuItems} />
              {themeButton}
            </div>
          </header>
        )}

        {page === "home" && (
          <HomeView
            study={study} library={library} live={!!activeSession} nextLabel={nextLabel()}
            onOpen={openById} onNew={(tpl) => void newStudy(tpl)} onDelete={setConfirmDel} onDuplicate={duplicate}
            onContinue={() => {
              if (activeSession) return go("live");
              const fl = flow(study);
              if (fl.plan === "current") return go("plan");
              if (fl.findings === "locked") return askStart(nextLabel());
              go(study.observations.some((o) => !o.groupId || !study.groups.some((g) => g.id === o.groupId)) ? "sort" : "synthesis");
            }}
          />
        )}
        {(page === "study" || page === "plan") && (
          <StudyView
            study={study} go={go} nextLabel={nextLabel()} live={!!activeSession}
            onStart={askStart} onBackup={backup} onSus={setSusFor} onPlay={(sid, t) => setPlay({ sid, t })}
            onDeleteSession={deleteSession}
          />
        )}
        {page === "plan" && <PlanFlow study={study} update={update} onClose={closePlan} onReady={() => { go("study"); say({ text: "Plan saved. Start your first session when you're ready." }); }} />}
        {sessionView && (
          <LiveView study={study} update={update} live={live} setLive={setLive} elapsed={elapsed} session={activeSession!} onFinish={finishSession} say={say} onRecord={record} onPlay={(sid, t) => setPlay({ sid, t })} onLeave={() => go("study")} onHome={() => go("home")} themeButton={themeButton} />
        )}
        {page === "sort" && <SortFlow study={study} update={update} onClose={() => go("study")} onSheet={() => go("synthesis")} onPlay={(sid, t) => setPlay({ sid, t })} />}
        {page === "synthesis" && <SynthesisView study={study} update={update} say={say} onBackup={backup} onPlay={(sid, t) => setPlay({ sid, t })} />}
      </main>


      {startFor && (
        <StartDialog
          code={startFor} study={study} existing={study.sessions.some((x) => x.label === startFor)}
          onClose={() => setStartFor(null)} onStart={startSession}
        />
      )}

      {confirmDel && (
        <Dialog open tone="danger" icon="delete" headline={`Delete "${confirmDel.title}"?`} onClose={() => setConfirmDel(null)}
          actions={<><Button variant="text" onClick={() => setConfirmDel(null)}>Cancel</Button><Button variant="danger" icon="delete" onClick={() => remove(confirmDel)}>Delete study</Button></>}>
          <p>This removes its plan, sessions, notes, findings and recordings from this browser. You'll have a few seconds to undo.</p>
          {confirmDel.id === study.id && activeSession && <p className="danger-text">A session is running in this study. Finish it first.</p>}
        </Dialog>
      )}

      {modal === "studies" && (
        <Modal title="All studies" icon="stacks" wide onClose={() => setModal(null)} actions={<>
          <Button variant="text" onClick={() => pick("restore")}>Restore from backup</Button>
          <Button variant="filled" icon="add" onClick={() => newStudy()}>New study</Button>
        </>}>
          <p>Every study lives on this device. Open one to work on it.</p>
          <ul className="lib">
            {library.map((m) => (
              <li key={m.id} className={m.id === study.id ? "current" : ""}>
                <span className="lib-main">
                  <span className="lib-title">{m.title}</span>
                  <span className="muted small">{m.sessions} session{m.sessions === 1 ? "" : "s"} · {m.notes} note{m.notes === 1 ? "" : "s"} · edited {new Date(m.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                </span>
                {m.id === study.id ? <span className="count">Open now</span> : <Button variant="tonal" onClick={() => openById(m.id)}>Open</Button>}
                <IconButton icon="content_copy" label={`Copy the plan of ${m.title}`} title="Copy plan" onClick={() => duplicate(m.id)} />
                <IconButton icon="delete" label={`Delete ${m.title}`} onClick={() => { setModal(null); setConfirmDel(m); }} />
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {susFor && study.sessions.find((x) => x.id === susFor) && (
        <Modal title={`Wrap-up questionnaire · ${susFor}`} icon="checklist" wide onClose={() => setSusFor(null)}>
          <SusForm
            session={study.sessions.find((x) => x.id === susFor)!}
            onSave={(a) => { saveSus(susFor, a); setSusFor(null); say({ text: `Saved ${susFor}'s answers` }); }}
            onSkip={() => setSusFor(null)}
          />
        </Modal>
      )}

      {play && study.sessions.find((x) => x.id === play.sid) && (
        <Modal title={`Recording · ${play.sid}`} icon="videocam" wide onClose={() => setPlay(null)}>
          <Player session={study.sessions.find((x) => x.id === play.sid)!} t={play.t} onClose={() => setPlay(null)} />
        </Modal>
      )}

      {modal === "data" && (
        <Modal title="Backup & merge" icon="backup" onClose={() => setModal(null)}>
          <p>Everything is stored in this browser. A backup is a .json file you can keep, move to another computer or send to a teammate. Recordings stay on this device.</p>
          <div className="data-list">
            <button type="button" className="data-item" onClick={() => { setModal(null); backup(); }}><Ripple /><I n="download" size={24} /><span><b>Download backup</b><small>Save this study as a file</small></span></button>
            <button type="button" className="data-item" onClick={() => { setModal(null); pick("merge"); }}><Ripple /><I n="merge" size={24} /><span><b>Merge a teammate's notes</b><small>Add their notes to this study, ungrouped</small></span></button>
            <button type="button" className="data-item" onClick={() => { setModal(null); pick("restore"); }}><Ripple /><I n="upload" size={24} /><span><b>Restore from backup</b><small>Open a backup file as a study</small></span></button>
            <button type="button" className="data-item" onClick={() => setModal("studies")}><Ripple /><I n="stack" size={24} /><span><b>All studies</b><small>Open, copy or delete studies</small></span></button>
          </div>
        </Modal>
      )}

      {modal === "keys" && (
        <Modal title="Keyboard shortcuts" icon="keyboard" onClose={() => setModal(null)} actions={<Button variant="text" onClick={() => setModal(null)}>Done</Button>}>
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
          <div className="snackbar" role="status">
            <span className="snackbar__text">{toast.text}</span>
            {toast.action && <button type="button" className="link snackbar__action" onClick={() => { toast.action?.run(); setToast(null); }}>{toast.action.label}</button>}
            <IconButton className="snackbar__close" icon="close" label="Dismiss" onClick={() => setToast(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
