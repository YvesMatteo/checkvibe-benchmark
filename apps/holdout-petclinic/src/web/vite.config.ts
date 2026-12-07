import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../api/web_dist',
    emptyOutDir: true,
    // so Sentry stack traces point at real lines
    sourcemap: true,
  },
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
})
