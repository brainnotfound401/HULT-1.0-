import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const root = path.dirname(fileURLToPath(import.meta.url));
const NGROK_HOSTS = [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.dev", ".ngrok.io"];

// "npm run build" builds the site and the trophy demo page.
// "--mode single" (site) or "--mode single-trophy" (demo) makes one HTML file for quick previews.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode.startsWith("single") ? [viteSingleFile()] : [])],
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
  // Let ngrok addresses reach the dev and preview servers (Vite blocks unknown hosts by default).
  server: { allowedHosts: NGROK_HOSTS },
  preview: { allowedHosts: NGROK_HOSTS },
  build: {
    rollupOptions: {
      input:
        mode === "single"
          ? path.resolve(root, "index.html")
          : mode === "single-trophy"
            ? path.resolve(root, "trophy.html")
            : { main: path.resolve(root, "index.html"), trophy: path.resolve(root, "trophy.html") },
    },
  },
}));
