import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Library build: one ES module, React left to the host app.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "index.js" },
    rollupOptions: { external: ["react", "react/jsx-runtime", "react-dom"] },
  },
});
