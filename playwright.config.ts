/**
 * The end-to-end tests (`npm run test:e2e`), in the installed Google Chrome.
 *
 * They start Accountable themselves through scripts/dev.mjs, on ports and a database of their own,
 * so they can run while `npm run dev` is running and never touch its data. The database is made
 * again for every run, with today fixed at December 15, 2026.
 */

import { defineConfig } from '@playwright/test'

const WEB_PORT = '5174'
const API_PORT = '8001'
const URL = `http://127.0.0.1:${WEB_PORT}`

export default defineConfig({
  testDir: './e2e',
  // One at a time: the tests share one database.
  workers: 1,
  fullyParallel: false,
  // A busy computer can take three times as long over a test, and the longest take 20 seconds.
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: {
    baseURL: URL,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/dev.mjs --no-open --fresh',
    // Through the frontend to the backend, so it answers only when both are ready.
    url: `${URL}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ACCOUNTABLE_DB: 'data/e2e.db',
      ACCOUNTABLE_TODAY: '2026-12-15',
      // The browser's time zone, above, or "now" is another day for the backend than for the browser
      // at some hours. Written this way because Python on Windows can't read America/Los_Angeles.
      TZ: 'PST8PDT',
      ACCOUNTABLE_WEB_PORT: WEB_PORT,
      ACCOUNTABLE_API_PORT: API_PORT,
    },
  },
})
