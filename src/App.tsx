import { Component, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Study } from "./types";
import {
  deleteStudy, isStudy, listStudies, loadLive, loadQuick, loadStudy, migrate, migrateLegacy, pruneEmpty,
  requestPersistence, save, saveLive, setCurrentId, uid,
} from "./store";
import { blankStudy, demoStudy } from "./demo";
import { briefMarkdown, download, mergeStudy, rainbowCsv, reportHtml, slug } from "./exporters";
import { STUDY_TEMPLATES, needsBackup, taskStats } from "./logic";
import { onRec, pauseRecording, recSession, recState, resumeRecording, startRecording, stopRecording } from "./recorder";
import { IDLE, everyonePassed, isSorted, nextLabel, plural, type LiveState, type Say, type Update, type View } from "./shared";
import { Home } from "./views/Home";
import { Create } from "./views/Create";
import { NewSession } from "./views/Ready";
import { Session } from "./views/Session";
import { Done } from "./views/Done";
import { Sort } from "./views/Sort";
import { Review } from "./views/Review";
import { Sessions } from "./views/Sessions";
import { Guide } from "./views/Guide";
import { Player } from "./views/Extras";
import { TemplateDialog } from "./views/Templates";
import { Workspace, type Tab } from "./views/Workspace";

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

const VIEWS: View[] = ["home", "create", "ready", "session", "done", "sort", "review", "sessions", "guide"];
const hashView = (): View => { const h = location.hash.slice(1) as View; return VIEWS.includes(h) ? h : "home"; };
type Section = "home" | "test" | "guide";
const NAV: [Section, string][] = [["home", "Home"], ["test", "Your test"], ["guide", "Guide"]];
// which nav item a screen belongs to
const SECTION: Record<View, Section> = { home: "home", create: "test", ready: "test", session: "test", done: "test", sessions: "test", sort: "test", review: "test", guide: "guide" };
const TABS: View[] = ["create", "sessions", "sort", "review"];
const hasContent = (s: Study) => s.sessions.length > 0 || s.tasks.some((t) => t.title.trim() !== "" || t.prompt.trim() !== "");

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
  const [view, setView] = useState<View>(hashView);
  const [live, setLive] = useState<LiveState>(() => loadLive(study.id) ?? IDLE);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; action?: { label: string; run: () => void } } | null>(null);
  const [saved, setSaved] = useState<"saved" | "failed" | "idle">("idle");
  const [dataOpen, setDataOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const [sortTaskId, setSortTaskId] = useState<string | null>(null);
  const [play, setPlay] = useState<{ sid: string; t: number } | null>(null);
  const rec = useSyncExternalStore(onRec, recState);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileMode = useRef<"restore" | "merge">("restore");
  const toastTimer = useRef<number | undefined>(undefined);

  const say: Say = useCallback((text, action) => {
    setToast({ text, action });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 7000 : 3200);
  }, []);
  const update: Update = useCallback((fn) => setStudy((s) => ({ ...fn(s), savedAt: Date.now() })), []);
  const go = (v: View) => {
    setView(v);
    if (location.hash.slice(1) !== v) history.replaceState(null, "", "#" + v);
    window.scrollTo(0, 0);
  };

  // start-up: carry over an old single-study save, prefer the durable copy, and open real work over a blank
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      await pruneEmpty(study.id);
      const legacy = await migrateLegacy();
      let s: Study | null = legacy;
      if (!s) {
        const durable = await loadStudy(study.id);
        if (durable && durable.savedAt > study.savedAt) s = durable;
        if (!hasContent(s ?? study)) {
          const other = (await listStudies()).find((m) => m.id !== study.id && (m.notes > 0 || m.sessions > 0 || (m.tasks ?? 0) > 0));
          s = (other && (await loadStudy(other.id))) || s;
        }
      }
      if (s && s.id !== study.id) { setCurrentId(s.id); setLive(loadLive(s.id) ?? IDLE); }
      if (s) setStudy(migrate(s));
      requestPersistence();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => save(study).then((ok) => setSaved(ok ? "saved" : "failed")), 300);
    return () => clearTimeout(id);
  }, [study]);
  useEffect(() => saveLive(study.id, live), [study.id, live]);
  useEffect(() => { const on = () => setView(hashView()); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  useEffect(() => {
    document.title = view === "session" ? `Session · ${study.title} · Thinkaloud Kit` : hasContent(study) ? `${study.title} · Thinkaloud Kit` : "Thinkaloud Kit";
  }, [view, study.title, study]);

  const elapsed = useCallback(() => live.base + (live.since ? (Date.now() - live.since) / 1000 : 0), [live]);
  const session = study.sessions.find((x) => x.id === live.sessionId) ?? null;
  // the video pauses and resumes with the clock
  useEffect(() => {
    if (recSession() !== live.sessionId) return;
    if (!live.since && recState() === "on") pauseRecording();
    if (live.since && recState() === "paused") resumeRecording();
  }, [live.since, live.sessionId]);

  /* ---------- actions ---------- */
  const replaceStudy = async (next: Study) => {
    await save(study);
    const s = migrate(next);
    setCurrentId(s.id);
    setStudy(s);
    setLive(loadLive(s.id) ?? IDLE);
    await save(s);
  };
  const create = () => {
    if (!study.tasks.length) update((s) => ({ ...s, tasks: [{ id: uid(), title: "", prompt: "", success: "" }] }));
    go("create");
  };
  const sample = async () => { await replaceStudy(demoStudy()); go("review"); say("This is a sample with 5 sessions. Nothing in it is real."); };
  const backup = () => {
    download(`thinkaloud-${slug(study.title)}.json`, JSON.stringify(study, null, 2), "application/json");
    update((s) => ({ ...s, backedUpAt: Date.now() }));
    say("Backup downloaded. Keep it somewhere safe.");
  };
  const copyReport = async () => {
    try { await navigator.clipboard.writeText(briefMarkdown(study)); say("Report copied. Paste it into a doc or an email."); return true; }
    catch { say("Couldn't copy here. Use Backup & export to download the report."); return false; }
  };
  const downloadReport = () => {
    download(`${slug(study.title)}-report.html`, reportHtml(study), "text/html");
    say("Report downloaded. Open it to read, print or save as PDF.");
  };
  const downloadCsv = () => {
    download(`${slug(study.title)}-findings.csv`, rainbowCsv(study), "text/csv");
    say("Spreadsheet downloaded.");
  };
  const markStudyDone = () => {
    update((s) => ({ ...s, completedAt: Date.now() }));
    setWrapOpen(false);
    go("home");
    const label = study.title && study.title !== "Untitled study" ? `"${study.title}"` : "your test";
    say(`Marked ${label} as done.`);
  };

  const record = async (sid: string) => {
    const start = Math.round(elapsed());
    try {
      const r = await startRecording(sid, (bytes) =>
        update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: (x.recordings ?? []).map((y) => (y.id === r.id ? { ...y, bytes } : y)) } : x)) })));
      update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sid ? { ...x, recordings: [...(x.recordings ?? []), { id: r.id, start, mime: r.mime }] } : x)) }));
      say(r.mic ? "Recording the screen and microphone, on this device only." : "Recording the screen without the microphone (no mic access).");
    } catch {
      say("Recording didn't start. To record, pick a screen or tab to share.");
    }
  };
  const startSession = (label: string, withRec: boolean) => {
    // drop empty task cards and name unnamed ones before the clock starts
    update((s) => ({ ...s, title: s.title.trim() && s.title !== "Untitled study" ? s.title : "Untitled test", tasks: s.tasks.filter((t) => t.title.trim() || t.prompt.trim()).map((t, i) => ({ ...t, title: t.title.trim() || `Task ${i + 1}` })) }));
    const existing = study.sessions.find((x) => x.label === label);
    const id = existing?.id ?? label;
    if (existing) update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, done: false } : x)) }));
    else update((s) => ({ ...s, sessions: [...s.sessions, { id, label, dateISO: new Date().toISOString(), durationSec: 0, outcomes: {}, done: false }] }));
    // carry on from the first task this person hasn't done
    const from = existing ? Math.max(0, study.tasks.findIndex((t) => !existing.outcomes[t.id])) : 0;
    setLive({ sessionId: id, taskIdx: from === -1 ? 0 : from, base: existing?.durationSec ?? 0, since: Date.now() });
    go("session");
    if (withRec) void record(id);
  };
  const endSession = () => {
    if (!live.sessionId) return;
    stopRecording();
    const dur = Math.round(elapsed());
    const id = live.sessionId;
    update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, done: true, durationSec: dur } : x)) }));
    setLive(IDLE);
    setDoneId(id);
    go("done");
  };
  const saveSus = (answers: number[]) => doneId && update((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === doneId ? { ...x, sus: answers } : x)) }));

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (fileMode.current === "restore") {
        if (!isStudy(data)) throw new Error("That file isn't a Thinkaloud Kit test.");
        await replaceStudy({ ...data, savedAt: Date.now() });
        setDataOpen(false);
        go("home");
        say(`Restored "${data.title}"`);
      } else {
        const { study: merged, added } = mergeStudy(study, data, "");
        setStudy({ ...merged, savedAt: Date.now() });
        setDataOpen(false);
        say(added ? `Merged ${added} note${added === 1 ? "" : "s"}. Sort them in Review.` : "No new notes in that file.");
      }
    } catch (err) {
      say(err instanceof Error && err.message.includes("Thinkaloud") ? err.message : "Couldn't read that file. Pick a Thinkaloud Kit .json backup.");
    }
  };
  const pickFile = (mode: "restore" | "merge") => { fileMode.current = mode; fileRef.current?.click(); };
  const newTest = async () => {
    const old = study;
    await replaceStudy({ ...blankStudy(), tasks: [{ id: uid(), title: "", prompt: "", success: "" }] });
    setDataOpen(false);
    go("create");
    // the old test stays on this device until you start another one; a backup keeps it for good
    if (!hasContent(old)) await deleteStudy(old.id);
    say(`Started a new test. "${old.title}" is kept on this device.`, hasContent(old) ? { label: "Go back to it", run: () => { void replaceStudy(old); go("home"); } } : undefined);
  };

  const applyTemplate = async (id: string) => {
    const t = STUDY_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    const old = study;
    const kept = hasContent(old);
    const base = kept ? blankStudy() : old;
    const filled: Study = { ...base, title: t.title, goal: t.goal, tasks: t.tasks.map((k) => ({ ...k, id: uid() })), savedAt: Date.now() };
    if (kept) await replaceStudy(filled); else setStudy(filled);
    go("create");
    say(kept ? `Started "${t.title}". "${old.title}" is kept on this device.` : `Filled in "${t.title}". Change anything you like.`,
      kept ? { label: "Go back to it", run: () => { void replaceStudy(old); go("home"); } } : undefined);
  };

  const deleteTest = async () => {
    const old = study;
    if (live.sessionId) { stopRecording(); setLive(IDLE); }
    await replaceStudy(blankStudy());
    await deleteStudy(old.id);
    go("home");
    say(`Deleted "${old.title}".`, { label: "Undo", run: () => { void replaceStudy(old); go("sessions"); } });
  };
  const deleteSession = (sid: string) => {
    const before = study;
    const label = study.sessions.find((x) => x.id === sid)?.label ?? "";
    if (live.sessionId === sid) { stopRecording(); setLive(IDLE); }
    update((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== sid), observations: s.observations.filter((o) => o.participantId !== sid) }));
    say(`Deleted the session with ${label}.`, { label: "Undo", run: () => update(() => before) });
  };

  /* ---------- which screen ---------- */
  const hasTest = hasContent(study);
  let page: View = view;
  if (page === "ready") page = "sessions";
  if (page === "session" && !session) page = "home";
  if (page === "done" && !study.sessions.find((x) => x.id === doneId)) page = hasTest ? "review" : "home";
  if ((page === "sort" || page === "review" || page === "sessions") && !hasTest) page = "home";
  const doneSession = study.sessions.find((x) => x.id === doneId);
  const unsortedCount = study.observations.filter((o) => !isSorted(study, o) && !everyonePassed(study, o.taskId)).length;
  const lastTab: View = TABS.includes(view)
    ? view
    : study.completedAt
      ? "review"
      : study.sessions.some((x) => x.done)
        ? "sessions"
        : "create";
  const inStudio = TABS.includes(page);
  const nudge = page !== "session" && needsBackup(study);

  return (
    <>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      <a className="skip-link" href="#main">Skip to content</a>
      {!inStudio && (
        <header className="bar">
          <div className="bar__in">
          <button type="button" className="bar__name" onClick={() => go("home")}><AppIcon /><span>Thinkaloud Kit</span></button>
          <span className="bar__sp" />
          {page === "session" ? (
            <span className="bar__live"><span className="rec-dot" aria-hidden="true" />Session in progress</span>
          ) : (
            <nav className="nav" aria-label="Main">
              {NAV.map(([v, label]) => {
                const off = v === "test" && !hasTest && page !== "create";
                const on = SECTION[page] === v;
                return (
                  <button key={v} type="button" className={"nav__i" + (on ? " on" : "")} aria-current={on ? "page" : undefined} disabled={off}
                    title={off ? "Create a test first" : undefined} onClick={() => (v === "test" ? go(lastTab) : go(v))}>{label}</button>
                );
              })}
            </nav>
          )}
          {saved === "failed" && <span className="bar__info" role="status">Not saved. Download a backup.</span>}
          {page !== "session" && page !== "home" && session && <button type="button" className="btn btn--small btn--live" onClick={() => go("session")}><span className="rec-dot" aria-hidden="true" />{session.label}</button>}
          {page !== "session" && (nudge
            ? <button type="button" className="nudge" onClick={() => setDataOpen(true)} title="You have notes that aren't backed up"><ShareIcon />Back up</button>
            : <button type="button" className="iconbtn" onClick={() => setDataOpen(true)} aria-label="Backup & export" title="Backup & export"><ShareIcon /></button>)}
          </div>
        </header>
      )}
      <main className={inStudio ? "studio-root" : "page" + (page === "home" || page === "guide" ? " page--home" : "")} id="main">
        {page === "home" && (
          <Home study={study} hasTest={hasTest} next={nextLabel(study)}
            live={session ? { label: session.label, task: Math.min(live.taskIdx + 1, study.tasks.length), elapsed: elapsed() } : null}
            onNew={() => (hasTest ? void newTest() : create())} onTemplate={() => setTplOpen(true)} onSample={() => void sample()} onRestore={() => pickFile("restore")}
            onStart={() => setNewOpen(true)} onResume={() => go("session")} onOpen={() => go(lastTab)} />
        )}
        {inStudio && (
          <Workspace
            study={study}
            tab={page as Tab}
            onTab={(t) => { if (t !== "sort") setSortTaskId(null); go(t); }}
            onHome={() => go("home")}
            onGuide={() => go("guide")}
            onOpenData={() => setDataOpen(true)}
            needsBackup={nudge}
            liveLabel={session?.label ?? null}
            next={nextLabel(study)}
            onStart={() => setNewOpen(true)}
            onResume={() => go("session")}
            onCopyReport={() => void copyReport()}
            onFinishStudy={() => setWrapOpen(true)}
            onBackup={backup}
            onDelete={() => void deleteTest()}
            panels={{
              create: <Create study={study} update={update} say={say} />,
              sessions: (
                <Sessions
                  study={study}
                  liveId={live.sessionId}
                  next={nextLabel(study)}
                  onStart={() => setNewOpen(true)}
                  onResume={(label) => (session?.label === label ? go("session") : startSession(label, false))}
                  onDelete={deleteSession}
                  onPlay={(sid, t) => setPlay({ sid, t })}
                />
              ),
              sort: (
                <Sort
                  study={study}
                  update={update}
                  say={say}
                  initialTaskId={sortTaskId}
                  onPlay={(sid, t) => setPlay({ sid, t })}
                  onGoResults={() => go("review")}
                />
              ),
              review: (
                <Review
                  study={study}
                  onPlay={(sid, t) => setPlay({ sid, t })}
                  onEditInSort={(tid) => { setSortTaskId(tid ?? null); go("sort"); }}
                />
              ),
            }}
          />
        )}
        {page === "session" && session && (
          <Session study={study} session={session} live={live} setLive={setLive} update={update} elapsed={elapsed}
            recording={rec === "on" || rec === "starting" ? "on" : rec === "paused" ? "paused" : "off"} onStopRec={stopRecording} onEnd={endSession} />
        )}
        {page === "done" && doneSession && (
          <Done study={study} session={doneSession} next={nextLabel(study)} unsorted={unsortedCount} onSus={saveSus} onNext={() => setNewOpen(true)} onReview={() => go(unsortedCount > 0 ? "sort" : "review")} />
        )}
        {page === "guide" && <Guide />}
      </main>

      {dataOpen && <DataDialog study={study} onClose={() => setDataOpen(false)} onBackup={backup} onRestore={() => pickFile("restore")} onMerge={() => pickFile("merge")}
        onReport={downloadReport} onCsv={downloadCsv} onNew={() => void newTest()} />}
      {wrapOpen && (
        <WrapUpDialog
          study={study}
          unsorted={unsortedCount}
          onClose={() => setWrapOpen(false)}
          onGoSort={() => { setWrapOpen(false); go("sort"); }}
          onCopy={copyReport}
          onCsv={downloadCsv}
          onReport={downloadReport}
          onBackup={backup}
          onDone={markStudyDone}
        />
      )}
      {newOpen && <NewSession study={study} update={update} next={nextLabel(study)} onStart={startSession} onClose={() => setNewOpen(false)} />}
      {tplOpen && <TemplateDialog onPick={(id) => void applyTemplate(id)} onClose={() => setTplOpen(false)} />}
      {play && (() => { const ss = study.sessions.find((x) => x.id === play.sid); return ss ? <Player session={ss} t={play.t} onClose={() => setPlay(null)} /> : null; })()}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.action && <button type="button" className="toast__act" onClick={() => { toast.action!.run(); setToast(null); }}>{toast.action.label}</button>}
        </div>
      )}
    </>
  );
}

