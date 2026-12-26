import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4189';
export default defineConfig({
  testDir: './tests/journeys',
  workers: 1,
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.platform === 'win32' && !process.env.CI ? 'msedge' : undefined,
  },
  globalSetup: './scripts/browser-setup.mjs',
});
