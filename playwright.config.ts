import { defineConfig, devices } from '@playwright/test'

const PORT = 4174
/** Set to test a deployed site; without it the tests build and start their own. */
const deployedUrl = process.env.E2E_BASE_URL
const isCi = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers: 3,
  reporter: isCi ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: deployedUrl ?? `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        // PW_CHANNEL=msedge or chrome uses an installed browser instead of the downloaded one
        channel: process.env.PW_CHANNEL,
      },
    },
  ],
  // the production build served by the Worker, with a freshly seeded local D1
  webServer: deployedUrl
    ? undefined
    : {
        command: 'pnpm preview:full',
        url: `http://localhost:${PORT}/login`,
        reuseExistingServer: !isCi,
        timeout: 180_000,
      },
})
