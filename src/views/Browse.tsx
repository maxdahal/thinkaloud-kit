import { useEffect, useMemo, useRef, useState } from "react";
import { CATS, ITEMS, KIND_LABEL, catName, fill, itemById, placeholders, type CatId, type Icon, type Item, type Kind } from "../catalog";
import { METHODS, type Method } from "../works";
import { download } from "../exporters";
import { ToolView } from "./Tools";
import { pathFor, readRoute } from "../route";
import { DOC_PAGES } from "../docs";
import { Glyph, ItemIcon, Thumb, colorOf } from "./Thumbs";

/* Browse, laid out like a component library:
   left  — a sidebar panel: Browse all, category icons, a filter box and every item;
   main  — the overview grid of thumbnail cards, or one item with Preview / Source tabs,
           a big preview, Customize, related items and a details table;
   right — a rail with what the item is and what to do with it (wide screens only).
   The address is #browse or #browse/<id>, so Back works and items can be linked. */

const subFromHash = () => {
  const r = readRoute();
  return r.view === "browse" && r.browseId && itemById(r.browseId) ? r.browseId : null;
};

const METHOD_ABOUT: Record<Method, { what: string; when: string; get: string[] }> = {
  think: { what: "Plan the tasks you'll read aloud, run sessions one person at a time, mark each task as passed, struggled or failed while it happens, then group notes into findings and share a report.", when: "When you need to know whether people can use a design, and why they get stuck.", get: ["Report", "Slides", "Rainbow sheet CSV", "Issues CSV", "Audio, screen or camera recordings"] },
  affinity: { what: "Add notes from sessions, interviews or surveys, then group them into themes. Rate each theme by severity.", when: "When you have a pile of notes and need to see the patterns.", get: ["Markdown"] },
  heuristic: { what: "Walk through a design one rule at a time and log every problem with where it happens and how severe it is.", when: "When you need a quick expert check before, or between, rounds of testing.", get: ["Markdown"] },
  journey: { what: "Lay out the stages of an experience with what people do, think and feel at each one, the pain points and the opportunities.", when: "When the problem spans several steps, screens or channels.", get: ["Markdown"] },
  personas: { what: "Write personas with goals, pain points and a defining quote, pulled straight from your saved studies.", when: "When the team needs a shared picture of who they're designing for.", get: ["HTML", "Markdown"] },
  calc: { what: "Score SUS questionnaires, get success rates with confidence intervals and work out how many participants you need.", when: "When you need numbers to compare designs or report progress.", get: ["Results on screen"] },
  comp: { what: "List products and features, mark who has what, and note what each does better.", when: "Before designing something other products already do.", get: ["Markdown table"] },
};

const HOW: Record<string, [string, string][]> = {
  contrast: [["Formula", "WCAG 2 relative luminance: (lighter + 0.05) ÷ (darker + 0.05)."], ["AA", "4.5:1 for body text, 3:1 for large text (24px, or 19px bold) and icons."], ["AAA", "7:1 for body text, 4.5:1 for large text."]],
  "color-blind": [["Model", "Machado, Oliveira and Fernandes (2009) at full severity, applied in linear RGB."], ["Covers", "Protanopia, deuteranopia, tritanopia and achromatopsia."], ["Tip", "If two swatches look alike in a row, add a label, icon or pattern."]],
  readability: [["Reading ease", "Flesch: 206.835 − 1.015 × words per sentence − 84.6 × syllables per word."], ["Grade", "Flesch-Kincaid grade level."], ["Syllables", "Estimated from vowel groups, so treat scores as a guide."]],
  "question-check": [["Closed", "Starts with do, is, can, would and similar."], ["Leading", "Phrases like “don't you think” or “how easy”."], ["Predicting", "Asks what someone would do in the future."], ["Two in one", "More than one question mark, or a joined second question."], ["Jargon", "Team words such as onboarding, navigation or modal."]],
  nps: [["Score", "% promoters (9 to 10) − % detractors (0 to 6)."], ["Margin of error", "1.96 × √((p + d − (p − d)²) ÷ n), in points."]],
  "ab-test": [["Test", "Two-proportion z-test with a pooled standard error, two-sided."], ["Significant", "p below 0.05."], ["Lift", "(B − A) ÷ A."]],
  "time-on-task": [["Average", "Geometric mean of the times, which suits skewed task times."], ["Interval", "95% t-interval on log times, transformed back."], ["Input", "Seconds, or minutes:seconds."]],
  rice: [["Score", "Reach × Impact × Confidence ÷ Effort."], ["Saved", "In this browser only. Download a CSV to share."]],
  "method-picker": [["How", "Pick the job you need done and get two or three places to start, each with a reason."]],
};

