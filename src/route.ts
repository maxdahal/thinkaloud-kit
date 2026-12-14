import type { View } from "./shared";
import type { Method } from "./works";

/* Readable addresses. Every page has a real path under the app's base (/uxlabs/ when deployed),
   e.g. /uxlabs/thinkaloud/run/ or /uxlabs/browse/contrast/. The build writes a copy of the app
   at each of these paths so GitHub Pages serves them directly. Old #hash links still work. */

export const BASE = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + "/";

const VIEW_PATH: Record<Exclude<View, "work">, string> = {
  home: "",
  tests: "workspace/",
  personas: "personas/",
  guide: "guide/",
  browse: "browse/",
  learn: "learn/",
  docs: "docs/",
  create: "thinkaloud/plan/",
  ready: "thinkaloud/add-participant/",
  session: "thinkaloud/session/",
  done: "thinkaloud/session-done/",
  sessions: "thinkaloud/run/",
  sort: "thinkaloud/synthesize/",
  review: "thinkaloud/report/",
};

/** Method pages other than think-aloud tests and personas, which have their own views. */
export const METHOD_PATH: Record<Exclude<Method, "think" | "personas">, string> = {
  affinity: "affinity-map/",
  heuristic: "heuristic-review/",
  journey: "journey-map/",
  calc: "calculators/",
  comp: "competitive-analysis/",
};

export type Route = { view: View; browseId?: string; learnId?: string; docId?: string; method?: Method };

/** The address for a page. `method` picks the path of a method page. */
export function pathFor(view: View, opts: { method?: Method; browseId?: string; learnId?: string; docId?: string } = {}): string {
  if (view === "work") {
    const m = opts.method && opts.method in METHOD_PATH ? (opts.method as keyof typeof METHOD_PATH) : null;
    return BASE + (m ? METHOD_PATH[m] : "workspace/");
  }
  if (view === "browse" && opts.browseId) return BASE + "browse/" + encodeURIComponent(opts.browseId) + "/";
  if (view === "learn" && opts.learnId) return BASE + "learn/" + encodeURIComponent(opts.learnId) + "/";
  if (view === "docs" && opts.docId) return BASE + "docs/" + encodeURIComponent(opts.docId) + "/";
  return BASE + VIEW_PATH[view];
}

/** Where we are, from the address. Unknown paths go home. */
export function readRoute(loc: { pathname: string } = location): Route {
  let p = loc.pathname.startsWith(BASE) ? loc.pathname.slice(BASE.length) : loc.pathname.replace(/^\//, "");
  p = p.replace(/index\.html$/, "");
  if (p && !p.endsWith("/")) p += "/";
  const b = /^browse\/([^/]+)\/$/.exec(p);
  if (b) return { view: "browse", browseId: decodeURIComponent(b[1]) };
  const l = /^learn\/([^/]+)\/$/.exec(p);
  if (l) return { view: "learn", learnId: decodeURIComponent(l[1]) };
  const d = /^docs\/([^/]+)\/$/.exec(p);
  if (d) return { view: "docs", docId: decodeURIComponent(d[1]) };
  for (const [v, path] of Object.entries(VIEW_PATH)) if (path === p) return { view: v as View };
  for (const [m, path] of Object.entries(METHOD_PATH)) if (path === p) return { view: "work", method: m as Method };
  return { view: "home" };
}

const OLD_VIEWS = new Set(["home", "tests", "personas", "create", "ready", "session", "done", "sort", "review", "sessions", "guide", "work", "browse"]);

/** Turn an old #view or #browse/id address into the new path, once, on load. */
export function upgradeHashAddress(): void {
  const h = location.hash.slice(1);
  if (!h) return;
  const [v, id] = h.split("/");
  if (!OLD_VIEWS.has(v)) return; // an in-page anchor such as #main
  const to = v === "browse" && id ? pathFor("browse", { browseId: decodeURIComponent(id) }) : v === "work" ? null : pathFor(v as View);
  history.replaceState(null, "", to ?? location.pathname);
}

/** Every static path, for the build to write a copy of the app at. */
export function allPaths(browseIds: string[], docIds: string[] = [], learnIds: string[] = []): string[] {
  return [...Object.values(VIEW_PATH), ...Object.values(METHOD_PATH), ...browseIds.map((id) => "browse/" + id + "/"), ...learnIds.map((id) => "learn/" + id + "/"), ...docIds.map((id) => "docs/" + id + "/")].filter(Boolean);
}
