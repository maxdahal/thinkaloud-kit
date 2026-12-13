import { useEffect, useRef, useState } from "react";
import type { Method } from "./works";
import { methodName } from "./works";

/* Shared uxlabs pieces: the text logo and the one-icon-per-method labels. */

const ICON: Record<Method, React.ReactNode> = {
  think: <><path d="M4 5h16v11H10l-5 4v-4H4z" /><path d="M8 10h8" /></>,
  affinity: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  heuristic: <><path d="M4 7l2 2 3-3" /><path d="M4 15l2 2 3-3" /><path d="M12 8h8" /><path d="M12 16h8" /></>,
  journey: <><circle cx="5" cy="18" r="2" /><circle cx="19" cy="6" r="2" /><path d="M7 18h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6" /></>,
  personas: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8" /><path d="M8 12h1M12 12h1M15.5 12h.5M8 16h1M12 16h1M15.5 16h.5" /></>,
  comp: <><path d="M5 20V11" /><path d="M12 20V4" /><path d="M19 20v-6" /><path d="M3 20h18" /></>,
};

export function MethodIcon({ m, size = 16 }: { m: Method; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {ICON[m]}
    </svg>
  );
}

/** Icon + method name. The icon sits in a small square so every method reads the same way. */
export function MethodLabel({ m, quiet }: { m: Method; quiet?: boolean }) {
  return (
    <span className={"uk-mlabel" + (quiet ? " uk-mlabel--quiet" : "")}>
      <span className="uk-mlabel__ic" data-m={m}><MethodIcon m={m} size={14} /></span>
      {methodName(m)}
    </span>
  );
}

/** The text logo: "uxlabs", with "labs" in our blue. */
export function Wordmark() {
  return <span className="uk-wordmark" role="img" aria-label="uxlabs"><span className="uk-wordmark__full" aria-hidden="true">ux<span>labs</span></span></span>;
}

/* ---------- More (⋯) menu and the trash button: the only two ways to delete anything ---------- */

export type MenuAction = { label: string; run: () => void; danger?: boolean; icon?: "edit" | "copy" | "open" | "download" | "trash" | "switch" | "check" };

const MENU_ICON: Record<NonNullable<MenuAction["icon"]>, React.ReactNode> = {
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  open: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></>,
  download: <><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  switch: <><path d="M7 7h13l-3-3" /><path d="M17 17H4l3 3" /></>,
  trash: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" /><path d="M9 7V4h6v3" /></>,
};

export function GlyphIcon({ name, size = 16 }: { name: NonNullable<MenuAction["icon"]>; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{MENU_ICON[name]}</svg>;
}

export function MoreMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("mousedown", away);
    return () => removeEventListener("mousedown", away);
  }, [open]);
  const onKey = (e: React.KeyboardEvent) => {
    const items = [...(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    if (e.key === "Tab") setOpen(false);
  };
  const safe = actions.filter((a) => !a.danger);
  const danger = actions.filter((a) => a.danger);
  const item = (a: MenuAction) => (
    <button key={a.label} type="button" role="menuitem" className={"uk-menu__item" + (a.danger ? " is-danger" : "")}
      onClick={(e) => { e.stopPropagation(); setOpen(false); a.run(); }}>
      {a.icon && <GlyphIcon name={a.icon} />}{a.label}
    </button>
  );
  return (
    <div className="uk-more" ref={wrap} onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
      <button ref={btn} type="button" className="uk-iconbtn" aria-label={label} title="More options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      {open && (
        <div className="uk-menu" role="menu" ref={list}>
          {safe.map(item)}
          {safe.length > 0 && danger.length > 0 && <hr />}
          {danger.map(item)}
        </div>
      )}
    </div>
  );
}

/** One delete control for single rows (an issue, a group, a feature): a trash icon with a clear name. */
export function TrashButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="uk-iconbtn uk-iconbtn--danger" aria-label={label} title={label} onClick={onClick}>
      <GlyphIcon name="trash" />
    </button>
  );
}
