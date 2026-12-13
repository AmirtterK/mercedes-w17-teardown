// Mercedes-AMG F1 W17 auto-tour: pure functions of time t (0..30s) that drive the camera, teardown layer,
// RPM and the scripted operator cursor. Peels the 2026 championship car open layer by layer:
// Full W17 -> Active Aero X-Mode -> X-Ray Packaging -> Naked Chassis & Power Unit -> M17 V6 Combustion Core
// -> 150k RPM Turbo & 350 kW MGU-K -> Hero Return.
import {RPM_MAX} from './console.js';
import {CYL, E, ORDER, psi} from './kin.js';

export const SCRIPT = [
  {t: 0.0, cam: 'hero', shell: 'body', xmode: 0, ers: 1},
  {t: 3.8, cam: 'aero', xmode: 1},
  {t: 7.2, shell: 'xray', cam: 'pu'},
  {t: 11.2, shell: 'naked', xmode: 0},
  {t: 15.4, shell: 'core', cam: 'core'},
  {t: 19.4, track: 4, rpm: [9000, 14600, 1.8]},
  {t: 23.4, cam: 'turbo'},
  {t: 26.2, shell: 'xray', cam: 'hero'},
  {t: 27.6, shell: 'body'},
];

export const DURATION = 30;

const mm = (v) => v * 0.001;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

const RPM_EV = SCRIPT.find((e) => e.rpm);
export const rpmAt = (t) => RPM_EV.rpm[0] + (RPM_EV.rpm[1] - RPM_EV.rpm[0]) * ss(RPM_EV.t, RPM_EV.t + RPM_EV.rpm[2], t);

export const trackAt = (t) => SCRIPT.filter((e) => e.track && e.t <= t).pop()?.track ?? 1;
export const shellAt = (t) => SCRIPT.filter((e) => e.shell && e.t <= t).pop()?.shell ?? 'body';
export const aeroAt = (t) => {
  let cur = 0;
  for (const e of SCRIPT) {
    if (e.xmode !== undefined && e.t <= t) {
      const k = ss(e.t, e.t + 0.85, t);
      cur = cur + (e.xmode - cur) * k;
    }
  }
  return cur;
};

export const VIEW_FN = {
  hero: (u) => ({tx: 0, ty: 0.36, tz: -0.05, az: 44 + 6 * u, el: 16 + 1.2 * u, d: 10.6, sx: 0, sy: 24}),
  aero: (u) => ({tx: 0, ty: 0.34, tz: 0.85, az: 28 + 5 * u, el: 13 + 1.5 * u, d: 7.4, sx: 0, sy: 20}),
  pu: (u) => ({tx: 0, ty: 0.21, tz: -0.82, az: 62 - 5 * u, el: 24 + 1.5 * u, d: 4.35, sx: 0, sy: 34}),
  turbo: (u) => ({tx: 0.02, ty: 0.28, tz: -0.94, az: 132 + 6 * u, el: 20 + 1.5 * u, d: 1.58, sx: 0, sy: 10}),
  core: (u) => ({tx: 0.03, ty: 0.26, tz: -0.76, az: 42 + 6 * u, el: 22 + 1.2 * u, d: 1.42, sx: 0, sy: 10}),
};

const VIEWS = SCRIPT.filter((e) => e.cam).map((e) => [e.t, e.cam]);
export const camName = (t) => VIEWS.filter(([t0]) => t0 <= t).pop()[1];

function blend(a, b, k) {
  const o = {};
  for (const key in b) {
    o[key] =
      key === 'az'
        ? a.az + ((((b.az - a.az + 540) % 360) - 180) * k)
        : a[key] + (b[key] - a[key]) * k;
  }
  const swing = Math.min(1, Math.abs(((b.az - a.az + 540) % 360) - 180) / 90);
  o.d += Math.max(0, Math.max(a.d, b.d) * 0.14 * swing) * Math.sin(Math.PI * k);
  return o;
}

export const camAt = (t, list = VIEWS) => {
  let i = 0;
  while (i < list.length - 1 && list[i + 1][0] <= t) i++;
  const view = (k, tt) => VIEW_FN[list[k][1]](tt - list[k][0]);
  const cur = view(i, t);
  if (i === 0) return cur;
  const k = ss(list[i][0], list[i][0] + 1.5, t);
  if (k >= 1) return cur;
  return blend(view(i - 1, t), cur, k);
};

