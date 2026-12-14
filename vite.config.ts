import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// served from /uxlabs/ on GitHub Pages; every page has a real address under it (see src/route.ts)
export default defineConfig({ plugins: [react()], base: "/uxlabs/" });
