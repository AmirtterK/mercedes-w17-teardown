import {defineConfig} from 'vite';

// The model is the single biggest request on first load, and it is emitted with
// a content hash, so the document cannot reference it until the build knows the
// name. This injects the preload link at build time so the GLB starts streaming
// in parallel with the JS bundle instead of after it.
const preloadModel = () => ({
  name: 'preload-w17-model',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      const file = Object.keys(ctx.bundle || {}).find((f) => /assets\/w17_web-.*\.glb$/.test(f));
      if (!file) return html;
      return html.replace(
        '</head>',
        `  <link rel="preload" href="/${file}" as="fetch" type="model/gltf-binary" crossorigin="use-credentials" />\n</head>`,
      );
    },
  },
});

export default defineConfig({
  plugins: [preloadModel()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0, // never inline the model (or fonts) into the JS bundle
    chunkSizeWarningLimit: 1500, // three.js + post-processing is ~1 MB minified; that's expected
  },
});