export const firingNow = (th) => {
  let best = 1;
  let bp = 1e9;
  for (const c of ORDER) {
    const p = psi(c, th);
    if (p < bp) {
      bp = p;
      best = c;
    }
  }
  return best;
};

// ------------------------------------------------------------ operator cursor
const REST = [[800, 440], [720, 410], [880, 470], [760, 390]];
export function makeCursor(ui) {
  const EV = [];
  for (const e of SCRIPT) {
    if (e.t <= 0) continue;
    if (e.rpm) {
      EV.push({t: e.t, spot: ui.speedKnob(e.rpm[0] / RPM_MAX), to: ui.speedKnob(e.rpm[1] / RPM_MAX), drag: e.rpm[2]});
    } else if (e.track) {
      EV.push({t: e.t, spot: ui.foSpot(ORDER.indexOf(e.track)), drag: 0});
    } else if (e.shell && ui.shellSpot) {
      EV.push({t: e.t, spot: ui.shellSpot(e.shell), drag: 0});
    } else if (e.xmode !== undefined && ui.sysSpot) {
      EV.push({t: e.t, spot: ui.sysSpot('xmode'), drag: 0});
    } else if (e.cam && ui.camSpot) {
      EV.push({t: e.t, spot: ui.camSpot(e.cam), drag: 0});
    }
  }
  const WP = [[0, 960, 620]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.18, ...e.spot]);
    if (e.drag) {
      for (let k = 0; k <= 12; k++) {
        const tt = e.t + (k / 12) * e.drag;
        WP.push([tt + 0.02, ...ui.speedKnob(rpmAt(tt) / RPM_MAX)]);
      }
      WP.push([e.t + e.drag + 0.25, ...e.to]);
    } else {
      WP.push([e.t + 0.24, ...e.spot]);
    }
    WP.push([e.t + e.drag + 1.5, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);

  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const lin = t1 - t0 < 0.2;
    const k = lin ? clamp((t - t0) / Math.max(0.001, t1 - t0), 0, 1) : ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = lin ? 0 : Math.sin(Math.PI * k) * Math.min(22, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + Math.max(0.09, e.drag + 0.1)) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {
      x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0),
      y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0),
      press,
      ring,
      ringX: rx,
      ringY: ry,
    };
  };
}

