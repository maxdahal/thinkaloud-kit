/* One drawn icon set: 24px grid, 1.75 stroke, round caps and joins (Apple HIG line style).
   Names follow the symbol names used across the app; short legacy names are aliases. */
const P: Record<string, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6L6 18",
  add: "M12 5v14M5 12h14",
  remove: "M5 12h14",
  arrow_upward: "M12 19V5M6 11l6-6 6 6",
  arrow_downward: "M12 5v14M6 13l6 6 6-6",
  arrow_back: "M19 12H5M11 6l-6 6 6 6",
  arrow_forward: "M5 12h14M13 6l6 6-6 6",
  arrow_drop_down: "M7 10l5 5 5-5",
  expand_more: "M6 9l6 6 6-6",
  expand_less: "M6 15l6-6 6 6",
  chevron_right: "M9 6l6 6-6 6",
  light_mode: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  dark_mode: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  pause: "M8 5v14M16 5v14",
  play_arrow: "M7 5l12 7-12 7z",
  play_circle: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M10 8.5l5.5 3.5-5.5 3.5z",
  waves: "M3 13c2.5-4 4.5-4 6 0s3.5 4 6 0 3.5-4 6 0",
  format_quote: "M6 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6",
  bolt: "M13 3L6 13h6l-1 8 7-10h-6z",
  description: "M7 3.5h6.5L18 8v12.5H7zM13.5 3.5V8H18M10 12.5h5M10 16h5",
  article: "M5 4.5h14v15H5zM8.5 9h7M8.5 12h7M8.5 15h4",
  radio_button_checked: "M12 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11",
  radio_button_unchecked: "M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15",
  check_circle: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M8.5 12.5l2.5 2.5 4.5-5",
  task_alt: "M20 11.5V12a8 8 0 1 1-4.7-7.3M8.5 11.5l3 3L20 6",
  grid_view: "M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z",
  table_view: "M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9",
  more_vert: "M12 6h.01M12 12h.01M12 18h.01",
  more_horiz: "M6 12h.01M12 12h.01M18 12h.01",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  upload: "M12 15V4M7 9l5-5 5 5M5 20h14",
  backup: "M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8.5M12 19.5v-7M9 15l3-3 3 3",
  merge: "M6 4v5a5 5 0 0 0 5 5h7M15 11l3 3-3 3",
  home: "M4 11l8-6.5 8 6.5M6 9.5V20h4.5v-5h3v5H18V9.5",
  stacks: "M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4",
  keyboard: "M3.5 7h17v10h-17zM7 10.5h.01M10.5 10.5h.01M14 10.5h.01M17 10.5h.01M8 14h8",
  content_copy: "M9 9h10v10H9zM5 15V5h10",
  delete: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5",
  edit: "M15 5l4 4L9 19H5v-4zM13 7l4 4",
  edit_note: "M4 7h10M4 11h10M4 15h6M14 19l1-3.5 5-5 2.5 2.5-5 5z",
  flag: "M6 21V4M6 4.5h11l-2 4 2 4H6",
  lock: "M6.5 11h11v9h-11zM9 11V8a3 3 0 0 1 6 0v3",
  auto_awesome: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  info: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 11v5M12 8h.01",
  error: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 7.5v5.5M12 16.5h.01",
  keyboard_arrow: "M9 6l6 6-6 6",
  person: "M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.5 20a7.5 7.5 0 0 1 15 0",
  person_add: "M10 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M3 20a7 7 0 0 1 12.5-4.3M18 14v6M15 17h6",
  shopping_cart: "M3 4h2.5l2.2 10.5h10L20 7H6.5M9 19.5h.01M17 19.5h.01",
  playlist_add: "M4 6h12M4 11h12M4 16h7M17 14v6M14 17h6",
  priority_high: "M12 4v10M12 19h.01",
  record_voice_over: "M9 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M2.5 20a6.5 6.5 0 0 1 13 0M17 6.5a4 4 0 0 1 0 6M19.5 4a7.5 7.5 0 0 1 0 11",
  replay: "M5 12a7 7 0 1 0 2-5M5 4v3.5h3.5",
  stop_circle: "M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M9.5 9.5h5v5h-5z",
  videocam: "M3.5 7h12v10h-12zM15.5 10.5l5-3v9l-5-3",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  checklist: "M4 6.5l1.5 1.5L8.5 5M4 13.5l1.5 1.5 3-3M11 7h9M11 14h9M4 19.5h.01M11 19.5h9",
  low_priority: "M4 6h9M4 12h9M4 18h6M17 5v14M14 16l3 3 3-3",
  inbox: "M4 13l2.5-8h11L20 13v6H4zM4 13h4.5a3.5 3.5 0 0 0 7 0H20",
  timer: "M12 7.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M12 11v3l2 1.5M9.5 3h5",
  logout: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
  open_in_new: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
};
const ALIAS: Record<string, string> = {
  plus: "add", minus: "remove", up: "arrow_upward", down: "arrow_downward", left: "arrow_back", right: "arrow_forward",
  chevron: "expand_more", sun: "light_mode", moon: "dark_mode", play: "play_arrow", wave: "waves", quote: "format_quote",
  doc: "description", rec: "radio_button_checked", grid: "grid_view", more: "more_horiz", stack: "stacks", copy: "content_copy",
  trash: "delete", pencil: "edit", target: "flag", circle: "radio_button_unchecked", spark: "auto_awesome",
};
export type IconName = string;
export function I({ n, size = 16, label, slot, fill }: { n: string; size?: number; label?: string; slot?: string; fill?: boolean }) {
  const d = P[ALIAS[n] ?? n] ?? P.radio_button_unchecked;
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={"ico" + (fill ? " fill" : "")} slot={slot}
    >
      <path d={d} />
    </svg>
  );
}

/* a non-color mark for every tag and outcome, so meaning never rides on tint alone */
export const MARK: Record<string, string> = { pass: "check", struggle: "waves", fail: "close", quote: "format_quote", friction: "bolt", skipped: "remove" };
