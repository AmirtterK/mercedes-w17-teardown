# Mercedes-AMG F1 W17 · Interactive Teardown

Live 3D teardown of the 2026 Mercedes-AMG F1 W17 and its 1.6 L M17 V6 power unit, built with Three.js.
Peel the car apart (body, X-ray, naked, combustion core), orbit with mouse or touch, scrub RPM, and watch the
firing order. An auto-tour runs until you take over.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
npm run preview
```

Deploys to Vercel as a static Vite site (see `vercel.json`); no server or environment variables needed.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Page shell + fonts |
| `src/live.js` | Runtime: input, auto-tour, quality tiers |
| `src/stage.js` | Renderer, lighting, post-processing |
| `src/car.js` | W17 GLB loader + procedural M17 power unit |
| `src/engine-detail.js` | Engine realism pack (materials, block, valve gear, turbo, hoses) |
| `src/kin.js` | Engine kinematics (firing order, valve lift, pressure) |
| `src/aero.js` | Aero surfaces and procedural textures |
| `src/console.js` | HUD / telemetry UI |
| `src/tour.js` | Auto-tour script and callouts |
| `src/assets/w17_web.glb` | Optimised W17 model (served as a hashed static asset) |