/* Backup, restore, merge, export, and starting over: everything about the data in one quiet place. */
function DataDialog({ study, onClose, onBackup, onRestore, onMerge, onReport, onCsv, onNew }: {
  study: Study; onClose: () => void; onBackup: () => void; onRestore: () => void; onMerge: () => void; onReport: () => void; onCsv: () => void; onNew: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  useEffect(() => { dlg.current?.showModal(); }, []);
  const has = hasContent(study);
  const last = study.backedUpAt ? new Date(study.backedUpAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;
  return (
    <dialog ref={dlg} className="dialog" onClose={onClose} aria-labelledby="data-h">
      <h2 id="data-h">Backup &amp; export</h2>
      <p className="muted">Your test lives only in this browser. A backup file keeps it safe and lets you move it to another computer.</p>
      <div className="dlist">
        {has && <button type="button" className="drow" onClick={onBackup}><b>Download a backup</b><span>{last ? `Last backup ${last}` : "No backup yet"}</span></button>}
        <button type="button" className="drow" onClick={onRestore}><b>Restore from a backup</b><span>Opens a .json backup in place of this test.</span></button>
        {has && <button type="button" className="drow" onClick={onMerge}><b>Merge a teammate's notes</b><span>Adds notes from their backup. Sort them in Review.</span></button>}
        {has && <button type="button" className="drow" onClick={onReport}><b>Download the report</b><span>A page you can read, print or save as PDF.</span></button>}
        {has && <button type="button" className="drow" onClick={onCsv}><b>Download findings as a spreadsheet</b><span>CSV with each finding and who it happened to.</span></button>}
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
function WrapUpDialog({ study, unsorted, onClose, onGoSort, onCopy, onCsv, onReport, onBackup, onDone }: {
  study: Study; unsorted: number; onClose: () => void; onGoSort: () => void;
  onCopy: () => Promise<boolean>; onCsv: () => void; onReport: () => void; onBackup: () => void; onDone: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [csvDone, setCsvDone] = useState(false);
  const [htmlDone, setHtmlDone] = useState(false);
  const [backedUp, setBackedUp] = useState(() => !needsBackup(study));
  useEffect(() => { dlg.current?.showModal(); }, []);

  const doneCount = study.sessions.filter((x) => x.done).length;
  const stats = taskStats(study);
  const title = study.title && study.title !== "Untitled study" ? study.title : "Your test";

  return (
    <dialog ref={dlg} className="dialog dialog--wrap" onClose={onClose} aria-labelledby="wrap-h">
      <h2 id="wrap-h">Wrap up "{title}"</h2>
      <p className="muted">
        {plural(doneCount, "session")} · {stats.rate === null ? "No pass rate" : `${stats.rate}% passed`} · {plural(study.groups.length, "finding")}.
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
        <button type="button" className={"wrap-row" + (csvDone ? " is-done" : "")} onClick={() => { onCsv(); setCsvDone(true); }}>
          <span className="wrap-row__txt"><b>Download Rainbow Sheet (CSV)</b><span>Findings by participant, ready for spreadsheets.</span></span>
          <span className="wrap-row__tag">{csvDone ? "Downloaded ✓" : "Download"}</span>
        </button>
        <button type="button" className={"wrap-row" + (htmlDone ? " is-done" : "")} onClick={() => { onReport(); setHtmlDone(true); }}>
          <span className="wrap-row__txt"><b>Download printable report (HTML)</b><span>Open in your browser to share or print to PDF.</span></span>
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

/* The app's mark: a speech bubble (thinking aloud) with a check, on Apple-style blue. */
export function AppIcon() {
  const gid = useId();
  return (
    <svg className="appicon" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a9bff" /><stop offset="1" stopColor="#0060df" /></linearGradient></defs>
      <rect width="32" height="32" rx="7.5" fill={`url(#${gid})`} />
      <path d="M9 9.5h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-6.5L12 25v-3.5H9a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3Z" fill="#fff" />
      <path d="m12.2 15.6 2.6 2.6 5-5" fill="none" stroke="#0a6ae6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" />
      <path d="M7 8.5H5.5A1.5 1.5 0 0 0 4 10v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16v-6a1.5 1.5 0 0 0-1.5-1.5H13" />
    </svg>
  );
}
