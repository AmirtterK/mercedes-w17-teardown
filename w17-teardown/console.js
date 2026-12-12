// Telemetry & Teardown Console for Mercedes-AMG F1 W17 E PERFORMANCE (fixed 1600x900 layout).
// Left: Title, RPM & 50:50 Hybrid Split, Teardown Layer Stack, 90° V6 Crank & MGU-K Schematic, Transport.
// Right: Cylinder & Aero State, P-V Indicator Diagram (16.0:1 CR), 50:50 Hybrid Power Curve, View/Layer/System Toggles.
// Center: Charge & Energy Legend, V6 Firing Order (1-4-3-6-5-2), Callouts with leader lines, Operator Cursor.
import {CAR, E, ORDER, PIN_PAIRS, pistonFrac, pressure, puTelemetry, STROKES, volume} from './kin.js';

export const C = {
  ink: '#15181c',
  mute: '#767c85',
  faint: '#c4c8ce',
  line: '#dfe2e6',
  panel: 'rgba(248, 249, 250, 0.94)',
  teal: '#009b8f',
  tealBright: '#00c4b3',
  blue: '#3685d8',
  grey: '#5d6670',
  orange: '#ea6020',
  exh: '#8b8f95',
};

export const CAMS = ['hero', 'aero', 'pu', 'turbo', 'core'];
export const SHELLS = ['body', 'xray', 'naked', 'core'];
export const SYSTEMS = ['xmode', 'ers', 'callouts', 'charts'];
export const RPM_MAX = 15000;

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.pn{position:absolute;background:${C.panel};border:1px solid ${C.line};box-shadow:0 1px 2px rgba(20,22,26,.04)}
.cp{font-size:9.8px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;white-space:nowrap}
.mu{color:${C.mute}}
.tb{position:absolute;height:20px;padding:0 7px;display:flex;align-items:center;justify-content:center;font-size:8.8px;font-weight:600;letter-spacing:.9px;text-transform:uppercase;border:1px solid ${C.line};background:#fff;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap;background:rgba(248,249,250,.92);border:1px solid ${C.line};padding:4px 8px;box-shadow:0 1px 2px rgba(20,22,26,.05)}
.call b{display:block;font-size:12px;font-weight:700;letter-spacing:.1px}
.call span{display:block;font-size:8.8px;font-weight:600;letter-spacing:1.3px;color:${C.mute};text-transform:uppercase;margin-top:2px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.teal};opacity:0;z-index:49}
`;

const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };

  // ------------------------------------------------------------ top-left: car title, RPM, 50:50 power split
  add(`<div style="position:absolute;left:35px;top:30px;width:48px;height:3px;background:${C.teal}"></div>`);
  add(`<div style="position:absolute;left:35px;top:42px;font-size:22px;font-weight:800;letter-spacing:-.3px">Mercedes-AMG <span style="color:${C.teal}">W17</span></div>`);
  add(`<div class="cp" style="position:absolute;left:35px;top:72px;font-weight:600;letter-spacing:1.4px;font-size:9px">2026 CHAMPION &nbsp;•&nbsp; M17 1.6L V6 &nbsp;•&nbsp; 350 KW MGU-K</div>`);

  const rpmBig = add(`<div style="position:absolute;left:33px;top:94px;font-size:50px;font-weight:800;letter-spacing:-2.8px;color:${C.teal};line-height:1"></div>`);
  add(`<div style="position:absolute;left:244px;top:128px;font-size:10.5px;font-weight:600;color:${C.mute}">15,000</div>`);
  add(`<div style="position:absolute;left:35px;top:150px;width:248px;height:8px;background:#e5e7eb"></div>`);
  const rpmFill = add(`<div style="position:absolute;left:35px;top:150px;height:8px;background:${C.teal}"></div>`);
  add(`<div class="cp mu" style="position:absolute;left:35px;top:163px;font-size:8.6px">0 RPM</div>`);
  const totalPwr = add(`<div class="cp" style="position:absolute;right:${1600 - 283}px;top:163px;font-size:9px;font-weight:700;color:${C.ink}"></div>`);

  // 50:50 Hybrid Split Bar
  add(`<div class="cp mu" style="position:absolute;left:35px;top:186px;font-size:8.5px">50:50 HYBRID SPLIT (ICE + MGU-K)</div>`);
  add(`<div style="position:absolute;left:35px;top:202px;width:248px;height:7px;background:#e5e7eb"></div>`);
  const iceBar = add(`<div style="position:absolute;left:35px;top:202px;height:7px;background:${C.ink}"></div>`);
  const mgukBar = add(`<div style="position:absolute;top:202px;height:7px;background:${C.tealBright}"></div>`);
  const splitLabel = add(`<div class="cp" style="position:absolute;left:35px;top:214px;font-size:8.5px;font-weight:600;color:${C.mute}"></div>`);

  // ------------------------------------------------------------ mid-left 1: Teardown Depth Stack
  add(`<div class="pn" style="left:35px;top:242px;width:248px;height:142px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:253px;font-weight:700">TEARDOWN LAYER</div>`);
  const layerTag = add(`<div class="cp" style="position:absolute;right:${1600 - 272}px;top:253px;color:${C.teal};font-weight:700"></div>`);
  const layerStack = add(`<div style="position:absolute;left:46px;top:276px;width:226px"></div>`);

  // ------------------------------------------------------------ mid-left 2: 90° V6 Crank & MGU-K Schematic
  add(`<div class="pn" style="left:35px;top:394px;width:248px;height:212px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:405px;font-weight:700">90° V6 CRANK &amp; MGU-K</div>`);
  add(`<div class="cp mu" style="position:absolute;right:${1600 - 272}px;top:405px;font-weight:500">80 × 53 MM</div>`);
  const v6Svg = add(`<svg style="position:absolute;left:46px;top:422px" width="226" height="148"></svg>`);
  add(`<div style="position:absolute;left:46px;top:574px;width:226px;height:1px;background:${C.line}"></div>`);
  const mgukLine = add(`<div style="position:absolute;left:46px;top:582px;font-size:9.3px;color:${C.mute};font-family:'JetBrains Mono',monospace"></div>`);

  // ------------------------------------------------------------ bottom-left: Transport
  add(`<div class="pn" style="left:35px;top:768px;width:259px;height:114px"></div>`);
  const btn = {};
  btn.pause = add(`<div class="tb" style="left:45px;top:777px;width:99px;height:26px;background:${C.teal};color:#fff;border-color:${C.teal};font-size:9.5px">❚❚ &nbsp;PAUSE</div>`);
  btn.back = add(`<div class="tb" style="left:149px;top:777px;width:66px;height:26px;font-size:9.5px">−15°</div>`);
  btn.fwd = add(`<div class="tb" style="left:219px;top:777px;width:66px;height:26px;font-size:9.5px">+15°</div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:814px;font-weight:500">ENGINE RPM</div>`);
  const speedVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:814px;font-weight:700"></div>`);
  const SL = {x: 46, w: 238};
  add(`<div style="position:absolute;left:${SL.x}px;top:832px;width:${SL.w}px;height:2px;background:#dfe2e6"></div>`);
  const speedKnob = add(`<div style="position:absolute;top:827px;width:9px;height:11px;margin-left:-4.5px;background:${C.teal}"></div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:848px;font-weight:500">PLAYBACK</div>`);
  const playVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:848px;font-weight:700"></div>`);
  add(`<div style="position:absolute;left:${SL.x}px;top:866px;width:${SL.w}px;height:2px;background:#dfe2e6"></div>`);
  const playKnob = add(`<div style="position:absolute;top:861px;width:9px;height:11px;margin-left:-4.5px;background:${C.teal}"></div>`);

  // ------------------------------------------------------------ top-center: Legend
  add(`<div class="cp" style="position:absolute;left:560px;top:34px;display:flex;gap:15px;font-weight:600;font-size:9.4px">
    ${[
      ['AIR & FUEL', C.blue],
      ['COMPRESSED', C.grey],
      ['IGNITION', C.orange],
      ['EXHAUST', C.exh],
      ['MGU-K 350KW', C.tealBright],
    ]
      .map(([n, c]) => `<span><i style="display:inline-block;width:14px;height:3px;background:${c};vertical-align:middle;margin-right:6px"></i>${n}</span>`)
      .join('')}</div>`);

  // ------------------------------------------------------------ top-right: Cylinder, Pressure, Active Aero & Turbo
  add(`<div class="pn" style="left:1312px;top:34px;width:252px;height:242px"></div>`);
  const cylName = add(`<div class="cp" style="position:absolute;left:1324px;top:45px;font-weight:600"></div>`);
  const cylCrank = add(`<div class="cp mu" style="position:absolute;right:${1600 - 1552}px;top:45px;font-weight:600"></div>`);
  const strokeBig = add(`<div style="position:absolute;left:1324px;top:60px;font-size:24px;font-weight:800"></div>`);
  const strokeList = add(`<div style="position:absolute;left:1324px;top:94px"></div>`);
  add(`<div style="position:absolute;left:1324px;top:162px;width:228px;height:1px;background:${C.line}"></div>`);
  const barBig = add(`<div style="position:absolute;left:1323px;top:168px;font-size:34px;font-weight:800;letter-spacing:-1.4px;color:${C.teal};line-height:1"></div>`);
  const barUnit = add(`<div style="position:absolute;top:174px;font-size:9.5px;font-weight:600;letter-spacing:1px;line-height:1.3">BAR<br><span style="color:${C.mute}">16.0:1 CR</span></div>`);
  add(`<div style="position:absolute;left:1324px;top:210px;width:228px;height:5px;background:#e5e7eb"></div>`);
  const barFill = add(`<div style="position:absolute;left:1324px;top:210px;height:5px;background:${C.teal}"></div>`);
  const aeroTurboLine = add(`<div style="position:absolute;left:1324px;top:224px;width:228px;font-size:9px;font-weight:600;line-height:1.45;color:${C.mute}"></div>`);

  // ------------------------------------------------------------ mid-right 1: P-V Indicator Diagram
  add(`<div class="pn" data-g="charts" style="left:1312px;top:286px;width:252px;height:162px"></div>`);
  add(`<div class="cp" data-g="charts" style="position:absolute;left:1324px;top:297px;font-weight:700">INDICATOR DIAGRAM</div>`);
  const idCyl = add(`<div class="cp mu" data-g="charts" style="position:absolute;right:${1600 - 1552}px;top:297px;font-weight:600"></div>`);
  const idSvg = add(`<svg data-g="charts" style="position:absolute;left:1320px;top:314px" width="236" height="128"></svg>`);

  // ------------------------------------------------------------ mid-right 2: 50:50 Power Curve
  add(`<div class="pn" data-g="charts" style="left:1312px;top:458px;width:252px;height:166px"></div>`);
  add(`<div class="cp" data-g="charts" style="position:absolute;left:1324px;top:469px;font-weight:700">M17 POWER CURVE</div>`);
  add(`<div class="cp mu" data-g="charts" style="position:absolute;right:${1600 - 1552}px;top:469px;font-weight:600">750 KW MAX</div>`);
  const pwrSvg = add(`<svg data-g="charts" style="position:absolute;left:1320px;top:488px" width="236" height="130"></svg>`);

  // ------------------------------------------------------------ bottom-right: View / Teardown / System Controls
  add(`<div class="pn" style="left:1296px;top:716px;width:268px;height:166px"></div>`);
  const group = (title, keys, y, labels) => {
    add(`<div class="cp mu" style="position:absolute;left:1306px;top:${y}px;font-weight:600">${title}</div>`);
    let x = 1306;
    let yy = y + 15;
    keys.forEach((k) => {
      const w = Math.round(labels[k].length * 6.3 + 14);
      if (x + w > 1558) {
        x = 1306;
        yy += 22;
      }
      btn[k] = add(`<div class="tb" style="left:${x}px;top:${yy}px;width:${w}px">${labels[k]}</div>`);
      x += w + 4;
    });
  };
  const L = {
    hero: 'HERO',
    aero: 'AERO',
    pu: 'PU BAY',
    turbo: 'TURBO',
    core: 'CORE',
    body: 'BODY',
    xray: 'X-RAY',
    naked: 'NAKED',
    xmode: 'X-MODE',
    ers: 'ERS BOOST',
    callouts: 'CALLOUTS',
    charts: 'CHARTS',
  };
  group('VIEW', CAMS, 724, L);
  group('TEARDOWN', SHELLS, 770, L);
  group('SYSTEMS', SYSTEMS, 816, L);

  // ------------------------------------------------------------ bottom-center: V6 Firing Order
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:794px;text-align:center;font-weight:600"><span style="color:${C.ink}">V6 FIRING ORDER</span> &nbsp;— &nbsp;CLICK CYLINDER TO TRACK</div>`);
  const fo = add(`<svg style="position:absolute;left:670px;top:814px" width="260" height="36"></svg>`);
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:853px;text-align:center;font-weight:500">90° EVEN-FIRE SPLIT-PIN &nbsp;·&nbsp; 1 POWER STROKE EVERY 120°</div>`);
  add(`<div class="cp" style="position:absolute;left:0;right:0;top:874px;text-align:center;font-weight:500;color:${C.faint}">DRAG TO ORBIT &nbsp;·&nbsp; SCROLL TO ZOOM &nbsp;·&nbsp; H HIDES CONSOLE</div>`);

  // ------------------------------------------------------------ callouts & operator cursor
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);

  const centre = (n) => {
    const r = n.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const foSpot = (i) => [670 + 25 + i * 42, 814 + 18];
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const knobX = (v) => SL.x + v * SL.w;

  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  return {
    spots,
    foSpot,
    speedKnob: (v) => [knobX(v), 832],
    playKnob: (v) => [knobX(v), 866],
    btn,
    root: ui,
    update(s) {
      const tel = puTelemetry(s.rpm, s.ers ? 1 : 0, s.aero);
      rpmBig.textContent = Math.round(s.rpm).toLocaleString('en-US');
      rpmFill.style.width = `${((s.rpm / RPM_MAX) * 248).toFixed(1)}px`;
      totalPwr.innerHTML = `${Math.round(tel.totalKw)} KW <span style="color:${C.mute}">(${Math.round(tel.totalHp)} HP)</span>`;

      const iceW = (tel.iceKw / 750) * 248;
      const mgukW = (tel.mgukKw / 750) * 248;
      iceBar.style.width = `${iceW.toFixed(1)}px`;
      mgukBar.style.left = `${(35 + iceW).toFixed(1)}px`;
      mgukBar.style.width = `${mgukW.toFixed(1)}px`;
      splitLabel.innerHTML = `ICE <b style="color:${C.ink}">${Math.round(tel.iceKw)} kW</b> &nbsp;·&nbsp; MGU-K <b style="color:${C.teal}">${Math.round(tel.mgukKw)} kW</b>`;

      speedVal.textContent = `${Math.round(s.rpm).toLocaleString('en-US')} RPM`;
      speedKnob.style.left = `${knobX(s.rpmK).toFixed(1)}px`;
      playVal.textContent = s.playText;
      playKnob.style.left = `${knobX(s.playK).toFixed(1)}px`;
      btn.pause.innerHTML = s.paused ? '▶ &nbsp;PLAY' : '❚❚ &nbsp;PAUSE';

      // Teardown depth stack
      const layers = [
        ['body', '01 · AERO SHELL & LIVERY', '3,400 MM WB · ACTIVE WINGS'],
        ['xray', '02 · X-RAY PACKAGING', 'RADIATORS · ES BATTERY · FUEL'],
        ['naked', '03 · CHASSIS SPINE & PU', 'M17 V6 · TURBO · 8-SPD GBX'],
        ['core', '04 · V6 COMBUSTION CORE', 'GLASS HEADS · 24 VALVES · 60K MGU-K'],
      ];
      const li = layers.findIndex(([k]) => k === s.shell);
      layerTag.textContent = `${li + 1} / 4`;
      layerStack.innerHTML = layers
        .map(([k, title, sub], idx) => {
          const act = k === s.shell;
          const col = act ? C.teal : idx < li ? C.ink : C.mute;
          return `<div style="display:flex;align-items:center;gap:8px;height:25px;border-left:2px solid ${act ? C.teal : C.line};padding-left:8px;margin-bottom:2px">
            <div><div style="font-size:9px;font-weight:${act ? 700 : 600};color:${col};letter-spacing:.6px">${title}</div>
            <div style="font-size:7.6px;color:${C.mute};letter-spacing:.8px">${sub}</div></div></div>`;
        })
        .join('');

      // 90° V6 Crank & MGU-K schematic
      {
        const cx = 92;
        const cy = 76;
        const R = 34;
        let h = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.line}"/>`;
        for (const sgn of [-1, 1]) {
          const a = (-90 + sgn * 45) * (Math.PI / 180);
          const bx = cx + Math.cos(a) * 62;
          const by = cy + Math.sin(a) * 62;
          h += `<line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${C.faint}" stroke-dasharray="3 3"/>
            <g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${sgn * 45})">
            <rect x="-9" y="-11" width="18" height="14" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/></g>`;
        }
        PIN_PAIRS.forEach((pp) => {
          const a = ((s.theta + pp.phL) * Math.PI) / 180;
          const x = cx + Math.sin(a) * R;
          const y = cy - Math.cos(a) * R;
          const lit = pp.pin === s.pin;
          h += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.ink}" stroke-width="1"/>
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.5" fill="${lit ? C.teal : '#fff'}" stroke="${lit ? C.teal : C.ink}" stroke-width="1.3"/>
            <text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="7.5" text-anchor="middle" fill="${lit ? '#fff' : C.ink}" font-weight="700">${pp.label}</text>`;
        });
        h += `<circle cx="${cx}" cy="${cy}" r="5.5" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/>`;
        // MGU-K gear circle on right side
        const mx = 186;
        const my = 76;
        const ma = (s.theta * E.mgukRatio * Math.PI) / 180;
        h += `<circle cx="${mx}" cy="${my}" r="22" fill="${s.ers ? 'rgba(0,196,179,.12)' : '#fff'}" stroke="${s.ers ? C.teal : C.ink}" stroke-width="1.5"/>
          <line x1="${mx}" y1="${my}" x2="${(mx + Math.sin(ma) * 18).toFixed(1)}" y2="${(my - Math.cos(ma) * 18).toFixed(1)}" stroke="${C.teal}" stroke-width="2"/>
          <text x="${mx}" y="${my + 34}" font-size="7.6" text-anchor="middle" fill="${C.ink}" font-weight="700">MGU-K 4:1</text>
          <line x1="${cx + R}" y1="${cy}" x2="${mx - 22}" y2="${my}" stroke="${C.faint}" stroke-dasharray="2 2"/>`;
        v6Svg.innerHTML = h;
        mgukLine.innerHTML = `MGU-K <b style="color:${C.teal}">${Math.round(tel.mgukRpm).toLocaleString('en-US')}</b> RPM &nbsp;·&nbsp; NO MGU-H`;
      }

      // Cylinder & Aero state
      const ph = s.psi;
      const stroke = STROKES[Math.floor((((ph % 720) + 720) % 720) / 180)];
      cylName.innerHTML = `CYLINDER <b>${s.cyl}</b>`;
      cylCrank.innerHTML = `<b style="color:${C.ink}">${Math.round(((ph % 720) + 720) % 720)}°</b> CRANK`;
      strokeBig.textContent = stroke.charAt(0) + stroke.slice(1).toLowerCase();
      strokeBig.style.color = stroke === 'POWER' ? C.teal : C.ink;
      strokeList.innerHTML = ['INTAKE', 'COMPRESSION', 'POWER', 'EXHAUST']
        .map(
          (n) =>
            `<div class="cp" style="height:16px;display:flex;align-items:center;gap:9px;font-weight:500;color:${n === stroke ? C.ink : C.mute}"><i style="display:block;width:28px;height:2px;background:${n === stroke ? C.teal : C.line}"></i>${n}</div>`,
        )
        .join('');
      const bar = pressure(ph);
      barBig.textContent = bar < 10 ? bar.toFixed(1) : Math.round(bar);
      barUnit.style.left = `${1328 + barBig.getBoundingClientRect().width + 8}px`;
      barFill.style.width = `${Math.min(228, (bar / 120) * 228).toFixed(1)}px`;
      aeroTurboLine.innerHTML = `AERO <b style="color:${C.ink}">${s.aero > 0.5 ? 'X-MODE' : 'Z-MODE'}</b> (${tel.frontFlapDeg.toFixed(0)}°/${tel.rearFlapDeg.toFixed(0)}°) · ${Math.round(tel.speedKmh)} KM/H<br>TURBO <b style="color:${C.ink}">${Math.round(tel.turboRpm / 1000)}k RPM</b> · DF ${tel.downforceKn.toFixed(1)} kN`;

      // P-V Indicator Diagram
      {
        idCyl.innerHTML = `CYL <b style="color:${C.ink}">${s.cyl}</b>`;
        const W = 236;
        const X = (v) => 22 + ((v - 1) / (E.cr - 1)) * (W - 34);
        const Y = (p) => 104 - Math.min(1, p / 125) * 88;
        let loop = '';
        for (let d = 0; d <= 720; d += 3) loop += `${d ? 'L' : 'M'}${X(volume(d)).toFixed(1)} ${Y(pressure(d)).toFixed(1)}`;
        let h = `<text x="2" y="12" font-size="6.5" fill="${C.mute}">bar</text>
          <text x="16" y="${Y(100) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">100</text>
          <text x="16" y="${Y(50) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">50</text>
          <text x="16" y="${Y(0) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">0</text>
          <line x1="${X(1)}" x2="${X(E.cr)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width=".8"/>
          <line x1="${X(1)}" x2="${X(1)}" y1="${Y(122)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width=".8"/>
          <path d="${loop} Z" fill="rgba(0,155,143,.13)" stroke="${C.ink}" stroke-width="1.3"/>
          <circle cx="${X(volume(ph)).toFixed(1)}" cy="${Y(pressure(ph)).toFixed(1)}" r="3.2" fill="${C.teal}"/>
          <text x="${X(1)}" y="${Y(0) + 11}" font-size="6.5" fill="${C.mute}">TDC</text>
          <text x="${X(E.cr)}" y="${Y(0) + 11}" font-size="6.5" text-anchor="end" fill="${C.mute}">BDC (16:1)</text>`;
        idSvg.innerHTML = h;
      }

      // 50:50 Hybrid Power Curve vs RPM
      {
        const W = 236;
        const X = (r) => 22 + ((r - 3000) / (RPM_MAX - 3000)) * (W - 32);
        const Y = (kw) => 106 - (kw / 780) * 90;
        let icePath = '';
        let totPath = '';
        for (let r = 3000; r <= RPM_MAX; r += 300) {
          const t = puTelemetry(r, s.ers ? 1 : 0, s.aero);
          const cmd = r === 3000 ? 'M' : 'L';
          icePath += `${cmd}${X(r).toFixed(1)} ${Y(t.iceKw).toFixed(1)}`;
          totPath += `${cmd}${X(r).toFixed(1)} ${Y(t.totalKw).toFixed(1)}`;
        }
        const xr = X(s.rpm);
        let h = `<text x="16" y="${Y(750) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">750</text>
          <text x="16" y="${Y(400) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">400</text>
          <text x="16" y="${Y(0) + 2}" font-size="6.5" text-anchor="end" fill="${C.mute}">0</text>
          <line x1="${X(3000)}" x2="${X(RPM_MAX)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width=".8"/>
          <path d="${icePath}" fill="none" stroke="${C.ink}" stroke-width="1.3" stroke-dasharray="3 2"/>
          <path d="${totPath}" fill="none" stroke="${C.teal}" stroke-width="2"/>
          <line x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${Y(760)}" y2="${Y(0)}" stroke="${C.teal}" stroke-width="1.2"/>
          <circle cx="${xr.toFixed(1)}" cy="${Y(tel.totalKw).toFixed(1)}" r="3.2" fill="${C.teal}"/>
          <text x="${X(3000)}" y="${Y(0) + 11}" font-size="6.5" fill="${C.mute}">3k</text>
          <text x="${X(9000)}" y="${Y(0) + 11}" font-size="6.5" text-anchor="middle" fill="${C.mute}">9k</text>
          <text x="${X(15000)}" y="${Y(0) + 11}" font-size="6.5" text-anchor="end" fill="${C.mute}">15k RPM</text>`;
        pwrSvg.innerHTML = h;
      }

      // V6 Firing Order 1-4-3-6-5-2
      {
        let h = '';
        ORDER.forEach((c, i) => {
          const x = 25 + i * 42;
          if (i) h += `<line x1="${x - 30}" x2="${x - 12}" y1="18" y2="18" stroke="${C.faint}"/>`;
          const firing = c === s.firing;
          const tracked = c === s.cyl;
          h += `<circle cx="${x}" cy="18" r="11.5" fill="${firing ? 'rgba(0,155,143,.75)' : '#fff'}" stroke="${tracked ? C.teal : C.faint}" stroke-width="${tracked ? 2 : 1}"/>`;
          if (tracked) h += `<circle cx="${x}" cy="18" r="15" fill="none" stroke="${C.teal}" stroke-width=".9" opacity=".6"/>`;
          h += `<text x="${x}" y="22" font-size="10.5" text-anchor="middle" font-weight="700" fill="${firing ? '#fff' : C.ink}">${c}</text>`;
        });
        fo.innerHTML = h;
      }

      // Buttons active state
      for (const k of CAMS) {
        const on = s.cam === k;
        btn[k].style.background = on ? C.ink : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.ink : C.line;
      }
      for (const k of SHELLS) {
        const on = s.shell === k;
        btn[k].style.background = on ? C.ink : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.ink : C.line;
      }
      for (const k of SYSTEMS) {
        const on = !!s.systems[k];
        btn[k].style.background = on ? C.teal : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.teal : C.line;
      }

      // Callout leaders
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${lx.toFixed(1)},${(ly + 16).toFixed(1)} ${(lx + c.w).toFixed(1)},${(ly + 16).toFixed(1)}" fill="none" stroke="${C.mute}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 10).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
