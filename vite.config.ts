import { defineConfig } from 'vite';

// `npm run build` ships only the comparison page. `npm run build:review` also builds the
// development routes (dev.html: diagnostics, inspection orbit, stats; kit.html: the Christmas component
// kit review; christmas.html: the Christmas camera/reveal demonstration; christmas-room-01.html and
// hinged-door.html: the room experiment and its door component demo) for local measurement.
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    target: 'es2022',
    outDir: mode === 'review' ? 'dist-review' : 'dist',
    rollupOptions: { input: mode === 'review' ? ['index.html', 'dev.html', 'kit.html', 'christmas.html', 'merry-christmas.html', 'christmas-room-01.html', 'hinged-door.html', 'christmas-room-08.html', 'christmas-action.html'] : ['index.html'] },
  },
}));
