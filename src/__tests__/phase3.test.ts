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

describe("Phase 3: HTML exports align with printable warm Light palette", () => {
  const study = demoStudy();

  it("reportHtml uses all warm Light tokens, clean print rules, and avoids Inter", () => {
    const html = reportHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).not.toMatch(/\bInter\b/);
  });

  it("slideDeckHtml uses all warm Light tokens, clean print rules, and avoids Inter", () => {
    const html = slideDeckHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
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

describe("Phase 3: Strict Material Design 3 CSS tokens, Roboto typography, scoping, and PWA config", () => {
  it("scopes every prefers-color-scheme: dark block to :root:not([data-theme=\"light\"])", async () => {
    const css = await readAppCss();
    const matches = [...css.matchAll(/@media\s*\(\s*prefers-color-scheme:\s*dark\s*\)\s*\{([\s\S]*?)\n\}/g)];
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(m[1]).toContain(':root:not([data-theme="light"])');
    }
    expect(css).toContain(':root[data-theme="dark"] .btn--danger');
  });

  it("uses Roboto and Roboto Mono typography with zero Inter or Apple system fonts", async () => {
    const css = await readAppCss();
    expect(css).toContain('"Roboto", sans-serif');
    expect(css).toContain('"Roboto Mono", monospace');
    expect(css).not.toMatch(/font-family[^;]*\bInter\b/i);
    expect(css).not.toContain("-apple-system");
    expect(css).not.toContain("BlinkMacSystemFont");
  });

  it("enforces official M3 tokens, component shapes, and interactive target minimums with zero legacy rail/bar CSS", async () => {
    const css = await readAppCss();
    expect(css).toMatch(/\.iconbtn\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/);
    expect(css).toMatch(/\.m3-appbar\s*\{[^}]*height:\s*64px/);
    expect(css).toMatch(/\.seq-link[^{]*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.toast\s*\{[^}]*min-height:\s*48px/);
    expect(css).toMatch(/\.toast__close\s*\{[^}]*min-width:\s*34px[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.repo-chip[^{]*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.likert__opt\s*\{[^}]*height:\s*44px/);

    // Zero leftover legacy navigation rail / bottom bar / old editorial / Apple HIG classes
    for (const legacy of [".m3-rail", ".m3-bottomnav", ".m3-fab", ".topbar", ".ed-home", ".hprev", ".cap-viz"]) {
      expect(css).not.toContain(legacy);
    }

    for (const token of [
      "--md-sys-color-surface",
      "--md-sys-color-surface-container-lowest",
      "--md-sys-color-surface-container-low",
      "--md-sys-color-surface-container",
      "--md-sys-color-surface-container-high",
      "--md-sys-color-primary",
      "--md-sys-color-on-primary",
      "--md-sys-color-primary-container",
      "--md-sys-color-secondary-container",
      "--md-sys-color-outline",
      "--md-sys-color-outline-variant",
      "--md-sys-color-inverse-surface",
      "--md-sys-color-inverse-on-surface",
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
