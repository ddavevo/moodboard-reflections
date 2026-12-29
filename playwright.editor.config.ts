import { defineConfig } from '@playwright/test'
import config from './playwright.config'

export default defineConfig({
  ...config,
  testMatch: '**/5-weekly-takeaway.spec.ts',
  use: {},
  projects: (['chromium', 'webkit', 'firefox'] as const).map(browserName => ({
    name: browserName, use: { browserName }
  }))
})
