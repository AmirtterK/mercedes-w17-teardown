// Responsive telemetry & teardown console for the Mercedes-AMG F1 W17 E PERFORMANCE.
// Fluid desktop / laptop / tablet / phone layout with a readable type scale, grouped
// view vs. teardown controls (no shared keys), and a scrollable mobile telemetry sheet.
import {E, ORDER, PIN_PAIRS, pressure, puTelemetry, STROKES, volume} from './kin.js';

export const C = {
  ink: '#0e131a',
  sub: '#47515f',
  mute: '#68717f',
  faint: '#c8d0d9',
  line: 'rgba(15, 23, 42, 0.12)',
  panel: 'rgba(255, 255, 255, 0.92)',
  teal: '#009b8f',
  tealBright: '#00bfae',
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
.ui{
  --ink:${C.ink};--sub:${C.sub};--mute:${C.mute};--line:${C.line};--panel:${C.panel};--teal:${C.teal};
  --radius:12px;--fs-micro:10px;--fs-label:10.5px;--fs-body:11.5px;--fs-value:12.5px;
  position:fixed;inset:0;pointer-events:none;z-index:10;overflow:hidden;color:var(--ink);
  font-size:var(--fs-body);line-height:1.35
}
.pn{background:var(--panel);backdrop-filter:blur(16px) saturate(1.15);-webkit-backdrop-filter:blur(16px) saturate(1.15);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 8px 28px rgba(15,23,42,.07),0 1px 2px rgba(15,23,42,.05);pointer-events:auto}
.cp{font-size:var(--fs-label);font-weight:700;letter-spacing:.95px;text-transform:uppercase;white-space:nowrap}
.mu{color:var(--mute)}
.tb{height:31px;padding:0 9px;display:inline-flex;align-items:center;justify-content:center;font-family:inherit;font-size:var(--fs-body);font-weight:700;letter-spacing:.45px;text-transform:uppercase;border:1px solid var(--line);border-radius:7px;background:#fff;color:var(--ink);white-space:nowrap;cursor:pointer;pointer-events:auto;transition:background .15s,color .15s,border-color .15s,transform .1s;user-select:none;touch-action:manipulation}
.tb:hover{background:#f2f5f8}
.tb:active{transform:scale(.97)}
.tb:focus-visible{outline:2px solid ${C.teal};outline-offset:2px}

/* ---------------------------------------------------------------- desktop rails */
.hud-left{position:absolute;left:22px;top:20px;bottom:20px;width:286px;display:flex;flex-direction:column;gap:10px;pointer-events:none}
.hud-right{position:absolute;right:22px;top:20px;bottom:20px;width:320px;display:flex;flex-direction:column;gap:10px;pointer-events:none}
.hud-top{position:absolute;left:330px;right:364px;top:18px;display:flex;flex-direction:column;align-items:center;gap:9px;pointer-events:none}
.hud-bot{position:absolute;left:330px;right:364px;bottom:18px;display:flex;flex-direction:column;align-items:center;gap:7px;pointer-events:none}

.legend{display:flex;flex-wrap:wrap;justify-content:center;gap:7px 14px;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.9);backdrop-filter:blur(12px);border:1px solid ${C.line};font-size:var(--fs-body);font-weight:700;letter-spacing:.75px}
.legend span{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.legend i{display:inline-block;width:15px;height:3px;border-radius:2px}

.tour-row{display:flex;align-items:center;gap:8px;pointer-events:auto}
.tourchip{display:inline-flex;align-items:center;gap:8px;height:31px;padding:0 15px;border-radius:999px;border:1px solid ${C.line};background:rgba(255,255,255,.95);color:${C.ink};font-family:inherit;font-size:var(--fs-body);font-weight:700;letter-spacing:.75px;cursor:pointer;box-shadow:0 3px 12px rgba(15,23,42,.07);transition:background .15s}
.tourchip:hover{background:#f2f5f8}
.tourchip i{display:block;width:7px;height:7px;border-radius:50%;background:${C.teal}}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.2}}
.mob-tel-btn{display:none;height:31px;padding:0 13px;border-radius:999px;border:1px solid ${C.line};background:rgba(255,255,255,.95);color:${C.ink};font-family:inherit;font-size:var(--fs-body);font-weight:700;letter-spacing:.7px;cursor:pointer}

/* ---------------------------------------------------------------- header card */
.hdr-card{padding:15px 16px 14px}
.hdr-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.brand-line{width:44px;height:3px;background:${C.teal};border-radius:2px;margin-bottom:7px}
.brand{font-size:20px;font-weight:800;letter-spacing:-.35px;line-height:1.08}
.brand em{font-style:normal;color:${C.teal}}
.brand-sub{font-size:var(--fs-micro);font-weight:700;letter-spacing:.85px;color:${C.mute};margin-top:4px;text-transform:uppercase}
.mob-sub{display:none}
.rpm-row{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:11px}
.rpm-big{font-size:clamp(36px,3.15vw,46px);font-weight:800;letter-spacing:-2.2px;color:${C.teal};line-height:.92}
.rpm-max{font-size:var(--fs-micro);font-weight:700;letter-spacing:.55px;color:${C.mute};padding-bottom:3px}
.meter{height:7px;background:#e3e7ec;border-radius:4px;overflow:hidden}
.meter i{display:block;height:100%;background:${C.teal};border-radius:4px}
.hdr-details{margin-top:10px}
.hdr-line{display:flex;justify-content:space-between;align-items:center;margin-top:7px;gap:10px}
.hdr-split{margin-top:11px}
.split-bar{height:7px;background:#e3e7ec;border-radius:4px;overflow:hidden;display:flex;margin-top:5px}
.split-bar i{display:block;height:100%}

/* ---------------------------------------------------------------- cards */
.layer-card{padding:13px 14px}
.card-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:7px}
.layer-stack{display:flex;flex-direction:column;gap:4px}
.layer-row{display:flex;align-items:center;gap:10px;padding:7px 9px;border-left:3px solid #dfe4ea;border-radius:0 7px 7px 0;cursor:pointer;transition:background .15s,border-color .15s}
.layer-row:hover{background:rgba(0,155,143,.07)}
.layer-title{font-size:var(--fs-body);font-weight:700;letter-spacing:.2px;line-height:1.25}
.layer-sub{font-size:var(--fs-micro);color:var(--sub);letter-spacing:.35px;margin-top:1px;line-height:1.3}

.v6-card{padding:13px 14px}
.v6-svg{display:block;width:100%;height:auto;margin-top:4px}
.v6-split{height:1px;background:var(--line);margin:7px 0 6px}
.mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-ligatures:none}
.v6-line{font-size:var(--fs-body);color:var(--sub);font-weight:600}

.trans-card{padding:13px 14px;margin-top:auto;display:flex;flex-direction:column;gap:9px}
.trans-row{display:flex;gap:6px}
.sl-wrap{display:flex;flex-direction:column;gap:5px;margin-top:2px}
.sl-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
input[type=range].w17-range{width:100%;height:20px;margin:0;accent-color:${C.teal};cursor:pointer}

.cyl-card{padding:14px 16px}
.cyl-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
.cyl-stroke{font-size:26px;font-weight:800;margin:3px 0 8px;line-height:1.05;letter-spacing:-.5px}
.stroke-list{display:flex;flex-direction:column;gap:4px}
.stroke-row{font-size:var(--fs-label);font-weight:700;letter-spacing:.7px;display:flex;align-items:center;gap:9px;text-transform:uppercase}
.stroke-row i{display:block;width:26px;height:2.5px;border-radius:2px;background:#e2e6ea}
.cyl-div{height:1px;background:var(--line);margin:9px 0 8px}
.bar-row{display:flex;align-items:baseline;gap:10px}
.bar-big{font-size:clamp(32px,2.7vw,38px);font-weight:800;letter-spacing:-1.6px;color:${C.teal};line-height:.9}
.bar-unit{font-size:var(--fs-label);font-weight:700;letter-spacing:.55px;line-height:1.35;color:var(--mute);text-transform:uppercase}
.bar-meter{height:6px;background:#e3e7ec;border-radius:3px;overflow:hidden;margin-top:7px}
.bar-meter i{display:block;height:100%;background:${C.teal};border-radius:3px}
.aero-line{margin-top:9px;font-size:var(--fs-body);font-weight:600;line-height:1.5;color:var(--sub)}
.aero-line b{color:var(--ink)}

.chart-card{padding:12px 14px}
.chart-svg{display:block;width:100%;height:auto;margin-top:3px}

.ctrl-card{padding:13px 14px;margin-top:auto;display:flex;flex-direction:column;gap:11px}
.ctrl-group-title{font-size:var(--fs-micro);margin-bottom:5px;letter-spacing:1px}
.ctrl-row{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:6px}
.ctrl-row .tb{flex:none;min-width:0;padding:0 3px;font-size:10.5px;letter-spacing:.1px}
.mob-status{display:none}

.fo-bar{display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px 18px 9px;border-radius:14px;background:rgba(255,255,255,.9);backdrop-filter:blur(14px);border:1px solid ${C.line};pointer-events:auto;box-shadow:0 6px 22px rgba(15,23,42,.06)}
.fo-title{font-size:var(--fs-label);font-weight:700;letter-spacing:.8px;color:var(--mute);text-transform:uppercase;text-align:center}
.fo-title b{color:var(--ink)}
.fo-pills{display:flex;align-items:center;gap:7px}
.fo-pill{width:34px;height:34px;border-radius:50%;border:1.5px solid #c6cfd9;background:#fff;color:var(--ink);font-family:inherit;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .15s;touch-action:manipulation}
.fo-pill:hover{border-color:${C.teal}}
.fo-line{width:14px;height:1.5px;background:#c6cfd9}
.fo-sub{font-size:var(--fs-micro);font-weight:600;letter-spacing:.55px;color:var(--sub);text-align:center;text-transform:uppercase}
.hint{font-size:var(--fs-micro);font-weight:600;letter-spacing:.85px;color:var(--sub);text-transform:uppercase;text-align:center}

/* ---------------------------------------------------------------- annotations */
.call{position:absolute;white-space:nowrap;background:rgba(255,255,255,.95);backdrop-filter:blur(9px);border:1px solid ${C.line};border-radius:8px;padding:6px 11px;box-shadow:0 4px 14px rgba(15,23,42,.09);pointer-events:none}
.call b{display:block;font-size:12.5px;font-weight:700;color:${C.ink};letter-spacing:-.1px}
.call span{display:block;font-size:var(--fs-micro);font-weight:700;letter-spacing:.8px;color:${C.sub};text-transform:uppercase;margin-top:2px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3));pointer-events:none}
.ring{position:absolute;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:2px solid ${C.teal};opacity:0;z-index:49;pointer-events:none}

/* ---------------------------------------------------------------- mobile sheet */
.sheet-scrim{display:none;position:fixed;inset:0;background:rgba(10,16,24,.32);backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .22s;z-index:20}
.mob-sheet{display:none;position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));bottom:calc(8px + env(safe-area-inset-bottom));z-index:21;background:rgba(255,255,255,.98);border:1px solid ${C.line};border-radius:16px;box-shadow:0 24px 70px rgba(10,16,24,.3);pointer-events:auto;flex-direction:column;opacity:0;transform:translateY(14px);transition:opacity .22s,transform .22s}
.sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-bottom:1px solid ${C.line};background:rgba(255,255,255,.98);border-radius:16px 16px 0 0}
.sheet-head .cp{font-size:11px;letter-spacing:1.1px}
.sheet-close{height:30px;padding:0 14px;font-size:10.5px;flex:0 0 auto;min-width:76px}
.sheet-body{overflow-y:auto;overscroll-behavior:contain;padding:10px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.sheet-body .pn{box-shadow:none;background:#fff}

/* ---------------------------------------------------------------- compact desktop */
@media (max-width:1120px), (max-height:800px){
  .hud-left{left:14px;top:14px;bottom:14px;width:250px;gap:9px}
  .hud-right{right:14px;top:14px;bottom:14px;width:276px;gap:9px}
  .hud-top{left:280px;right:306px;top:13px}
  .hud-bot{left:280px;right:306px;bottom:13px}
  .ctrl-row .tb{font-size:10px;letter-spacing:.05px;padding:0 2px;height:29px}
  .ctrl-card{padding:10px 12px;gap:8px}
  .legend{font-size:10px;gap:6px 10px;padding:7px 12px}
  .v6-card{display:none}
  .hdr-card{padding:13px 14px}
  .rpm-big{font-size:38px}
}
@media (max-height:780px){
  .chart-card{display:none}
  .layer-sub{display:none}
  .layer-row{padding:6px 9px}
  .hint{display:none}
  .v6-card{display:none}
}
@media (max-height:660px){
  .hdr-details{display:none}
  .hdr-card{padding:11px 13px}
  .rpm-row{margin-top:8px}
  .trans-card{padding:11px 12px;gap:7px}
  .cyl-card{padding:12px 14px}
  .ctrl-card{padding:11px 12px;gap:9px}
  .hud-bot{display:none}
}
@media (max-height:560px){
  .layer-card{display:none}
  .hud-left{width:238px}
  .hud-right{width:246px}
}

/* ---------------------------------------------------------------- phones (portrait) */
@media (max-width:860px){
  .ui{--fs-micro:9.5px;--fs-label:10px;--fs-body:11px;--fs-value:12px}
  .hud-top{left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));flex-direction:row;align-items:center;justify-content:space-between;gap:8px}
  .legend{display:none}
  .mob-tel-btn{display:inline-flex;align-items:center}
  .tourchip{height:32px;padding:0 12px;font-size:10.5px;letter-spacing:.45px}
  .hud-left{left:8px;right:8px;top:calc(48px + env(safe-area-inset-top));bottom:auto;width:auto;max-width:none;display:block}
  .hud-left > .layer-card,.hud-left > .v6-card,.hud-left > .trans-card{display:none}
  .hdr-card{padding:10px 13px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:12px}
  .hdr-top{display:block;min-width:0}
  .brand-line{width:34px;height:2.5px;margin-bottom:5px}
  .brand{font-size:15.5px;letter-spacing:-.2px;white-space:nowrap}
  .brand-sub{font-size:9px;letter-spacing:.6px;margin-top:2px;white-space:nowrap}
  .mob-sub{display:block;font-size:10px;font-weight:700;letter-spacing:.4px;color:${C.teal};margin-top:3px;white-space:nowrap;text-transform:uppercase}
  .rpm-row{display:block;margin:0;text-align:right}
  .rpm-big{font-size:34px;letter-spacing:-1.8px}
  .rpm-max{font-size:9px;letter-spacing:.3px;padding-top:1px}
  .hdr-details{display:none}
  .hud-right{left:8px;right:8px;top:auto;bottom:calc(8px + env(safe-area-inset-bottom));width:auto;gap:8px}
  .hud-right > .cyl-card,.hud-right > .chart-card{display:none}
  .mob-status{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 3px;font-size:10px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--sub);white-space:nowrap}
  .mob-status b{color:var(--ink)}
  .mob-status span{display:inline-flex;align-items:center;gap:6px}
  .mob-status i{display:block;width:6px;height:6px;border-radius:50%;background:${C.teal}}
  .ctrl-card{margin:0;padding:10px 11px;gap:8px}
  .ctrl-group-title{font-size:9.5px;margin-bottom:4px;letter-spacing:.85px}
  .ctrl-row{gap:5px}
  .tb{height:38px;font-size:11px;letter-spacing:.2px;flex:1 1 auto;min-width:0;padding:0 5px}
  .sheet-close{flex:0 0 auto;height:38px;min-width:82px}
  .hud-bot{display:none}
  /* Mobile annotations: anchored chips beside the part instead of side-rail labels. */
  .call{box-sizing:border-box;white-space:normal;padding:3px 8px;border-radius:6px;box-shadow:0 2px 10px rgba(15,23,42,.10)}
  .call b{font-size:10px;line-height:1.15;letter-spacing:-.05px}
  .call span{font-size:7.5px;letter-spacing:.3px;line-height:1.2;margin-top:1px}
  .ui.mob-open [data-callouts]{display:none}
  .sheet-scrim{display:block}
  .ui.mob-open .mob-sheet{display:flex;opacity:1;transform:none}
  .ui.mob-open .sheet-scrim{opacity:1;pointer-events:auto}
  .ui.mob-open .hud-top,.ui.mob-open .hud-left,.ui.mob-open .hud-right{visibility:hidden}
}
@media (max-width:360px){
  .tourchip{font-size:9.5px;padding:0 9px}
  .mob-tel-btn{padding:0 9px;font-size:10px}
  .tb{font-size:9.8px}
  .brand{font-size:14px}
  .rpm-big{font-size:30px}
}

/* ---------------------------------------------------------------- phones (landscape) */
@media (max-width:960px) and (max-height:540px) and (orientation:landscape){
  .ui{--fs-micro:9px;--fs-label:9.5px;--fs-body:10.5px}
  .hud-left{left:8px;right:auto;top:8px;bottom:8px;width:214px;gap:7px;display:flex;flex-direction:column}
  .hud-right{left:auto;right:8px;top:8px;bottom:8px;width:224px;gap:7px;display:flex;flex-direction:column}
  .hud-top{left:230px;right:240px;top:7px;justify-content:center}
  .hud-bot{display:none}
  .legend{display:none}
  .tourchip{height:28px;font-size:9.5px;padding:0 10px}
  .hdr-card{padding:9px 11px;display:block}
  .brand{font-size:13.5px}
  .brand-line{width:28px;height:2px;margin-bottom:4px}
  .brand-sub{display:none}
  .mob-sub{display:block;font-size:8.5px;margin-top:2px}
  .rpm-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:6px;text-align:left}
  .rpm-big{font-size:27px;letter-spacing:-1.4px}
  .rpm-max{font-size:8px;padding-bottom:0}
  .hdr-details{display:none}
  .v6-card,.chart-card,.layer-card,.mob-status{display:none}
  .hud-left > .trans-card{display:block}
  .hud-right > .cyl-card{display:block}
  .trans-card{padding:9px 10px;gap:6px}
  .sl-wrap{gap:3px;margin-top:0}
  input[type=range].w17-range{height:16px}
  .sl-head .cp{font-size:9px!important}
  .cyl-card{padding:9px 11px}
  .cyl-stroke{font-size:19px;margin:1px 0 4px}
  .stroke-list{display:none}
  .cyl-div{display:none}
  .bar-big{font-size:24px}
  .bar-meter{height:4px;margin-top:5px}
  .aero-line{font-size:9.5px;line-height:1.35;margin-top:6px}
  .ctrl-card{padding:9px 10px;gap:7px;margin-top:auto}
  .ctrl-group-title{font-size:8.5px;margin-bottom:3px}
  .tb{height:28px;font-size:9.5px;padding:0 6px}
  [data-wrap="sys"] .ctrl-row{grid-template-columns:repeat(2,minmax(0,1fr))}
  [data-wrap="sys"] .ctrl-row .tb{height:26px;font-size:9.5px}
  .ctrl-row .tb{font-size:9.5px}
  .hud-left > .layer-card{display:none}
  .mob-tel-btn{display:none}
}
.sheet-body .trans-card{margin-top:0}
.layer-row{width:100%;font-family:inherit;text-align:left;background:transparent;border-top:0;border-right:0;border-bottom:0;color:inherit}
.layer-row:focus-visible{outline:2px solid ${C.teal};outline-offset:2px}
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

  // ------------------------------------------------------------ Left rail
  const left = el(`<div class="hud-left"></div>`);
  ui.appendChild(left);

  // 1) Title & power header
  const hdr = el(`<div class="pn hdr-card"></div>`);
  left.appendChild(hdr);
  hdr.innerHTML = `
    <div class="hdr-top">
      <div>
        <div class="brand-line"></div>
        <div class="brand">Mercedes-AMG <em>W17</em></div>
        <div class="brand-sub">2026 CHAMPION · M17 1.6L V6</div>
        <div class="mob-sub" data-mmode-sub>X-MODE · 223 KM/H</div>
      </div>
    </div>
    <div class="rpm-row">
      <div class="rpm-big" data-rpm>9,000</div>
      <div class="rpm-max">/ 15,000 RPM</div>
    </div>
    <div class="hdr-details">
      <div class="meter"><i data-rpmfill style="width:60%"></i></div>
      <div class="hdr-line">
        <span class="cp mu">POWER OUTPUT</span>
        <span data-pwr class="cp" style="color:${C.ink}"></span>
      </div>
      <div class="hdr-split">
        <div class="cp mu" style="letter-spacing:.7px">50:50 HYBRID SPLIT (ICE + MGU-K)</div>
        <div class="split-bar"><i data-icebar></i><i data-mgukbar></i></div>
        <div data-split class="cp mu" style="margin-top:5px"></div>
      </div>
    </div>
  `;
  const rpmBig = hdr.querySelector('[data-rpm]');
  const rpmFill = hdr.querySelector('[data-rpmfill]');
  const totalPwr = hdr.querySelector('[data-pwr]');
  const iceBar = hdr.querySelector('[data-icebar]');
  const mgukBar = hdr.querySelector('[data-mgukbar]');
  const splitLabel = hdr.querySelector('[data-split]');
  const mobModeSub = hdr.querySelector('[data-mmode-sub]');

  // 2) Clickable teardown layer stack
  const layerCard = el(`<div class="pn layer-card"></div>`);
  left.appendChild(layerCard);
  layerCard.innerHTML = `
    <div class="card-head">
      <span class="cp">TEARDOWN LAYER</span>
      <span data-ltag class="cp" style="color:${C.teal}">1 / 4</span>
    </div>
    <div data-lstack class="layer-stack"></div>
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
    const row = el(
      `<button type="button" class="layer-row"><span style="min-width:0"><span class="l-t layer-title" style="display:block">${title}</span><span class="layer-sub" style="display:block">${sub}</span></span></button>`,
    );
    layerStack.appendChild(row);
    layerBtns[k] = row;
  });

  // 3) 90° V6 crank & MGU-K schematic
  const v6Card = el(`<div class="pn v6-card"></div>`);
  left.appendChild(v6Card);
  v6Card.innerHTML = `
    <div class="card-head">
      <span class="cp">90° V6 CRANK &amp; MGU-K</span>
      <span class="cp mu" style="letter-spacing:.5px">80 × 53 MM</span>
    </div>
    <svg data-v6 class="v6-svg" viewBox="0 0 244 132" style="aspect-ratio:244/132"></svg>
    <div class="v6-split"></div>
    <div data-mgukline class="mono v6-line"></div>
  `;
  const v6Svg = v6Card.querySelector('[data-v6]');
  const mgukLine = v6Card.querySelector('[data-mgukline]');

  // 4) Transport card with native range sliders
  const trans = el(`<div class="pn trans-card"></div>`);
  left.appendChild(trans);
  trans.innerHTML = `
    <div class="trans-row">
      <button type="button" data-b="pause" data-grp="act" class="tb" style="flex:1.4;background:${C.teal};color:#fff;border-color:${C.teal}">❚❚ PAUSE</button>
      <button type="button" data-b="back" data-grp="act" class="tb" style="flex:1">−15°</button>
      <button type="button" data-b="fwd" data-grp="act" class="tb" style="flex:1">+15°</button>
    </div>
    <div class="sl-wrap">
      <div class="sl-head"><span class="cp" style="font-size:10px">ENGINE RPM</span><span data-sval class="cp" style="font-size:10.5px;color:${C.teal}">9,000 RPM</span></div>
      <input data-srpm class="w17-range" type="range" min="3000" max="15000" step="100" value="9000" aria-label="Engine RPM">
    </div>
    <div class="sl-wrap">
      <div class="sl-head"><span class="cp" style="font-size:10px">PLAYBACK SPEED</span><span data-pval class="cp" style="font-size:10.5px">1 / 240 SPEED</span></div>
      <input data-splay class="w17-range" type="range" min="0" max="5" step="1" value="2" aria-label="Playback speed">
    </div>
  `;
  const speedVal = trans.querySelector('[data-sval]');
  const playVal = trans.querySelector('[data-pval]');
  const rpmInput = trans.querySelector('[data-srpm]');
  const playInput = trans.querySelector('[data-splay]');

  // ------------------------------------------------------------ Top center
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
      <button type="button" data-tour class="tourchip"><i></i>AUTO TOUR · CLICK TO TAKE OVER</button>
      <button type="button" data-mobtel class="mob-tel-btn" aria-expanded="false">TELEMETRY</button>
    </div>
  `;
  const tourChip = topBar.querySelector('[data-tour]');
  const mobTelBtn = topBar.querySelector('[data-mobtel]');

  // ------------------------------------------------------------ Right rail
  const right = el(`<div class="hud-right"></div>`);
  ui.appendChild(right);

  // 1) Cylinder, pressure, active aero & turbo
  const cylCard = el(`<div class="pn cyl-card"></div>`);
  right.appendChild(cylCard);
  cylCard.innerHTML = `
    <div class="cyl-head">
      <span data-cname class="cp">CYLINDER 1</span>
      <span data-ccrank class="cp mu" style="letter-spacing:.5px"></span>
    </div>
    <div data-sbig class="cyl-stroke">Power</div>
    <div data-slist class="stroke-list"></div>
    <div class="cyl-div"></div>
    <div class="bar-row">
      <span data-bbig class="bar-big">73</span>
      <span class="bar-unit">BAR<br>16.0:1 CR</span>
    </div>
    <div class="bar-meter"><i data-bfill></i></div>
    <div data-aeroturbo class="aero-line"></div>
  `;
  const cylName = cylCard.querySelector('[data-cname]');
  const cylCrank = cylCard.querySelector('[data-ccrank]');
  const strokeBig = cylCard.querySelector('[data-sbig]');
  const strokeList = cylCard.querySelector('[data-slist]');
  const barBig = cylCard.querySelector('[data-bbig]');
  const barFill = cylCard.querySelector('[data-bfill]');
  const aeroTurboLine = cylCard.querySelector('[data-aeroturbo]');

  // 2) Indicator diagram
  const idCard = el(`<div class="pn chart-card" data-g="charts"></div>`);
  right.appendChild(idCard);
  idCard.innerHTML = `
    <div class="card-head">
      <span class="cp">INDICATOR DIAGRAM</span>
      <span data-idcyl class="cp mu">CYL 1</span>
    </div>
    <svg data-idsvg class="chart-svg" viewBox="0 0 248 114"></svg>
  `;
  const idCyl = idCard.querySelector('[data-idcyl]');
  const idSvg = idCard.querySelector('[data-idsvg]');

  // 3) Power curve
  const pwrCard = el(`<div class="pn chart-card" data-g="charts"></div>`);
  right.appendChild(pwrCard);
  pwrCard.innerHTML = `
    <div class="card-head">
      <span class="cp">M17 POWER CURVE</span>
      <span class="cp mu">750 KW MAX</span>
    </div>
    <svg data-pwrsvg class="chart-svg" viewBox="0 0 248 114"></svg>
  `;
  const pwrSvg = pwrCard.querySelector('[data-pwrsvg]');

  // 4) Live status strip (phones only) + controls dock
  const mobStatus = el(
    `<div class="mob-status"><span><i></i><b data-mspeed>223 KM/H</b></span><span data-mturbo>TURBO 95K</span><span data-mmode>X-MODE</span></div>`,
  );
  right.appendChild(mobStatus);
  const mSpeed = mobStatus.querySelector('[data-mspeed]');
  const mTurbo = mobStatus.querySelector('[data-mturbo]');
  const mMode = mobStatus.querySelector('[data-mmode]');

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
  const camBtns = {};
  const shellBtns = {};
  const sysBtns = {};
  const actBtns = {};
  const makeGroup = (title, keys, kind, map) => {
    const wrap = el(
      `<div data-wrap="${kind}"><div class="cp mu ctrl-group-title">${title}</div><div class="ctrl-row" style="--cols:${keys.length}">${keys
        .map((k) => `<button type="button" data-b="${k}" data-grp="${kind}" class="tb">${L[k]}</button>`)
        .join('')}</div></div>`,
    );
    ctrlCard.appendChild(wrap);
    wrap.querySelectorAll('[data-b]').forEach((n) => (map[n.dataset.b] = n));
  };
  makeGroup('VIEW', CAMS, 'cam', camBtns);
  makeGroup('TEARDOWN', SHELLS, 'shell', shellBtns);
  makeGroup('SYSTEMS', SYSTEMS, 'sys', sysBtns);
  ui.querySelectorAll('[data-grp="act"]').forEach((n) => (actBtns[n.dataset.b] = n));

  // Flat legacy map: cam keys win the one legitimate name clash ("core") so the
  // VIEW CORE button is never mistaken for the TEARDOWN CORE button.
  const btn = {...shellBtns, ...camBtns, ...sysBtns, ...actBtns};
  ui.querySelectorAll('[data-b]').forEach((n) => {
    if (!n.dataset.grp) btn[n.dataset.b] = n;
  });

  // ------------------------------------------------------------ Bottom center: firing order
  const bot = el(`<div class="hud-bot"></div>`);
  ui.appendChild(bot);
  const foBar = el(
    `<div class="fo-bar"><div class="fo-title"><b>V6 FIRING ORDER</b> — CLICK CYLINDER TO TRACK</div><div class="fo-pills"></div><div class="fo-sub">90° EVEN-FIRE SPLIT-PIN · 1 POWER STROKE EVERY 120°</div></div>`,
  );
  bot.appendChild(foBar);
  bot.appendChild(el(`<div class="hint">DRAG TO ORBIT · SCROLL / PINCH TO ZOOM · KEYS 1–5 VIEWS · R RESETS · H HIDES UI</div>`));

  const foPillsWrap = foBar.querySelector('.fo-pills');
  const foBtns = {};
  ORDER.forEach((c, idx) => {
    if (idx) foPillsWrap.appendChild(el(`<div class="fo-line"></div>`));
    const p = el(`<button type="button" class="fo-pill">${c}</button>`);
    foPillsWrap.appendChild(p);
    foBtns[c] = p;
  });

  // ------------------------------------------------------------ Mobile telemetry sheet
  const sheet = el(
    `<div class="mob-sheet" aria-hidden="true"><div class="sheet-head"><span class="cp">TELEMETRY</span><button type="button" class="tb sheet-close" data-sheet-close>CLOSE</button></div><div class="sheet-body"></div></div>`,
  );
  const scrim = el(`<div class="sheet-scrim"></div>`);
  ui.append(scrim, sheet);
  const sheetBody = sheet.querySelector('.sheet-body');
  const sheetClose = sheet.querySelector('[data-sheet-close]');

  const sheetOrder = [trans, layerCard, cylCard, idCard, pwrCard, v6Card];
  const sheetSet = new Set(sheetOrder);
  const sheetRestore = [...sheetOrder].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  const homes = new Map();
  for (const card of sheetOrder) {
    // Remember the nearest sibling that stays in the rail, so cards always come
    // home in their original order no matter which order they are re-inserted.
    let anchor = card.nextSibling;
    while (anchor && sheetSet.has(anchor)) anchor = anchor.nextSibling;
    homes.set(card, {parent: card.parentNode, anchor});
  }
  let sheetMoved = false;
  let closeTimer = 0;
  const phone = () => innerWidth <= 860;

  const moveToSheet = () => {
    if (sheetMoved) return;
    for (const card of sheetOrder) sheetBody.appendChild(card);
    sheetMoved = true;
  };
  const moveHome = () => {
    if (!sheetMoved) return;
    for (const card of sheetRestore) {
      const home = homes.get(card);
      if (home.anchor && home.anchor.parentNode === home.parent) home.parent.insertBefore(card, home.anchor);
      else home.parent.appendChild(card);
    }
    sheetMoved = false;
  };
  const setSheet = (open) => {
    clearTimeout(closeTimer);
    if (open) {
      if (!phone()) return;
      moveToSheet();
      ui.classList.add('mob-open');
      mobTelBtn.textContent = 'CLOSE';
      mobTelBtn.setAttribute('aria-expanded', 'true');
      sheet.setAttribute('aria-hidden', 'false');
    } else {
      ui.classList.remove('mob-open');
      mobTelBtn.textContent = 'TELEMETRY';
      mobTelBtn.setAttribute('aria-expanded', 'false');
      sheet.setAttribute('aria-hidden', 'true');
      if (phone()) closeTimer = setTimeout(moveHome, 230);
      else moveHome();
    }
  };
  mobTelBtn.addEventListener('click', () => setSheet(!ui.classList.contains('mob-open')));
  sheetClose.addEventListener('click', () => setSheet(false));
  scrim.addEventListener('click', () => setSheet(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.classList.contains('mob-open')) setSheet(false);
  });
  addEventListener('resize', () => {
    if (phone()) return;
    setSheet(false);
    moveHome();
  });

  // ------------------------------------------------------------ Callouts & auto-tour cursor
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0;pointer-events:none"></div>`);
  // Rail geometry is read once per viewport size, never per frame (avoids layout thrash).
  let rails = {w: 0, h: 0, wide: true, gapL: 0, gapR: 0, top: 0, bottom: 0};
  const ring = el(`<div class="ring"></div>`);
  const cur = el(`<div class="cur"><svg width="24" height="24" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  ui.append(callSvg, callG, ring, cur);

  const centreOf = (n) => {
    if (!n) return [0, 0];
    const r = n.getBoundingClientRect();
    return r.width > 0 ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0];
  };
  const camSpot = (k) => centreOf(camBtns[k]);
  const shellSpot = (k) => centreOf(shellBtns[k]);
  const sysSpot = (k) => centreOf(sysBtns[k]);
  const spotOf = (k) => centreOf(camBtns[k] || shellBtns[k] || sysBtns[k] || actBtns[k]);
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
    camBtns,
    shellBtns,
    sysBtns,
    actBtns,
    layerBtns,
    foBtns,
    tourChip,
    rpmInput,
    playInput,
    setSheet,
    spotOf,
    camSpot,
    shellSpot,
    sysSpot,
    foSpotOf,
    speedKnob: (v) => sliderSpotOf(rpmInput, v),
    playKnob: (v) => sliderSpotOf(playInput, v),
    get spots() {
      const o = {};
      for (const k of CAMS) o[k] = camSpot(k);
      for (const k of SHELLS) o[`shell:${k}`] = shellSpot(k);
      for (const k of SYSTEMS) o[k] = sysSpot(k);
      for (const k of Object.keys(actBtns)) o[k] = centreOf(actBtns[k]);
      return o;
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
      actBtns.pause.innerHTML = s.paused ? '▶ PLAY' : '❚❚ PAUSE';

      // Mobile one-line status
      const mode = s.aero > 0.5 ? 'X-MODE' : 'Z-MODE';
      mSpeed.textContent = `${Math.round(tel.speedKmh)} KM/H`;
      mTurbo.textContent = `TURBO ${Math.round(tel.turboRpm / 1000)}K`;
      mMode.textContent = mode;
      mobModeSub.textContent = `${mode} · ${Math.round(tel.speedKmh)} KM/H`;

      // Layer stack active highlight
      const li = LAYERS.findIndex(([k]) => k === s.shell);
      layerTag.textContent = `${li + 1} / 4`;
      LAYERS.forEach(([k], idx) => {
        const row = layerBtns[k];
        const act = k === s.shell;
        row.style.borderLeftColor = act ? C.teal : '#dfe4ea';
        row.style.background = act ? 'rgba(0,155,143,.09)' : 'transparent';
        row.querySelector('.l-t').style.color = act ? C.teal : idx < li ? C.ink : C.sub;
      });

      // 90° V6 crank & MGU-K schematic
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

      // Cylinder & aero telemetry
      const ph = s.psi;
      const stroke = STROKES[Math.floor((((ph % 720) + 720) % 720) / 180)];
      cylName.textContent = `CYLINDER ${s.cyl}`;
      cylCrank.innerHTML = `<b style="color:${C.ink}">${Math.round(((ph % 720) + 720) % 720)}°</b> CRANK`;
      strokeBig.textContent = stroke.charAt(0) + stroke.slice(1).toLowerCase();
      strokeBig.style.color = stroke === 'POWER' ? C.teal : C.ink;
      strokeList.innerHTML = ['INTAKE', 'COMPRESSION', 'POWER', 'EXHAUST']
        .map(
          (n) =>
            `<div class="stroke-row" style="color:${n === stroke ? C.ink : C.mute}"><i style="background:${n === stroke ? C.teal : '#e2e6ea'}"></i>${n}</div>`,
        )
        .join('');

      const bar = pressure(ph);
      barBig.textContent = bar < 10 ? bar.toFixed(1) : Math.round(bar);
      barFill.style.width = `${Math.min(100, (bar / 120) * 100).toFixed(1)}%`;
      aeroTurboLine.innerHTML = `AERO <b>${s.aero > 0.5 ? 'X-MODE' : 'Z-MODE'}</b> (${tel.frontFlapDeg.toFixed(0)}°/${tel.rearFlapDeg.toFixed(0)}°) · ${Math.round(tel.speedKmh)} KM/H<br>TURBO <b>${Math.round(tel.turboRpm / 1000)}k RPM</b> · DF ${tel.downforceKn.toFixed(1)} kN`;

      // P-V indicator diagram
      {
        idCyl.innerHTML = `CYL <b style="color:${C.ink}">${s.cyl}</b>`;
        const W = 248;
        const X = (v) => 28 + ((v - 1) / (E.cr - 1)) * (W - 38);
        const Y = (p) => 94 - Math.min(1, p / 125) * 80;
        let loop = '';
        for (let d = 0; d <= 720; d += 3) loop += `${d ? 'L' : 'M'}${X(volume(d)).toFixed(1)} ${Y(pressure(d)).toFixed(1)}`;
        idSvg.innerHTML = `
          <text x="4" y="14" font-size="9" font-weight="600" fill="${C.sub}">bar</text>
          <text x="23" y="${Y(100) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">100</text>
          <text x="23" y="${Y(50) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">50</text>
          <text x="23" y="${Y(0) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">0</text>
          <line x1="${X(1)}" x2="${X(E.cr)}" y1="${Y(50)}" y2="${Y(50)}" stroke="#eceff3" stroke-width="1"/>
          <line x1="${X(1)}" x2="${X(E.cr)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <line x1="${X(1)}" x2="${X(1)}" y1="${Y(122)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <path d="${loop} Z" fill="rgba(0,155,143,.14)" stroke="${C.ink}" stroke-width="1.5"/>
          <circle cx="${X(volume(ph)).toFixed(1)}" cy="${Y(pressure(ph)).toFixed(1)}" r="3.8" fill="${C.teal}"/>
          <text x="${X(1)}" y="${Y(0) + 14}" font-size="9" font-weight="600" fill="${C.sub}">TDC</text>
          <text x="${X(E.cr)}" y="${Y(0) + 14}" font-size="9" font-weight="600" text-anchor="end" fill="${C.sub}">BDC (16:1)</text>
        `;
      }

      // M17 hybrid power curve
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
          <text x="23" y="${Y(750) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">750</text>
          <text x="23" y="${Y(400) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">400</text>
          <text x="23" y="${Y(0) + 3}" font-size="9" text-anchor="end" fill="${C.sub}">0</text>
          <line x1="${X(3000)}" x2="${X(RPM_MAX)}" y1="${Y(400)}" y2="${Y(400)}" stroke="#eceff3" stroke-width="1"/>
          <line x1="${X(3000)}" x2="${X(RPM_MAX)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.ink}" stroke-width="1"/>
          <path d="${icePath}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-dasharray="3 2"/>
          <path d="${totPath}" fill="none" stroke="${C.teal}" stroke-width="2.2"/>
          <line x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${Y(760)}" y2="${Y(0)}" stroke="${C.teal}" stroke-width="1.4"/>
          <circle cx="${xr.toFixed(1)}" cy="${Y(tel.totalKw).toFixed(1)}" r="3.8" fill="${C.teal}"/>
          <text x="${X(3000)}" y="${Y(0) + 14}" font-size="9" font-weight="600" fill="${C.sub}">3k</text>
          <text x="${X(9000)}" y="${Y(0) + 14}" font-size="9" font-weight="600" text-anchor="middle" fill="${C.sub}">9k</text>
          <text x="${X(15000)}" y="${Y(0) + 14}" font-size="9" font-weight="600" text-anchor="end" fill="${C.sub}">15k RPM</text>
        `;
      }

      // Firing order pills
      ORDER.forEach((c) => {
        const p = foBtns[c];
        const firing = c === s.firing;
        const tracked = c === s.cyl;
        p.style.background = firing ? C.teal : '#fff';
        p.style.color = firing ? '#fff' : C.ink;
        p.style.borderColor = tracked ? C.teal : '#c6cfd9';
        p.style.boxShadow = tracked ? `0 0 0 3px rgba(0,155,143,.22)` : 'none';
      });

      // Control button active states (separate maps keep CORE unambiguous)
      for (const k of CAMS) {
        const on = s.cam === k;
        camBtns[k].style.background = on ? C.ink : '#fff';
        camBtns[k].style.color = on ? '#fff' : C.ink;
        camBtns[k].style.borderColor = on ? C.ink : C.line;
        camBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      for (const k of SHELLS) {
        const on = s.shell === k;
        shellBtns[k].style.background = on ? C.ink : '#fff';
        shellBtns[k].style.color = on ? '#fff' : C.ink;
        shellBtns[k].style.borderColor = on ? C.ink : C.line;
        shellBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      for (const k of SYSTEMS) {
        const on = !!s.systems[k];
        sysBtns[k].style.background = on ? C.teal : '#fff';
        sysBtns[k].style.color = on ? '#fff' : C.ink;
        sysBtns[k].style.borderColor = on ? C.teal : C.line;
        sysBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }

      // Callout leaders. Desktop clamps them to the open centre between the two
      // rails; phones get anchored chips with a short leader so annotations stay
      // readable on a narrow screen.
      const vw = innerWidth || 1600;
      const vh = innerHeight || 900;
      if (rails.w !== vw || rails.h !== vh) {
        const l = left.getBoundingClientRect();
        const r = right.getBoundingClientRect();
        rails = {
          w: vw,
          h: vh,
          // Full-width header + bottom dock (portrait phones) vs side rails.
          wide: l.width < vw * 0.7,
          gapL: l.right + 14,
          gapR: r.left - 14,
          top: l.bottom + 8,
          bottom: r.top - 8,
        };
      }
      const wide = rails.wide;
      const cl = (v, a, b) => Math.min(b, Math.max(a, v));
      let lh = '';
      let ch = '';
      if (wide) {
        const gapL = rails.gapL;
        const gapR = rails.gapR;
        for (const c of s.callouts) {
          if (c.o < 0.02 || !c.at) continue;
          const [ax, ay] = c.at;
          if (ax < -60 || ax > vw + 60 || ay < -60 || ay > vh + 60) continue;
          const lx = Math.max(gapL, Math.min(gapR - (c.w + 58), (c.label[0] / 1600) * vw));
          const ly = Math.min(vh - 80, Math.max(80, (c.label[1] / 900) * vh));
          lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${lx.toFixed(1)},${(ly + 16).toFixed(1)} ${(lx + c.w).toFixed(1)},${(ly + 16).toFixed(1)}" fill="none" stroke="${C.sub}" stroke-width="1" opacity="${c.o.toFixed(2)}"/>`;
          ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 12).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b>${c.name}</b><span>${c.sub}</span></div>`;
        }
      } else {
        const top = Math.max(64, rails.top);
        const bottom = Math.max(top + 120, Math.min(vh - 8, rails.bottom));
        const placed = [];
        let shown = 0;
        for (const c of s.callouts) {
          if (shown >= 3 || c.o < 0.02 || !c.at) continue;
          const [ax, ay] = c.at;
          if (ax < -20 || ax > vw + 20 || ay < top - 24 || ay > bottom + 24) continue;
          const w = cl(Math.max(c.name.length * 6.6, c.sub.length * 4.9) + 30, 104, vw - 16);
          const h = c.sub.length * 4.9 > w - 22 ? 40 : 34;
          const hits = (y) => placed.some((r) => y < r.y + r.h + 6 && y + h + 6 > r.y);
          let ly = cl(ay - h / 2, top, bottom - h);
          for (const d of [0, h + 8, -(h + 8), 2 * (h + 8), -2 * (h + 8)]) {
            const y = cl(ly + d, top, bottom - h);
            if (!hits(y)) {
              ly = y;
              break;
            }
          }
          // Push the chip toward the nearest screen edge so it sits beside the
          // part instead of covering the model in the middle of the frame.
          const flip = ax < vw * 0.5;
          const lx = flip ? cl(ax - 16 - w, 8, vw - 8 - w) : cl(ax + 16, 8, vw - 8 - w);
          placed.push({x: lx, y: ly, w, h});
          shown++;
          const ex = flip ? lx + w : lx;
          const ey = ly + h / 2;
          lh += `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.4" fill="${C.teal}" opacity="${c.o.toFixed(2)}"/>`;
          lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="${C.sub}" stroke-width="1" opacity="${c.o.toFixed(2)}"/>`;
          ch += `<div class="call" style="width:${w.toFixed(0)}px;box-sizing:border-box;left:${lx.toFixed(1)}px;top:${ly.toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b>${c.name}</b><span>${c.sub}</span></div>`;
        }
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
  };
}

