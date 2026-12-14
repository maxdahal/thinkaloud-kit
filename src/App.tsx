import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Study, StudyMeta } from "./types";
import {
  clearCurrentId, currentId, deleteRecording, deleteRecordings, deleteStudy, extractWorkspaceBackup, isStudy, listStudies, loadAllStudies, loadLive, loadQuick, loadStudy, migrate, migrateLegacy, pruneEmpty,
  reconcileOrphanedMedia, requestPersistence, save, saveLive, saveQuick, setCurrentId, syncActiveLocalMirror, uid, workspaceBackupJson,
} from "./store";
import { blankStudy, demoStudy } from "./demo";
import { briefMarkdown, download, issuesCsv, mergeStudy, rainbowCsv, reportHtml, slideDeckHtml, slug } from "./exporters";
import { STUDY_TEMPLATES, activeGroups, countedSessions, needsBackup, prepareSessionStart, taskStats } from "./logic";
import { onRec, pauseRecording, recMode, recSession, recState, resumeRecording, startRecording, stopRecording, type RecMode } from "./recorder";
import { IDLE, closeOnBackdrop, everyonePassed, isSorted, nextLabel, plural, type LiveState, type Say, type Update, type View } from "./shared";
import { BASE, pathFor, readRoute, upgradeHashAddress } from "./route";
import { Home } from "./views/Home";
import { Personas } from "./views/Personas";
import { Create } from "./views/Create";
import { NewSession } from "./views/Ready";
import { Session } from "./views/Session";
import { Done } from "./views/Done";
import { Sort } from "./views/Sort";
import { Review } from "./views/Review";
import { Sessions } from "./views/Sessions";
import { Guide } from "./views/Guide";
import { Browse } from "./views/Browse";
import { Learn } from "./views/Learn";
import { Docs } from "./views/Docs";
import { HighlightReel, Player } from "./views/Extras";
import { TemplateDialog } from "./views/Templates";
import { Workspace, type ShellPage } from "./views/Workspace";
import { Library, buildItems, type Filter } from "./views/Library";
import { WorkPage, type Importable } from "./views/Methods";
import { METHODS, SAMPLE_TITLES, loadWorks, newWork, sampleWork, saveWorks, type Method, type Work, type WorkMethod } from "./works";
import { MethodIcon, MoreMenu, type MenuAction } from "./ui";
import {
  extractPersonasBackup, samplePersona, loadPersonas, loadPersonasDurable, mergePersonas, personasBackupJson, savePersonas, type Persona,
} from "./personas";
import { applyTheme, loadTheme, type ThemeMode } from "./theme";

/* If anything throws while rendering, show a way out instead of a blank page. Data is already saved. */
class Boundary extends Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <main className="page" role="alert">
        <h1>Something went wrong on this page.</h1>
        <p className="lead">Your notes are saved on this device. Reload to carry on.</p>
        <p className="muted small">{this.state.err.message}</p>
        <div className="actions"><button type="button" className="btn btn--primary" onClick={() => location.reload()}>Reload</button></div>
      </main>
    );
  }
}

const VIEWS: View[] = ["home", "tests", "personas", "create", "ready", "session", "done", "sort", "review", "sessions", "guide", "work", "browse", "learn", "docs"];
/* The page comes from the address (see route.ts). An old "#view" link is upgraded first;
   "#work" has no method in it, so it keeps the work page and the address is fixed once known. */
const startView = (): View => {
  const wasWork = location.hash === "#work";
  upgradeHashAddress();
  const v = wasWork ? "work" : readRoute().view;
  return VIEWS.includes(v) ? v : "home";
};
const SHELL_PAGES: View[] = ["home", "tests", "personas", "guide", "browse", "learn", "docs", "create", "sessions", "sort", "review", "work"];
const OPEN_WORK_KEY = "usekit.openWork";
const works0 = () => loadWorks();
/** For a method page address: the open piece of work if it is that method, else the newest one. */
function pickWorkFor(method: Method | undefined, list: Work[], openId: string | null): string | null {
  if (!method) return openId;
  const open = list.find((w) => w.id === openId);
  if (open && open.method === method) return open.id;
  const newest = list.filter((w) => w.method === method).sort((a, b) => b.savedAt - a.savedAt)[0];
  return newest?.id ?? null;
}
const hasContent = (s: Study) => s.sessions.length > 0 || s.tasks.some((t) => t.title.trim() !== "" || t.prompt.trim() !== "");

function firstStudy(): { study: Study; active: boolean } {
  const s = loadQuick();
  if (s && hasContent(s)) return { study: s, active: true };
  return { study: blankStudy(), active: false };
}

export default function App() {
  return <Boundary><Shell /></Boundary>;
}

