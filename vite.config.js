import {defineConfig} from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    assetsInlineLimit: 0, // never inline the 15 MB GLB (or fonts) into the JS bundle
    chunkSizeWarningLimit: 1500, // three.js + post-processing is ~1 MB minified; that's expected
  },
});