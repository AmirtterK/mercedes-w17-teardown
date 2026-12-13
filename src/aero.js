// Curved aerodynamic geometry builders & high-detail PBR textures for the 2026 Mercedes-AMG F1 W17.
// Provides: Catmull-Rom lofting, NACA airfoil wings, teardrop aero wishbone struts, spiral turbo volutes,
// carbon twill bump, radiator fin cores, gold Mylar heat-shield foil, F1 steering display, and sponsor decals.
import * as THREE from 'three';

const V3 = THREE.Vector3;

// ------------------------------------------------------------ vector logo & texture helpers
function drawStar(g, x, y, r, color = '#d9dee4', alpha = 1) {
  g.save();
  g.translate(x, y);
  g.globalAlpha = alpha;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(1.2, r * 0.14);
  g.beginPath();
  g.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const a1 = a - 0.23;
    const a2 = a + 0.23;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a1) * r * 0.22, Math.sin(a1) * r * 0.22);
    g.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    g.lineTo(Math.cos(a2) * r * 0.22, Math.sin(a2) * r * 0.22);
    g.closePath();
    g.fill();
  }
  g.restore();
}

function drawBadge(g, text, x, y, w, h, {bg = null, fg = '#ffffff', font = '700 26px Inter,sans-serif', border = null} = {}) {
  g.save();
  g.translate(x, y);
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(-w / 2, -h / 2, w, h);
  }
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = 2;
    g.strokeRect(-w / 2, -h / 2, w, h);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 0, 1);
  g.restore();
}

function drawMicrosoft(g, x, y, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const cols = ['#f25022', '#7fba00', '#00a4ef', '#ffb900'];
  const s = 13;
  const gap = 2.5;
  [
    [-s - gap / 2, -s - gap / 2],
    [gap / 2, -s - gap / 2],
    [-s - gap / 2, gap / 2],
    [gap / 2, gap / 2],
  ].forEach(([px, py], i) => {
    g.fillStyle = cols[i];
    g.fillRect(px - 52, py, s, s);
  });
  g.fillStyle = '#ffffff';
  g.font = '700 23px Inter,sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('Microsoft', -31, 1);
  g.restore();
}

