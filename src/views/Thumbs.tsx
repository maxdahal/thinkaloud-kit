import { CATS, type Icon, type Item } from "../catalog";
import { MethodIcon } from "../ui";
import type { Method } from "../works";

/* Icons and thumbnails for Browse. A thumbnail is a small, real-looking preview of the item:
   the first lines of a template, a spreadsheet header, or a still of the tool or method. */

export const ICONS: Record<Icon, React.ReactNode> = {
  doc: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /><path d="M10 13h6M10 17h6" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  shield: <><path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  filter: <path d="M4 5h16l-6 8v6l-4-2v-4z" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  contrast: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  text: <><path d="M4 6h16M4 10h16M4 14h10M4 18h7" /></>,
  question: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14" /><path d="M12 17.5h.01" /></>,
  gauge: <><path d="M4 16a8 8 0 1 1 16 0" /><path d="m12 16 4-5" /><path d="M4 16h2M18 16h2" /></>,
  split: <><path d="M6 3v6a4 4 0 0 0 4 4h4a4 4 0 0 1 4 4v4" /><path d="M18 3v6a4 4 0 0 1-2 3.5" /><path d="M4 5l2-2 2 2M16 5l2-2 2 2" /></>,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></>,
  rank: <><path d="M4 20V10M10 20V4M16 20v-7" /><path d="M2 20h20" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  access: <><circle cx="12" cy="4.5" r="1.8" /><path d="M5 8l7 2 7-2M12 10v5l-3 6M12 15l3 6" /></>,
  grid: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16" /></>,
  book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M8 7h7" /></>,
  heart: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  chat: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.3-5 6.5-5s5.7 1.5 6.5 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.5 5" /></>,
};

