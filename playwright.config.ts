import { defineConfig } from '@playwright/test';

// Uses the Edge already installed on Windows, so no browser download is needed.
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  fullyParallel: true,
  workers: 3, // several 3D pages at once is fine; more would crowd the graphics card
  use: {
    baseURL: 'http://localhost:5180',
    channel: 'msedge',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5180',
    reuseExistingServer: true,
  },
});