export function makeW17Textures() {
  // 1) 2x2 Twill Carbon Fiber albedo & bump textures
  const cTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#191c21';
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const p = ((x + y) / 8) % 2 === 0;
        g.fillStyle = p ? '#262a33' : '#14161b';
        g.fillRect(x, y, 4, 8);
        g.fillStyle = p ? '#16191f' : '#22262e';
        g.fillRect(x + 4, y, 4, 8);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(28, 28);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const cBump = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const p = ((x + y) / 8) % 2 === 0;
        g.fillStyle = p ? '#d8d8d8' : '#555555';
        g.fillRect(x, y, 4, 8);
        g.fillStyle = p ? '#666666' : '#c4c4c4';
        g.fillRect(x + 4, y, 4, 8);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(28, 28);
    return t;
  })();

  // 2) Aluminum Radiator / Intercooler Micro-Fin Core Texture
  const radTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#aeb4bc';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) {
      g.fillStyle = '#4f555e';
      g.fillRect(0, y, 256, 2);
      g.fillStyle = '#d4d8df';
      g.fillRect(0, y + 2, 256, 2);
    }
    for (let x = 0; x < 256; x += 12) {
      g.fillStyle = 'rgba(40,45,52,0.28)';
      g.fillRect(x, 0, 2, 256);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 3) Gold Mylar Reflective Thermal Heat-Shield Foil
  const goldTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#d4a338';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      const x = ((i * 53) % 128);
      const y = ((i * 89) % 128);
      g.fillStyle = i % 2 ? 'rgba(255,232,150,0.26)' : 'rgba(130,86,12,0.24)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 18, y + 7);
      g.lineTo(x + 6, y + 19);
      g.closePath();
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 4) Drilled Carbone Industries C/C Brake Disc
  const discTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#2d3036';
    g.fillRect(0, 0, 256, 256);
    for (let r = 56; r <= 114; r += 13) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 18) {
        g.fillStyle = '#121316';
        g.beginPath();
        g.arc(128 + Math.cos(a + r * 0.01) * r, 128 + Math.sin(a + r * 0.01) * r, 2.3, 0, Math.PI * 2);
        g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 5) Steering Wheel F1 Telemetry Screen + Rotary Encoders
  const steerTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#121418';
    g.fillRect(0, 0, 256, 128);
    // Shift LEDs across top
    ['#00e0cb', '#00e0cb', '#00e0cb', '#e53935', '#e53935', '#2979ff', '#2979ff'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(62 + i * 20, 10, 12, 7);
    });
    // Central OLED display
    g.fillStyle = '#071214';
    g.fillRect(62, 24, 132, 74);
    g.strokeStyle = '#00d2be';
    g.lineWidth = 2;
    g.strokeRect(62, 24, 132, 74);
    g.fillStyle = '#00e5cf';
    g.font = '800 42px Inter,sans-serif';
    g.textAlign = 'center';
    g.fillText('8', 128, 71);
    g.fillStyle = '#9aa3ad';
    g.font = '700 11px JetBrains Mono,monospace';
    g.fillText('ERS 100%  X-MODE', 128, 90);
    // Colored rotary dials left & right
    [['#e53935', 28, 52], ['#fbc02d', 28, 92], ['#00d2be', 228, 52], ['#2979ff', 228, 92]].forEach(([col, x, y]) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, 12, 0, Math.PI * 2);
      g.fill();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 6) Nose & Monocoque top/side livery
  const noseTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0.0, '#d5dae1');
    gr.addColorStop(0.35, '#c4cad2');
    gr.addColorStop(0.55, '#2b3038');
    gr.addColorStop(1.0, '#16181d');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1024);

    // Zebra speed slashes in silver->carbon blend
    g.fillStyle = '#1a1d23';
    for (let i = 0; i < 8; i++) g.fillRect(0, 368 + i * 23, 1024, 8);

    // Petronas turquoise twin stripes along nose flanks
    g.fillStyle = '#00d2be';
    g.fillRect(365, 20, 14, 980);
    g.fillRect(645, 20, 14, 980);

    drawStar(g, 512, 92, 34, '#1b1e24', 0.94);
    drawBadge(g, '12', 512, 232, 130, 80, {fg: '#00a89b', font: '900 76px Inter,sans-serif'});
    drawBadge(g, 'SNAPDRAGON', 512, 342, 185, 32, {fg: '#e01b24', font: '800 21px Inter,sans-serif'});
    drawBadge(g, 'CROWDSTRIKE', 258, 585, 190, 36, {fg: '#ffffff', font: '800 22px Inter,sans-serif'});
    drawBadge(g, 'CROWDSTRIKE', 766, 585, 190, 36, {fg: '#ffffff', font: '800 22px Inter,sans-serif'});
    drawBadge(g, 'INEOS', 258, 455, 110, 30, {bg: '#c8102e', fg: '#ffffff', font: '800 18px Inter,sans-serif'});
    drawBadge(g, 'INEOS', 766, 455, 110, 30, {bg: '#c8102e', fg: '#ffffff', font: '800 18px Inter,sans-serif'});

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();

  // 7) Sidepod sculpted livery + cooling gills/louvres + upright sponsor stickers
  const sidepodTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#181b20';
    g.fillRect(0, 0, 1024, 512);

    // Carbon twill micro grid
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < 512; y += 8) {
      for (let x = y % 16 === 0 ? 0 : 4; x < 1024; x += 8) g.fillRect(x, y, 4, 4);
    }

    // Upper sidepod cooling louvre gills (left & right shoulders)
    for (const gx of [408, 616]) {
      for (let y = 145; y < 340; y += 16) {
        g.fillStyle = '#090a0d';
        g.fillRect(gx - 22, y, 44, 6);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(gx - 22, y + 6, 44, 2);
      }
    }

    // AMG Rhombus shoulder accents
    g.fillStyle = 'rgba(205, 212, 222, 0.24)';
    for (let y = 40; y < 460; y += 28) {
      g.beginPath();
      g.moveTo(395, y);
      g.lineTo(425, y - 10);
      g.lineTo(425, y + 6);
      g.lineTo(395, y + 16);
      g.closePath();
      g.fill();
    }

    // Sweeping Petronas Turquoise flow ribbon along flanks
    const grad = g.createLinearGradient(0, 20, 0, 490);
    grad.addColorStop(0, '#00e5cf');
    grad.addColorStop(0.7, '#00b8a8');
    grad.addColorStop(1, '#007f74');
    g.strokeStyle = grad;
    g.lineWidth = 18;
    for (const cx of [255, 769]) {
      g.beginPath();
      g.moveTo(cx, 25);
      g.bezierCurveTo(cx + (cx < 512 ? 12 : -12), 180, cx + (cx < 512 ? 32 : -32), 340, cx + (cx < 512 ? 42 : -42), 495);
      g.stroke();
    }

    const rotTxt = (x, y, ang, drawFn) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      drawFn();
      g.restore();
    };
    rotTxt(310, 125, Math.PI / 2, () => drawMicrosoft(g, 0, 0, 0.88));
    rotTxt(305, 255, Math.PI / 2, () => drawBadge(g, 'PETRONAS', 0, 0, 240, 48, {fg: '#00e5cf', font: '900 34px Inter,sans-serif'}));
    rotTxt(325, 395, Math.PI / 2, () => drawBadge(g, 'TeamViewer', 0, 0, 180, 36, {fg: '#ffffff', font: '700 22px Inter,sans-serif'}));
    rotTxt(230, 195, Math.PI / 2, () => drawBadge(g, 'CROWDSTRIKE', 0, 0, 175, 30, {fg: '#e42430', font: '800 18px Inter,sans-serif'}));

    rotTxt(714, 125, -Math.PI / 2, () => drawMicrosoft(g, 0, 0, 0.88));
    rotTxt(719, 255, -Math.PI / 2, () => drawBadge(g, 'PETRONAS', 0, 0, 240, 48, {fg: '#00e5cf', font: '900 34px Inter,sans-serif'}));
    rotTxt(699, 395, -Math.PI / 2, () => drawBadge(g, 'TeamViewer', 0, 0, 180, 36, {fg: '#ffffff', font: '700 22px Inter,sans-serif'}));
    rotTxt(794, 195, -Math.PI / 2, () => drawBadge(g, 'CROWDSTRIKE', 0, 0, 175, 30, {fg: '#e42430', font: '800 18px Inter,sans-serif'}));

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();

  // 8) Engine Cover & Airbox livery
  const coverTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0.0, '#cbd1d9');
    gr.addColorStop(0.45, '#b6bec8');
    gr.addColorStop(0.72, '#282d35');
    gr.addColorStop(1.0, '#16181d');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1024);

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const sx = 120 + col * 130 + (row % 2) * 65;
        const sy = 440 + row * 110;
        drawStar(g, sx, sy, 22, '#e8edf3', 0.36 - row * 0.05);
      }
    }

    g.fillStyle = '#c8102e';
    g.fillRect(340, 20, 344, 155);
    drawBadge(g, 'INEOS', 512, 95, 240, 60, {fg: '#ffffff', font: '900 44px Inter,sans-serif'});
    const rotCov = (x, y, ang, fn) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      fn();
      g.restore();
    };
    rotCov(275, 330, Math.PI / 2, () => drawMicrosoft(g, 0, 0, 1.0));
    rotCov(749, 330, -Math.PI / 2, () => drawMicrosoft(g, 0, 0, 1.0));
    rotCov(275, 560, Math.PI / 2, () => drawBadge(g, 'PETRONAS', 0, 0, 230, 48, {fg: '#00cbb8', font: '900 32px Inter,sans-serif'}));
    rotCov(749, 560, -Math.PI / 2, () => drawBadge(g, 'PETRONAS', 0, 0, 230, 48, {fg: '#00cbb8', font: '900 32px Inter,sans-serif'}));
    rotCov(275, 765, Math.PI / 2, () => drawBadge(g, '12', 0, 0, 120, 80, {fg: '#00e0cb', font: '900 72px Inter,sans-serif'}));
    rotCov(749, 765, -Math.PI / 2, () => drawBadge(g, '12', 0, 0, 120, 80, {fg: '#00e0cb', font: '900 72px Inter,sans-serif'}));

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();

  const rearWingTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#181b20';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#00cbb8';
    g.fillRect(0, 0, 1024, 18);
    drawBadge(g, 'PETRONAS', 512, 134, 680, 120, {fg: '#00e0cb', font: '900 92px Inter,sans-serif'});
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const endplateTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#181a1f';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#00d2be';
    g.fillRect(0, 20, 512, 22);
    drawBadge(g, 'UBS', 256, 220, 260, 110, {fg: '#ffffff', font: '900 84px Inter,sans-serif'});
    drawBadge(g, 'AMG', 256, 360, 240, 70, {fg: '#cfd5dd', font: '800 44px Inter,sans-serif'});
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const pirelliTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = '#00d2be';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(256, 256, 184, 0.2, Math.PI - 0.2);
    g.stroke();
    g.beginPath();
    g.arc(256, 256, 184, Math.PI + 0.2, Math.PI * 2 - 0.2);
    g.stroke();
    const arcText = (txt, radius, startAng, step) => {
      g.save();
      g.fillStyle = '#f2f4f7';
      g.font = '800 22px Inter,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < txt.length; i++) {
        const a = startAng + i * step;
        g.save();
        g.translate(256 + Math.cos(a) * radius, 256 + Math.sin(a) * radius);
        g.rotate(a + Math.PI / 2);
        g.fillText(txt[i], 0, 0);
        g.restore();
      }
      g.restore();
    };
    arcText('PIRELLI', 184, -Math.PI / 2 - 0.36, 0.12);
    arcText('P ZERO', 184, Math.PI / 2 - 0.30, 0.12);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  return {cTex, cBump, radTex, goldTex, discTex, steerTex, noseTex, sidepodTex, coverTex, rearWingTex, endplateTex, pirelliTex};
}

