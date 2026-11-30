import { defineConfig, devices } from '@playwright/test'

const port = 4179
const external = process.env.BIOBYTE_TEST_URL
export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  workers: 2,
  fullyParallel: true,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: external ?? 'http://127.0.0.1:' + port,
    launchOptions: { executablePath: process.env.BIOBYTE_CHROMIUM || undefined },
    trace: 'retain-on-failure',
    actionTimeout: 12_000,
    navigationTimeout: 16_000,
  },
  webServer: external ? undefined : {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: 'http://127.0.0.1:' + port,
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
})
