import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // also works from a subfolder, as on GitHub Pages
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true },
  build: { chunkSizeWarningLimit: 1500, rolldownOptions: { input: ['index.html', 'dev-scene.html'] } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});
