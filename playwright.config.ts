import { defineConfig } from '@playwright/test'

export default defineConfig({
  outputDir: 'test-results/browser',
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { channel: 'chrome' },
  workers: 2,
  webServer: process.env.TEST_ORIGIN ? undefined : {
    command: 'npm run dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: true,
  },
})
