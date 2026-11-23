import { defineConfig } from 'vite';

// One guest entry (index.html). `npm run build` -> dist/ (production mode: no development controls, no check hooks).
// `npm run build:review` -> dist-review/ (same page with ?dev=1 controls and the window.__ca hooks used by e2e/smoke.mjs).
export default defineConfig(({ mode }) => ({
  base: './',
  build: { target: 'es2022', outDir: mode === 'review' ? 'dist-review' : 'dist' },
}));
