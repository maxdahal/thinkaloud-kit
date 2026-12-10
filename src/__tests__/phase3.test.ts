import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
import mainTsx from "../main.tsx?raw";
import { demoStudy } from "../demo";
import { reportHtml, slideDeckHtml } from "../exporters";
import { personaHtml, samplePersona } from "../personas";

async function readAppCss(): Promise<string> {
  const fsMod = "node:fs";
  const { readFileSync } = await import(/* @vite-ignore */ fsMod) as { readFileSync: (p: URL, enc: string) => string };
  return readFileSync(new URL("../app.css", import.meta.url), "utf8");
}

const WARM_TOKENS = [
  "#f2f1ed", // canvas
  "#faf9f6", // card
  "#e7e6e0", // fill
  "#1f1f1d", // text
  "#5e5d58", // secondary text
  "#dcdad2", // border
  "#0b5fd6", // accent blue
  "#1c7235", // passed
  "#8c5300", // struggled
  "#b52424", // failed
  "#6530b8", // quote
];

describe("Phase 3: HTML exports align with DESIGN.md warm Light palette", () => {
  const study = demoStudy();

  it("reportHtml uses all DESIGN.md warm Light tokens, clean print rules, and system typography only", () => {
    const html = reportHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("-apple-system");
    expect(html).not.toMatch(/\bInter\b/);
  });

  it("slideDeckHtml uses all DESIGN.md warm Light tokens, clean print rules, and system typography only", () => {
    const html = slideDeckHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("-apple-system");
    expect(html).not.toMatch(/\bInter\b/);
  });

  it("personaHtml stays aligned with warm Light tokens and avoids Inter", () => {
    const html = personaHtml(samplePersona());
    expect(html).toContain("#f2f1ed");
    expect(html).toContain("#faf9f6");
    expect(html).toContain("#1f1f1d");
    expect(html).toContain("#dcdad2");
    expect(html).not.toMatch(/\bInter\b/);
  });
});

describe("Phase 3: CSS scoping, target sizes, and PWA config", () => {
  it("scopes every prefers-color-scheme: dark block to :root:not([data-theme=\"light\"])", async () => {
    const css = await readAppCss();
    const matches = [...css.matchAll(/@media\s*\(\s*prefers-color-scheme:\s*dark\s*\)\s*\{([\s\S]*?)\n\}/g)];
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(m[1]).toContain(':root:not([data-theme="light"])');
    }
    expect(css).toContain(':root[data-theme="dark"] .btn--danger');
    expect(css).not.toMatch(/font-family[^;]*\bInter\b/i);
  });

  it("enforces DESIGN.md interactive target minimums and Material Design 3 tokens in app.css", async () => {
    const css = await readAppCss();
    expect(css).toMatch(/\.iconbtn\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/);
    expect(css).toMatch(/\.m3-fab\s*\{[^}]*width:\s*56px[^}]*height:\s*56px/);
    expect(css).toMatch(/\.seq-link[^{]*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.toast__close\s*\{[^}]*min-width:\s*34px[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.repo-chip\s*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.reel-pill\s*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.chipbtn\s*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.likert__opt\s*\{[^}]*height:\s*44px/);
    for (const token of [
      "--md-surface",
      "--md-surface-container-low",
      "--md-surface-container",
      "--md-surface-container-high",
      "--md-primary",
      "--md-primary-container",
      "--md-secondary-container",
      "--pass-bg",
      "--struggle-bg",
      "--fail-bg",
      "--quote-bg",
    ]) {
      expect(css).toContain(token);
    }
  });

  it("uses thinkaloud-app-v1 cache name and relative ./sw.js registration", () => {
    expect(sw).toContain('"thinkaloud-app-v1"');
    expect(sw).not.toContain("fieldnote");
    expect(mainTsx).toContain('register("./sw.js")');
  });
});
