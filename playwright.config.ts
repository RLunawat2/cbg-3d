import { defineConfig } from '@playwright/test';

// Uses the Edge already installed on Windows, so no browser download is needed.
export default defineConfig({
  testDir: 'e2e',
  // Compares pictures for minutes: only `npm run e2e:changes`
  testIgnore: process.env.npm_lifecycle_event === 'e2e:changes' ? [] : 'changes.spec.ts',
  timeout: 120_000,
  fullyParallel: true,
  workers: 3, // several 3D pages at once is fine; more would crowd the graphics card
  use: {
    baseURL: 'http://localhost:5181',
    channel: 'msedge',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    // The finished build, because the dev server can reload a page in the middle of a test
    command: 'npx vite build && npx vite preview',
    url: 'http://localhost:5181',
  },
});
