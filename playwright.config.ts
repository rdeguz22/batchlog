import { defineConfig, devices } from '@playwright/test';

// Playwright runs this file in Node; only process.env is needed, so no @types/node.
declare const process: { env: Record<string, string | undefined> };

// C3: Playwright runs Chromium and WebKit; Firefox is checked by hand. Viewport is 390 px (Part 4).
const phone = { viewport: { width: 390, height: 844 } };

export default defineConfig({
  testDir: 'tests/e2e',
  // In CI: failures annotated on the pull request, plus an HTML report to download.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  forbidOnly: !!process.env.CI, // a test.only left in by mistake fails CI instead of skipping the rest
  use: {
    baseURL: 'http://localhost:5173/batchlog/',
    // A failing test leaves a screenshot and a trace in test-results/ to see what went wrong.
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...phone } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...phone } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/batchlog/',
    reuseExistingServer: true,
  },
});
