import { defineConfig } from 'vitest/config';

// Single-page site: the dev server and `vite preview` fall back to index.html for every route, so deep links such as
// /templates/christmas-magic work locally. A static host needs the same rewrite (all paths -> /index.html).
export default defineConfig({
  build: { target: 'es2022', outDir: 'dist' },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});

