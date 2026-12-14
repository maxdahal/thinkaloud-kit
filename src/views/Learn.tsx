import { useEffect, useRef, useState } from "react";
import {
  LEARN_CATS, LEARN_TOPICS, OFFICIAL_CREDITS, learnCatById, learnTopicById,
  type LearnCatId, type LearnTopic,
} from "../learn";
import type { Method } from "../works";
import { pathFor, readRoute } from "../route";
import { Glyph } from "./Thumbs";
import { LearnVisual } from "./LearnVisuals";

/* Learn UX: free UX design guides grounded in official standards and research,
   using the exact same sidebar + card grid + detail page layout as Browse. */

const subFromPath = () => {
  const r = readRoute();
  return r.view === "learn" && r.learnId && learnTopicById(r.learnId) ? r.learnId : null;
};

export function Learn({ onStart, onOpenBrowse }: {
  onStart: (m: Method) => void;
  onOpenBrowse: (browseId: string) => void;
}) {
  const [sub, setSub] = useState<string | null>(subFromPath);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | LearnCatId>("all");
  const [sideQ, setSideQ] = useState("");
  const [sideCat, setSideCat] = useState<"all" | LearnCatId>("all");
  const side = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setSub(subFromPath());
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);

  const open = (id: string | null) => {
    const to = pathFor("learn", { learnId: id ?? undefined });
    if (location.pathname !== to) history.pushState(null, "", to);
    setSub(id);
    window.scrollTo(0, 0);
  };

  const topic = sub ? learnTopicById(sub) : undefined;
  useEffect(() => {
    document.title = topic ? `${topic.title} · Learn UX · uxlabs` : "Learn UX · uxlabs";
  }, [topic]);

  useEffect(() => {
    const list = side.current, on = list?.querySelector<HTMLElement>(".is-on");
    if (!list) return;
    if (!on) { list.scrollTop = 0; return; }
    const top = on.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - 40) list.scrollTop = top - list.clientHeight / 3;
  }, [sub]);

  const sideTerms = sideQ.trim().toLowerCase();
  const sideList = LEARN_TOPICS.filter((t) =>
    (sideCat === "all" || t.cat === sideCat) &&
    (!sideTerms || (t.title + " " + t.line + " " + t.creditSummary).toLowerCase().includes(sideTerms)));

  return (
    <div className={"bx ln" + (topic ? " bx--item" : "")}>
      <aside className="bx-side" aria-label="Learn UX">
        <button type="button" className={"bx-side__all" + (!topic ? " is-on" : "")} aria-current={!topic ? "page" : undefined} onClick={() => open(null)}>
          <Glyph name="book" size={16} />{topic ? "Browse all guides" : "Viewing all guides"}
        </button>
        <div className="bx-side__cats ln-side__cats" role="radiogroup" aria-label="Filter topics in the sidebar">
          <button type="button" role="radio" aria-checked={sideCat === "all"} className={sideCat === "all" ? "is-on" : ""} onClick={() => setSideCat("all")} title="All topics" aria-label="All topics">
            <Glyph name="grid" size={17} />
          </button>
          {LEARN_CATS.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={sideCat === c.id} className={sideCat === c.id ? "is-on" : ""} onClick={() => setSideCat(c.id)} title={c.name} aria-label={c.name}>
              <Glyph name={c.icon} size={17} />
            </button>
          ))}
        </div>
        <label className="bx-side__filter">
          <Glyph name="filter" size={14} />
          <span className="uk-vh">Filter guides</span>
          <input type="search" placeholder={`Filter ${LEARN_TOPICS.length} guides…`} value={sideQ} onChange={(e) => setSideQ(e.target.value)} />
        </label>
        <div className="bx-side__list" ref={side}>
          {LEARN_CATS.map((c) => {
            const list = sideList.filter((t) => t.cat === c.id);
            if (!list.length) return null;
            return (
              <div key={c.id} className="bx-side__grp">
                <p className="bx-side__h">{c.name}</p>
                <ul>
                  {list.map((t) => (
                    <li key={t.id}>
                      <button type="button" className={topic?.id === t.id ? "is-on" : ""} aria-current={topic?.id === t.id ? "page" : undefined} onClick={() => open(t.id)}>
                        {t.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {!sideList.length && <p className="bx-side__none">No matches</p>}
        </div>
      </aside>

      <div className="bx-main">
        <div className="dx-mnav">
          <label className="dx-mnav__label" htmlFor="ln-mnav-select">Learn UX guide</label>
          <div className="dx-mnav__row">
            <select
              id="ln-mnav-select"
              className="dx-mnav__select"
              value={topic?.id ?? ""}
              onChange={(e) => open(e.target.value || null)}
            >
              <option value="">All guides ({LEARN_TOPICS.length})</option>
              {LEARN_CATS.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {LEARN_TOPICS.filter((t) => t.cat === c.id).map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {topic
          ? <TopicDetail key={topic.id} topic={topic} open={open} onStart={onStart} onOpenBrowse={onOpenBrowse} />
          : <LearnOverview q={q} setQ={setQ} cat={cat} setCat={setCat} open={open} />}
      </div>
    </div>
  );
}

function TopicCard({ topic, onOpen }: { topic: LearnTopic; onOpen: () => void }) {
  const c = learnCatById(topic.cat);
  const hasVisuals = topic.sections.some((s) => !!s.visual);
  const label = `${topic.title}, ${c.name}. ${topic.line}`;
  return (
    <button type="button" className="bx-card" data-m={c.m} onClick={onOpen} aria-label={label}>
      <span className="bx-card__top">
        <span className="bx-card__ic"><Glyph name={topic.icon} size={17} /></span>
        <span className="bx-card__go" aria-hidden="true">→</span>
      </span>
      <b className="bx-card__name">{topic.title}</b>
      <span className="bx-card__line">{topic.line}</span>
      <span className="bx-card__foot">{topic.readMin} min{hasVisuals ? " · Wireframes" : ""} · {topic.creditSummary}</span>
    </button>
  );
}

function LearnOverview({ q, setQ, cat, setCat, open }: {
  q: string; setQ: (s: string) => void;
  cat: "all" | LearnCatId; setCat: (c: "all" | LearnCatId) => void;
  open: (id: string) => void;
}) {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = LEARN_TOPICS.filter((t) => {
    if (cat !== "all" && t.cat !== cat) return false;
    if (!terms.length) return true;
    const hay = (t.title + " " + t.line + " " + t.summary + " " + t.creditSummary + " " + learnCatById(t.cat).name).toLowerCase();
    return terms.every((w) => hay.includes(w));
  });
  const filtered = !!terms.length || cat !== "all";

  return (
    <>
      <header className="bx-head">
        <h1>Learn UX</h1>
        <p>{LEARN_TOPICS.length} free guides covering core UX principles, usability testing, accessibility, and deceptive patterns. Written in plain English from official standards and primary research, with full credit to every source.</p>
      </header>

      <div className="bx-bar">
        <label className="bx-search">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="uk-vh">Search Learn UX guides</span>
          <input type="search" placeholder="Search guides (e.g. dark patterns, WCAG, heuristics)…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="bx-select">
          <span className="uk-vh">Topic category</span>
          <select value={cat} onChange={(e) => setCat(e.target.value as "all" | LearnCatId)}>
            <option value="all">All topics</option>
            {LEARN_CATS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>

      {filtered && <p className="bx-count" role="status">{shown.length} of {LEARN_TOPICS.length} shown</p>}

      {shown.length === 0 ? (
        <div className="uk-card bx-empty">
          <h2>Nothing matches{q.trim() ? ` “${q.trim()}”` : ""}</h2>
          <p>Try a broader keyword, or clear the filters.</p>
          <button type="button" className="btn btn--tonal" onClick={() => { setQ(""); setCat("all"); }}>Clear filters</button>
        </div>
      ) : filtered ? (
        <ul className="bx-grid bx-grid--list">
          {shown.map((t) => <li key={t.id}><TopicCard topic={t} onOpen={() => open(t.id)} /></li>)}
        </ul>
      ) : (
        LEARN_CATS.map((c) => (
          <section key={c.id} className="bx-sec" aria-labelledby={"ln-sec-" + c.id}>
            <div className="bx-sec__head">
              <h2 id={"ln-sec-" + c.id}>{c.name}</h2>
              <p>{c.line}</p>
            </div>
            <ul className="bx-grid bx-grid--list">
              {shown.filter((t) => t.cat === c.id).map((t) => <li key={t.id}><TopicCard topic={t} onOpen={() => open(t.id)} /></li>)}
            </ul>
          </section>
        ))
      )}

      <section className="uk-card ln-credits" aria-labelledby="ln-credits-h">
        <div className="ln-credits__head">
          <h2 id="ln-credits-h">Official sources &amp; credits</h2>
          <p>These guides are original summaries written from published standards, regulatory reports, and primary UX research. Follow the official links below to read the original work directly.</p>
        </div>
        <ul className="ln-srclist">
          {OFFICIAL_CREDITS.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                <span className="ln-srclist__org">{s.org}{s.year ? ` (${s.year})` : ""}</span>
                <span className="ln-srclist__title">{s.title} ↗<span className="uk-vh"> (opens in a new tab)</span></span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function TopicDetail({ topic, open, onStart, onOpenBrowse }: {
  topic: LearnTopic;
  open: (id: string | null) => void;
  onStart: (m: Method) => void;
  onOpenBrowse: (browseId: string) => void;
}) {
  const idx = LEARN_TOPICS.findIndex((t) => t.id === topic.id);
  const prev = LEARN_TOPICS[idx - 1];
  const next = LEARN_TOPICS[idx + 1];
  const c = learnCatById(topic.cat);
  const h1 = useRef<HTMLHeadingElement>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, []);

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(location.href); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 1600); } catch { /* clipboard blocked */ }
  };

  const related = LEARN_TOPICS.filter((t) => t.cat === topic.cat && t.id !== topic.id).slice(0, 3);

  return (
    <article className="bx-detail ln-detail">
      <header className="bx-dhead">
        <p className="bx-dhead__crumb">Learn UX · {c.name}</p>
        <h1 ref={h1} tabIndex={-1}>{topic.title}</h1>
        <p>{topic.summary}</p>
        <p className="bx-dhead__meta">
          {topic.readMin} min read · Sources: {topic.creditSummary}
        </p>
        <div className="ln-dacts">
          <button type="button" className="bx-act" onClick={() => open(null)}>← All guides</button>
          <button type="button" className="bx-act" onClick={copyLink}>{linkCopied ? "Link copied" : "Copy link"}</button>
        </div>
      </header>

      <div className="ln-body">
        {topic.sections.map((sec) => (
          <section key={sec.heading} className="ln-sec">
            <h2>{sec.heading}</h2>
            {sec.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
            {sec.points && (
              <dl className="ln-points">
                {sec.points.map((pt) => (
                  <div key={pt.term} className="ln-point">
                    <dt>{pt.term}</dt>
                    <dd>{pt.detail}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sec.bullets && (
              <ul className="ln-bullets">
                {sec.bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
            {sec.visual && <LearnVisual id={sec.visual} />}
          </section>
        ))}

        {topic.practice && (
          <section className="ln-practice" aria-label="Try it in uxlabs">
            <div className="ln-practice__txt">
              <p className="ln-practice__k">Apply it in uxlabs</p>
              <b>{topic.practice.label}</b>
              <p>{topic.practice.note}</p>
            </div>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (topic.practice?.browseId) onOpenBrowse(topic.practice.browseId);
                else if (topic.practice?.method) onStart(topic.practice.method);
              }}
            >
              Open {topic.practice.label} →
            </button>
          </section>
        )}

        <section className="uk-card ln-sources" aria-labelledby="ln-src-h">
          <h2 id="ln-src-h">Official sources &amp; further reading</h2>
          <p className="ln-sources__note">This guide is an original plain-language summary referencing the primary standards and publications below.</p>
          <ul className="ln-srclist">
            {topic.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  <span className="ln-srclist__org">{s.org}{s.year ? ` (${s.year})` : ""}</span>
                  <span className="ln-srclist__title">{s.title} ↗<span className="uk-vh"> (opens in a new tab)</span></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {related.length > 0 && (
        <section className="bx-related" aria-labelledby="ln-rel-h">
          <div className="bx-related__head">
            <div><h2 id="ln-rel-h">More in {c.name}</h2><p>{c.line}</p></div>
            <button type="button" className="uk-link" onClick={() => open(null)}>All {LEARN_TOPICS.length} guides →</button>
          </div>
          <ul className="bx-grid bx-grid--list">
            {related.map((t) => <li key={t.id}><TopicCard topic={t} onOpen={() => open(t.id)} /></li>)}
          </ul>
        </section>
      )}

      <nav className="bx-pager" aria-label="Next and previous guides">
        {prev ? <button type="button" onClick={() => open(prev.id)}><span>← Previous</span><b>{prev.title}</b></button> : <span />}
        {next ? <button type="button" className="bx-pager__next" onClick={() => open(next.id)}><span>Next →</span><b>{next.title}</b></button> : <span />}
      </nav>
    </article>
  );
}
