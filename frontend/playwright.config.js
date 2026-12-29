import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e', testIgnore: 'full/**', fullyParallel: true, workers: 4, reporter: 'list',
  // CHROME_PATH lets a machine use the Chrome it already has.
  use: { baseURL: 'http://localhost:4173', locale: 'en-IN', launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'npm run serve', url: 'http://localhost:4173', reuseExistingServer: true },
})
