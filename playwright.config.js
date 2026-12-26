import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 5173);

export default defineConfig({
  testDir: './test/e2e',
  timeout: 120_000,
  fullyParallel: false,
  retries: 2,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    headless: true,
    viewport: { width: 1280, height: 900 },
    // The training spec waits for a long stream; keep assertions forgiving.
    // A retry is recorded with a trace so CI failures remain debuggable.
    actionTimeout: 15_000,
    trace: 'on-first-retry',
    navigationTimeout: 30_000,
  },
  expect: { timeout: 20_000 },
  webServer: [
    {
      // Pure-stdlib engine; no external services needed.
      command: 'python3 engine/server.py',
      url: 'http://127.0.0.1:8765/api/health',
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