function Shell() {
  const init = useRef(firstStudy()).current;
  const [study, setStudy] = useState<Study>(init.study);
  const [active, setActive] = useState<boolean>(init.active);
  const [studies, setStudies] = useState<StudyMeta[]>([]);
  const [personas, setPersonas] = useState<Persona[]>(loadPersonas);
  const [theme, setThemeState] = useState<ThemeMode>(loadTheme);
  const [view, setView] = useState<View>(startView);
  const [live, setLive] = useState<LiveState>(() => (init.active ? loadLive(init.study.id) ?? IDLE : IDLE));
  const [doneId, setDoneId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; action?: { label: string; run: () => void } } | null>(null);
  const [saved, setSaved] = useState<"saved" | "failed" | "idle">("idle");
  const [dataOpen, setDataOpen] = useState(false);
  const [newTestOpen, setNewTestOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [restoreConflict, setRestoreConflict] = useState<{ incoming: Study; existingTitle: string } | null>(null);
  const [workspaceConflict, setWorkspaceConflict] = useState<{ studies: Study[]; personas: Persona[]; conflictCount: number } | null>(null);
  const [sortTaskId, setSortTaskId] = useState<string | null>(null);
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);
  const [focusTaskToken, setFocusTaskToken] = useState(0);
  const [play, setPlay] = useState<{ sid: string; t: number } | null>(null);
  const [reelGroupId, setReelGroupId] = useState<string | null>(null);
  const [works, setWorks] = useState<Work[]>(loadWorks);
  const [workId, setWorkId] = useState<string | null>(() => pickWorkFor(readRoute().method, works0(), localStorage.getItem(OPEN_WORK_KEY)));
  const [libFilter, setLibFilter] = useState<Filter>("all");
  const [pickOpen, setPickOpen] = useState(false);
  const [renaming, setRenaming] = useState<{ kind: "study" | "work"; id: string; title: string } | null>(null);

  const setTheme = (m: ThemeMode) => { setThemeState(m); applyTheme(m); };
  const updatePersonas = (next: Persona[]) => {
    setPersonas(next);
    void savePersonas(next).then((ok) => {
      if (!ok) {
        setSaved("failed");
        say("Couldn't save personas to this browser. Download a backup from Backup & export.");
      }
    });
  };
  const rec = useSyncExternalStore(onRec, recState);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileMode = useRef<"restore" | "merge">("restore");
  const toastTimer = useRef<number | undefined>(undefined);
  const toastTiming = useRef<{ remaining: number; startedAt: number | null }>({ remaining: 0, startedAt: null });
  const mediaCleanupTimers = useRef<Map<string, number>>(new Map());
  const studyRef = useRef(study);
  const activeRef = useRef(active);
  const liveRef = useRef(live);
  studyRef.current = study;
  activeRef.current = active;
  liveRef.current = live;

  const refreshLibrary = useCallback(async () => {
    const list = await listStudies();
    setStudies(list.filter((m) => m.sessions > 0 || m.notes > 0 || (m.tasks ?? 0) > 0 || (m.title && m.title !== "Untitled study")));
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    toastTiming.current = { remaining: 0, startedAt: null };
    setToast(null);
  }, []);

  const pauseToast = useCallback(() => {
    const t = toastTiming.current;
    if (t.startedAt === null) return;
    clearTimeout(toastTimer.current);
    t.remaining = Math.max(1200, t.remaining - (Date.now() - t.startedAt));
    t.startedAt = null;
  }, []);

  const resumeToast = useCallback(() => {
    const t = toastTiming.current;
    if (t.startedAt !== null || t.remaining <= 0) return;
    t.startedAt = Date.now();
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(dismissToast, t.remaining);
  }, [dismissToast]);

  const say: Say = useCallback((text, action) => {
    const duration = action ? 7000 : 3200;
    setToast({ text, action });
    clearTimeout(toastTimer.current);
    toastTiming.current = { remaining: duration, startedAt: Date.now() };
    toastTimer.current = window.setTimeout(dismissToast, duration);
  }, [dismissToast]);
  const update: Update = useCallback((fn) => setStudy((s) => ({ ...fn(s), savedAt: Date.now() })), []);
  const go = (v: View) => {
    // Browse keeps its own address for open items; the site's Browse button always goes to the overview
    if (v === "browse" && location.pathname !== pathFor("browse")) history.pushState(null, "", pathFor("browse"));
    if (v === "learn" && location.pathname !== pathFor("learn")) history.pushState(null, "", pathFor("learn"));
    if (v === "docs" && location.pathname !== pathFor("docs")) history.pushState(null, "", pathFor("docs"));
    setView(v);
    window.scrollTo(0, 0);
  };

  /* ---------- the five methods beyond think-aloud tests ---------- */
  const putWorks = (next: Work[]) => {
    setWorks(next);
    if (!saveWorks(next)) say("Couldn't save to this browser. Download a backup from Back up.");
  };
  const updateWork = (w: Work) => putWorks(works.map((x) => (x.id === w.id ? w : x)));
  const openWork = (id: string) => {
    setWorkId(id);
    localStorage.setItem(OPEN_WORK_KEY, id);
    go("work");
  };
  const pick = (m: Method) => {
    setPickOpen(false);
    if (m === "think") { setNewTestOpen(true); return; }
    if (m === "personas") { go("personas"); return; }
    const w = newWork(m);
    putWorks([w, ...works]);
    openWork(w.id);
  };
  const duplicateWork = (id: string) => {
    const w = works.find((x) => x.id === id);
    if (!w) return;
    const copy = { ...structuredClone(w), id: uid(), title: `${w.title} (copy)`, createdAt: Date.now(), savedAt: Date.now(), sample: undefined } as Work;
    putWorks([copy, ...works]);
    say(`Made a copy of “${w.title}”.`);
  };
  const renameStudy = async (id: string, title: string) => {
    if (hasContent(study) && active && study.id === id) { update((s) => ({ ...s, title })); setTimeout(() => void refreshLibrary(), 400); return; }
    const loaded = await loadStudy(id);
    if (!loaded) return;
    await save({ ...loaded, title, savedAt: Date.now() });
    await refreshLibrary();
  };
  const deletePersona = (id: string) => {
    const before = personas;
    const p = personas.find((x) => x.id === id);
    updatePersonas(personas.filter((x) => x.id !== id));
    say(`Deleted “${p?.name || "persona"}”.`, { label: "Undo", run: () => updatePersonas(before) });
  };
  /* Samples: one per method. Loading one twice reuses the copy already there. */
  const sampleFor = (m: WorkMethod, list: Work[]) => list.find((w) => w.method === m && (w.sample || w.title === SAMPLE_TITLES[m])) ?? null;
  const trySample = (m: Method) => {
    setPickOpen(false);
    if (m === "think") { void sample(); return; }
    if (m === "personas") {
      const have = personas.find((p) => p.name === samplePersona().name);
      if (!have) updatePersonas([samplePersona(), ...personas]);
      go("personas");
      say("This is a sample persona. Nothing in it is real.");
      return;
    }
    const existing = sampleFor(m, works);
    if (existing) { openWork(existing.id); return; }
    const w = sampleWork(m);
    putWorks([w, ...works]);
    openWork(w.id);
    say("This is a sample. Nothing in it is real. Change anything, or delete it from ⋯.");
  };
  const tryAllSamples = async () => {
    const fresh = (["affinity", "heuristic", "journey", "calc", "comp"] as WorkMethod[]).filter((m) => !sampleFor(m, works)).map(sampleWork);
    if (fresh.length) putWorks([...fresh, ...works]);
    if (!personas.some((p) => p.name === samplePersona().name)) updatePersonas([samplePersona(), ...personas]);
    await loadDemo();
    go("tests");
    say("Added a sample for every method. Nothing in them is real.");
  };
  const isSamplePersona = (p: Persona) => p.name === samplePersona().name && p.role === samplePersona().role;
  const deleteAllSamples = async () => {
    const beforeWorks = works;
    const beforePersonas = personas;
    const sampleWorks = works.filter((w) => w.sample || Object.values(SAMPLE_TITLES).includes(w.title));
    const demoMeta = studies.find((m) => m.title === demoStudy().title);
    putWorks(works.filter((w) => !sampleWorks.includes(w)));
    updatePersonas(personas.filter((p) => !isSamplePersona(p)));
    const loaded = demoMeta ? await deleteSavedStudy(demoMeta.id, true) : null;
    const n = sampleWorks.length + (beforePersonas.length - beforePersonas.filter((p) => !isSamplePersona(p)).length) + (demoMeta ? 1 : 0);
    say(`Deleted ${n} ${n === 1 ? "sample" : "samples"}.`, {
      label: "Undo",
      run: () => {
        putWorks(beforeWorks);
        updatePersonas(beforePersonas);
        if (loaded) { cancelMediaCleanup(`study:${loaded.id}`); void replaceStudy(loaded, true); }
      },
    });
  };
  const deleteWork = (id: string) => {
    const before = works;
    const w = works.find((x) => x.id === id);
    putWorks(works.filter((x) => x.id !== id));
    if (view === "work") go("tests");
    say(`Deleted “${w?.title ?? "work"}”.`, { label: "Undo", run: () => putWorks(before) });
  };

  // start-up: carry over an old single-study save, load the active study if one was open, and populate Saved tests
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      await pruneEmpty(study.id);
      const legacy = await migrateLegacy();
      if (legacy) {
        setCurrentId(legacy.id);
        setStudy(migrate(legacy));
        setActive(true);
        setLive(loadLive(legacy.id) ?? IDLE);
      } else if (currentId()) {
        const durable = await loadStudy(study.id);
        if (durable && durable.savedAt > study.savedAt) setStudy(migrate(durable));
      }
      const durablePersonas = await loadPersonasDurable();
      if (durablePersonas.length) setPersonas(durablePersonas);
      await reconcileOrphanedMedia();
      await syncActiveLocalMirror(activeRef.current && hasContent(studyRef.current) ? studyRef.current : null);
      await refreshLibrary();
      requestPersistence();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronous flush on tab close/refresh so edits within the 300ms debounce window are never lost
  // and any running live session clock pauses cleanly instead of creating a runaway timer.
  useEffect(() => {
    const flush = () => {
      if (!activeRef.current) return;
      if (hasContent(studyRef.current)) saveQuick(studyRef.current);
      const curLive = liveRef.current;
      if (curLive.sessionId && curLive.since) {
        const pausedBase = curLive.base + (Date.now() - curLive.since) / 1000;
        saveLive(studyRef.current.id, { ...curLive, base: pausedBase, since: null });
      }
    };
    addEventListener("pagehide", flush);
    addEventListener("beforeunload", flush);
    return () => {
      removeEventListener("pagehide", flush);
      removeEventListener("beforeunload", flush);
    };
  }, []);

  useEffect(() => {
    if (!active && !hasContent(study)) return;
    const id = window.setTimeout(() => {
      save(study).then((ok) => {
        setSaved(ok ? "saved" : "failed");
        void refreshLibrary();
      });
    }, 300);
    return () => clearTimeout(id);
  }, [study, active, refreshLibrary]);
  useEffect(() => { if (active) saveLive(study.id, live); }, [study.id, live, active]);
  // Back and Forward, typed old #links, and in-app links all go through the address
  useEffect(() => {
    const on = () => {
      upgradeHashAddress();
      const r = readRoute();
      if (r.view === "work") {
        const id = pickWorkFor(r.method, loadWorks(), localStorage.getItem(OPEN_WORK_KEY));
        if (!id) { setView("tests"); return; }
        setWorkId(id);
      }
      setView(r.view);
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(BASE) || (url.pathname === location.pathname && url.hash)) return;
      e.preventDefault();
      if (url.pathname + url.search !== location.pathname + location.search) history.pushState(null, "", url.pathname + url.search);
      on();
      dispatchEvent(new PopStateEvent("popstate"));
      window.scrollTo(0, 0);
    };
    addEventListener("popstate", on); addEventListener("hashchange", on); document.addEventListener("click", onClick);
    return () => { removeEventListener("popstate", on); removeEventListener("hashchange", on); document.removeEventListener("click", onClick); };
  }, []);
  // keep the address in step with the page (Browse writes its own item addresses)
  const activeWork = works.find((w) => w.id === workId);
  const workMethod = activeWork?.method;
  useEffect(() => {
    if (view === "browse" || view === "learn" || view === "docs") {
      if (!location.pathname.startsWith(pathFor(view))) history.replaceState(null, "", pathFor(view));
      return;
    }
    if (view === "work" && !workMethod) { setView("tests"); return; }
    const to = pathFor(view, { method: workMethod });
    if (location.pathname !== to) history.replaceState(null, "", to);
  }, [view, workMethod]);
  useEffect(() => {
    if (view === "browse" || view === "learn" || view === "docs") return;
    const studyTitle = study.title && study.title !== "Untitled study" ? study.title : "Think-aloud test";
    if (view === "home") document.title = "uxlabs · Free UX research tools and React components";
    else if (view === "tests") document.title = "Workspace · uxlabs";
    else if (view === "personas") document.title = "Personas · uxlabs";
    else if (view === "guide") document.title = "Guide · uxlabs";
    else if (view === "work") document.title = `${activeWork?.title || "Workspace"} · uxlabs`;
    else if (view === "session") document.title = `Session · ${studyTitle} · uxlabs`;
    else document.title = `${active && hasContent(study) ? studyTitle : "Think-aloud test"} · uxlabs`;
  }, [view, study.title, study, active, activeWork?.title]);

  const elapsed = useCallback(() => live.base + (live.since ? (Date.now() - live.since) / 1000 : 0), [live]);
  const session = study.sessions.find((x) => x.id === live.sessionId) ?? null;
  // the video pauses and resumes with the clock
  useEffect(() => {
    if (recSession() !== live.sessionId) return;
    if (!live.since && recState() === "on") pauseRecording();
    if (live.since && recState() === "paused") resumeRecording();
  }, [live.since, live.sessionId]);

  /* ---------- actions ---------- */
  const replaceStudy = async (next: Study, keepActive = true) => {
    if (active && hasContent(study)) await save(study);
    const s = migrate(next);
    if (keepActive) setCurrentId(s.id); else clearCurrentId();
    setStudy(s);
    setActive(keepActive);
    setLive(keepActive ? loadLive(s.id) ?? IDLE : IDLE);
    if (hasContent(s)) await save(s);
    await syncActiveLocalMirror(keepActive && hasContent(s) ? s : null);
    await refreshLibrary();
  };
  const closeActiveTest = async () => {
    if (live.sessionId) { stopRecording(); setLive(IDLE); }
    if (hasContent(study)) await save(study);
    clearCurrentId();
    setStudy(blankStudy());
    setActive(false);
    setSwitchOpen(false);
    await syncActiveLocalMirror(null);
    await refreshLibrary();
    go("home");
    say("Closed active test. It stays stored in Saved tests.");
  };
  const openSavedStudy = async (id: string, opts?: { view?: View; sessionId?: string }) => {
    const loaded = await loadStudy(id);
    if (!loaded) return;
    await replaceStudy(loaded, true);
    setSwitchOpen(false);
    setOpenSessionId(opts?.sessionId ?? null);
    const dest: View = opts?.view
      ?? (loaded.completedAt
        ? "review"
        : loaded.sessions.some((x) => x.done)
          ? "sessions"
          : "create");
    go(dest);
  };
  /* Reopen the think-aloud sample if it is already here, so samples never pile up. */
  const loadDemo = async () => {
    const d = demoStudy();
    const have = studies.find((m) => m.title === d.title);
    if (have) await openSavedStudy(have.id, { view: "review" });
    else await replaceStudy(d, true);
  };
  const sample = async () => { await loadDemo(); go("review"); say("This is a sample with 5 sessions. Nothing in it is real."); };
  const backup = () => {
    const ok = download(`thinkaloud-${slug(study.title)}.json`, JSON.stringify(study, null, 2), "application/json");
    if (!ok) { say("Couldn't download the backup file in this browser."); return; }
    update((s) => ({ ...s, backedUpAt: Date.now() }));
    say("Backup downloaded. Keep it somewhere safe.");
  };
  const backupPersonas = () => {
    const ok = download("thinkaloud-personas.json", personasBackupJson(personas), "application/json");
    if (!ok) { say("Couldn't download the personas backup in this browser."); return; }
    say(`Backed up ${plural(personas.length, "persona")}.`);
  };
  const backupWorkspace = async () => {
    if (active && hasContent(study)) await save(study);
    const allStudies = await loadAllStudies();
    const map = new Map(allStudies.map((s) => [s.id, s]));
    if (active && hasContent(study)) map.set(study.id, study);
    const list = [...map.values()];
    const stamp = new Date().toISOString().slice(0, 10);
    const ok = download(`thinkaloud-workspace-${stamp}.json`, workspaceBackupJson(list, personas), "application/json");
    if (!ok) { say("Couldn't download the workspace backup in this browser."); return; }
    if (active && hasContent(study)) update((s) => ({ ...s, backedUpAt: Date.now() }));
    say(`Backed up ${plural(list.length, "test")} and ${plural(personas.length, "persona")}.`);
  };
  const copyReport = async () => {
    try { await navigator.clipboard.writeText(briefMarkdown(study)); say("Report copied. Paste it into a doc or an email."); return true; }
    catch { say("Couldn't copy here. Use Backup & export to download the report."); return false; }
  };
  const downloadReport = () => {
    const ok = download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html");
    say(ok ? "Report downloaded. Open it to read, print or save as PDF." : "Couldn't download the report in this browser.");
    return ok;
  };
  const downloadCsv = () => {
    const ok = download(`${slug(study.title)}-findings.csv`, rainbowCsv(study), "text/csv");
    say(ok ? "Spreadsheet downloaded." : "Couldn't download the spreadsheet in this browser.");
    return ok;
  };
  const downloadIssuesCsv = () => {
    const ok = download(`${slug(study.title)}-issues.csv`, issuesCsv(study), "text/csv");
    say(ok ? "Issues CSV downloaded. Ready to import into Linear, Jira, or GitHub." : "Couldn't download the issues CSV in this browser.");
    return ok;
  };
  const downloadSlides = () => {
    const ok = download(`${slug(study.title)}-slides.html`, slideDeckHtml(study), "text/html");
    say(ok ? "16:9 slide deck downloaded. Open it in your browser and press Print to save as PDF." : "Couldn't download the slide deck in this browser.");
    return ok;
  };
  const markStudyDone = async () => {
    const finished: Study = { ...study, completedAt: Date.now(), savedAt: Date.now() };
    await save(finished);
    if (live.sessionId) { stopRecording(); setLive(IDLE); }
    clearCurrentId();
    setStudy(blankStudy());
    setActive(false);
    setWrapOpen(false);
    await syncActiveLocalMirror(null);
    await refreshLibrary();
    go("home");
    const label = finished.title && finished.title !== "Untitled study" ? `"${finished.title}"` : "your test";
    say(`Saved ${label} to Saved tests.`, { label: "View", run: () => go("tests") });
  };

  const record = async (sid: string, mode: RecMode) => {
    const start = Math.round(elapsed());
    try {
      const r = await startRecording(sid, mode, (bytes) =>
        update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: (x.recordings ?? []).map((y) => (y.id === r.id ? { ...y, bytes } : y)) } : x)) })));
      update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: [...(x.recordings ?? []), { id: r.id, start, mime: r.mime }] } : x)) }));
      const what = mode === "audio" ? "the microphone" : mode === "camera" ? (r.mic ? "the camera and microphone" : "the camera (no microphone)") : (r.mic ? "the screen and microphone" : "the screen (no microphone access)");
      say(`Recording ${what}, on this device only.`);
    } catch {
      say(mode === "screen"
        ? "Recording didn’t start. To record, pick a screen or tab to share."
        : `Recording didn’t start. Allow ${mode === "camera" ? "the camera and microphone" : "the microphone"} in your browser’s address bar, then try again.`);
    }
  };
  const startSession = (label: string, withRec: RecMode | null) => {
    const prepared = prepareSessionStart(study, label);
    if (!prepared) {
      say("Add at least one task in Script before starting a session.");
      return;
    }
    setStudy(prepared.study);
    saveQuick(prepared.study);
    void save(prepared.study).then((ok) => { setSaved(ok ? "saved" : "failed"); void refreshLibrary(); });
    setLive({ sessionId: prepared.sessionId, taskIdx: prepared.taskIdx, base: prepared.base, since: Date.now(), ease: false });
    go("session");
    if (withRec) void record(prepared.sessionId, withRec);
  };
  const endSession = () => {
    if (!live.sessionId) return;
    stopRecording();
    const dur = Math.round(elapsed());
    const id = live.sessionId;
    const next: Study = {
      ...study,
      sessions: study.sessions.map((x) => (x.id === id ? { ...x, done: true, durationSec: dur } : x)),
      savedAt: Date.now(),
    };
    setStudy(next);
    saveQuick(next);
    void save(next).then((ok) => { setSaved(ok ? "saved" : "failed"); void refreshLibrary(); });
    setLive(IDLE);
    setDoneId(id);
    go("done");
  };
  const saveSus = (answers: number[]) => {
    if (!doneId) return;
    const next: Study = {
      ...study,
      sessions: study.sessions.map((x) => (x.id === doneId ? { ...x, sus: answers } : x)),
      savedAt: Date.now(),
    };
    setStudy(next);
    saveQuick(next);
    void save(next).then((ok) => { setSaved(ok ? "saved" : "failed"); void refreshLibrary(); });
  };

  const finishRestore = async (incoming: Study, asCopy: boolean) => {
    const target: Study = asCopy
      ? {
          ...incoming,
          id: uid(),
          title: incoming.title && incoming.title !== "Untitled study" ? `${incoming.title} (copy)` : "Restored test",
          savedAt: Date.now(),
        }
      : { ...incoming, savedAt: Date.now() };
    await replaceStudy(target, true);
    setRestoreConflict(null);
    setDataOpen(false);
    go(target.completedAt ? "review" : target.sessions?.some((x) => x.done) ? "sessions" : "create");
    say(asCopy ? `Imported "${target.title}" as a separate copy.` : `Restored "${target.title}".`);
  };

  const finishWorkspaceRestore = async (incomingStudies: Study[], incomingPersonas: Persona[], mode: "copy" | "skip" | "replace") => {
    const existingIds = new Set(studies.map((m) => m.id));
    if (active && hasContent(study)) existingIds.add(study.id);

    let imported = 0;
    let skipped = 0;
    for (const raw of incomingStudies) {
      const collides = existingIds.has(raw.id);
      if (collides && mode === "skip") { skipped++; continue; }
      const target: Study = collides && mode === "copy"
        ? {
            ...raw,
            id: uid(),
            title: raw.title && raw.title !== "Untitled study" ? `${raw.title} (copy)` : "Restored test",
            savedAt: Date.now(),
          }
        : { ...raw, savedAt: Date.now() };
      await save(target);
      if (collides && mode === "replace" && active && study.id === target.id) {
        setStudy(target);
      }
      imported++;
    }

    let pAdded = 0;
    let pUpdated = 0;
    if (incomingPersonas.length) {
      const merged = mergePersonas(personas, incomingPersonas);
      updatePersonas(merged.list);
      pAdded = merged.added;
      pUpdated = merged.updated;
    }

    setWorkspaceConflict(null);
    setDataOpen(false);
    await refreshLibrary();
    go(imported > 0 ? "tests" : pAdded || pUpdated ? "personas" : "home");
    const parts: string[] = [];
    if (imported) parts.push(`imported ${plural(imported, "test")}`);
    if (skipped) parts.push(`skipped ${skipped} existing`);
    if (pAdded || pUpdated) parts.push(`${pAdded + pUpdated} persona${pAdded + pUpdated === 1 ? "" : "s"}`);
    say(parts.length ? `Workspace restored: ${parts.join(", ")}.` : "Everything in that workspace backup was already up to date.");
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const incomingWorkspace = extractWorkspaceBackup(data);
      if (incomingWorkspace) {
        if (fileMode.current === "merge") {
          say("To restore a full workspace backup, use Restore from a backup (.json).");
          return;
        }
        const existingIds = new Set(studies.map((m) => m.id));
        if (active && hasContent(study)) existingIds.add(study.id);
        const conflictCount = incomingWorkspace.studies.filter((s) => existingIds.has(s.id)).length;
        if (conflictCount > 0) {
          setDataOpen(false);
          setWorkspaceConflict({ ...incomingWorkspace, conflictCount });
          return;
        }
        await finishWorkspaceRestore(incomingWorkspace.studies, incomingWorkspace.personas, "skip");
        return;
      }
      const incomingPersonas = extractPersonasBackup(data);
      if (incomingPersonas) {
        const { list, added, updated } = mergePersonas(personas, incomingPersonas);
        updatePersonas(list);
        setDataOpen(false);
        go("personas");
        say(added || updated ? `Restored personas (${added} added, ${updated} updated).` : "All personas in that file were already up to date.");
        return;
      }
      if (fileMode.current === "restore") {
        if (!isStudy(data)) throw new Error("That file isn't a uxlabs backup.");
        const existing = studies.find((m) => m.id === data.id) ?? (active && study.id === data.id && hasContent(study) ? { id: study.id, title: study.title } : null);
        if (existing) {
          setDataOpen(false);
          setRestoreConflict({ incoming: migrate(data), existingTitle: existing.title || "Untitled test" });
          return;
        }
        await finishRestore(migrate(data), false);
      } else {
        const { study: merged, added, skipped, addedTasks } = mergeStudy(study, data, "");
        setStudy({ ...merged, savedAt: Date.now() });
        setDataOpen(false);
        if (!added && !skipped) {
          say("No new notes in that file.");
        } else {
          const extras: string[] = [];
          if (addedTasks) extras.push(`${plural(addedTasks, "new task")} added`);
          if (skipped) extras.push(`${plural(skipped, "note")} skipped (missing task)`);
          say(`Merged ${plural(added, "note")}${extras.length ? ` (${extras.join(", ")})` : ""}. Group them in Synthesize.`);
        }
      }
    } catch (err) {
      say(err instanceof Error && err.message.includes("uxlabs") ? err.message : "Couldn't read that file. Pick a uxlabs .json backup.");
    }
  };
  const pickFile = (mode: "restore" | "merge") => { fileMode.current = mode; fileRef.current?.click(); };
  const startFreshTest = async (title = "", goal = "") => {
    const old = study;
    const hadOld = active && hasContent(old);
    if (hadOld) await save(old);
    const cleanTitle = title.trim();
    const cleanGoal = goal.trim();
    const fresh: Study = {
      ...blankStudy(),
      title: cleanTitle || "Untitled study",
      goal: cleanGoal,
      tasks: [{ id: uid(), title: "", prompt: "", success: "" }],
      savedAt: Date.now(),
    };
    setCurrentId(fresh.id);
    setStudy(fresh);
    setActive(true);
    setLive(IDLE);
    setDataOpen(false);
    setSwitchOpen(false);
    setNewTestOpen(false);
    if (cleanTitle || cleanGoal) await save(fresh);
    await syncActiveLocalMirror(cleanTitle || cleanGoal ? fresh : null);
    await refreshLibrary();
    setFocusTaskToken((n) => n + 1);
    go("create");
    if (hadOld) {
      say(`Started ${cleanTitle ? `"${cleanTitle}"` : "a new test"}. "${old.title}" is kept in Saved tests.`, { label: "Go back to it", run: () => { void openSavedStudy(old.id); } });
    }
  };
  const newTest = async () => { await startFreshTest(); };

  const applyTemplate = async (id: string) => {
    const t = STUDY_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    const old = study;
    const hadOld = active && hasContent(old);
    if (hadOld) await save(old);
    const filled: Study = { ...blankStudy(), title: t.title, goal: t.goal, tasks: t.tasks.map((k) => ({ ...k, id: uid() })), savedAt: Date.now() };
    await replaceStudy(filled, true);
    go("create");
    say(hadOld ? `Started "${t.title}". "${old.title}" is kept in Saved tests.` : `Filled in "${t.title}". Change anything you like.`,
      hadOld ? { label: "Go back to it", run: () => { void openSavedStudy(old.id); } } : undefined);
  };

  const scheduleMediaCleanup = (key: string, run: () => Promise<void>) => {
    const prev = mediaCleanupTimers.current.get(key);
    if (prev) clearTimeout(prev);
    const id = window.setTimeout(() => {
      mediaCleanupTimers.current.delete(key);
      void run();
    }, 8000);
    mediaCleanupTimers.current.set(key, id);
  };
  const cancelMediaCleanup = (key: string) => {
    const prev = mediaCleanupTimers.current.get(key);
    if (prev) {
      clearTimeout(prev);
      mediaCleanupTimers.current.delete(key);
    }
  };

  const deleteSavedStudy = async (id: string, quiet = false) => {
    const loaded = await loadStudy(id);
    const title = loaded?.title || studies.find((m) => m.id === id)?.title || "test";
    const wasActive = active && study.id === id;
    if (wasActive) {
      if (live.sessionId) { stopRecording(); setLive(IDLE); }
      clearCurrentId();
      setStudy(blankStudy());
      setActive(false);
      setSwitchOpen(false);
    }
    await deleteStudy(id);
    await refreshLibrary();
    if (wasActive && !quiet) go("home");
    const cleanupKey = `study:${id}`;
    if (loaded) scheduleMediaCleanup(cleanupKey, () => deleteRecordings(loaded));
    if (quiet) return loaded;
    say(`Deleted "${title}".`, loaded ? {
      label: "Undo",
      run: () => {
        cancelMediaCleanup(cleanupKey);
        void replaceStudy(loaded, true).then(() => go(loaded.completedAt ? "review" : "sessions"));
      },
    } : undefined);
  };
  const deleteTest = async () => { await deleteSavedStudy(study.id); };
  const deleteSession = (sid: string) => {
    const before = study;
    const target = study.sessions.find((x) => x.id === sid);
    const label = target?.label ?? "";
    if (live.sessionId === sid) { stopRecording(); setLive(IDLE); }
    const next: Study = {
      ...study,
      sessions: study.sessions.filter((x) => x.id !== sid),
      observations: study.observations.filter((o) => o.participantId !== sid),
      savedAt: Date.now(),
    };
    setStudy(next);
    saveQuick(next);
    void save(next).then((ok) => { setSaved(ok ? "saved" : "failed"); void refreshLibrary(); });
    const cleanupKey = `session:${study.id}:${sid}`;
    const recs = target?.recordings ?? [];
    if (recs.length) {
      scheduleMediaCleanup(cleanupKey, async () => {
        for (const r of recs) await deleteRecording(r.id);
      });
    }
    say(`Deleted the session with ${label}.`, {
      label: "Undo",
      run: () => {
        cancelMediaCleanup(cleanupKey);
        update(() => before);
      },
    });
  };

  /* ---------- which screen ---------- */
  const hasTest = active && hasContent(study);
  let page: View = view;
  if (page === "ready") page = "sessions";
  if (page === "session" && !session) page = "home";
  if (page === "done" && !study.sessions.find((x) => x.id === doneId)) page = hasTest ? "review" : "home";
  if ((page === "sort" || page === "review" || page === "sessions") && !hasTest) page = "home";
  const work = works.find((w) => w.id === workId) ?? null;
  if (page === "work" && !work) page = "tests";
  const continueActive = () => go(session ? "session" : study.completedAt ? "review" : study.sessions.some((x) => x.done) ? "sessions" : "create");
  const items = buildItems({
    studies, personas, works,
    sampleStudyTitle: demoStudy().title,
    isSamplePersona,
    activeId: hasTest ? study.id : null,
    liveLabel: session?.label ?? null,
    on: {
      openStudy: (id) => (hasTest && id === study.id ? continueActive() : void openSavedStudy(id)),
      renameStudy: (id, title) => setRenaming({ kind: "study", id, title }),
      deleteStudy: (id) => void deleteSavedStudy(id),
      openWork,
      renameWork: (id) => setRenaming({ kind: "work", id, title: works.find((w) => w.id === id)?.title ?? "" }),
      duplicateWork,
      toggleWorkDone: (id) => {
        const w = works.find((x) => x.id === id);
        if (!w) return;
        updateWork({ ...w, doneAt: w.doneAt ? undefined : Date.now(), savedAt: Date.now() });
        say(w.doneAt ? `Moved “${w.title}” back to in progress.` : `Marked “${w.title}” as done. It’s under Completed.`);
      },
      deleteWork,
      openPersonas: () => go("personas"),
      deletePersona,
    },
  });
  const testActions: MenuAction[] = [
    { label: "Switch test", icon: "switch", run: () => setSwitchOpen(true) },
    { label: "Rename", icon: "edit", run: () => setRenaming({ kind: "study", id: study.id, title: study.title }) },
    { label: "Back up this test", icon: "download", run: () => backup() },
    { label: "Delete test", icon: "trash", danger: true, run: () => void deleteSavedStudy(study.id) },
  ];
  const importable: Importable = hasTest && study.observations.length
    ? {
        title: study.title || "this test",
        notes: study.observations.map((o) => {
          const label = study.sessions.find((x) => x.id === o.participantId)?.label ?? "";
          return { text: o.note, who: label.replace(/^P(\d+)$/, "Participant $1") };
        }),
      }
    : null;
  const doneSession = study.sessions.find((x) => x.id === doneId);
  const validTaskIds = new Set(study.tasks.map((t) => t.id));
  const unsortedCount = study.observations.filter((o) => validTaskIds.has(o.taskId) && !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const inShell = SHELL_PAGES.includes(page);
  const nudge = page !== "session" && active && needsBackup(study);

  return (
    <>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      <a className="skip-link" href="#main">Skip to content</a>
      {!inShell && (
        <header className="bar">
          <div className="bar__in">
            <nav className="crumbs" aria-label="Breadcrumb">
              <button type="button" className="crumbs__icon" onClick={() => go("home")} aria-label="Home" title="Home">
                <AppIcon />
              </button>
              <button type="button" className="crumbs__link" onClick={() => go("sessions")}>
                {study.title && study.title !== "Untitled study" ? study.title : "Your test"}
              </button>
              <span className="crumbs__sep" aria-hidden="true">/</span>
              <button type="button" className="crumbs__link" onClick={() => go("sessions")}>Sessions</button>
              <span className="crumbs__sep" aria-hidden="true">/</span>
              <span className="crumbs__cur" aria-current="page">
                {page === "session" ? (session?.label ?? "Session") : (doneSession?.label ? `${doneSession.label} summary` : "Summary")}
              </span>
            </nav>
            <span className="bar__sp" />
            {page === "session" && (
              <span className="bar__live"><span className="rec-dot" aria-hidden="true" />Session in progress</span>
            )}
            {saved === "failed" && <span className="bar__info" role="status">Not saved. Download a backup.</span>}
          </div>
        </header>
      )}
      <main className={inShell ? "studio-root" : "page"} id="main">
        {inShell && (
          <Workspace
            study={study}
            savedCount={studies.length}
            ongoingCount={items.filter((i) => !i.done && !i.sample).length}
            theme={theme}
            onTheme={setTheme}
            page={page as ShellPage}
            onGo={(p) => { if (p !== "sort") setSortTaskId(null); if (p !== "sessions") setOpenSessionId(null); go(p); }}
            onOpenData={() => setDataOpen(true)}
            needsBackup={nudge}
            saveFailed={saved === "failed"}
            onBackup={backup}
            liveLabel={session?.label ?? null}
            next={nextLabel(study)}
            onStart={() => setNewOpen(true)}
            onResume={() => go("session")}
            onCopyReport={() => void copyReport()}
            onFinishStudy={() => setWrapOpen(true)}
            onNew={() => setPickOpen(true)}
            testActions={testActions}
            workInfo={page === "work" && work ? {
              method: work.method,
              title: work.title || "Untitled",
              actions: <MoreMenu label={`More options for ${work.title}`} actions={[
                { label: "Rename", icon: "edit", run: () => setRenaming({ kind: "work", id: work.id, title: work.title }) },
                { label: "Duplicate", icon: "copy", run: () => duplicateWork(work.id) },
                work.doneAt
                  ? { label: "Move back to in progress", icon: "switch", run: () => updateWork({ ...work, doneAt: undefined, savedAt: Date.now() }) }
                  : { label: "Mark as done", icon: "check", run: () => { updateWork({ ...work, doneAt: Date.now(), savedAt: Date.now() }); say("Marked as done. It’s under Completed in your workspace."); } },
                { label: `Delete ${METHODS.find((m) => m.id === work.method)!.name.toLowerCase()}`, icon: "trash", danger: true, run: () => deleteWork(work.id) },
              ]} />,
            } : null}
          >
            {page === "home" && (
              <Home
                items={items}
                onNewAny={() => setPickOpen(true)}
                onSample={() => void tryAllSamples()}
                onGo={go}
                onPick={pick}
              />
            )}
            {page === "tests" && (
              <Library filter={libFilter} onFilter={setLibFilter} items={items} onPick={pick} onSample={trySample} onDeleteSamples={() => void deleteAllSamples()} onNewStudy={() => setPickOpen(true)} />
            )}
            {page === "work" && work && <WorkPage key={work.id} work={work} onChange={updateWork} say={say} importable={importable} />}
            {page === "personas" && (
              <Personas
                personas={personas}
                studies={studies}
                onChange={updatePersonas}
                onOpenStudy={(id, sid) => void openSavedStudy(id, { view: "sessions", sessionId: sid })}
                say={say}
              />
            )}
            {page === "guide" && <Guide />}
            {page === "docs" && <Docs />}
            {page === "learn" && (
              <Learn
                onStart={pick}
                onOpenBrowse={(browseId) => {
                  history.pushState(null, "", pathFor("browse", { browseId }));
                  setView("browse");
                  dispatchEvent(new PopStateEvent("popstate"));
                  window.scrollTo(0, 0);
                }}
              />
            )}
            {page === "browse" && <Browse onStart={pick} onGuide={() => go("guide")} onSample={() => void tryAllSamples()} />}
            {page === "create" && <Create study={study} update={update} say={say} focusTaskToken={focusTaskToken} />}
            {page === "sessions" && (
              <Sessions
                study={study}
                liveId={live.sessionId}
                initialOpenId={openSessionId}
                next={nextLabel(study)}
                update={update}
                say={say}
                onStart={() => setNewOpen(true)}
                onResume={(label) => (session?.label === label ? go("session") : startSession(label, null))}
                onDelete={deleteSession}
                onPlay={(sid, t) => setPlay({ sid, t })}
              />
            )}
            {page === "sort" && (
              <Sort
                study={study}
                update={update}
                say={say}
                initialTaskId={sortTaskId}
                onPlay={(sid, t) => setPlay({ sid, t })}
              />
            )}
            {page === "review" && (
              <Review
                study={study}
                otherStudies={studies.filter((m) => m.id !== study.id && m.sessions > 0)}
                onPlay={(sid, t) => setPlay({ sid, t })}
                onPlayReel={(gid) => setReelGroupId(gid)}
                onEditInSort={(tid) => { setSortTaskId(tid ?? null); go("sort"); }}
              />
            )}
          </Workspace>
        )}
        {page === "session" && session && (
          <Session study={study} session={session} live={live} setLive={setLive} update={update} elapsed={elapsed}
            recording={rec === "on" || rec === "starting" ? "on" : rec === "paused" ? "paused" : "off"} recordingMode={recMode()} onStopRec={stopRecording} onEnd={endSession} />
        )}
        {page === "done" && doneSession && (
          <Done study={study} session={doneSession} next={nextLabel(study)} onSus={saveSus} onNext={() => setNewOpen(true)} onSessions={() => go("sessions")} />
        )}
      </main>

      {dataOpen && <DataDialog study={study} savedCount={studies.length} personaCount={personas.length} onClose={() => setDataOpen(false)} onBackup={backup} onBackupPersonas={backupPersonas} onBackupWorkspace={() => void backupWorkspace()} onRestore={() => pickFile("restore")} onMerge={() => pickFile("merge")}
        onReport={downloadReport} onSlides={downloadSlides} onCsv={downloadCsv} onIssuesCsv={downloadIssuesCsv} onNew={() => void newTest()} />}
      {restoreConflict && (
        <RestoreConflictDialog
          incomingTitle={restoreConflict.incoming.title}
          existingTitle={restoreConflict.existingTitle}
          onReplace={() => void finishRestore(restoreConflict.incoming, false)}
          onCopy={() => void finishRestore(restoreConflict.incoming, true)}
          onClose={() => setRestoreConflict(null)}
        />
      )}
      {workspaceConflict && (
        <WorkspaceRestoreDialog
          studyCount={workspaceConflict.studies.length}
          personaCount={workspaceConflict.personas.length}
          conflictCount={workspaceConflict.conflictCount}
          onCopy={() => void finishWorkspaceRestore(workspaceConflict.studies, workspaceConflict.personas, "copy")}
          onSkip={() => void finishWorkspaceRestore(workspaceConflict.studies, workspaceConflict.personas, "skip")}
          onReplace={() => void finishWorkspaceRestore(workspaceConflict.studies, workspaceConflict.personas, "replace")}
          onClose={() => setWorkspaceConflict(null)}
        />
      )}
      {wrapOpen && (
        <WrapUpDialog
          study={study}
          unsorted={unsortedCount}
          onClose={() => setWrapOpen(false)}
          onGoSort={() => { setWrapOpen(false); go("sort"); }}
          onCopy={copyReport}
          onSlides={downloadSlides}
          onCsv={downloadCsv}
          onIssuesCsv={downloadIssuesCsv}
          onReport={downloadReport}
          onBackup={backup}
          onDone={() => void markStudyDone()}
        />
      )}
      {switchOpen && (
        <TestSwitcherDialog
          study={study}
          isActive={active}
          studies={studies}
          onClose={() => setSwitchOpen(false)}
          onCloseActive={() => void closeActiveTest()}
          onOpenStudy={(id) => void openSavedStudy(id)}
          onBackup={backup}
          onDeleteActive={() => void deleteTest()}
          onNew={() => { setSwitchOpen(false); setNewTestOpen(true); }}
        />
      )}
      {renaming && (
        <RenameDialog
          title={renaming.title}
          onClose={() => setRenaming(null)}
          onSave={(t) => {
            const r = renaming;
            setRenaming(null);
            if (r.kind === "work") { const w = works.find((x) => x.id === r.id); if (w) updateWork({ ...w, title: t, savedAt: Date.now() }); }
            else void renameStudy(r.id, t);
          }}
        />
      )}
      {pickOpen && <PickMethodDialog onClose={() => setPickOpen(false)} onPick={pick} onSample={trySample} />}
      {newTestOpen && (
        <NewTestDialog
          onClose={() => setNewTestOpen(false)}
          onCreate={(title, goal) => void startFreshTest(title, goal)}
          onTemplate={() => { setNewTestOpen(false); setTplOpen(true); }}
          onSample={() => { setNewTestOpen(false); void sample(); }}
          onRestore={() => { setNewTestOpen(false); pickFile("restore"); }}
        />
      )}
      {newOpen && <NewSession study={study} update={update} next={nextLabel(study)} onStart={startSession} onClose={() => setNewOpen(false)} />}
      {tplOpen && <TemplateDialog onPick={(id) => void applyTemplate(id)} onClose={() => setTplOpen(false)} />}
      {play && (() => { const ss = study.sessions.find((x) => x.id === play.sid); return ss ? <Player session={ss} t={play.t} onClose={() => setPlay(null)} /> : null; })()}
      {reelGroupId && <HighlightReel study={study} groupId={reelGroupId} onClose={() => setReelGroupId(null)} />}
      {toast && (
        <div
          className="toast"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          onMouseEnter={pauseToast}
          onMouseLeave={resumeToast}
          onFocus={pauseToast}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) resumeToast();
          }}
        >
          <span>{toast.text}</span>
          {toast.action && <button type="button" className="toast__act" onClick={() => { toast.action!.run(); dismissToast(); }}>{toast.action.label}</button>}
          <button type="button" className="toast__close" onClick={dismissToast} aria-label="Dismiss notification">×</button>
        </div>
      )}
    </>
  );
}

