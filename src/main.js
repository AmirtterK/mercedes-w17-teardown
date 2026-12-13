import {bootFail} from './boot.js';
import {runLive} from './live.js';

runLive().catch((err) => {
  console.error(err);
  bootFail('Could not start the 3D teardown. WebGL 2 is required, so try a recent Chrome, Edge, Safari or Firefox.');
  if (!document.getElementById('boot')) {
    const app = document.getElementById('app');
    if (app) {
      app.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;font:14px/1.5 Inter,system-ui,sans-serif;color:#222;text-align:center;padding:24px';
      app.textContent = 'Could not start the 3D teardown. WebGL 2 is required, so try a recent Chrome, Edge, Safari or Firefox.';
    }
  }
});
