import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: __dirname,
  envDir: "..",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: true, // so Sentry stack traces are readable
  },
  server: { proxy: { "/api": "http://localhost:8080", "/s": "http://localhost:8080", "/go": "http://localhost:8080" } },
});
