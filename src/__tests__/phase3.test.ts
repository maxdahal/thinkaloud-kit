import { describe, expect, it } from "vitest";
import sw from "../../public/sw.js?raw";
import mainTsx from "../main.tsx?raw";
import indexHtml from "../../index.html?raw";
import { demoStudy } from "../demo";
import { reportHtml, slideDeckHtml } from "../exporters";
import { personaHtml, samplePersona } from "../personas";
import { loadTheme } from "../theme";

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

describe("Phase 3: HTML exports use warm Light palette and IBM Plex Sans without Inter or Roboto", () => {
  const study = demoStudy();

  it("reportHtml uses warm Light tokens, clean print rules, IBM Plex Sans, and bans Inter/Roboto", () => {
    const html = reportHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("IBM Plex Sans");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });

  it("slideDeckHtml uses warm Light tokens, clean print rules, IBM Plex Sans, and bans Inter/Roboto", () => {
    const html = slideDeckHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("IBM Plex Sans");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });

  it("personaHtml stays aligned with warm Light tokens, IBM Plex Sans, and bans Inter/Roboto", () => {
    const html = personaHtml(samplePersona());
    expect(html).toContain("#f2f1ed");
    expect(html).toContain("#faf9f6");
    expect(html).toContain("#1f1f1d");
    expect(html).toContain("#dcdad2");
    expect(html).toContain("IBM Plex Sans");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });
});

describe("Phase 3: IBM Plex typography, Warm Light & Soft Dark M3 tokens, and PWA config", () => {
  it("loads IBM Plex Sans and IBM Plex Mono in index.html and bans Inter and Roboto everywhere", async () => {
    const css = await readAppCss();
    expect(indexHtml).toContain("IBM+Plex+Sans");
    expect(indexHtml).toContain("IBM+Plex+Mono");
    expect(indexHtml).not.toMatch(/\bInter\b/);
    expect(indexHtml).not.toMatch(/\bRoboto\b/i);

    expect(css).toContain('"IBM Plex Sans"');
    expect(css).toContain('"IBM Plex Mono"');
    expect(css).not.toMatch(/\bInter\b/i);
    expect(css).not.toMatch(/\bRoboto\b/i);
  });

  it("uses Light and Dark themes only with zero prefers-color-scheme: dark media queries", async () => {
    const css = await readAppCss();
    expect(css).not.toContain("prefers-color-scheme");
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain(':root[data-theme="dark"] .btn--danger');

    // Warm Light & Soft Dark surface tokens
    for (const token of [
      "--md-sys-color-surface: #f4f3ef",
      "--md-sys-color-surface-container-lowest: #faf9f6",
      "--md-sys-color-surface-container-low: #efeee9",
      "--md-sys-color-surface: #18181a",
      "--md-sys-color-surface-container-lowest: #1e1e21",
      "--md-sys-color-surface-container-low: #222226",
      "--md-sys-color-primary: #0b57d0",
      "--md-sys-color-primary: #a8c7fa",
      "--md-sys-color-secondary-container: #dce8f8",
      "--md-sys-color-secondary-container: #243b5c",
    ]) {
      expect(css).toContain(token);
    }

    // Stored "auto" theme migrates safely to "light"
    const store = new Map<string, string>([["thinkaloud_theme", "auto"]]);
    const orig = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });
    expect(loadTheme()).toBe("light");
    store.set("thinkaloud_theme", "dark");
    expect(loadTheme()).toBe("dark");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: orig });
  });

  it("enforces M3 component shapes, vertical study stepper, and interactive target minimums", async () => {
    const css = await readAppCss();
    expect(css).toMatch(/\.iconbtn\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/);
    expect(css).toMatch(/\.m3-appbar\s*\{[^}]*height:\s*64px/);
    expect(css).toMatch(/\.studio-split\s*\{[^}]*grid-template-columns:\s*220px\s+minmax\(0,\s*1fr\)/);
    expect(css).toMatch(/\.vstep__btn\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.toast\s*\{[^}]*min-height:\s*48px/);
    expect(css).toMatch(/\.toast__close\s*\{[^}]*min-width:\s*34px[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.repo-chip[^{]*\{[^}]*min-height:\s*34px/);
    expect(css).toMatch(/\.likert__opt\s*\{[^}]*height:\s*44px/);

    // Zero leftover legacy nav rail / bottom bar / old topbar classes
    for (const legacy of [".m3-rail", ".m3-bottomnav", ".m3-fab", ".topbar", ".seq-bar"]) {
      expect(css).not.toContain(legacy);
    }
  });

  it("uses thinkaloud-app-v1 cache name and relative ./sw.js registration", () => {
    expect(sw).toContain('"thinkaloud-app-v1"');
    expect(sw).not.toContain("fieldnote");
    expect(mainTsx).toContain('register("./sw.js")');
  });
});
