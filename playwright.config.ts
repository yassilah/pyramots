import { defineConfig, devices } from '@playwright/test'

/**
 * Port of the built preview the journeys run against.
 */
const PORT = 4179

export default defineConfig({
   testDir: 'tests/e2e/specs',
   fullyParallel: true,
   forbidOnly: Boolean(process.env.CI),
   retries: process.env.CI ? 1 : 0,
   reporter: process.env.CI ? 'github' : 'list',
   use: {
      baseURL: `http://localhost:${PORT}/pyramots/`,
      colorScheme: 'light',
      trace: 'retain-on-failure',
   },
   projects: [
      { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
   ],
   webServer: {
      command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}/pyramots/`,
      reuseExistingServer: !process.env.CI,
   },
})
