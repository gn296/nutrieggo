// The dashboard with the real API and a real database. README.md says how to start them.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e/full', workers: 1, reporter: 'list', timeout: 60_000,
  use: { baseURL: 'http://localhost:4173', locale: 'en-IN', launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'npm run serve', url: 'http://localhost:4173', reuseExistingServer: true },
})
