import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained file: dist-standalone/search-all.html. Opens from a phone or laptop with a double tap or click.
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  define: { "import.meta.env.VITE_STANDALONE": JSON.stringify("1") },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  esbuild: { drop: ["console", "debugger"], legalComments: "none" },
  build: {
    outDir: "dist-standalone",
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
