import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173/shifty-demo/',
    locale: 'en-US',
    colorScheme: 'light',
    launchOptions: { channel: 'chrome' },
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173',
    url: 'http://127.0.0.1:5173/shifty-demo/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
