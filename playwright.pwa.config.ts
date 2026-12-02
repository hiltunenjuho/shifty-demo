import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './pwa',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5176/shifty-demo/',
    ...devices['Desktop Chrome'],
    locale: 'en-US',
    launchOptions: { channel: 'chrome' },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 5176 --strictPort',
    url: 'http://127.0.0.1:5176/shifty-demo/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
