// Boot overlay wiring. Deliberately free of three.js so it can run before the
// 3D bundle evaluates, and so the static markup in index.html can paint instantly.
const byId = (id) => document.getElementById(id);
let finished = false;

export function bootStatus(text) {
  const node = byId('bootStatus');
  if (node) node.textContent = text;
}

// `bytes` are decompressed bytes received; `total` is the known on-disk size of
// the GLB (Brotli responses have no Content-Length, so the bar needs the target).
export function bootBytes(bytes, total = 0) {
  const meta = byId('bootMeta');
  if (meta) meta.textContent = `${(bytes / 1048576).toFixed(1)} MB`;
  const bar = byId('bootBar');
  if (bar && total > 0) {
    bar.classList.remove('pending');
    const fill = bar.firstElementChild;
    if (fill) fill.style.width = `${Math.min(100, Math.max(4, (bytes / total) * 100)).toFixed(1)}%`;
  }
}

export function bootDone() {
  if (finished) return;
  finished = true;
  const root = byId('boot');
  if (root) {
    const bar = byId('bootBar');
    if (bar) {
      bar.classList.remove('pending');
      const fill = bar.firstElementChild;
      if (fill) fill.style.width = '100%';
    }
    root.classList.add('done');
    root.setAttribute('aria-busy', 'false');
    setTimeout(() => root.remove(), 700);
  }
}

export function bootFail(message) {
  finished = true;
  const root = byId('boot');
  if (root) {
    root.classList.remove('done');
    root.classList.add('fail');
  }
  bootStatus(message || 'Could not start the 3D teardown. WebGL 2 is required.');
}

// The live app dispatches this once the first WebGL frame has been presented.
addEventListener('simframe', bootDone, {once: true});