const CAT_ICON: Record<CatId, Icon> = { plan: "calendar", test: "eye", analyze: "rank", map: "users", access: "access", share: "flag" };

export function Browse({ onStart, onGuide, onSample }: { onStart: (m: Method) => void; onGuide: () => void; onSample: () => void }) {
  const [sub, setSub] = useState<string | null>(subFromHash);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | CatId>("all");
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [sideQ, setSideQ] = useState("");
  const [sideCat, setSideCat] = useState<"all" | CatId>("all");
  const side = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setSub(subFromHash());
    addEventListener("popstate", on); addEventListener("hashchange", on);
    return () => { removeEventListener("popstate", on); removeEventListener("hashchange", on); };
  }, []);

  const open = (id: string | null) => {
    if (id === "guide") { onGuide(); return; }
    const to = pathFor("browse", { browseId: id ?? undefined });
    if (location.pathname !== to) history.pushState(null, "", to);
    setSub(id);
    window.scrollTo(0, 0);
  };

  const item = sub ? itemById(sub) : undefined;

  useEffect(() => {
    // keep the open item visible in the sidebar list without moving the page
    const list = side.current, on = list?.querySelector<HTMLElement>(".is-on");
    if (!list) return;
    if (!on) { list.scrollTop = 0; return; }
    const top = on.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - 40) list.scrollTop = top - list.clientHeight / 3;
  }, [sub]);

  const sideTerms = sideQ.trim().toLowerCase();
  const sideList = ITEMS.filter((i) => (sideCat === "all" || i.cat === sideCat) && (!sideTerms || i.name.toLowerCase().includes(sideTerms)));

  return (
    <div className={"bx" + (item ? " bx--item" : "")}>
      <aside className="bx-side" aria-label="Browse">
        <button type="button" className={"bx-side__all" + (!item ? " is-on" : "")} aria-current={!item ? "page" : undefined} onClick={() => open(null)}>
          <Glyph name="grid" size={16} />{item ? "Browse all components" : "Viewing all components"}
        </button>
        <div className="bx-side__cats" role="radiogroup" aria-label="Show in the list">
          <button type="button" role="radio" aria-checked={sideCat === "all"} className={sideCat === "all" ? "is-on" : ""} onClick={() => setSideCat("all")} title="Everything" aria-label="Everything"><Glyph name="grid" size={17} /></button>
          {CATS.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={sideCat === c.id} className={sideCat === c.id ? "is-on" : ""} onClick={() => setSideCat(c.id)} title={c.name} aria-label={c.name}>
              <Glyph name={CAT_ICON[c.id]} size={17} />
            </button>
          ))}
        </div>
        <label className="bx-side__filter">
          <Glyph name="filter" size={14} />
          <span className="uk-vh">Filter the list</span>
          <input type="search" placeholder={`Filter ${ITEMS.length} items…`} value={sideQ} onChange={(e) => setSideQ(e.target.value)} />
        </label>
        <div className="bx-side__list" ref={side}>
          {CATS.map((c) => {
            const list = sideList.filter((i) => i.cat === c.id);
            if (!list.length) return null;
            return (
              <div key={c.id} className="bx-side__grp">
                <p className="bx-side__h">{c.name}</p>
                <ul>
                  {list.map((i) => (
                    <li key={i.id}>
                      <button type="button" className={item?.id === i.id ? "is-on" : ""} aria-current={item?.id === i.id ? "page" : undefined} onClick={() => open(i.id)}>
                        {i.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {!sideList.length && <p className="bx-side__none">No matches.</p>}
        </div>
      </aside>

      <div className="bx-main">
        {item ? (
          <Detail key={item.id} item={item} open={open} onStart={onStart} onGuide={onGuide} onSample={onSample} />
        ) : (
          <Overview q={q} setQ={setQ} cat={cat} setCat={setCat} kind={kind} setKind={setKind} open={open} />
        )}
      </div>

    </div>
  );
}

/* ---------- overview ---------- */

const GETS: Record<Kind, (i: Item) => string> = {
  tool: () => "Works in your browser",
  template: (i) => (i.file === "csv" ? "Spreadsheet, .csv" : "Document, .md"),
  method: () => "Saves to your workspace",
  guide: () => "Read online",
};

function Card({ item, onOpen, href, rich }: { item: Item; onOpen?: () => void; href?: string; rich?: boolean }) {
  const inner = (
    <>
      {rich ? (
        <>
          <span className="bx-card__thumb"><Thumb item={item} /></span>
          <span className="bx-card__meta">
            <b className="bx-card__name">{item.name}</b>
            <span className="bx-card__cat">{KIND_LABEL[item.kind]}</span>
          </span>
        </>
      ) : (
        <>
          <span className="bx-card__top">
            <span className="bx-card__ic"><ItemIcon item={item} size={17} /></span>
            <span className="bx-card__go" aria-hidden="true">→</span>
          </span>
          <b className="bx-card__name">{item.name}</b>
          <span className="bx-card__line">{item.line}</span>
          <span className="bx-card__foot">{KIND_LABEL[item.kind]} · {GETS[item.kind](item)}</span>
        </>
      )}
    </>
  );
  const label = `${item.name}, ${KIND_LABEL[item.kind]}. ${item.line}`;
  return href
    ? <a className="bx-card" href={href} data-m={colorOf(item)} aria-label={label}>{inner}</a>
    : <button type="button" className="bx-card" data-m={colorOf(item)} onClick={onOpen} aria-label={label}>{inner}</button>;
}

function Overview({ q, setQ, cat, setCat, kind, setKind, open }: {
  q: string; setQ: (s: string) => void; cat: "all" | CatId; setCat: (c: "all" | CatId) => void; kind: "all" | Kind; setKind: (k: "all" | Kind) => void; open: (id: string) => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (sessionStorage.getItem("uxlabs.focusSearch")) { sessionStorage.removeItem("uxlabs.focusSearch"); search.current?.focus(); }
  }, []);
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const kindOk = (i: Item) => kind === "all" || i.kind === kind || (kind === "tool" && i.kind === "guide");
  const shown = ITEMS.filter((i) => (cat === "all" || i.cat === cat) && kindOk(i) &&
    terms.every((t) => (i.name + " " + i.line + " " + catName(i.cat) + " " + KIND_LABEL[i.kind]).toLowerCase().includes(t)));
  const filtered = !!terms.length || cat !== "all" || kind !== "all";

  return (
    <>
      <header className="bx-head">
        <h1>Browse</h1>
        <p>{ITEMS.length} free tools, templates and methods for UX research. No account, and nothing leaves your browser.</p>
      </header>
      <div className="bx-bar">
        <label className="bx-search">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="uk-vh">Search</span>
          <input ref={search} type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <kbd aria-hidden="true">/</kbd>
        </label>
        <label className="bx-select">
          <span className="uk-vh">Category</span>
          <select value={cat} onChange={(e) => setCat(e.target.value as "all" | CatId)}>
            <option value="all">All categories</option>
            {CATS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="bx-select">
          <span className="uk-vh">Kind</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as "all" | Kind)}>
            <option value="all">All kinds</option>
            <option value="tool">Tools</option>
            <option value="template">Templates</option>
            <option value="method">Methods</option>
          </select>
        </label>
      </div>
      {filtered && <p className="bx-count" role="status">{shown.length} of {ITEMS.length} shown</p>}
      {shown.length === 0 ? (
        <div className="uk-card bx-empty">
          <h2>Nothing matches{q.trim() ? ` “${q.trim()}”` : ""}</h2>
          <p>Try a shorter word, or clear the filters.</p>
          <button type="button" className="btn btn--tonal" onClick={() => { setQ(""); setCat("all"); setKind("all"); }}>Clear filters</button>
        </div>
      ) : (
        filtered ? (
          <ul className="bx-grid bx-grid--list">
            {shown.map((i) => <li key={i.id}><Card item={i} onOpen={() => open(i.id)} /></li>)}
          </ul>
        ) : (
          CATS.map((c) => (
            <section key={c.id} className="bx-sec" aria-labelledby={"bx-sec-" + c.id}>
              <div className="bx-sec__head">
                <h2 id={"bx-sec-" + c.id}>{c.name}</h2>
                <p>{c.line}</p>
              </div>
              <ul className="bx-grid bx-grid--list">
                {shown.filter((i) => i.cat === c.id).map((i) => <li key={i.id}><Card item={i} onOpen={() => open(i.id)} /></li>)}
              </ul>
            </section>
          ))
        )
      )}
    </>
  );
}

/* ---------- one item ---------- */

function Detail({ item, open, onStart, onGuide, onSample }: { item: Item; open: (id: string | null) => void; onStart: (m: Method) => void; onGuide: () => void; onSample: () => void }) {
  const idx = ITEMS.findIndex((i) => i.id === item.id);
  const prev = ITEMS[idx - 1], next = ITEMS[idx + 1];
  const h1 = useRef<HTMLHeadingElement>(null);
  const doc = DOC_PAGES.find((d) => d.browseId === item.id);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, []);
  const [tab, setTab] = useState<"preview" | "source">("preview");
  const [stamp, setStamp] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);
  const m = item.method ? METHODS.find((x) => x.id === item.method)! : null;
  const related = ITEMS.filter((i) => i.cat === item.cat && i.id !== item.id).slice(0, 4);
  const tpl = useTemplate(item);
  const secondTab = item.kind === "template" ? "Source" : item.kind === "tool" ? "How it works" : "Details";

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(location.href); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 1600); } catch { /* clipboard blocked */ }
  };

  return (
    <article className="bx-detail">
      <header className="bx-dhead">
        <p className="bx-dhead__crumb">{catName(item.cat)}</p>
        <h1 ref={h1} tabIndex={-1}>{item.name}</h1>
        <p>{item.line}</p>
        <p className="bx-dhead__meta">
          {KIND_LABEL[item.kind]}{item.file ? ` · .${item.file} file` : ""} · Free · {item.kind === "method" ? "Saves to your workspace" : "Nothing leaves your browser"}
          {doc && <> · <a className="uk-link" href={pathFor("docs", { docId: doc.id })}>Use it in React</a></>}
        </p>
      </header>

      <div className="bx-tabs">
        <div className="uk-seg bx-tabs__seg" role="tablist" aria-label={`${item.name} view`}>
          <button type="button" role="tab" id="bx-tab-p" aria-selected={tab === "preview"} aria-controls="bx-panel" className={tab === "preview" ? "is-on" : ""} onClick={() => setTab("preview")}>
            <Glyph name="eye" size={15} />Preview
          </button>
          <button type="button" role="tab" id="bx-tab-s" aria-selected={tab === "source"} aria-controls="bx-panel" className={tab === "source" ? "is-on" : ""} onClick={() => setTab("source")}>
            <Glyph name={item.kind === "template" ? "doc" : "book"} size={15} />{secondTab}
          </button>
        </div>
        <span className="uk-sp" />
        <div className="bx-tabs__acts">
          <button type="button" className="bx-act" onClick={copyLink} title="Copy link to this page">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
            {linkCopied ? "Copied" : "Copy link"}
          </button>
          {tpl && <>
            <button type="button" className="bx-act" onClick={tpl.copy}>{tpl.copied ? "Copied" : "Copy text"}</button>
            <button type="button" className="bx-act" onClick={tpl.print}>Print</button>
            <button type="button" className="bx-act bx-act--primary" onClick={tpl.save}>Download .{item.file}</button>
          </>}
          {m && <button type="button" className="bx-act bx-act--primary" onClick={() => onStart(m.id)}>Start</button>}
        </div>
      </div>

      <div id="bx-panel" role="tabpanel" aria-labelledby={tab === "preview" ? "bx-tab-p" : "bx-tab-s"}>
        {tab === "preview" ? (
          <>
            <section className={"bx-stage" + (item.kind === "tool" ? " bx-stage--tool" : "")} aria-label="Preview">
              {(item.kind === "tool" || tpl) && (
                <button type="button" className="bx-stage__reset" onClick={() => { setStamp(stamp + 1); tpl?.reset(); }} title="Reset" aria-label="Reset the preview">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
                </button>
              )}
              {item.kind === "tool" && <ToolView key={stamp} id={item.id} onOpen={(id) => open(id)} names={(id) => itemById(id)?.name ?? id} />}
              {tpl && tpl.preview}
              {m && (
                <div className="bx-mstage">
                  <div className="bx-mstage__art"><Thumb item={item} /></div>
                  <div className="bx-mstage__txt">
                    <p>{METHOD_ABOUT[m.id].what}</p>
                    <div className="bx-acts">
                      <button type="button" className="btn btn--primary" onClick={() => onStart(m.id)}>Start a new {m.name.toLowerCase()}</button>
                      <button type="button" className="btn btn--text" onClick={onSample}>Try the samples first</button>
                    </div>
                  </div>
                </div>
              )}
              {item.kind === "guide" && (
                <div className="bx-mstage">
                  <div className="bx-mstage__art"><Thumb item={item} /></div>
                  <div className="bx-mstage__txt">
                    <p>Practical habits for think-aloud sessions: how to brief people, what to say when they go quiet, and how to take notes without missing what happens.</p>
                    <div className="bx-acts"><button type="button" className="btn btn--primary" onClick={onGuide}>Open the guide</button></div>
                  </div>
                </div>
              )}
            </section>
            {tpl && tpl.customize}
          </>
        ) : (
          <section className="uk-card bx-source" aria-label={secondTab}>
            {tpl && tpl.source}
            {item.kind === "tool" && <Table rows={HOW[item.id] ?? []} head={["Part", "How it works"]} />}
            {m && <Table head={["", ""]} rows={[["What it does", METHOD_ABOUT[m.id].what], ["Use it", METHOD_ABOUT[m.id].when], ["You get", METHOD_ABOUT[m.id].get.join(", ")], ["Saved", "In this browser, in your workspace. Use Back up to save a copy."]]} />}
            {item.kind === "guide" && <p>The guide covers briefing, prompts and note taking for think-aloud sessions.</p>}
          </section>
        )}
      </div>

      {tpl && tpl.outline.length > 0 && (
        <section className="uk-card bx-table" aria-labelledby="bx-out-h">
          <div className="bx-table__head"><h2 id="bx-out-h">What's inside</h2><span>{tpl.outline.length} sections · {tpl.blanks} things to fill in</span></div>
          <Table head={["Section", "Covers"]} rows={tpl.outline} />
        </section>
      )}

      {related.length > 0 && (
        <section className="bx-related" aria-labelledby="bx-rel-h">
          <div className="bx-related__head">
            <div>
              <h2 id="bx-rel-h">More in {catName(item.cat)}</h2>
              <p>{CATS.find((c) => c.id === item.cat)!.line}</p>
            </div>
            <button type="button" className="uk-link" onClick={() => open(null)}>Browse all components →</button>
          </div>
          <ul className="bx-grid bx-grid--list">
            {related.map((i) => <li key={i.id}><Card item={i} onOpen={() => open(i.id)} /></li>)}
          </ul>
        </section>
      )}

      <nav className="bx-pager" aria-label="More in Browse">
        {prev ? <button type="button" onClick={() => open(prev.id)}><span>Previous</span><b>← {prev.name}</b></button> : <span />}
        {next ? <button type="button" className="bx-pager__next" onClick={() => open(next.id)}><span>Next</span><b>{next.name} →</b></button> : <span />}
      </nav>
    </article>
  );
}

