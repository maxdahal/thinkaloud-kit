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

describe("Phase 3: HTML exports use warm Light palette and Google Sans Flex without Inter or Roboto", () => {
  const study = demoStudy();

  it("reportHtml uses warm Light tokens, clean print rules, Google Sans Flex, and bans Inter/Roboto", () => {
    const html = reportHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("Google Sans Flex");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });

  it("slideDeckHtml uses warm Light tokens, clean print rules, Google Sans Flex, and bans Inter/Roboto", () => {
    const html = slideDeckHtml(study);
    for (const token of WARM_TOKENS) {
      expect(html).toContain(token);
    }
    expect(html).toContain("@media print");
    expect(html).toContain("break-inside:avoid");
    expect(html).toContain("Google Sans Flex");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });

  it("personaHtml stays aligned with warm Light tokens, Google Sans Flex, and bans Inter/Roboto", () => {
    const html = personaHtml(samplePersona());
    expect(html).toContain("#f2f1ed");
    expect(html).toContain("#faf9f6");
    expect(html).toContain("#1f1f1d");
    expect(html).toContain("#dcdad2");
    expect(html).toContain("Google Sans Flex");
    expect(html).not.toMatch(/\bInter\b/);
    expect(html).not.toMatch(/\bRoboto\b/i);
  });
});

describe("Phase 3: Google Sans Flex typography, uxlabs light and dark tokens, and PWA config", () => {
  it("loads Google Sans Flex for words and IBM Plex Mono for numbers, and bans Inter and Roboto", async () => {
    const css = await readAppCss();
    expect(indexHtml).toContain("Google+Sans+Flex");
    expect(indexHtml).toContain("IBM+Plex+Mono");
    expect(indexHtml).not.toMatch(/\bInter\b/);
    expect(indexHtml).not.toMatch(/\bRoboto\b/i);

    expect(css).toContain('"Google Sans Flex"');
    expect(css).toContain('--mono: "IBM Plex Mono", ui-monospace');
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
      "--md-sys-color-surface: #eef3fa",
      "--md-sys-color-surface-container-lowest: #ffffff",
      "--md-sys-color-surface-container-low: #f5f8fd",
      "--md-sys-color-surface: #121418",
      
      
      "--md-sys-color-primary: #2459e0",
      "--md-sys-color-primary: #8fb0ff",
      "--md-sys-color-secondary-container: #e6edfd",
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

  it("keeps interactive target minimums and no leftover legacy shell styles", async () => {
    const css = await readAppCss();
    const fsMod = "node:fs";
    const { readFileSync } = await import(/* @vite-ignore */ fsMod) as { readFileSync: (p: URL, enc: string) => string };
    expect(css).toMatch(/\.iconbtn\s*\{[^}]*width:\s*40px[^}]*height:\s*40px/);
    expect(css).toMatch(/\.toast\s*\{[^}]*min-height:\s*48px/);
    expect(css).toMatch(/\.toast__close\s*\{[^}]*min-width:\s*34px[^}]*min-height:\s*34px/);
    const pkgCss = readFileSync(new URL("../../packages/uxlabs/src/styles.css", import.meta.url), "utf8");
    expect(pkgCss).toMatch(/\.uxl-likert__opt\s*\{[^}]*height:\s*44px/);

    // Zero leftover legacy nav rail / bottom bar / old topbar classes
    for (const legacy of [".m3-rail", ".m3-bottomnav", ".m3-fab", ".topbar", ".seq-bar", ".m3-appbar", ".studio-split", ".vstep__btn"]) {
      expect(css).not.toContain(legacy);
    }
  });

  it("uses uxlabs-app-v1 cache name and registers sw.js at the app base", () => {
    expect(sw).toContain('"uxlabs-app-v1"');
    expect(sw).not.toContain("fieldnote");
    expect(mainTsx).toContain(`register(import.meta.env.BASE_URL + "sw.js", { scope: import.meta.env.BASE_URL })`);
  });
});