// ------------------------------------------------------------ callouts & overlay frame
export function makeConsoleFrame(ui, st) {
  const P = (x, y, z) => st.project(mm(x), mm(y), mm(z));
  return (t, {th, cam, cyl, rpm, shell, aero, ers, cursor, since, live}) => {
    const showCall = live ? !!live.systems.callouts : true;
    const vis = ss(0.35, 0.85, since) * (showCall ? 1 : 0);
    const callouts = [];

    if (shell === 'body') {
      if (cam === 'hero') {
        callouts.push(
          {name: 'W17 Carbon Tub', sub: '3,400 MM WHEELBASE · 772 KG', at: P(160, 560, 460), label: [370, 175], w: 145, o: vis},
          {name: 'Active Wings', sub: aero > 0.5 ? 'X-MODE · LOW DRAG' : 'Z-MODE · HIGH DF', at: P(360, 880, -2360), label: [985, 185], w: 130, o: vis},
          {name: 'Pirelli P Zero · 18"', sub: '280 MM FRONT · CARBON BRAKES', at: P(-810, 350, 1610), label: [345, 405], w: 165, o: vis},
          {name: 'Pushrod Suspension', sub: 'INBOARD DAMPERS · TORSION BARS', at: P(810, 330, -1550), label: [995, 650], w: 160, o: vis},
        );
      } else if (cam === 'aero') {
        callouts.push(
          {name: '18" OZ · Pirelli P Zero', sub: '280 MM FRONT · PUSHROD SUSP', at: P(-810, 350, 1610), label: [345, 235], w: 145, o: vis},
          {name: 'Single-Flap Active Wing', sub: 'X-MODE 7° / Z-MODE 28° · 1,900 MM', at: P(360, 155, 2380), label: [945, 215], w: 155, o: vis},
          {name: 'Carbon Floor & Diffuser', sub: 'GROUND EFFECT · 2026 REGS', at: P(-420, 115, -900), label: [350, 625], w: 155, o: vis},
        );
      }
    } else if (shell === 'xray' || shell === 'naked') {
      // Ordered so the three most important PU parts lead on phones.
      callouts.push(
        {name: 'Single Turbo & Wastegates', sub: 'NO MGU-H · 150,000 RPM', at: P(0, E.turboPos[1], E.turboPos[2]), label: [985, 175], w: 155, o: vis},
        {name: '350 kW MGU-K', sub: '50:50 HYBRID · 60,000 RPM', at: P(E.mgukPos[0], E.mgukPos[1], E.mgukPos[2]), label: [345, 570], w: 145, o: vis},
        {name: 'Charge-Air Intercooler', sub: 'ABOVE PLENUM · 3.6 BAR', at: P(0, 385, -545), label: [995, 385], w: 160, o: vis},
        {name: 'Sidepod Radiators', sub: 'TWIN ANGLED FINS · M17 COOLING', at: P(310, 260, -345), label: [995, 585], w: 160, o: vis},
        {name: 'Kevlar Fuel Cell', sub: 'RACE-LEGAL BLADDER · 100 KG', at: P(0, 300, -320), label: [350, 390], w: 150, o: vis},
        {name: 'Carbon Plenum', sub: '3.6 BAR BOOST · M17 V6', at: P(0, 470, -760), label: [350, 190], w: 145, o: vis},
      );
    } else if (shell === 'core') {
      if (cam === 'turbo') {
        callouts.push(
          {name: 'Compressor Impeller', sub: '3.6 BAR BOOST · INTERCOOLED', at: P(0, E.turboPos[1], E.turboPos[2] + 68), label: [350, 195], w: 155, o: vis},
          {name: 'Exhaust Turbine & Wastegates', sub: 'INCONEL 3-INTO-1 · NO MGU-H', at: P(0, E.turboPos[1], E.turboPos[2] - 44), label: [1005, 210], w: 165, o: vis},
          {name: '350 kW MGU-K', sub: '4:1 GEARED TO CRANK', at: P(E.mgukPos[0], E.mgukPos[1], E.mgukPos[2]), label: [350, 590], w: 145, o: vis},
          {name: 'Twin Wastegate Actuators', sub: 'ELECTRONIC · NO MGU-H', at: P(-96, E.turboPos[1] + 30, E.turboPos[2] + 40), label: [1005, 560], w: 160, o: vis},
        );
      } else {
        const cy = CYL[cyl - 1];
        callouts.push(
          {name: `M17 90° V6 · CYL ${cyl}`, sub: '80 MM BORE × 53 MM STROKE', at: P(cy.bank === 'L' ? 115 : -115, E.crankY + 125, cy.z), label: [1025, 165], w: 145, o: vis},
          {name: '24V Pneumatic Heads', sub: '16.0:1 CR · 350 BAR DI', at: P(0, E.crankY + 250, E.centerZ), label: [355, 180], w: 140, o: vis},
          {name: '350 kW MGU-K', sub: '4:1 CRANK DRIVE', at: P(E.mgukPos[0], E.mgukPos[1], E.mgukPos[2]), label: [355, 595], w: 140, o: vis},
          {name: 'Intake Trumpets', sub: '24V · VARIABLE LENGTH', at: P(0, E.crankY + E.deck + 66, E.centerZ + 40), label: [350, 390], w: 145, o: vis},
          {name: 'Titanium Conrods', sub: '3 SPLIT-PIN THROWS · 53 MM', at: P(0, E.crankY + 30, E.centerZ + 80), label: [1005, 390], w: 150, o: vis},
        );
      }
    }

    const ps = psi(cyl, th);
    ui.update({
      rpm,
      rpmK: rpm / RPM_MAX,
      playText: live ? live.playText : '1 / 240 SPEED',
      playK: live ? live.playK : 0.4,
      paused: live ? live.paused : false,
      theta: th,
      psi: ps,
      cyl,
      pin: CYL[cyl - 1].pin,
      firing: firingNow(th),
      cam,
      shell,
      aero,
      ers,
      systems: live ? live.systems : {xmode: aero > 0.5 ? 1 : 0, ers: 1, callouts: 1, charts: 1},
      callouts,
      cursor,
    });
  };
}