export function Glyph({ name, size = 18 }: { name: Icon; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

export function ItemIcon({ item, size = 18 }: { item: Item; size?: number }) {
  return item.method ? <MethodIcon m={item.method} size={size} /> : <Glyph name={item.icon ?? "doc"} size={size} />;
}
export const colorOf = (item: Item): Method => item.method ?? CATS.find((c) => c.id === item.cat)!.m;

const plain = (l: string) => l.replace(/^#+\s*|^[-*]\s+(\[ \]\s+)?|^\d+\.\s+|^>\s?|\*\*/g, "").trim();

function DocThumb({ item }: { item: Item }) {
  const lines = (item.body ?? "").split("\n").filter((l) => l.trim() && !/^\|?\s*-{3}/.test(l));
  if (item.file === "csv") {
    const head = lines[0].split(",").slice(0, 4).map((c) => c.replace(/\s*\(.*$/, ""));
    const rows = lines.slice(1, 6).map((l) => l.split(",")[0]);
    return (
      <div className="th-sheet" aria-hidden="true">
        <div className="th-sheet__row th-sheet__head">{head.map((h, i) => <span key={i}>{h}</span>)}</div>
        {rows.map((r, i) => <div key={i} className="th-sheet__row"><span>{r}</span><span /><span /><span /></div>)}
      </div>
    );
  }
  const [title, ...rest] = lines;
  return (
    <div className="th-doc" aria-hidden="true">
      <b>{plain(title)}</b>
      {rest.slice(0, 7).map((l, i) => (
        <span key={i} className={/^#{2,}/.test(l) ? "th-doc__h" : ""}>
          {plain(l).split(/(\[[^\]]+\])/).map((part, j) => (part.startsWith("[") ? <mark key={j}>{part}</mark> : part))}
        </span>
      ))}
    </div>
  );
}

function ToolThumb({ id }: { id: string }) {
  switch (id) {
    case "contrast":
      return <div className="th-tool th-contrast" aria-hidden="true"><span className="th-sw" style={{ background: "#1D2430" }} /><span className="th-sw th-sw--line" style={{ background: "#fff" }} /><b>15.6 : 1</b><span className="uk-tag uk-tag--pass">✓ AAA</span></div>;
    case "color-blind":
      return <div className="th-tool th-cb" aria-hidden="true">{[["#2459E0", "#34C759", "#FF9500", "#FF3B30"], ["#4a5fd6", "#a59d55", "#a7944f", "#8a7c3f"], ["#7a7d86", "#a9aaad", "#b0b0b0", "#7c7c7c"]].map((row, i) => <span key={i} className="th-cb__row">{row.map((c, j) => <i key={j} style={{ background: c }} />)}</span>)}</div>;
    case "readability":
      return <div className="th-tool th-big" aria-hidden="true"><b>68</b><span>Reading ease · Plain English</span><span className="th-bar"><i style={{ width: "68%" }} /></span></div>;
    case "question-check":
      return <div className="th-tool th-qs" aria-hidden="true"><span className="th-q">“Do you like the new checkout?”</span><span className="uk-tag uk-tag--struggle">≈ Closed</span><span className="th-q">“Tell me about the last time…”</span><span className="uk-tag uk-tag--pass">✓ Open</span></div>;
    case "nps":
      return <div className="th-tool th-big" aria-hidden="true"><b>+20</b><span>NPS · ±16 points</span><span className="th-stack"><i className="th-p" style={{ width: "45%" }} /><i className="th-n" style={{ width: "30%" }} /><i className="th-d" style={{ width: "25%" }} /></span></div>;
    case "ab-test":
      return <div className="th-tool th-ab" aria-hidden="true"><span><em>A</em><i style={{ width: "40%" }} /><b>10.0%</b></span><span><em>B</em><i style={{ width: "50%" }} /><b>12.5%</b></span><span className="uk-tag uk-tag--line">p = 0.077</span></div>;
    case "time-on-task":
      return <div className="th-tool th-big" aria-hidden="true"><b>0:55</b><span>Average · 95% CI 0:39 to 1:18</span><span className="th-dots">{[38, 42, 47, 52, 55, 61, 120].map((t) => <i key={t} style={{ left: `${(t / 130) * 100}%` }} />)}</span></div>;
    case "rice":
      return <div className="th-tool th-rice" aria-hidden="true">{[["Step-free switch", 100], ["Lift status", 53], ["Alert sound", 42]].map(([n, w]) => <span key={n}><em>{n}</em><i style={{ width: `${w}%` }} /></span>)}</div>;
    case "method-picker":
      return <div className="th-tool th-pick" aria-hidden="true"><span>Understand people</span><span className="is-on">See if people can use it</span><span>Make sense of notes</span></div>;
    default:
      return null;
  }
}

function MethodThumb({ m }: { m: Method }) {
  switch (m) {
    case "think":
      return <div className="th-tool th-big" aria-hidden="true"><b className="th-mono">02:14</b><span className="th-row"><span className="uk-tag uk-tag--pass">✓ Passed</span><span className="uk-tag uk-tag--struggle">≈ Struggled</span></span></div>;
    case "affinity":
      return <div className="th-tool th-notes" aria-hidden="true"><b>Can’t find the filter</b><span>“Where’s the step-free option?”</span><span>Scrolled past the sliders icon</span></div>;
    case "heuristic":
      return <div className="th-tool th-list" aria-hidden="true">{["Visibility of system status", "Match with the real world", "User control and freedom"].map((t, i) => <span key={t}><em>{i < 2 ? "✓" : "03"}</em>{t}</span>)}</div>;
    case "journey":
      return <div className="th-tool th-journey" aria-hidden="true"><svg viewBox="0 0 200 60" preserveAspectRatio="none"><path d="M5 30 C40 10 60 12 75 25 S110 55 130 48 S170 8 195 12" fill="none" stroke="var(--m)" strokeWidth="3" strokeLinecap="round" /></svg><span>{["Plan", "Leave", "Find", "Ride"].map((s) => <em key={s}>{s}</em>)}</span></div>;
    case "personas":
      return <div className="th-tool th-persona" aria-hidden="true"><span className="th-av">MC</span><b>Maya Chen</b><span>“I wouldn’t have guessed that sliders icon…”</span></div>;
    case "calc":
      return <div className="th-tool th-big" aria-hidden="true"><b className="th-mono">72.5</b><span>SUS average · grade C+</span></div>;
    case "comp":
      return <div className="th-tool th-comp" aria-hidden="true">{[["", "A", "B"], ["Step-free filter", "✓", "–"], ["Live delays", "✓", "✓"], ["Offline maps", "–", "✓"]].map((r, i) => <span key={i}>{r.map((c, j) => <em key={j}>{c}</em>)}</span>)}</div>;
  }
}

/** The picture at the top of a card. */
export function Thumb({ item }: { item: Item }) {
  let art: React.ReactNode = null;
  if (item.kind === "template") art = <DocThumb item={item} />;
  else if (item.method) art = <MethodThumb m={item.method} />;
  else if (item.kind === "tool") art = <ToolThumb id={item.id} />;
  else art = <div className="th-tool th-icon" aria-hidden="true"><Glyph name={item.icon ?? "book"} size={40} /></div>;
  return <div className="th" data-m={colorOf(item)}>{art}</div>;
}
