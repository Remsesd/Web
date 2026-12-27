import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  globalSetup: './playwright.global-setup.mjs',
  globalTeardown: './playwright.global-teardown.mjs',
  timeout: 20_000,
  expect: { timeout: 5_000 },
  globalTimeout: 10 * 60_000,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  forbidOnly: !!process.env.CI,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    // Trace/video chưa được Obscura hỗ trợ đầy đủ — tắt để tránh fail giả.
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
  },
});
