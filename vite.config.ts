import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const pkg = (f: string) => fileURLToPath(new URL("./packages/uxlabs/src/" + f, import.meta.url));

// served from /uxlabs/ on GitHub Pages; every page has a real address under it (see src/route.ts).
// The app uses the uxlabs package straight from its source, so there is one copy of each tool.
export default defineConfig({
  plugins: [react()],
  base: "/uxlabs/",
  resolve: { alias: [{ find: /^uxlabs\/styles\.css$/, replacement: pkg("styles.css") }, { find: /^uxlabs$/, replacement: pkg("index.ts") }] },
});