// ------------------------------------------------------------ smooth curved geometry primitives
export function loftCurve(stations, uSegs = 40, vSteps = 32) {
  const ringPts = [];
  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const ctrl = stations.map((st) => {
      const [x, y] = st.eval(u);
      return new V3(x, y, st.z);
    });
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', 0.5);
    ringPts.push(curve.getPoints(vSteps));
  }

  const pos = [];
  const uvs = [];
  const idx = [];
  for (let v = 0; v <= vSteps; v++) {
    for (let i = 0; i <= uSegs; i++) {
      const p = ringPts[i][v];
      pos.push(p.x, p.y, p.z);
      uvs.push(i / uSegs, 1 - v / vSteps);
    }
  }
  const stride = uSegs + 1;
  for (let v = 0; v < vSteps; v++) {
    for (let i = 0; i < uSegs; i++) {
      const a = v * stride + i;
      const b = a + 1;
      const c = (v + 1) * stride + i;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const cap = (vIdx, flip) => {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < uSegs; i++) {
      const p = ringPts[i][vIdx];
      cx += p.x;
      cy += p.y;
      cz += p.z;
    }
    const cIdx = pos.length / 3;
    pos.push(cx / uSegs, cy / uSegs, cz / uSegs);
    uvs.push(0.5, flip ? 0 : 1);
    const base = vIdx * stride;
    for (let i = 0; i < uSegs; i++) {
      if (flip) idx.push(cIdx, base + i + 1, base + i);
      else idx.push(cIdx, base + i, base + i + 1);
    }
  };
  cap(0, false);
  cap(vSteps, true);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildAirfoilWing(spanFn, spanSegs = 28, profSegs = 24) {
  const foilPts = [];
  for (let i = 0; i <= profSegs; i++) {
    const t = (i / profSegs) * Math.PI * 2;
    const xc = 0.5 * (1 - Math.cos(t));
    const halfT = 0.5 * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1036 * xc ** 4);
    const camber = 0.08 * Math.sin(Math.PI * xc);
    const sgn = t <= Math.PI ? 1 : -1;
    foilPts.push([xc, camber + sgn * halfT * 2.2]);
  }
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let si = 0; si <= spanSegs; si++) {
    const s = si / spanSegs;
    const st = spanFn(s);
    const tw = (st.twistDeg ?? 0) * (Math.PI / 180);
    const ct = Math.cos(tw);
    const sn = Math.sin(tw);
    for (let pi = 0; pi <= profSegs; pi++) {
      const [xc, yc] = foilPts[pi];
      const lz = (0.5 - xc) * st.chord;
      const ly = yc * st.thick;
      const rz = lz * ct - ly * sn;
      const ry = lz * sn + ly * ct;
      pos.push(st.x, st.y + ry, st.z + rz);
      uvs.push(s, pi / profSegs);
    }
  }
  const stride = profSegs + 1;
  for (let si = 0; si < spanSegs; si++) {
    for (let pi = 0; pi < profSegs; pi++) {
      const a = si * stride + pi;
      const b = a + 1;
      const c = (si + 1) * stride + pi;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Aerodynamic teardrop carbon wishbone / pushrod link connecting 3D points pA -> pB */
export function buildAeroStrut(pA, pB, chord = 32, thick = 11) {
  const a = new V3(...pA);
  const b = new V3(...pB);
  const len = a.distanceTo(b);
  const sh = new THREE.Shape();
  sh.moveTo(chord * 0.5, 0);
  sh.bezierCurveTo(chord * 0.45, thick * 0.65, -chord * 0.15, thick * 0.55, -chord * 0.5, 0);
  sh.bezierCurveTo(-chord * 0.15, -thick * 0.55, chord * 0.45, -thick * 0.65, chord * 0.5, 0);
  const g = new THREE.ExtrudeGeometry(sh, {depth: len, bevelEnabled: false, curveSegments: 10});
  g.translate(0, 0, -len / 2);
  g.computeVertexNormals();
  return {geo: g, mid: a.clone().add(b).multiplyScalar(0.5), dir: b.clone().sub(a).normalize()};
}

/** True logarithmic-spiral snail volute shell for F1 turbocharger turbine & compressor */
export function buildSpiralVolute(rStart = 32, rEnd = 66, tubeR0 = 14, tubeR1 = 28, arcRad = Math.PI * 1.55, segs = 40) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = u * arcRad;
    const r = rStart + (rEnd - rStart) * u;
    pts.push(new V3(Math.cos(ang) * r, Math.sin(ang) * r, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const radSegs = 14;
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = pts[i];
    const rad = tubeR0 + (tubeR1 - tubeR0) * u;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radSegs; j++) {
      const th = (j / radSegs) * Math.PI * 2;
      const vx = p.x + rad * (Math.cos(th) * N.x + Math.sin(th) * B.x);
      const vy = p.y + rad * (Math.cos(th) * N.y + Math.sin(th) * B.y);
      const vz = p.z + rad * (Math.cos(th) * N.z + Math.sin(th) * B.z);
      pos.push(vx, vy, vz);
    }
  }
  const stride = radSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
