// Responsive Glassmorphic Telemetry & Teardown Console for Mercedes-AMG F1 W17 E PERFORMANCE.
// Works seamlessly across desktop, laptop, tablet, and mobile portrait/landscape viewports.
import {E, ORDER, PIN_PAIRS, pressure, puTelemetry, STROKES, volume} from './kin.js';

export const C = {
  ink: '#10141a',
  sub: '#47505c',
  mute: '#5f6875',
  faint: '#cbd2da',
  line: 'rgba(15, 23, 42, 0.10)',
  panel: 'rgba(255, 255, 255, 0.88)',
  teal: '#009b8f',
  tealBright: '#00c4b3',
  blue: '#2f7ed8',
  grey: '#5d6670',
  orange: '#e85d1a',
  exh: '#7c848f',
};

export const CAMS = ['hero', 'aero', 'pu', 'turbo', 'core'];
export const SHELLS = ['body', 'xray', 'naked', 'core'];
export const SYSTEMS = ['xmode', 'ers', 'callouts', 'charts'];
export const RPM_MAX = 15000;

const CSS = `
#app{font-family:Inter,system-ui,-apple-system,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:fixed;inset:0;pointer-events:none;z-index:10;overflow:hidden}
.pn{background:${C.panel};backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid ${C.line};border-radius:10px;box-shadow:0 4px 18px rgba(15,23,42,.06);pointer-events:auto}
.cp{font-size:10.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;white-space:nowrap}
.mu{color:${C.mute}}
.tb{height:28px;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;border:1px solid ${C.line};border-radius:6px;background:#fff;color:${C.ink};white-space:nowrap;cursor:pointer;pointer-events:auto;transition:background .15s,color .15s,border-color .15s,transform .1s;user-select:none}
.tb:hover{background:#f3f5f8}
.tb:active{transform:scale(.97)}

/* Desktop HUD grid zones */
.hud-left{position:absolute;left:22px;top:20px;bottom:20px;width:276px;display:flex;flex-direction:column;gap:10px;pointer-events:none}
.hud-right{position:absolute;right:22px;top:20px;bottom:20px;width:282px;display:flex;flex-direction:column;gap:10px;pointer-events:none}
.hud-top{position:absolute;left:316px;right:316px;top:18px;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
.hud-bot{position:absolute;left:316px;right:316px;bottom:18px;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}

.legend{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;padding:7px 14px;border-radius:999px;background:rgba(255,255,255,.86);backdrop-filter:blur(10px);border:1px solid ${C.line};font-size:10.5px;font-weight:700;letter-spacing:.9px}
.legend span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.legend i{display:inline-block;width:14px;height:3px;border-radius:2px}

.tour-row{display:flex;align-items:center;gap:8px;pointer-events:auto}
.tourchip{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 13px;border-radius:999px;border:1px solid ${C.line};background:rgba(255,255,255,.94);color:${C.ink};font-size:10.5px;font-weight:700;letter-spacing:.9px;cursor:pointer;box-shadow:0 2px 8px rgba(15,23,42,.06)}
.tourchip i{display:block;width:7px;height:7px;border-radius:50%;background:${C.teal}}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.2}}

.mob-tel-btn{display:none;height:28px;padding:0 12px;border-radius:999px;border:1px solid ${C.line};background:rgba(255,255,255,.94);color:${C.ink};font-size:10.5px;font-weight:700;letter-spacing:.8px;cursor:pointer}

.hdr-card{padding:14px 16px}
.layer-card{padding:12px 14px}
.layer-row{display:flex;align-items:center;gap:10px;padding:6px 8px;border-left:3px solid #e2e6ec;border-radius:0 6px 6px 0;cursor:pointer;transition:background .15s,border-color .15s}
.layer-row:hover{background:rgba(0,155,143,.06)}
.v6-card{padding:12px 14px}
.trans-card{padding:12px 14px;margin-top:auto}

.cyl-card{padding:13px 15px}
.chart-card{padding:11px 14px}
.ctrl-card{padding:12px 14px;margin-top:auto;display:flex;flex-direction:column;gap:9px}
.ctrl-row{display:flex;flex-wrap:wrap;gap:5px}

.sl-wrap{display:flex;flex-direction:column;gap:4px;margin-top:8px}
.sl-head{display:flex;justify-content:space-between;align-items:center}
input[type=range].w17-range{width:100%;height:18px;margin:0;accent-color:${C.teal};cursor:pointer}

.fo-bar{display:flex;flex-direction:column;align-items:center;gap:6px;padding:9px 16px;border-radius:12px;background:rgba(255,255,255,.88);backdrop-filter:blur(12px);border:1px solid ${C.line};pointer-events:auto}
.fo-pills{display:flex;align-items:center;gap:6px}
.fo-pill{width:30px;height:30px;border-radius:50%;border:1.5px solid #cbd2da;background:#fff;color:${C.ink};font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .15s}
.fo-pill:hover{border-color:${C.teal}}
.fo-line{width:14px;height:1.5px;background:#cbd2da}
.hint{font-size:10px;font-weight:600;letter-spacing:1px;color:${C.sub};text-transform:uppercase;text-align:center}

.call{position:absolute;white-space:nowrap;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border:1px solid ${C.line};border-radius:7px;padding:5px 10px;box-shadow:0 2px 10px rgba(15,23,42,.08);pointer-events:none}
.call b{display:block;font-size:12px;font-weight:700;color:${C.ink}}
.call span{display:block;font-size:9.5px;font-weight:600;letter-spacing:1px;color:${C.sub};text-transform:uppercase;margin-top:1px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3));pointer-events:none}
.ring{position:absolute;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:2px solid ${C.teal};opacity:0;z-index:49;pointer-events:none}

/* Compact & Mobile Responsive Layout */
@media (max-width: 1120px), (max-height: 700px) {
  .hud-left{width:242px;left:12px;top:12px;bottom:12px;gap:8px}
  .hud-right{width:248px;right:12px;top:12px;bottom:12px;gap:8px}
  .hud-top{left:264px;right:268px;top:12px}
  .hud-bot{left:264px;right:268px;bottom:12px}
  .v6-card,.chart-card{display:none}
}

@media (max-width: 860px) {
  .hud-top{left:12px;right:12px;top:10px}
  .legend{display:none}
  .mob-tel-btn{display:inline-flex;align-items:center;gap:6px}
  .hud-left{left:12px;right:auto;top:46px;bottom:auto;width:auto;max-width:calc(100vw - 24px)}
  .layer-card,.trans-card,.v6-card{display:none}
  .hdr-card{padding:9px 13px;display:flex;align-items:center;gap:14px}
  .hdr-details{display:none}
  .hud-right{left:12px;right:12px;top:auto;bottom:10px;width:auto;gap:6px}
  .cyl-card,.chart-card{display:none}
  .ctrl-card{padding:10px 12px;gap:7px}
  .tb{height:34px;padding:0 10px;font-size:11px;flex:1 1 auto}
  .hud-bot{display:none}
  .call{display:none}

  /* Open telemetry drawer on mobile */
  .ui.mob-open .layer-card,.ui.mob-open .trans-card,.ui.mob-open .cyl-card,.ui.mob-open .chart-card{display:block}
  .ui.mob-open .hud-left,.ui.mob-open .hud-right{position:fixed;left:12px;right:12px;width:auto;max-height:56vh;overflow-y:auto;background:transparent}
  .ui.mob-open .hud-left{top:46px;bottom:auto}
  .ui.mob-open .hud-right{display:none}
}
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

  // ------------------------------------------------------------ Left Rail
  const left = el(`<div class="hud-left"></div>`);
  ui.appendChild(left);

  // 1) Title & Power Header
  const hdr = el(`<div class="pn hdr-card"></div>`);
  left.appendChild(hdr);
  hdr.innerHTML = `
    <div>
      <div style="width:42px;height:3px;background:${C.teal};border-radius:2px;margin-bottom:6px"></div>
      <div style="font-size:19px;font-weight:800;letter-spacing:-.3px;line-height:1.1">Mercedes-AMG <span style="color:${C.teal}">W17</span></div>
      <div class="cp mu" style="font-size:9px;margin-top:3px">2026 CHAMPION · M17 1.6L V6</div>
    </div>
    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:8px;gap:10px">
      <div data-rpm style="font-size:38px;font-weight:800;letter-spacing:-2px;color:${C.teal};line-height:1">9,000</div>
      <div class="cp mu" style="font-size:10px">/ 15,000 RPM</div>
    </div>
    <div class="hdr-details">
      <div style="margin-top:8px;height:7px;background:#e5e8ed;border-radius:4px;overflow:hidden">
        <div data-rpmfill style="height:100%;width:60%;background:${C.teal};border-radius:4px"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
        <span class="cp mu" style="font-size:9px">POWER OUTPUT</span>
        <span data-pwr class="cp" style="font-size:10.5px;color:${C.ink}"></span>
      </div>
      <div style="margin-top:10px">
        <div class="cp mu" style="font-size:8.8px;margin-bottom:4px">50:50 HYBRID SPLIT (ICE + MGU-K)</div>
        <div style="height:7px;background:#e5e8ed;border-radius:4px;overflow:hidden;display:flex">
          <div data-icebar style="height:100%;background:${C.ink}"></div>
          <div data-mgukbar style="height:100%;background:${C.tealBright}"></div>
        </div>
        <div data-split class="cp mu" style="font-size:9.2px;margin-top:5px"></div>
      </div>
    </div>
  `;
  const rpmBig = hdr.querySelector('[data-rpm]');
  const rpmFill = hdr.querySelector('[data-rpmfill]');
  const totalPwr = hdr.querySelector('[data-pwr]');
  const iceBar = hdr.querySelector('[data-icebar]');
  const mgukBar = hdr.querySelector('[data-mgukbar]');
  const splitLabel = hdr.querySelector('[data-split]');

  // 2) Clickable Teardown Layer Stack
  const layerCard = el(`<div class="pn layer-card"></div>`);
  left.appendChild(layerCard);
  layerCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:6px">
      <span class="cp">TEARDOWN LAYER</span>
      <span data-ltag class="cp" style="color:${C.teal}">1 / 4</span>
    </div>
    <div data-lstack style="display:flex;flex-direction:column;gap:3px"></div>
  `;
  const layerTag = layerCard.querySelector('[data-ltag]');
  const layerStack = layerCard.querySelector('[data-lstack]');
  const LAYERS = [
    ['body', '01 · AERO SHELL & LIVERY', '3,400 MM WB · REAL W17'],
    ['xray', '02 · X-RAY PACKAGING', 'RADIATORS · ES · FUEL CELL'],
    ['naked', '03 · ENGINE BAY CUTAWAY', 'M17 V6 · TURBO · 8-SPD GBX'],
    ['core', '04 · V6 COMBUSTION CORE', 'TRUMPETS · 24V · 60K MGU-K'],
  ];
  const layerBtns = {};
  LAYERS.forEach(([k, title, sub]) => {
    const row = el(`<div class="layer-row"><div><div class="l-t" style="font-size:10px;font-weight:700;letter-spacing:.4px">${title}</div><div style="font-size:8.8px;color:${C.sub};letter-spacing:.5px">${sub}</div></div></div>`);
    layerStack.appendChild(row);
    layerBtns[k] = row;
  });

  // 3) 90° V6 Crank & MGU-K Schematic
  const v6Card = el(`<div class="pn v6-card"></div>`);
  left.appendChild(v6Card);
  v6Card.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span class="cp">90° V6 CRANK &amp; MGU-K</span>
      <span class="cp mu" style="font-size:9.5px">80 × 53 MM</span>
    </div>
    <svg data-v6 width="244" height="132" viewBox="0 0 244 132" style="display:block;margin:0 auto"></svg>
    <div style="height:1px;background:${C.line};margin:6px 0"></div>
    <div data-mgukline style="font-size:10px;color:${C.sub};font-family:'JetBrains Mono',monospace;font-weight:600"></div>
  `;
  const v6Svg = v6Card.querySelector('[data-v6]');
  const mgukLine = v6Card.querySelector('[data-mgukline]');

  // 4) Transport Card with native range sliders
  const trans = el(`<div class="pn trans-card"></div>`);
  left.appendChild(trans);
  trans.innerHTML = `
    <div style="display:flex;gap:6px">
      <button data-b="pause" class="tb" style="flex:1.4;background:${C.teal};color:#fff;border-color:${C.teal}">❚❚ PAUSE</button>
      <button data-b="back" class="tb" style="flex:1">−15°</button>
      <button data-b="fwd" class="tb" style="flex:1">+15°</button>
    </div>
    <div class="sl-wrap">
      <div class="sl-head"><span class="cp" style="font-size:9.5px">ENGINE RPM</span><span data-sval class="cp" style="font-size:10px;color:${C.teal}">9,000 RPM</span></div>
      <input data-srpm class="w17-range" type="range" min="3000" max="15000" step="100" value="9000">
    </div>
    <div class="sl-wrap">
      <div class="sl-head"><span class="cp" style="font-size:9.5px">PLAYBACK SPEED</span><span data-pval class="cp" style="font-size:10px">1 / 240 SPEED</span></div>
      <input data-splay class="w17-range" type="range" min="0" max="5" step="1" value="2">
    </div>
  `;
  const speedVal = trans.querySelector('[data-sval]');
  const playVal = trans.querySelector('[data-pval]');
  const rpmInput = trans.querySelector('[data-srpm]');
  const playInput = trans.querySelector('[data-splay]');

  // ------------------------------------------------------------ Top Center
  const topBar = el(`<div class="hud-top"></div>`);
  ui.appendChild(topBar);
  topBar.innerHTML = `
    <div class="legend">
      ${[
        ['AIR & FUEL', C.blue],
        ['COMPRESSED', C.grey],
        ['IGNITION', C.orange],
        ['EXHAUST', C.exh],
        ['MGU-K 350KW', C.tealBright],
      ]
        .map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`)
        .join('')}
    </div>
    <div class="tour-row">
      <button data-tour class="tourchip"><i></i>AUTO TOUR · CLICK TO TAKE OVER</button>
      <button data-mobtel class="mob-tel-btn">TELEMETRY</button>
    </div>
  `;
  const tourChip = topBar.querySelector('[data-tour]');
  const mobTelBtn = topBar.querySelector('[data-mobtel]');
  mobTelBtn.addEventListener('click', () => {
    ui.classList.toggle('mob-open');
    mobTelBtn.textContent = ui.classList.contains('mob-open') ? 'CLOSE' : 'TELEMETRY';
  });

  // ------------------------------------------------------------ Right Rail
  const right = el(`<div class="hud-right"></div>`);
  ui.appendChild(right);

  // 1) Cylinder, Pressure, Active Aero & Turbo
  const cylCard = el(`<div class="pn cyl-card"></div>`);
  right.appendChild(cylCard);
  cylCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span data-cname class="cp">CYLINDER 1</span>
      <span data-ccrank class="cp mu" style="font-size:10px"></span>
    </div>
    <div data-sbig style="font-size:25px;font-weight:800;margin:2px 0 6px;line-height:1.1">Power</div>
    <div data-slist style="display:flex;flex-direction:column;gap:3px"></div>
    <div style="height:1px;background:${C.line};margin:8px 0"></div>
    <div style="display:flex;align-items:baseline;gap:10px">
      <span data-bbig style="font-size:34px;font-weight:800;letter-spacing:-1.4px;color:${C.teal};line-height:1">73</span>
      <span class="cp mu" style="font-size:9.5px;line-height:1.3">BAR<br>16.0:1 CR</span>
    </div>
    <div style="margin-top:6px;height:6px;background:#e5e8ed;border-radius:3px;overflow:hidden">
      <div data-bfill style="height:100%;background:${C.teal};border-radius:3px"></div>
    </div>
    <div data-aeroturbo style="margin-top:8px;font-size:10px;font-weight:600;line-height:1.45;color:${C.sub}"></div>
  `;
  const cylName = cylCard.querySelector('[data-cname]');
  const cylCrank = cylCard.querySelector('[data-ccrank]');
  const strokeBig = cylCard.querySelector('[data-sbig]');
  const strokeList = cylCard.querySelector('[data-slist]');
  const barBig = cylCard.querySelector('[data-bbig]');
  const barFill = cylCard.querySelector('[data-bfill]');
  const aeroTurboLine = cylCard.querySelector('[data-aeroturbo]');

  // 2) Indicator Diagram
  const idCard = el(`<div class="pn chart-card" data-g="charts"></div>`);
  right.appendChild(idCard);
  idCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span class="cp">INDICATOR DIAGRAM</span>
      <span data-idcyl class="cp mu" style="font-size:9.8px">CYL 1</span>
    </div>
    <svg data-idsvg width="248" height="114" viewBox="0 0 248 114" style="display:block"></svg>
  `;
  const idCyl = idCard.querySelector('[data-idcyl]');
  const idSvg = idCard.querySelector('[data-idsvg]');

  // 3) Power Curve
  const pwrCard = el(`<div class="pn chart-card" data-g="charts"></div>`);
  right.appendChild(pwrCard);
  pwrCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:4px">
      <span class="cp">M17 POWER CURVE</span>
      <span class="cp mu" style="font-size:9.8px">750 KW MAX</span>
    </div>
    <svg data-pwrsvg width="248" height="114" viewBox="0 0 248 114" style="display:block"></svg>
  `;
  const pwrSvg = pwrCard.querySelector('[data-pwrsvg]');

  // 4) Controls Dock (VIEW, TEARDOWN, SYSTEMS)
  const ctrlCard = el(`<div class="pn ctrl-card"></div>`);
  right.appendChild(ctrlCard);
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
  const makeGroup = (title, keys) => {
    const wrap = el(`<div><div class="cp mu" style="font-size:9.5px;margin-bottom:4px">${title}</div><div class="ctrl-row">${keys.map((k) => `<button data-b="${k}" class="tb">${L[k]}</button>`).join('')}</div></div>`);
    ctrlCard.appendChild(wrap);
  };
  makeGroup('VIEW', CAMS);
  makeGroup('TEARDOWN', SHELLS);
  makeGroup('SYSTEMS', SYSTEMS);

  const btn = {};
  ui.querySelectorAll('[data-b]').forEach((n) => (btn[n.dataset.b] = n));

  // ------------------------------------------------------------ Bottom Center: Firing Order
  const bot = el(`<div class="hud-bot"></div>`);
  ui.appendChild(bot);
  const foBar = el(`<div class="fo-bar"><div class="cp mu" style="font-size:9.8px"><span style="color:${C.ink}">V6 FIRING ORDER</span> — CLICK CYLINDER TO TRACK</div><div class="fo-pills"></div><div class="cp mu" style="font-size:9.2px">90° EVEN-FIRE SPLIT-PIN · 1 POWER STROKE EVERY 120°</div></div>`);
  bot.appendChild(foBar);
  bot.appendChild(el(`<div class="hint">DRAG TO ORBIT · SCROLL / PINCH TO ZOOM · KEYS 1–5 VIEWS · H HIDES UI</div>`));

  const foPillsWrap = foBar.querySelector('.fo-pills');
  const foBtns = {};
  ORDER.forEach((c, idx) => {
    if (idx) foPillsWrap.appendChild(el(`<div class="fo-line"></div>`));
    const p = el(`<button class="fo-pill">${c}</button>`);
    foPillsWrap.appendChild(p);
    foBtns[c] = p;
  });

  // ------------------------------------------------------------ Callouts & Auto-Tour Cursor
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0;pointer-events:none"></div>`);
  const ring = el(`<div class="ring"></div>`);
  const cur = el(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  ui.append(callSvg, callG, ring, cur);

  const centreOf = (n) => {
    const r = n.getBoundingClientRect();
    return r.width > 0 ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0];
  };
  const spotOf = (k) => (btn[k] ? centreOf(btn[k]) : [0, 0]);
  const foSpotOf = (i) => centreOf(foBtns[ORDER[i]]);
  const sliderSpotOf = (input, frac) => {
    const r = input.getBoundingClientRect();
    return r.width > 0 ? [r.left + frac * r.width, r.top + r.height / 2] : [0, 0];
  };

  const pointer = (c) => {
    if (!c || c.x < 0 || innerWidth <= 860) {
      cur.style.display = 'none';
      ring.style.opacity = '0';
      return;
    }
    cur.style.display = 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  return {
    root: ui,
    btn,
    layerBtns,
    foBtns,
    tourChip,
    rpmInput,
    playInput,
    spotOf,
    foSpotOf,
    speedKnob: (v) => sliderSpotOf(rpmInput, v),
    playKnob: (v) => sliderSpotOf(playInput, v),
    // Legacy spots object getter for film.js compatibility
    get spots() {
      return Object.fromEntries(Object.keys(btn).map((k) => [k, spotOf(k)]));
    },
    foSpot: (i) => foSpotOf(i),
    pointer,
    update(s) {
      const tel = puTelemetry(s.rpm, s.ers ? 1 : 0, s.aero);
      rpmBig.textContent = Math.round(s.rpm).toLocaleString('en-US');
      rpmFill.style.width = `${((s.rpm / RPM_MAX) * 100).toFixed(1)}%`;
      totalPwr.innerHTML = `${Math.round(tel.totalKw)} KW <span style="color:${C.sub}">(${Math.round(tel.totalHp)} HP)</span>`;

      iceBar.style.width = `${((tel.iceKw / 750) * 100).toFixed(1)}%`;
      mgukBar.style.width = `${((tel.mgukKw / 750) * 100).toFixed(1)}%`;
      splitLabel.innerHTML = `ICE <b style="color:${C.ink}">${Math.round(tel.iceKw)} kW</b> · MGU-K <b style="color:${C.teal}">${Math.round(tel.mgukKw)} kW</b>`;

      speedVal.textContent = `${Math.round(s.rpm).toLocaleString('en-US')} RPM`;
      if (document.activeElement !== rpmInput) rpmInput.value = String(Math.round(s.rpm));
      playVal.textContent = s.playText;
      if (document.activeElement !== playInput && s.playI !== undefined) playInput.value = String(s.playI);
      btn.pause.innerHTML = s.paused ? '▶ PLAY' : '❚❚ PAUSE';

      // Layer Stack active highlight
      const li = LAYERS.findIndex(([k]) => k === s.shell);
      layerTag.textContent = `${li + 1} / 4`;
      LAYERS.forEach(([k], idx) => {
        const row = layerBtns[k];
        const act = k === s.shell;
        row.style.borderLeftColor = act ? C.teal : '#e2e6ec';
        row.style.background = act ? 'rgba(0,155,143,.09)' : 'transparent';
        row.querySelector('.l-t').style.color = act ? C.teal : idx < li ? C.ink : C.sub;
      });

      // 90° V6 Crank & MGU-K schematic
      {
        const cx = 92;
        const cy = 68;
        const R = 32;
        let h = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#dbe0e6" stroke-width="1.2"/>`;
        for (const sgn of [-1, 1]) {
          const a = (-90 + sgn * 45) * (Math.PI / 180);
          const bx = cx + Math.cos(a) * 58;
          const by = cy + Math.sin(a) * 58;
          h += `<line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#cbd2da" stroke-dasharray="3 3"/>
            <g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${sgn * 45})">
            <rect x="-9" y="-11" width="18" height="14" rx="2" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/></g>`;
        }
        PIN_PAIRS.forEach((pp) => {
          const a = ((s.theta + pp.phL) * Math.PI) / 180;
          const x = cx + Math.sin(a) * R;
          const y = cy - Math.cos(a) * R;
          const lit = pp.pin === s.pin;
          h += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.ink}" stroke-width="1.1"/>
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="${lit ? C.teal : '#fff'}" stroke="${lit ? C.teal : C.ink}" stroke-width="1.4"/>
            <text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="8.2" text-anchor="middle" fill="${lit ? '#fff' : C.ink}" font-weight="700">${pp.label}</text>`;
        });
        h += `<circle cx="${cx}" cy="${cy}" r="5.5" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>`;
        const mx = 194;
        const my = 68;
        const ma = (s.theta * E.mgukRatio * Math.PI) / 180;
        h += `<circle cx="${mx}" cy="${my}" r="22" fill="${s.ers ? 'rgba(0,196,179,.12)' : '#fff'}" stroke="${s.ers ? C.teal : C.ink}" stroke-width="1.6"/>
          <line x1="${mx}" y1="${my}" x2="${(mx + Math.sin(ma) * 18).toFixed(1)}" y2="${(my - Math.cos(ma) * 18).toFixed(1)}" stroke="${C.teal}" stroke-width="2.2"/>
          <text x="${mx}" y="${my + 35}" font-size="9" text-anchor="middle" fill="${C.ink}" font-weight="700">MGU-K 4:1</text>
          <line x1="${cx + R}" y1="${cy}" x2="${mx - 22}" y2="${my}" stroke="#cbd2da" stroke-dasharray="2 2"/>`;
        v6Svg.innerHTML = h;
        mgukLine.innerHTML = `MGU-K <b style="color:${C.teal}">${Math.round(tel.mgukRpm).toLocaleString('en-US')}</b> RPM · NO MGU-H`;
      }

      // Cylinder & Aero telemetry
      const ph = s.psi;
      const stroke = STROKES[Math.floor((((ph % 720) + 720) % 720) / 180)];
      cylName.textContent = `CYLINDER ${s.cyl}`;
      cylCrank.innerHTML = `<b style="color:${C.ink}">${Math.round(((ph % 720) + 720) % 720)}°</b> CRANK`;
      strokeBig.textContent = stroke.charAt(0) + stroke.slice(1).toLowerCase();
      strokeBig.style.color = stroke === 'POWER' ? C.teal : C.ink;
      strokeList.innerHTML = ['INTAKE', 'COMPRESSION', 'POWER', 'EXHAUST']
        .map(
          (n) =>
            `<div class="cp" style="font-size:9.5px;display:flex;align-items:center;gap:8px;color:${n === stroke ? C.ink : C.mute}"><i style="display:block;width:24px;height:2.5px;border-radius:2px;background:${n === stroke ? C.teal : '#e2e6ec'}"></i>${n}</div>`,
        )
        .join('');

      const bar = pressure(ph);
      barBig.textContent = bar < 10 ? bar.toFixed(1) : Math.round(bar);
      barFill.style.width = `${Math.min(100, (bar / 120) * 100).toFixed(1)}%`;
      aeroTurboLine.innerHTML = `AERO <b style="color:${C.ink}">${s.aero > 0.5 ? 'X-MODE' : 'Z-MODE'}</b> (${tel.frontFlapDeg.toFixed(0)}°/${tel.rearFlapDeg.toFixed(0)}°) · ${Math.round(tel.speedKmh)} KM/H<br>TURBO <b style="color:${C.ink}">${Math.round(tel.turboRpm / 1000)}k RPM</b> · DF ${tel.downforceKn.toFixed(1)} kN`;

      // P-V Indicator Diagram
      {
        idCyl.innerHTML = `CYL <b style="color:${C.ink}">${s.cyl}</b>`;
        const W = 248;
        const X = (v) => 28 + ((v - 1) / (E.cr - 1)) * (W - 38);
        const Y = (p) => 94 - Math.min(1, p / 125) * 80;
        let loop = '';
        for (let d = 0; d <= 720; d += 3) loop += `${d ? 'L' : 'M'}${X(volume(d)).toFixed(1)} ${Y(pressure(d)).toFixed(1)}`;
        idSvg.innerHTML = `
          <text x="4" y="14" font-size="8.5" font-weight="600" fill="${C.sub}">bar</text>
          <text x="23" y="${Y(100) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">100</text>
          <text x="23" y="${Y(50) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">50</text>
          <text x="23" y="${Y(0) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">0</text>
          <line x1="${X(1)}" x2="${X(E.cr)}" y1="${Y(50)}" y2="${Y(50)}" stroke="#eceff3" stroke-width="1"/>
          <line x1="${X(1)}" x2="${X(E.cr)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <line x1="${X(1)}" x2="${X(1)}" y1="${Y(122)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <path d="${loop} Z" fill="rgba(0,155,143,.14)" stroke="${C.ink}" stroke-width="1.5"/>
          <circle cx="${X(volume(ph)).toFixed(1)}" cy="${Y(pressure(ph)).toFixed(1)}" r="3.8" fill="${C.teal}"/>
          <text x="${X(1)}" y="${Y(0) + 13}" font-size="8.5" font-weight="600" fill="${C.sub}">TDC</text>
          <text x="${X(E.cr)}" y="${Y(0) + 13}" font-size="8.5" font-weight="600" text-anchor="end" fill="${C.sub}">BDC (16:1)</text>
        `;
      }

      // M17 Hybrid Power Curve
      {
        const W = 248;
        const X = (r) => 28 + ((r - 3000) / (RPM_MAX - 3000)) * (W - 38);
        const Y = (kw) => 94 - (kw / 780) * 80;
        let icePath = '';
        let totPath = '';
        for (let r = 3000; r <= RPM_MAX; r += 300) {
          const t = puTelemetry(r, s.ers ? 1 : 0, s.aero);
          const cmd = r === 3000 ? 'M' : 'L';
          icePath += `${cmd}${X(r).toFixed(1)} ${Y(t.iceKw).toFixed(1)}`;
          totPath += `${cmd}${X(r).toFixed(1)} ${Y(t.totalKw).toFixed(1)}`;
        }
        const xr = X(s.rpm);
        pwrSvg.innerHTML = `
          <text x="23" y="${Y(750) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">750</text>
          <text x="23" y="${Y(400) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">400</text>
          <text x="23" y="${Y(0) + 3}" font-size="8.5" text-anchor="end" fill="${C.sub}">0</text>
          <line x1="${X(3000)}" x2="${X(RPM_MAX)}" y1="${Y(400)}" y2="${Y(400)}" stroke="#eceff3" stroke-width="1"/>
          <line x1="${X(3000)}" x2="${X(RPM_MAX)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <path d="${icePath}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-dasharray="3 2"/>
          <path d="${totPath}" fill="none" stroke="${C.teal}" stroke-width="2.2"/>
          <line x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${Y(760)}" y2="${Y(0)}" stroke="${C.teal}" stroke-width="1.4"/>
          <circle cx="${xr.toFixed(1)}" cy="${Y(tel.totalKw).toFixed(1)}" r="3.8" fill="${C.teal}"/>
          <text x="${X(3000)}" y="${Y(0) + 13}" font-size="8.5" font-weight="600" fill="${C.sub}">3k</text>
          <text x="${X(9000)}" y="${Y(0) + 13}" font-size="8.5" font-weight="600" text-anchor="middle" fill="${C.sub}">9k</text>
          <text x="${X(15000)}" y="${Y(0) + 13}" font-size="8.5" font-weight="600" text-anchor="end" fill="${C.sub}">15k RPM</text>
        `;
      }

      // Firing Order Pills
      ORDER.forEach((c) => {
        const p = foBtns[c];
        const firing = c === s.firing;
        const tracked = c === s.cyl;
        p.style.background = firing ? C.teal : '#fff';
        p.style.color = firing ? '#fff' : C.ink;
        p.style.borderColor = tracked ? C.teal : '#cbd2da';
        p.style.boxShadow = tracked ? `0 0 0 3px rgba(0,155,143,.22)` : 'none';
      });

      // Control Buttons Active States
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

      // Callout Leaders (responsive-clamped inside viewport!)
      const vw = innerWidth || 1600;
      const vh = innerHeight || 900;
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        // Scale callout label hints proportionally if viewport differs from 1600x900
        const lx = Math.min(vw - 230, Math.max(20, (c.label[0] / 1600) * vw));
        const ly = Math.min(vh - 80, Math.max(80, (c.label[1] / 900) * vh));
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${lx.toFixed(1)},${(ly + 16).toFixed(1)} ${(lx + c.w).toFixed(1)},${(ly + 16).toFixed(1)}" fill="none" stroke="${C.sub}" stroke-width="1" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 12).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
  };
}
