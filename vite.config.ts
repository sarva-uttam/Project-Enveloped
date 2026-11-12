import { defineConfig } from 'vite';

// `npm run build` ships only the comparison page. `npm run build:review` also builds the
// development route (dev.html: diagnostics, inspection orbit, stats) for local measurement.
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    target: 'es2022',
    outDir: mode === 'review' ? 'dist-review' : 'dist',
    rollupOptions: { input: mode === 'review' ? ['index.html', 'dev.html'] : ['index.html'] },
  },
}));
