import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './integration',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174/shifty-demo/',
    ...devices['Desktop Chrome'],
    locale: 'en-US',
    launchOptions: { channel: 'chrome' },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node integration/provider.mjs',
      url: 'http://127.0.0.1:5100/health',
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'dotnet api/Shifty.Api/bin/integration/Shifty.Api.dll --urls http://127.0.0.1:5099',
      url: 'http://127.0.0.1:5099/health',
      reuseExistingServer: false,
      env: {
        ASPNETCORE_ENVIRONMENT: 'Development',
        DATABASE_URL: process.env.SHIFTY_TEST_DATABASE_URL ?? '',
        ALLOWED_ORIGINS: 'http://127.0.0.1:5174',
        GROQ_API_KEY: 'test-only-key',
        GROQ_API_URL: 'http://127.0.0.1:5100/chat/completions',
      },
      timeout: 60_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
      url: 'http://127.0.0.1:5174/shifty-demo/',
      reuseExistingServer: false,
      env: { VITE_API_URL: 'http://127.0.0.1:5099' },
      timeout: 60_000,
    },
  ],
})
