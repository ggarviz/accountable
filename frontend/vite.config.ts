import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT || 5173)
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT || 8000)

// The unit tests run in a time zone behind UTC, where reading "2026-12-15" as UTC would show Dec 14.
if (process.env.VITEST) process.env.TZ = 'America/Los_Angeles'

export default defineConfig({
  // One cache for each port: Vite refuses to start two servers on one cache, and the end-to-end
  // tests start their own while `npm run dev` may be running.
  cacheDir: `node_modules/.vite/${webPort}`,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // This computer only, like the backend (RUN-6).
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    // When the backend is down, Vite answers 502, which lib/api.ts reads as "can't reach the server".
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
