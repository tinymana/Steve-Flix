import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base: the same build works at a domain root, under /Steve-Flix/ on GitHub Pages, or from a sub-folder.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2600,
    rollupOptions: { input: { site: resolve(import.meta.dirname, 'index.html'), play: resolve(import.meta.dirname, 'play/index.html') } },
  },
});