function Table({ head, rows }: { head: [string, string]; rows: [string, string][] }) {
  return (
    <div className="bx-tablewrap" tabIndex={0} role="region" aria-label={head[0] || "Details"}>
      <table className="bx-props">
        <thead><tr><th scope="col">{head[0] || <span className="uk-vh">Topic</span>}</th><th scope="col">{head[1] || <span className="uk-vh">Detail</span>}</th></tr></thead>
        <tbody>{rows.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/* ---------- templates ---------- */

const isQuick = (p: string) => p.length <= 26 && p.split(/\s+/).length <= 4 && /^[A-Z]/.test(p) && !/for example/i.test(p);

function useTemplate(item: Item) {
  const body = item.body ?? "";
  const quick = useMemo(() => placeholders(body).filter(isQuick).slice(0, 9), [body]);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (item.kind !== "template") return null;

  const text = custom ?? fill(body, vals);
  const csv = item.file === "csv";
  const outline: [string, string][] = csv
    ? [["Columns", text.split("\n")[0].split(",").join(" · ")], ["Rows", `${text.trim().split("\n").length - 1} to start, add as many as you need`]]
    : body.split("\n").filter((l) => /^##\s/.test(l)).map((l) => {
        const rest = body.slice(body.indexOf(l) + l.length).split(/\n##\s/)[0];
        const first = rest.split("\n").map((x) => x.replace(/^[-*>\d.\s]+|\[ \]\s*/g, "").trim()).find((x) => x && !x.startsWith("|") && !x.startsWith("#")) ?? "";
        return [l.replace(/^##\s+/, ""), first.length > 90 ? first.slice(0, 88) + "…" : first] as [string, string];
      });

  return {
    copied,
    outline,
    blanks: placeholders(body).length,
    reset: () => { setVals({}); setCustom(null); },
    copy: async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ } },
    save: () => download(`${item.id}.${item.file}`, text, csv ? "text/csv" : "text/markdown"),
    print: () => printHtml(item.name, csv ? csvTable(text) : mdToHtml(text, false)),
    preview: csv
      ? <div className="bx-paper bx-csv" tabIndex={0} role="region" aria-label="Spreadsheet preview" dangerouslySetInnerHTML={{ __html: csvTable(text) }} />
      : <div className="bx-paper bx-md" tabIndex={0} role="region" aria-label="Template preview" dangerouslySetInnerHTML={{ __html: mdToHtml(text, true) }} />,
    customize: (
      <section className="uk-card bx-custom" aria-labelledby="bx-cust-h">
        <div className="bx-custom__head">
          <h2 id="bx-cust-h">Customize</h2>
          <span>{custom !== null ? "You edited the text in Source. Reset the preview to use these fields again." : quick.length ? "Fills the matching [brackets] everywhere" : "Nothing to fill in. Add your own rows after downloading."}</span>
        </div>
        {custom === null && quick.length > 0 && (
          <div className="bx-custom__grid">
            {quick.map((p) => (
              <label key={p} className="bx-row">
                <span>{p}</span>
                <input value={vals[p] ?? ""} placeholder="Type here" onChange={(e) => setVals({ ...vals, [p]: e.target.value })} />
              </label>
            ))}
          </div>
        )}
      </section>
    ),
    source: (
      <>
        <p className="bx-hint">The template as plain text. Edit it here, then use Download or Copy text above. Markdown opens in any text editor, Notion, Obsidian and Google Docs.</p>
        <textarea className="input bx-edit" value={text} onChange={(e) => setCustom(e.target.value)} aria-label={`${item.name} text`} spellCheck />
      </>
    ),
  };
}

/* ---------- tiny Markdown and CSV rendering (our own templates only) ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function inline(s: string, marks: boolean) {
  let h = esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  if (marks) h = h.replace(/\[([^\]\n]{2,80})\]/g, '<mark class="bx-ph">[$1]</mark>');
  return h;
}

export function mdToHtml(md: string, marks: boolean): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let i = 0;
  const list = (ordered: boolean) => {
    const tag = ordered ? "ol" : "ul";
    const items: string[] = [];
    const re = ordered ? /^\d+\.\s+(.*)$/ : /^[-*]\s+(.*)$/;
    while (i < lines.length && re.test(lines[i])) {
      let text = lines[i].match(re)![1];
      const box = /^\[( |x)\]\s+/.exec(text);
      if (box) text = text.slice(box[0].length);
      let li = (box ? `<span class="bx-box" aria-hidden="true">${box[1] === "x" ? "☑" : "☐"}</span> ` : "") + inline(text, marks);
      i++;
      const sub: string[] = [];
      while (i < lines.length && /^\s{2,}\S/.test(lines[i])) { sub.push(lines[i].trim()); i++; }
      if (sub.length) {
        const subItems = sub.filter((s) => /^[-*]\s+/.test(s));
        const rest = sub.filter((s) => !/^[-*]\s+/.test(s));
        if (rest.length) li += "<br>" + rest.map((r) => inline(r, marks)).join("<br>");
        if (subItems.length) li += "<ul>" + subItems.map((s) => `<li>${inline(s.replace(/^[-*]\s+/, ""), marks)}</li>`).join("") + "</ul>";
      }
      items.push(`<li${box ? ' class="bx-check"' : ""}>${li}</li>`);
    }
    out.push(`<${tag}>${items.join("")}</${tag}>`);
  };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) { const n = Math.min(4, h[1].length + 1); out.push(`<h${n}>${inline(h[2], marks)}</h${n}>`); i++; continue; }
    if (/^[-*]\s+/.test(l)) { list(false); continue; }
    if (/^\d+\.\s+/.test(l)) { list(true); continue; }
    if (/^>\s?/.test(l)) { const q: string[] = []; while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; } out.push(`<blockquote>${inline(q.join(" "), marks)}</blockquote>`); continue; }
    if (/^\|/.test(l)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) { if (!/^\|\s*-/.test(lines[i])) rows.push(lines[i].replace(/^\||\|$/g, "").split("|").map((c) => c.trim())); i++; }
      const [head, ...body] = rows;
      out.push(`<div class="bx-tablewrap" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${head.map((c) => `<th>${inline(c, marks)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c, marks)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|[-*]\s|\d+\.\s|>|\|)/.test(lines[i])) { para.push(lines[i]); i++; }
    out.push(`<p>${para.map((p) => inline(p, marks)).join("<br>")}</p>`);
  }
  return out.join("\n");
}

function csvTable(csv: string): string {
  const rows = csv.trim().split("\n").map((line) => {
    const cells: string[] = []; let cur = "", qd = false;
    for (const ch of line) {
      if (ch === '"') qd = !qd;
      else if (ch === "," && !qd) { cells.push(cur); cur = ""; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  });
  const [head, ...body] = rows;
  return `<table><thead><tr>${head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function printHtml(title: string, body: string) {
  const f = document.createElement("iframe");
  f.setAttribute("aria-hidden", "true");
  f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0";
  document.body.appendChild(f);
  const d = f.contentDocument!;
  d.open();
  d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font:15px/1.55 "Google Sans Flex",system-ui,sans-serif;color:#111;max-width:720px;margin:32px auto;padding:0 24px}
    h2{font-size:26px;margin:0 0 12px}h3{font-size:19px;margin:28px 0 8px}h4,h5{font-size:16px;margin:20px 0 6px}
    table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;font-size:13px;vertical-align:top}
    td{height:28px}blockquote{margin:12px 0;padding:0 0 0 16px;color:#333;font-style:italic}li{margin:4px 0}.bx-check{list-style:none;margin-left:-20px}
  </style></head><body>${body}</body></html>`);
  d.close();
  setTimeout(() => { f.contentWindow?.focus(); f.contentWindow?.print(); setTimeout(() => f.remove(), 1000); }, 250);
}

/* ---------- for other pages ---------- */

/** Catalog cards with thumbnails, for the homepage. */
export function FeatureCards({ ids, big }: { ids: string[]; big?: string[] }) {
  const list = ids.map(itemById).filter((i): i is Item => !!i);
  return (
    <ul className="bx-grid bx-grid--home">
      {list.map((i) => <li key={i.id} className={big?.includes(i.id) ? "is-big" : ""}><Card item={i} href={pathFor("browse", { browseId: i.id })} rich /></li>)}
    </ul>
  );
}
export const CATALOG_SIZE = ITEMS.length;
export const CATALOG_COUNTS = { tool: ITEMS.filter((i) => i.kind === "tool" || i.kind === "guide").length, template: ITEMS.filter((i) => i.kind === "template").length, method: ITEMS.filter((i) => i.kind === "method").length };
