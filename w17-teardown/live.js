// Interactive responsive website runtime for Mercedes-AMG F1 W17 Teardown.
// Natural 3D orbit (1-finger touch / mouse drag), 2-finger pinch zoom & scroll wheel zoom,
// crisp non-drifting manual views, responsive mobile + desktop layout, and Auto Tour.
import {warmComposer} from 'teardown-kit/warm.js';
import {CAMS, createConsole, RPM_MAX, SHELLS, SYSTEMS} from './console.js';
import {aeroAt, camAt, camName, DURATION, makeConsoleFrame, makeCursor, rpmAt, SCRIPT, shellAt, trackAt, VIEW_FN} from './film.js';
import {ORDER} from './kin.js';
import {createW17Stage} from './stage.js';

const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const PLAYS = [1 / 600, 1 / 400, 1 / 240, 1 / 120, 1 / 60, 1 / 30];
const playText = (p) => `1 / ${Math.round(1 / p)} SPEED`;

const CSS = `
html,body{margin:0;width:100%;height:100%;background:#eaecf0;overflow:hidden;overscroll-behavior:none}
#app{position:fixed;inset:0;width:100%;height:100%}
#gl{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
`;

export async function runLive() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);

  const st = await createW17Stage({canvas});
  const ui = createConsole(app);
  const tourCursor = makeCursor(ui);
  const frameConsole = makeConsoleFrame(ui, st);

  const TIERS = [
    {samples: 8, ao: true, shadow: 4096, pr: 2},
    {samples: 4, ao: false, shadow: 2048, pr: 1.5},
    {samples: 2, ao: false, shadow: 1024, pr: 1},
  ];
  const light = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  let tier = light ? 2 : 0;

  const fit = () => {
    const w = Math.max(320, innerWidth);
    const h = Math.max(320, innerHeight);
    st.resize(w, h, clamp(devicePixelRatio || 1, 1, TIERS[tier].pr));
  };
  const applyTier = () => {
    st.setQuality(TIERS[tier]);
    fit();
  };
  applyTier();
  addEventListener('resize', fit);

  let T = 0;
  let th = 18;
  let wheelDeg = 0;
  let rpm = 9000;
  let rpmTarget = 9000;
  let playI = 2;
  let paused = false;
  let view = 'hero';
  let viewAt = 0;
  let cyl = 1;
  let shell = 'body';
  let aeroVal = 0;
  const sys = {xmode: 0, ers: 1, callouts: 1, charts: 1};
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.hero(0)};
  let ring = {t: -9, x: 0, y: 0};
  let hidden = false;

  const pulse = (x, y) => (ring = {t: T, x, y});
  const pulseBtn = (k) => {
    const pt = ui.spotOf(k);
    if (pt[0] > 0) pulse(pt[0], pt[1]);
  };

  const AP = {on: true, t0: 0, loop: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    AP.loop = 0;
    paused = false;
    playI = 2;
    shell = 'body';
    Object.assign(sys, {xmode: 0, ers: 1, callouts: 1, charts: 1});
    Object.assign(off, {az: 0, el: 0, k: 1});
  };

  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    view = camName(cyc);
    shell = shellAt(cyc);
    sys.xmode = aeroAt(cyc) > 0.5 ? 1 : 0;
    // Capture current camera pose offset smoothly so there is zero jump on takeover!
    const base = VIEW_FN[view](0);
    off.az = wrap(cam.az - base.az);
    off.el = cam.el - base.el;
    off.k = clamp(cam.d / Math.max(0.1, base.d), 0.35, 2.3);
    viewAt = T;
  };

  ui.tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });

  // ------------------------------------------------------------ intuitive View & Teardown switching
  const setView = (v, keepShell = false) => {
    view = v;
    viewAt = T;
    Object.assign(off, {az: 0, el: 0, k: 1});
    if (!keepShell) {
      if (v === 'core' || v === 'turbo') shell = 'core';
      else if (v === 'pu' && shell === 'body') shell = 'xray';
      else if ((v === 'hero' || v === 'aero') && shell === 'core') shell = 'body';
    }
  };

  const setShell = (k) => {
    shell = k;
    if (k === 'body' && (view === 'core' || view === 'turbo' || view === 'pu')) setView('hero', true);
    else if ((k === 'xray' || k === 'naked') && (view === 'core' || view === 'turbo' || view === 'hero')) setView('pu', true);
    else if (k === 'core' && view !== 'core' && view !== 'turbo') setView('core', true);
  };

  for (const k of CAMS) {
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulseBtn(k);
      setView(k);
    });
  }
  for (const k of SHELLS) {
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulseBtn(k);
      setShell(k);
    });
    ui.layerBtns[k].addEventListener('click', () => {
      takeOver();
      setShell(k);
    });
  }
  for (const k of SYSTEMS) {
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulseBtn(k);
      sys[k] = sys[k] ? 0 : 1;
    });
  }

  ui.btn.pause.addEventListener('click', () => {
    takeOver();
    pulseBtn('pause');
    paused = !paused;
  });
  for (const [k, d] of [['back', -15], ['fwd', 15]]) {
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulseBtn(k);
      paused = true;
      th += d;
    });
  }

  ORDER.forEach((c) => {
    ui.foBtns[c].addEventListener('click', () => {
      takeOver();
      const pt = ui.foSpotOf(ORDER.indexOf(c));
      if (pt[0] > 0) pulse(pt[0], pt[1]);
      cyl = c;
    });
  });

  ui.rpmInput.addEventListener('input', () => {
    takeOver();
    rpmTarget = clamp(Number(ui.rpmInput.value), 3000, RPM_MAX);
  });
  ui.playInput.addEventListener('input', () => {
    takeOver();
    playI = clamp(Math.round(Number(ui.playInput.value)), 0, PLAYS.length - 1);
  });

  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'aero', 3: 'pu', 4: 'turbo', 5: 'core'}[key];
    if (v) {
      takeOver();
      setView(v);
    } else if (key === ' ') {
      takeOver();
      paused = !paused;
    } else if (key === 'h') {
      hidden = !hidden;
    } else if (key === 'x') {
      takeOver();
      sys.xmode = sys.xmode ? 0 : 1;
    } else if (key === 'arrowleft') {
      takeOver();
      paused = true;
      th -= 15;
    } else if (key === 'arrowright') {
      takeOver();
      paused = true;
      th += 15;
    } else if (key === 'arrowup') {
      takeOver();
      rpmTarget = clamp(rpmTarget + 500, 3000, RPM_MAX);
    } else if (key === 'arrowdown') {
      takeOver();
      rpmTarget = clamp(rpmTarget - 500, 3000, RPM_MAX);
    } else return;
    e.preventDefault();
  });

  // ------------------------------------------------------------ Natural Orbit + 2-Finger Pinch Zoom
  const pointers = new Map();
  let lastPinchDist = null;
  let dragging = false;

  canvas.addEventListener('pointerdown', (e) => {
    takeOver();
    pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      dragging = true;
      canvas.classList.add('drag');
      lastPinchDist = null;
    } else if (pointers.size === 2) {
      dragging = false;
      const [p1, p2] = [...pointers.values()];
      lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});

    if (pointers.size === 1 && dragging) {
      // Natural OrbitControls direction: drag right rotates car right (camera azimuth decreases), drag down lifts camera
      off.az -= dx * 0.34;
      off.el = clamp(off.el + dy * 0.24, -14, 68);
      lastInput = T;
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lastPinchDist && dist > 10) {
        off.k = clamp(off.k * (lastPinchDist / dist), 0.32, 2.3);
        lastInput = T;
      }
      lastPinchDist = dist;
    }
  });

  const endPtr = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = null;
    if (pointers.size === 0) {
      dragging = false;
      canvas.classList.remove('drag');
    }
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.32, 2.3);
    },
    {passive: false},
  );

  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};

  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;

    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 0.6) {
        perf.sum += dt;
        perf.n++;
        if (perf.sum >= 0.5 && perf.n >= 6) {
          perf.slow = perf.sum / perf.n > 0.025 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= (perf.age < 6 ? 1 : 2)) {
            tier++;
            applyTier();
            Object.assign(perf, {age: 0, slow: 0});
          }
        }
      }
    }

    let tgt;
    let cursor;
    let since;
    const isMob = innerWidth <= 860;

    if (AP.on) {
      const c = T - AP.t0;
      const loop = Math.floor(c / DURATION);
      const cyc = c - loop * DURATION;
      if (loop > AP.loop) AP.loop = loop;
      view = camName(cyc);
      cyl = trackAt(cyc);
      shell = shellAt(cyc);
      aeroVal = aeroAt(cyc);
      sys.xmode = aeroVal > 0.5 ? 1 : 0;
      rpmTarget = rpmAt(cyc);
      tgt = camAt(cyc);
      const t0 = SCRIPT.filter((e) => e.cam && e.t <= cyc).pop().t;
      since = cyc - t0;
      cursor = tourCursor(cyc);
      if (AP.loop > 0 && cyc < 0.8) {
        const end = tourCursor(DURATION - 0.01);
        const k = ss(0, 0.8, cyc);
        cursor = {...cursor, x: end.x + (cursor.x - end.x) * k, y: end.y + (cursor.y - end.y) * k};
      }
    } else {
      if (T - lastInput > IDLE) startTour();
      since = T - viewAt;
      // Freeze u=0 in manual mode so camera NEVER drifts away while inspecting/orbiting!
      tgt = {...VIEW_FN[view](0)};
      tgt.az += off.az;
      tgt.el = clamp(tgt.el + off.el, 4, 80);
      tgt.d *= off.k;
      aeroVal += ((sys.xmode ? 1 : 0) - aeroVal) * (1 - Math.exp(-dt / 0.25));
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }

    // Mobile portrait framing compensation: pull back slightly and lift above bottom dock
    if (isMob) {
      tgt.d *= innerWidth < innerHeight ? 1.24 : 1.05;
      tgt.sy = (tgt.sy ?? 0) + 52;
    }

    rpm += (rpmTarget - rpm) * (1 - Math.exp(-dt / 0.3));
    if (!paused) {
      th += (rpm / 60) * 360 * dt * PLAYS[playI];
      wheelDeg += 380 * dt * (rpm / 9000);
    }

    // Snappy tracking while dragging, smooth glide on view transitions
    const tau = dragging ? 0.06 : AP.on ? 0.18 : 0.22;
    const k = 1 - Math.exp(-dt / tau);
    cam.az += wrap(tgt.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd', 'sx', 'sy']) cam[key] += (tgt[key] - cam[key]) * k;

    st.frame(th, {...cam, az: cam.az * D2R, el: cam.el * D2R}, {
      aero: aeroVal,
      shell,
      ersBoost: sys.ers,
      solo: -1,
      chargeOn: true,
      wheelSpinDeg: wheelDeg,
    });

    ui.root.style.display = hidden ? 'none' : '';
    for (const n of ui.root.querySelectorAll('[data-g="charts"]')) n.style.visibility = sys.charts ? '' : 'hidden';
    frameConsole(T, {
      th,
      cam: view,
      cyl,
      rpm,
      shell,
      aero: aeroVal,
      ers: sys.ers,
      cursor,
      since,
      live: {
        systems: {...sys},
        paused,
        playText: playText(PLAYS[playI]),
        playK: playI / (PLAYS.length - 1),
        playI,
      },
    });

    if (ui.tourChip.classList.contains('on') !== AP.on || !ui.tourChip.firstChild) {
      ui.tourChip.classList.toggle('on', AP.on);
      ui.tourChip.innerHTML = AP.on ? '<i></i>AUTO TOUR · CLICK TO TAKE OVER' : '▶ RESUME TOUR';
    }
    if (!window.SIM_SHOWN) {
      window.SIM_SHOWN = true;
      dispatchEvent(new Event('simframe'));
    }
    requestAnimationFrame(frame);
  };

  warmComposer(st.renderer, st.composer, st.scene, st.camera).then(() => requestAnimationFrame(frame));
  window.LIVE = {
    st,
    cam,
    startTour,
    takeOver,
    get tier() {
      return tier;
    },
    get T() {
      return T;
    },
  };
}
