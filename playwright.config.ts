import { defineConfig, devices } from '@playwright/test'

// e2e specs (S7-T30). Agents or the user run them with `pnpm run e2e`; agents start a browser no
// other way, and leave `--live`, `e2e:record` and installing browsers to the user (AGENTS.md).
// The app (API and page) runs on its own port, so it doesn't clash with a dev server.
const PORT = Number(process.env.E2E_PORT ?? 3210)
const BASE_URL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: 'e2e',
  // Failure traces only (gitignored). No screenshots or videos: the user does the visual checks.
  outputDir: '.e2e-results',
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: { mode: 'retain-on-failure', screenshots: false },
    screenshot: 'off',
    video: 'off',
  },
  // The user installs the browsers: `pnpm exec playwright install chromium firefox webkit`.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Gets E2E_RECORDINGS from scripts/e2e.mjs through the environment.
  webServer: {
    command: `pnpm run dev -p ${PORT} -H 127.0.0.1`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
