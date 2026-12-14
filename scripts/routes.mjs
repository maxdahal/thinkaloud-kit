// After `vite build`: write a copy of the app at every page address (see src/route.ts),
// so GitHub Pages serves /uxlabs/thinkaloud/run/ and friends directly instead of a 404.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const route = readFileSync("src/route.ts", "utf8");
const catalog = readFileSync("src/catalog.ts", "utf8");
const block = (name) => route.slice(route.indexOf(name), route.indexOf("};", route.indexOf(name)));
const paths = [block("VIEW_PATH"), block("METHOD_PATH")].flatMap((b) => [...b.matchAll(/:\s*"([a-z0-9\/-]+\/)"/g)].map((m) => m[1]));
const items = catalog.slice(catalog.indexOf("export const ITEMS"));
const ids = [...items.matchAll(/\{ id: "([a-z0-9-]+)"/g)].map((m) => m[1]);
const docs = readFileSync("src/docs.ts", "utf8");
const docIds = [...docs.matchAll(/\{\s*id:\s*"([a-z0-9-]+)",\s*group:/g)].map((m) => m[1]).filter((id) => id !== "get-started");
const learn = readFileSync("src/learn.ts", "utf8");
const learnBlock = learn.slice(learn.indexOf("export const LEARN_TOPICS"));
const learnIds = [...learnBlock.matchAll(/id:\s*"([a-z0-9-]+)",\s*\n\s*cat:/g)].map((m) => m[1]);
const all = [...new Set([...paths, ...ids.map((id) => `browse/${id}/`), ...learnIds.map((id) => `learn/${id}/`), ...docIds.map((id) => `docs/${id}/`)])];
if (paths.length < 10 || ids.length < 30 || docIds.length < 10 || learnIds.length < 10) throw new Error(`route list looks wrong: ${paths.length} pages, ${ids.length} items, ${learnIds.length} learn, ${docIds.length} docs`);

const html = readFileSync("dist/index.html", "utf8");
for (const p of all) {
  mkdirSync(join("dist", p), { recursive: true });
  writeFileSync(join("dist", p, "index.html"), html);
}
const site = "https://maxdahal.github.io/uxlabs/";
const urls = ["", ...all].map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n");
writeFileSync(
  join("dist", "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
console.log(`wrote ${all.length} page addresses + sitemap.xml`);
