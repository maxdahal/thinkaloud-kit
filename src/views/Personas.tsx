import { useEffect, useRef, useState } from "react";
import type { Study, StudyMeta } from "../types";
import { loadStudy, uid } from "../store";
import { download, slug } from "../exporters";
import { applyPersonaQuoteEdit, blankPersona, personaHtml, personaMarkdown, samplePersona, type Persona, type QuoteRef } from "../personas";
import { isQuote, mmss, type Say } from "../shared";
import { MoreMenu, TrashButton } from "../ui";

const COLORS: Persona["color"][] = ["blue", "green", "amber", "violet"];

/* Local-first Personas workspace: structured research personas backed by real quotes
   from your Saved tests, with 1-click Markdown and printable HTML/PDF card export. */
export function Personas({
  personas, studies, onChange, onOpenStudy, say,
}: {
  personas: Persona[];
  studies: StudyMeta[];
  onChange: (next: Persona[]) => void;
  onOpenStudy: (studyId: string, sessionId?: string) => void;
  say: Say;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(() => personas[0]?.id ?? null);
  const [toolDraft, setToolDraft] = useState("");
  const [quotePicker, setQuotePicker] = useState(false);
  const [studyQuotes, setStudyQuotes] = useState<{ text: string; source: string; ref: QuoteRef }[]>([]);
  const listKeysRef = useRef<Record<string, string[]>>({});

  const getListKeys = (personaId: string, key: "goals" | "pains", len: number): string[] => {
    const slot = `${personaId}:${key}`;
    const existing = listKeysRef.current[slot] ?? [];
    if (existing.length === len) return existing;
    const next = existing.slice(0, len);
    while (next.length < len) next.push(uid());
    listKeysRef.current[slot] = next;
    return next;
  };

  useEffect(() => {
    if (!selectedId && personas.length > 0) setSelectedId(personas[0].id);
    if (selectedId && !personas.some((p) => p.id === selectedId)) setSelectedId(personas[0]?.id ?? null);
  }, [personas, selectedId]);

  useEffect(() => {
    if (!quotePicker) return;
    let cancelled = false;
    Promise.all(studies.map((m) => loadStudy(m.id))).then((loaded) => {
      if (cancelled) return;
      const found: { text: string; source: string; ref: QuoteRef }[] = [];
      for (const st of loaded.filter((x): x is Study => x !== null)) {
        for (const o of st.observations) {
          if (!isQuote(o)) continue;
          const pLabel = st.sessions.find((s) => s.id === o.participantId)?.label ?? o.participantId;
          const cleanQuote = o.note.replace(/^["“]+|["”]+$/g, "");
          found.push({
            text: cleanQuote,
            source: `${pLabel} · ${mmss(o.t)} · ${st.title}`,
            ref: {
              studyId: st.id,
              studyTitle: st.title,
              sessionId: o.participantId,
              participantLabel: pLabel,
              observationId: o.id,
              t: o.t,
              originalQuote: cleanQuote,
            },
          });
        }
      }
      setStudyQuotes(found);
    });
    return () => { cancelled = true; };
  }, [quotePicker, studies]);

  const active = personas.find((p) => p.id === selectedId) ?? null;

  const createNew = () => {
    const fresh = blankPersona();
    onChange([fresh, ...personas]);
    setSelectedId(fresh.id);
    setQuotePicker(false);
  };

  const addSample = () => {
    const sample = samplePersona();
    onChange([sample, ...personas]);
    setSelectedId(sample.id);
    say(`Added sample persona "${sample.name}".`);
  };

  const patchActive = (patch: Partial<Persona>) => {
    if (!active) return;
    onChange(personas.map((p) => (p.id === active.id ? { ...p, ...patch, updatedAt: Date.now() } : p)));
  };

  const removeActive = () => {
    if (!active) return;
    const before = personas;
    const label = active.name.trim() || "persona";
    const next = personas.filter((p) => p.id !== active.id);
    onChange(next);
    setSelectedId(next[0]?.id ?? null);
    say(`Deleted "${label}".`, { label: "Undo", run: () => { onChange(before); setSelectedId(active.id); } });
  };

  const updateList = (key: "goals" | "pains", idx: number, val: string) => {
    if (!active) return;
    const arr = [...active[key]];
    arr[idx] = val;
    patchActive({ [key]: arr });
  };

  const addListItem = (key: "goals" | "pains") => {
    if (!active) return;
    const slot = `${active.id}:${key}`;
    const keys = [...getListKeys(active.id, key, active[key].length), uid()];
    listKeysRef.current[slot] = keys;
    patchActive({ [key]: [...active[key], ""] });
  };

  const removeListItem = (key: "goals" | "pains", idx: number) => {
    if (!active) return;
    const slot = `${active.id}:${key}`;
    const keys = getListKeys(active.id, key, active[key].length).filter((_, i) => i !== idx);
    listKeysRef.current[slot] = keys.length ? keys : [uid()];
    const next = active[key].filter((_, i) => i !== idx);
    patchActive({ [key]: next.length ? next : [""] });
  };

  const addTool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const tag = toolDraft.trim();
    if (!tag || active.tools.includes(tag)) { setToolDraft(""); return; }
    patchActive({ tools: [...active.tools, tag] });
    setToolDraft("");
  };

  const copyMd = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(personaMarkdown(active));
      say("Persona copied as Markdown.");
    } catch {
      say("Couldn't copy here. Download the HTML card instead.");
    }
  };

  const downloadCard = () => {
    if (!active) return;
    const ok = download(`${slug(active.name || "persona")}-persona.html`, personaHtml(active), "text/html");
    say(ok ? "Persona card downloaded. Open it to print or save as PDF." : "Couldn't download the persona card in this browser.");
  };

  const initialsOf = (name: string) =>
    (name.trim() || "P").split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

  if (!personas.length) {
    return (
      <div className="emptycard per-empty">
        <span className="per-av per-av--violet per-av--lg" aria-hidden="true">MC</span>
        <b>Build research-backed personas</b>
        <span>Group user goals, pain points, and verbatim quotes from your saved studies.</span>
        <div className="actions actions--tight per-empty__acts">
          <button type="button" className="btn btn--primary" onClick={createNew}>+ New persona</button>
          <button type="button" className="btn" onClick={addSample}>Load sample persona</button>
        </div>
      </div>
    );
  }

  return (
    <div className="workbench per-wb">
      <aside className="wb-list" aria-label="Personas list">
        <div className="per-list__head">
          <p className="wb-list__h">Personas ({personas.length})</p>
          <button type="button" className="link" onClick={createNew}>+ New</button>
        </div>
        <nav className="wb-list__items" aria-label="Saved personas">
          {personas.map((p) => {
            const isSel = p.id === active?.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-current={isSel ? "true" : undefined}
                className={"per-item" + (isSel ? " is-active" : "")}
                onClick={() => { setSelectedId(p.id); setQuotePicker(false); }}
              >
                <span className={`per-av per-av--${p.color}`} aria-hidden="true">{initialsOf(p.name)}</span>
                <span className="per-item__txt">
                  <b>{p.name.trim() || "Untitled persona"}</b>
                  <span>{p.role.trim() || "No role yet"}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {active && (
        <section className="wb-pane per-pane" aria-label="Persona editor">
          <div className="per-pane__top">
            <div className="per-id">
              <span className={`per-av per-av--${active.color} per-av--md`} aria-hidden="true">{initialsOf(active.name)}</span>
              <div className="per-colors" role="group" aria-label="Accent color">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`per-swatch per-swatch--${c}` + (active.color === c ? " is-on" : "")}
                    aria-label={`${c} accent color`}
                    aria-pressed={active.color === c}
                    onClick={() => patchActive({ color: c })}
                  ><span aria-hidden="true" /></button>
                ))}
              </div>
            </div>
            <div className="per-pane__acts">
              <MoreMenu label={`More options for ${active.name || "this persona"}`} actions={[
                { label: "Copy Markdown", icon: "copy", run: () => void copyMd() },
                { label: "Download card", icon: "download", run: downloadCard },
                { label: "Delete persona", icon: "trash", danger: true, run: removeActive },
              ]} />
            </div>
          </div>

          <div className="per-grid2">
            <div className="field">
              <label htmlFor="per-name">Name</label>
              <input id="per-name" className="input input--title" value={active.name} placeholder="e.g. Maya Chen" onChange={(e) => patchActive({ name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="per-role">Role or archetype</label>
              <input id="per-role" className="input" value={active.role} placeholder="e.g. Daily Campus Commuter" onChange={(e) => patchActive({ role: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="per-bio">Short bio &amp; context</label>
            <textarea id="per-bio" className="input" rows={2} value={active.bio} placeholder="Who they are and when they use the product" onChange={(e) => patchActive({ bio: e.target.value })} />
          </div>

          <div className="field per-quote-box">
            <div className="per-label-row">
              <label htmlFor="per-quote">Defining quote</label>
              {studies.length > 0 && (
                <button type="button" className="link" onClick={() => setQuotePicker((v) => !v)}>
                  {quotePicker ? "Close quotes" : "Pull from saved studies"}
                </button>
              )}
            </div>
            <input
              id="per-quote"
              className="input per-quote-input"
              value={active.quote}
              placeholder="A verbatim quote that captures their mindset"
              onChange={(e) => patchActive(applyPersonaQuoteEdit(active, e.target.value))}
            />
            {(() => {
              const ref = active.quoteRef;
              const liveStudy = ref ? studies.find((m) => m.id === ref.studyId) : null;
              const displaySource = ref
                ? `${ref.participantLabel}${typeof ref.t === "number" ? ` · ${mmss(ref.t)}` : ""} · ${liveStudy?.title || ref.studyTitle || "Saved study"}`
                : active.quoteSource;
              if (!displaySource) return null;
              return (
                <div className="per-qsrc">
                  <span>Source: {displaySource}</span>
                  {liveStudy && (
                    <button type="button" className="link" onClick={() => onOpenStudy(liveStudy.id, ref?.sessionId)}>
                      Open study →
                    </button>
                  )}
                </div>
              );
            })()}

            {quotePicker && (
              <div className="per-qpick">
                {studyQuotes.length > 0 ? (
                  studyQuotes.map((sq, i) => (
                    <button
                      key={sq.ref.observationId ?? i}
                      type="button"
                      className="per-qpick__row"
                      onClick={() => {
                        patchActive({ quote: sq.text, quoteSource: sq.source, quoteRef: sq.ref });
                        setQuotePicker(false);
                      }}
                    >
                      <span className="q">“{sq.text}”</span>
                      <span className="muted small">{sq.source}</span>
                    </button>
                  ))
                ) : (
                  <p className="muted small">No quotes saved in your tests yet. Start a note with " during a session or import a transcript.</p>
                )}
              </div>
            )}
          </div>

          <div className="per-grid2 per-lists">
            <div className="per-listcol">
              <div className="per-label-row">
                <h2 className="per-h">Goals</h2>
                <button type="button" className="link" onClick={() => addListItem("goals")}>+ Add</button>
              </div>
              {(() => {
                const goalKeys = getListKeys(active.id, "goals", active.goals.length);
                return active.goals.map((g, idx) => (
                  <div key={goalKeys[idx]} className="per-bullet">
                    <input
                      className="input input--sm"
                      value={g}
                      aria-label={`Goal ${idx + 1}`}
                      placeholder="What they want to accomplish"
                      onChange={(e) => updateList("goals", idx, e.target.value)}
                    />
                    <TrashButton label={`Delete goal ${idx + 1}`} onClick={() => removeListItem("goals", idx)} />
                  </div>
                ));
              })()}
            </div>

            <div className="per-listcol">
              <div className="per-label-row">
                <h2 className="per-h">Pain points</h2>
                <button type="button" className="link" onClick={() => addListItem("pains")}>+ Add</button>
              </div>
              {(() => {
                const painKeys = getListKeys(active.id, "pains", active.pains.length);
                return active.pains.map((g, idx) => (
                  <div key={painKeys[idx]} className="per-bullet">
                    <input
                      className="input input--sm"
                      value={g}
                      aria-label={`Pain point ${idx + 1}`}
                      placeholder="What slows them down or blocks them"
                      onChange={(e) => updateList("pains", idx, e.target.value)}
                    />
                    <TrashButton label={`Delete pain point ${idx + 1}`} onClick={() => removeListItem("pains", idx)} />
                  </div>
                ));
              })()}
            </div>
          </div>

          <div className="field">
            <label htmlFor="per-tool">Environment, devices &amp; tools</label>
            <div className="per-tags">
              {active.tools.map((t) => (
                <span key={t} className="per-tag">
                  {t}
                  <button type="button" onClick={() => patchActive({ tools: active.tools.filter((x) => x !== t) })} aria-label={`Remove ${t}`}>×</button>
                </span>
              ))}
            </div>
            <form className="per-tagform" onSubmit={addTool}>
              <input
                id="per-tool"
                className="input input--sm"
                value={toolDraft}
                onChange={(e) => setToolDraft(e.target.value)}
                placeholder="Type a device or context (e.g. iPhone, Loud cafe) and press Enter"
              />
              <button type="submit" className="btn btn--small">Add tag</button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