/* Backup, restore, merge, export, and starting over: everything about the data in one quiet place. */
function DataDialog({ study, savedCount, personaCount, onClose, onBackup, onBackupPersonas, onBackupWorkspace, onRestore, onMerge, onReport, onSlides, onCsv, onIssuesCsv, onNew }: {
  study: Study; savedCount: number; personaCount: number; onClose: () => void; onBackup: () => void; onBackupPersonas: () => void; onBackupWorkspace: () => void; onRestore: () => void; onMerge: () => void;
  onReport: () => void; onSlides: () => void; onCsv: () => void; onIssuesCsv: () => void; onNew: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const has = hasContent(study);
  const hasWorkspace = savedCount > 0 || has || personaCount > 0;
  const hasFindings = study.groups.some((g) => study.observations.some((o) => o.groupId === g.id));
  const last = study.backedUpAt ? new Date(study.backedUpAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;
  return (
    <dialog ref={dlg} className="dialog" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="data-h">
      <h2 id="data-h">Backup &amp; export</h2>
      <p className="muted">All data stays in this browser. Download a backup to move or archive it.</p>
      <div className="dlist">
        {hasWorkspace && (
          <button type="button" className="drow" onClick={onBackupWorkspace}>
            <b>Download full workspace backup (.json)</b>
            <span>Saves all {plural(Math.max(savedCount, has ? 1 : 0), "saved test")} and {plural(personaCount, "persona")} in one file.</span>
          </button>
        )}
        {has && <button type="button" className="drow" onClick={onBackup}><b>Download current test backup (.json)</b><span>{last ? `Last backup ${last}` : "No backup yet"}</span></button>}
        {personaCount > 0 && <button type="button" className="drow" onClick={onBackupPersonas}><b>Download personas backup (.json)</b><span>Saves all {plural(personaCount, "persona")} with their quote sources.</span></button>}
        <button type="button" className="drow" onClick={onRestore}><b>Restore from a backup (.json)</b><span>Restores a full workspace, single test, or personas backup file.</span></button>
        {has && <button type="button" className="drow" onClick={onMerge}><b>Merge a teammate's notes</b><span>Adds notes from their backup. Group them in Synthesize.</span></button>}
        {has && <button type="button" className="drow" onClick={onSlides}><b>Download 16:9 slide deck (HTML/PDF)</b><span>Stakeholder presentation slides ready to print or save as PDF.</span></button>}
        {has && <button type="button" className="drow" onClick={onReport}><b>Download printable report (HTML)</b><span>A single-page summary you can read, print, or save as PDF.</span></button>}
        {has && hasFindings && <button type="button" className="drow" onClick={onCsv}><b>Download Rainbow Sheet (CSV)</b><span>Spreadsheet with each finding, severity, recommendation, and participant.</span></button>}
        {has && hasFindings && <button type="button" className="drow" onClick={onIssuesCsv}><b>Export issues for Linear / Jira (CSV)</b><span>Prioritized tickets with evidence and recommendations.</span></button>}
      </div>
      {has && (confirmNew ? (
        <div className="confirm">
          <p>Start a new test? "{study.title}" stays on this device, but download a backup first if you want to keep it for good.</p>
          <div className="actions actions--tight">
            <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
            <button type="button" className="btn btn--primary btn--small" onClick={onNew}>Start a new test</button>
            <button type="button" className="link" onClick={() => setConfirmNew(false)}>Cancel</button>
          </div>
        </div>
      ) : <p className="dialog__new"><button type="button" className="link" onClick={() => setConfirmNew(true)}>Start a new test</button></p>)}
      <div className="dialog__foot"><span /><button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Done</button></div>
    </dialog>
  );
}

/* Wrap up & finish a study: quick export checklist + explicit "Mark done & go home" action. */
function WrapUpDialog({ study, unsorted, onClose, onGoSort, onCopy, onSlides, onCsv, onIssuesCsv, onReport, onBackup, onDone }: {
  study: Study; unsorted: number; onClose: () => void; onGoSort: () => void;
  onCopy: () => Promise<boolean>; onSlides: () => boolean; onCsv: () => boolean; onIssuesCsv: () => boolean; onReport: () => boolean; onBackup: () => void; onDone: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [slidesDone, setSlidesDone] = useState(false);
  const [csvDone, setCsvDone] = useState(false);
  const [issuesDone, setIssuesDone] = useState(false);
  const [htmlDone, setHtmlDone] = useState(false);
  const [backedUp, setBackedUp] = useState(() => !needsBackup(study));
  useEffect(() => { dlg.current?.showModal(); }, []);

  const doneCount = countedSessions(study).length;
  const findingCount = activeGroups(study).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "Your test";

  return (
    <dialog ref={dlg} className="dialog dialog--wrap" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="wrap-h">
      <h2 id="wrap-h">Wrap up "{title}"</h2>
      <p className="muted">
        {plural(doneCount, "session")} · {stats.rate === null ? "No pass rate" : `${stats.rate}% passed`} · {plural(findingCount, "finding")}.
        {" "}Save what you need before marking this test done.
      </p>

      {unsorted > 0 && (
        <div className="wrap-warn" role="status">
          <span>{plural(unsorted, "note")} still unsorted.</span>
          <button type="button" className="link" onClick={onGoSort}>Sort them first</button>
        </div>
      )}

      <div className="wrap-list">
        <button type="button" className={"wrap-row" + (copied ? " is-done" : "")} onClick={async () => { if (await onCopy()) setCopied(true); }}>
          <span className="wrap-row__txt"><b>Copy Markdown report</b><span>Paste directly into Notion, Google Docs, or Slack.</span></span>
          <span className="wrap-row__tag">{copied ? "Copied ✓" : "Copy"}</span>
        </button>
        <button type="button" className={"wrap-row" + (slidesDone ? " is-done" : "")} onClick={() => { if (onSlides()) setSlidesDone(true); }}>
          <span className="wrap-row__txt"><b>Download 16:9 slide deck</b><span>Stakeholder presentation ready to share or print to PDF.</span></span>
          <span className="wrap-row__tag">{slidesDone ? "Downloaded ✓" : "Download"}</span>
        </button>
        {findingCount > 0 && (
          <button type="button" className={"wrap-row" + (csvDone ? " is-done" : "")} onClick={() => { if (onCsv()) setCsvDone(true); }}>
            <span className="wrap-row__txt"><b>Download Rainbow Sheet (CSV)</b><span>Findings by participant, ready for spreadsheets.</span></span>
            <span className="wrap-row__tag">{csvDone ? "Downloaded ✓" : "Download"}</span>
          </button>
        )}
        {findingCount > 0 && (
          <button type="button" className={"wrap-row" + (issuesDone ? " is-done" : "")} onClick={() => { if (onIssuesCsv()) setIssuesDone(true); }}>
            <span className="wrap-row__txt"><b>Export Linear / Jira issues (CSV)</b><span>Prioritized tickets with recommendations and evidence.</span></span>
            <span className="wrap-row__tag">{issuesDone ? "Downloaded ✓" : "Download"}</span>
          </button>
        )}
        <button type="button" className={"wrap-row" + (htmlDone ? " is-done" : "")} onClick={() => { if (onReport()) setHtmlDone(true); }}>
          <span className="wrap-row__txt"><b>Download printable report (HTML)</b><span>Single-page summary to read or save as PDF.</span></span>
          <span className="wrap-row__tag">{htmlDone ? "Downloaded ✓" : "Download"}</span>
        </button>
        <button type="button" className={"wrap-row" + (backedUp ? " is-done" : "")} onClick={() => { onBackup(); setBackedUp(true); }}>
          <span className="wrap-row__txt"><b>Save JSON backup</b><span>Permanent copy you can restore or merge later.</span></span>
          <span className="wrap-row__tag">{backedUp ? "Backed up ✓" : "Download"}</span>
        </button>
      </div>

      <div className="dialog__foot">
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Keep editing</button>
        <button type="button" className="btn btn--primary" onClick={onDone}>Mark done &amp; go home</button>
      </div>
    </dialog>
  );
}

/* Active Test switcher dialog: makes it unmistakable which single test is open,
   and lets the user switch to another saved/completed test, close it, or delete it. */
function TestSwitcherDialog({ study, isActive, studies, onClose, onCloseActive, onOpenStudy, onBackup, onDeleteActive, onNew }: {
  study: Study; isActive: boolean; studies: StudyMeta[];
  onClose: () => void; onCloseActive: () => void; onOpenStudy: (id: string) => void;
  onBackup: () => void; onDeleteActive: () => void; onNew: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const activeTitle = study.title && study.title !== "Untitled study" ? study.title : "New test";
  const others = studies.filter((m) => !isActive || m.id !== study.id);
  const doneCount = countedSessions(study).length;
  const findingCount = activeGroups(study).length;

  return (
    <dialog ref={dlg} className="dialog dialog--wrap" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="sw-h">
      <h2 id="sw-h">{isActive ? "Open test" : "Your tests"}</h2>
      <p className="muted">One test is open at a time. The rest stay in your workspace.</p>

      {isActive && (
        <div className="sw-current">
          <div className="sw-current__info">
            <span className="sw-current__k">
              <span className={"sb__status-dot sb__status-dot--" + (study.completedAt ? "ok" : "active")} aria-hidden="true" />
              {study.completedAt ? "Currently viewing (Completed)" : "Currently open"}
            </span>
            <b>{activeTitle}</b>
            <span className="sw-current__meta">{plural(study.tasks.length, "task")} · {plural(doneCount, "session")} done · {plural(findingCount, "finding")}</span>
          </div>
          {confirmDel ? (
            <div className="confirm confirm--danger" role="alert">
              <p>Delete "{activeTitle}" permanently from this browser?</p>
              <div className="actions actions--tight">
                <button type="button" className="btn btn--small" onClick={onBackup}>Download backup</button>
                <button type="button" className="btn btn--small btn--danger" onClick={onDeleteActive}>Delete test</button>
                <button type="button" className="link" onClick={() => setConfirmDel(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="sw-current__acts">
              <button type="button" className="btn btn--small" onClick={onCloseActive}>Close test</button>
              <button type="button" className="btn btn--small btn--quiet-danger" onClick={() => setConfirmDel(true)}>Delete</button>
            </div>
          )}
        </div>
      )}

      {others.length > 0 && (
        <div className="sw-others">
          <p className="ws-sec-label">Switch to another saved test</p>
          <div className="sw-list">
            {others.map((m) => (
              <button key={m.id} type="button" className="sw-row" onClick={() => onOpenStudy(m.id)}>
                <span className="sw-row__txt">
                  <b>{m.title || "Untitled test"}</b>
                  <span>{plural(m.sessions, "session")}{m.findings ? ` · ${plural(m.findings, "finding")}` : ""}</span>
                </span>
                <span className={"sw-row__tag" + (m.completedAt ? " is-done" : "")}>
                  {m.completedAt ? "Completed" : "Open"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="dialog__foot">
        <button type="button" className="btn btn--small" onClick={onNew}>+ New test</button>
        <button type="button" className="btn btn--primary btn--small" onClick={() => dlg.current?.close()}>Done</button>
      </div>
    </dialog>
  );
}

/* Start a new test sheet: direct name + optional goal form above quiet secondary options. */
function NewTestDialog({ onClose, onCreate, onTemplate, onSample, onRestore }: {
  onClose: () => void; onCreate: (title: string, goal: string) => void; onTemplate: () => void; onSample: () => void; onRestore: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");

  useEffect(() => {
    dlg.current?.showModal();
    nameRef.current?.focus();
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(title, goal);
  };

  return (
    <dialog ref={dlg} className="dialog dialog--new" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="newtest-h">
      <h2 id="newtest-h">New test</h2>
      <form className="new-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="nt-name">Test name</label>
          <input
            ref={nameRef}
            id="nt-name"
            className="input input--title"
            value={title}
            placeholder="e.g. Checkout flow v2"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="nt-goal">Goal <span className="muted normal">(optional)</span></label>
          <input
            id="nt-goal"
            className="input"
            value={goal}
            placeholder="What do you want to learn?"
            onChange={(e) => setGoal(e.target.value)}
          />
        </div>
        <div className="new-form__acts">
          <button type="button" className="btn btn--text" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="submit" className="btn btn--primary">Create &amp; add tasks →</button>
        </div>
      </form>

      <div className="new-div" role="separator"><span>Or start another way</span></div>

      <div className="new-sec">
        <button type="button" className="new-sec__row" onClick={onTemplate}>
          <b>Start from a template</b>
          <span>Ready-made shopping or onboarding script</span>
        </button>
        <button type="button" className="new-sec__row" onClick={onSample}>
          <b>Explore sample study</b>
          <span>5 example sessions, transcript, and findings</span>
        </button>
        <button type="button" className="new-sec__row" onClick={onRestore}>
          <b>Open a backup (.json)</b>
          <span>Restore a study file saved on this device</span>
        </button>
      </div>
    </dialog>
  );
}

function RestoreConflictDialog({ incomingTitle, existingTitle, onReplace, onCopy, onClose }: {
  incomingTitle: string; existingTitle: string; onReplace: () => void; onCopy: () => void; onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog dialog--new" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="rc-h">
      <h2 id="rc-h">This study is already saved</h2>
      <p className="muted">"{existingTitle}" shares an ID with "{incomingTitle}". Choose how to restore it.</p>
      <div className="new-opts">
        <button type="button" className="new-opt new-opt--primary" onClick={onCopy}>
          <b>Import as a separate copy</b>
          <span>Keeps "{existingTitle}" intact and opens the backup as a new saved test.</span>
        </button>
        <button type="button" className="new-opt" onClick={onReplace}>
          <b>Replace "{existingTitle}"</b>
          <span>Overwrites the existing browser copy with this backup file.</span>
        </button>
      </div>
      <div className="dialog__foot">
        <span />
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
      </div>
    </dialog>
  );
}

function WorkspaceRestoreDialog({ studyCount, personaCount, conflictCount, onCopy, onSkip, onReplace, onClose }: {
  studyCount: number; personaCount: number; conflictCount: number;
  onCopy: () => void; onSkip: () => void; onReplace: () => void; onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog dialog--new" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="wrc-h">
      <h2 id="wrc-h">Restore workspace backup</h2>
      <p className="muted">
        This backup has {plural(studyCount, "test")}{personaCount ? ` and ${plural(personaCount, "persona")}` : ""}.{" "}
        {plural(conflictCount, "test")} already exist in this browser.
      </p>
      <div className="new-opts">
        <button type="button" className="new-opt new-opt--primary" onClick={onCopy}>
          <b>Import conflicting tests as copies</b>
          <span>Keeps existing tests untouched and adds incoming duplicates as "(copy)".</span>
        </button>
        <button type="button" className="new-opt" onClick={onSkip}>
          <b>Skip existing tests</b>
          <span>Imports only new tests and merges any newer personas.</span>
        </button>
        <button type="button" className="new-opt" onClick={onReplace}>
          <b>Replace existing tests</b>
          <span>Overwrites matching browser tests with the versions in this backup.</span>
        </button>
      </div>
      <div className="dialog__foot">
        <span />
        <button type="button" className="btn btn--small" onClick={() => dlg.current?.close()}>Cancel</button>
      </div>
    </dialog>
  );
}

function RenameDialog({ title, onClose, onSave }: { title: string; onClose: () => void; onSave: (t: string) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [v, setV] = useState(title);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog uk-pick" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="rn-h">
      <h2 id="rn-h">Rename</h2>
      <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSave(v.trim()); }}>
        <div className="field">
          <label htmlFor="rn-in">Name</label>
          <input id="rn-in" className="input" value={v} autoFocus onFocus={(e) => e.target.select()} onChange={(e) => setV(e.target.value)} />
        </div>
        <div className="new-form__acts">
          <button type="button" className="btn btn--text" onClick={() => dlg.current?.close()}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!v.trim()}>Save</button>
        </div>
      </form>
    </dialog>
  );
}

/* "+ New": pick a method. One list, one choice. */
function PickMethodDialog({ onClose, onPick, onSample }: { onClose: () => void; onPick: (m: Method) => void; onSample: (m: Method) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="dialog uk-pick" onClick={closeOnBackdrop} onClose={onClose} aria-labelledby="pick-h">
      <h2 id="pick-h">Start something new</h2>
      <div className="uk-pick__list">
        {METHODS.map((m) => (
          <div key={m.id} className="uk-pick__item">
            <button type="button" className="uk-pick__row" onClick={() => onPick(m.id)}>
              <span className="uk-mlabel__ic" data-m={m.id}><MethodIcon m={m.id} /></span>
              <span><b>{m.name}</b><span>{m.line}</span></span>
            </button>
            <button type="button" className="uk-pick__sample" onClick={() => onSample(m.id)} aria-label={`Try a sample ${m.name.toLowerCase()}`}>Try a sample</button>
          </div>
        ))}
      </div>
      <div className="new-form__acts"><button type="button" className="btn btn--text" onClick={() => dlg.current?.close()}>Cancel</button></div>
    </dialog>
  );
}

/* The app's mark: a plain "u" on our blue. The full text logo lives in ui.tsx. */
export function AppIcon() {
  return (
    <svg className="appicon" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#181715" />
      <text x="16" y="22.5" textAnchor="middle" fontFamily="Google Sans Flex, Helvetica, Arial, sans-serif" fontSize="15" fontWeight="700" letterSpacing="-0.5" fill="#fff">ux</text>
    </svg>
  );
}
