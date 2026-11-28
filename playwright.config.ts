import { defineConfig } from '@playwright/test';
import path from 'node:path';

// Uses an existing Chromium if CHROMIUM_PATH is set (offline machines); otherwise Playwright's own.
const executablePath = process.env.CHROMIUM_PATH || undefined;
const PORT = 4322;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { executablePath },
    locale: 'ar',
  },
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    cwd: path.resolve('.'),
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
