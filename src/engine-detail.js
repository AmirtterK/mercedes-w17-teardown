// Realism pack for the Mercedes-AMG F1 M17 E PERFORMANCE power unit (all dimensions in millimetres).
// Reference points used (Mercedes-AMG F1 W17 spec sheet, Brixworth HPP interview, 2026 FIA PU rules):
//  - 1.6 L 90-degree V6, 16:1 max geometric compression, direct injection, fixed (non-variable) intake trumpets
//  - single turbocharger, compressor + turbine on ONE shaft at the REAR of the engine (no MGU-H, no split turbo)
//  - 350 kW MGU-K mounted at the FRONT of the engine, 60,000 rpm max
//  - Inconel exhaust primaries that discolour blue / straw / bronze with heat, braided AN lines, anodised fittings
// Everything here is procedural (canvas textures + three.js primitives) so no extra assets are needed.
import * as THREE from 'three';
import {BANK, CYL, E} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

// ------------------------------------------------------------ tiny helpers
const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

const finishTex = (c, {srgb = false, repeat = [1, 1]} = {}) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const clamp255 = (v) => Math.max(0, Math.min(255, v | 0));

const put = (parent, geo, mat, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

// ------------------------------------------------------------ procedural textures
/** Cast-metal micro grain (used for roughness + bump). mean/amp are 0..1 grey levels. */
function grainTex(mean, amp, seed, repeat = [3, 3]) {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  const r = rng(seed);
  for (let i = 0; i < 256 * 256; i++) {
    const v = clamp255((mean + (r() - 0.5) * 2 * amp) * 255);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 240; i++) {
    const v = clamp255((mean + (r() - 0.5) * 3.2 * amp) * 255);
    g.fillStyle = `rgba(${v},${v},${v},0.45)`;
    g.beginPath();
    g.arc(r() * 256, r() * 256, 1 + r() * 3.5, 0, Math.PI * 2);
    g.fill();
  }
  return finishTex(c, {repeat});
}

/** Machined / brushed streaks. */
function brushedTex(mean, amp, seed, repeat = [2, 2]) {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const r = rng(seed);
  const m = clamp255(mean * 255);
  g.fillStyle = `rgb(${m},${m},${m})`;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const v = clamp255(m + (r() - 0.5) * 2 * amp * 255);
    g.fillStyle = `rgba(${v},${v},${v},0.45)`;
    g.fillRect(r() * 256, Math.floor(r() * 256), 20 + r() * 120, 1);
  }
  return finishTex(c, {repeat});
}

/** Inconel / titanium heat discolouration along a tube: blue + purple at the head, straw, bronze, dark. */
function heatTex() {
  const c = makeCanvas(512, 16);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 0);
  [
    [0, '#33406a'],
    [0.07, '#5a4a8a'],
    [0.17, '#a8803a'],
    [0.3, '#c2a05a'],
    [0.45, '#8d7a62'],
    [0.7, '#615a52'],
    [1, '#47423d'],
  ].forEach(([s, col]) => gr.addColorStop(s, col));
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 16);
  const r = rng(77);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,200,0.07)' : 'rgba(20,16,12,0.07)';
    g.fillRect(r() * 512, 0, 4 + r() * 30, 16);
  }
  const t = finishTex(c, {srgb: true});
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}

/** Stainless over-braid for AN hoses. */
function braidTex() {
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#16181c';
  g.fillRect(0, 0, 64, 64);
  g.lineWidth = 3;
  for (let k = -64; k < 128; k += 8) {
    g.strokeStyle = '#8b929b';
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + 64, 64);
    g.stroke();
    g.strokeStyle = '#5b6068';
    g.beginPath();
    g.moveTo(k, 64);
    g.lineTo(k + 64, 0);
    g.stroke();
  }
  return finishTex(c, {srgb: true});
}

/** Silicone boost-hose ribs (bump only). */
function ribTex() {
  const c = makeCanvas(64, 8);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#222222');
  gr.addColorStop(0.5, '#ffffff');
  gr.addColorStop(1, '#222222');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 8);
  return finishTex(c, {repeat: [14, 1]});
}

/** Stator lamination stack (thin sheets stacked along the axis). */
function laminTex() {
  const c = makeCanvas(8, 64);
  const g = c.getContext('2d');
  for (let y = 0; y < 64; y += 2) {
    g.fillStyle = (y / 2) % 2 ? '#d0d0d0' : '#5a5a5a';
    g.fillRect(0, y, 8, 2);
  }
  return finishTex(c, {repeat: [1, 6]});
}

// ------------------------------------------------------------ materials
export function makeEngineMats(tex) {
  const std = (o) => new THREE.MeshStandardMaterial(o);

  const castRough = grainTex(0.46, 0.18, 11);
  const brushRough = brushedTex(0.3, 0.12, 23);
  const brushRoughTi = brushedTex(0.4, 0.1, 31);
  const heat = heatTex();
  const rib = ribTex();
  const lam = laminTex();
  const braidMap = braidTex();

  // clone the shared carbon weave so the engine can use a coarser, more readable repeat
  const carbonMap = tex.cTex.clone();
  carbonMap.repeat.set(16, 16);
  carbonMap.needsUpdate = true;
  const carbonBump = tex.cBump.clone();
  carbonBump.repeat.set(16, 16);
  carbonBump.needsUpdate = true;

  const m = {
    castAlu: std({color: '#c9ced6', metalness: 1, roughness: 1, roughnessMap: castRough, bumpMap: castRough, bumpScale: 0.8, envMapIntensity: 1.15}),
    machinedAlu: std({color: '#dde1e7', metalness: 1, roughness: 1, roughnessMap: brushRough, bumpMap: brushRough, bumpScale: 0.35, envMapIntensity: 1.3}),
    steel: std({color: '#e6e9ee', metalness: 1, roughness: 0.22, envMapIntensity: 1.3}),
    steelDark: std({color: '#4a4e55', metalness: 0.95, roughness: 0.4, envMapIntensity: 1.0}),
    titanium: std({color: '#b9bdc4', metalness: 1, roughness: 1, roughnessMap: brushRoughTi, envMapIntensity: 1.2}),
    dlc: std({color: '#2b2e34', metalness: 0.9, roughness: 0.28, envMapIntensity: 1.3}),
    camLobe: std({color: '#8f949c', metalness: 1, roughness: 0.3, envMapIntensity: 1.2}),
    brass: std({color: '#c8a45a', metalness: 1, roughness: 0.32, envMapIntensity: 1.2}),
    anoTeal: new THREE.MeshPhysicalMaterial({color: '#00b8a8', metalness: 0.8, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.1}),
    inconelHeat: std({color: '#ffffff', map: heat, metalness: 0.85, roughness: 0.46, envMapIntensity: 1.0}),
    inconelPlain: std({color: '#7d7366', metalness: 0.9, roughness: 0.5, side: THREE.DoubleSide}),
    turbineBlade: std({color: '#625850', metalness: 0.9, roughness: 0.45}),
    carbon: new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: carbonMap,
      bumpMap: carbonBump,
      bumpScale: 0.5,
      roughness: 0.34,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.1,
    }),
    silicone: std({color: '#1b1d21', roughness: 0.6, metalness: 0, bumpMap: rib, bumpScale: 2.5}),
    braid: std({color: '#ffffff', map: braidMap, bumpMap: braidMap, bumpScale: 1.2, roughness: 0.55, metalness: 0.35}),
    hvOrange: std({color: '#ea6516', roughness: 0.42, metalness: 0.1}),
    copperWire: std({color: '#c46c32', roughness: 0.32, metalness: 0.85}),
    coilBody: new THREE.MeshPhysicalMaterial({color: '#17191d', roughness: 0.4, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.2}),
    lamination: std({color: '#a9aeb6', metalness: 0.9, roughness: 0.45, bumpMap: lam, bumpScale: 1.5, side: THREE.DoubleSide}),
    ghost: new THREE.MeshStandardMaterial({color: '#cfd6de', metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide}),
  };

  return {...m, castRough, carbonMap, carbonBump, braidMap, list: Object.values(m)};
}

// ------------------------------------------------------------ instancing
export function instanced(parent, geo, mat, pts, axis = 'y') {
  const mesh = new THREE.InstancedMesh(geo, mat, pts.length);
  const q = new THREE.Quaternion();
  if (axis === 'z') q.setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2);
  else if (axis === 'x') q.setFromAxisAngle(new V3(0, 0, 1), Math.PI / 2);
  const mtx = new THREE.Matrix4();
  const one = new V3(1, 1, 1);
  pts.forEach((p, i) => {
    mtx.compose(new V3(p[0], p[1], p[2]), q, one);
    mesh.setMatrixAt(i, mtx);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

export const hexBolts = (parent, mat, pts, {r = 3.4, h = 5, axis = 'y', sides = 6} = {}) =>
  instanced(parent, new THREE.CylinderGeometry(r, r, h, sides), mat, pts, axis);

// ------------------------------------------------------------ camshaft lobe (teardrop profile, nose points along +X)
export function camLobeGeo() {
  const sh = new THREE.Shape();
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i / n) * Math.PI * 2;
    const r = 7 + 9.2 * Math.exp(-(a * a) / 0.6); // 7 mm base circle, 9.2 mm lift (matches VALVE.lift)
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 12, bevelEnabled: false});
  g.translate(0, 0, -6);
  return g;
}

// ------------------------------------------------------------ valve gear (moves with the valve group)
export function addValveGear(vg, EM) {
  const y = E.deck;
  const keeper = put(vg, new THREE.CylinderGeometry(7.2, 8.4, 7, 14), EM.titanium);
  keeper.position.y = y + 49;
  const retainer = put(vg, new THREE.CylinderGeometry(12.4, 12.4, 3.2, 22), EM.anoTeal);
  retainer.position.y = y + 53.4;
  const bucket = put(vg, new THREE.CylinderGeometry(11, 11, 12, 22), EM.dlc);
  bucket.position.y = y + 70.5;
  const shim = put(vg, new THREE.CylinderGeometry(8.5, 8.5, 0.8, 16), EM.steel);
  shim.position.y = y + 76.9;
}

// ------------------------------------------------------------ per-cylinder head hardware (cylinder-local frame)
export function addHeadDetail(g, EM) {
  const y = E.deck;
  // coil-on-plug: silicone boot, coil body, teal band
  const boot = put(g, new THREE.CylinderGeometry(8.4, 5.8, 8, 16), EM.silicone);
  boot.position.set(0, y + 51, 0);
  const coil = put(g, new THREE.CylinderGeometry(8.4, 8.4, 36, 20), EM.coilBody);
  coil.position.set(0, y + 65, 0);
  const band = put(g, new THREE.CylinderGeometry(8.9, 8.9, 5, 20), EM.anoTeal);
  band.position.set(0, y + 76, 0);

  // side-mounted high-pressure direct injector fed from the fuel rail
  const inj = new THREE.Group();
  inj.position.set(-10.5, y + 25.5, 0);
  inj.rotation.z = 0.0666;
  g.add(inj);
  put(inj, new THREE.CylinderGeometry(4.2, 3.0, 46, 14), EM.brass);
  const collar = put(inj, new THREE.CylinderGeometry(5.6, 5.6, 8, 14), EM.anoTeal);
  collar.position.y = 19;
}

// ------------------------------------------------------------ V-bank block hardware (deck plate, jacket webs, studs, ghost skirts)
export function buildBank(parent, bank, EM) {
  const B = BANK[bank];
  const g = new THREE.Group();
  g.rotation.z = Math.atan2(B.b[1], B.b[0]) - Math.PI / 2;
  parent.add(g);

  const zs = CYL.filter((c) => c.bank === bank)
    .map((c) => c.z - E.centerZ)
    .sort((a, b) => b - a);
  const zTop = zs[0] + 56;
  const zBot = zs[zs.length - 1] - 56;
  const holeR = E.bore / 2 + 2.5;

  const plate = (y0, thick, hw, mat) => {
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -zTop);
    sh.lineTo(hw, -zTop);
    sh.lineTo(hw, -zBot);
    sh.lineTo(-hw, -zBot);
    sh.closePath();
    for (const zc of zs) {
      const h = new THREE.Path();
      h.absarc(0, -zc, holeR, 0, Math.PI * 2, true);
      sh.holes.push(h);
    }
    const geo = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: false, curveSegments: 32});
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0, 0);
    return put(g, geo, mat);
  };
  plate(E.deck - 12, 12, 62, EM.castAlu); // deck / head-gasket plate
  plate(104, 7, 56, EM.castAlu); // upper water-jacket web
  plate(52, 7, 56, EM.castAlu); // lower water-jacket web

  // ghosted side skirts so the block reads as a solid casting without hiding the pistons
  const skirtH = E.deck - 40;
  for (const sx of [-60, 60]) {
    const sk = put(g, new THREE.BoxGeometry(2.5, skirtH, zTop - zBot), EM.ghost, false);
    sk.position.set(sx, 40 + skirtH / 2, (zTop + zBot) / 2);
    sk.renderOrder = 3;
  }

  // head studs run between the cylinders, with washers + hex nuts above the deck
  const zLines = [zTop, (zs[0] + zs[1]) / 2, (zs[1] + zs[2]) / 2, zBot];
  const studTop = E.deck + 30;
  const studBot = 60;
  const studGeo = new THREE.CylinderGeometry(3.6, 3.6, studTop - studBot, 10);
  const nutPts = [];
  const washerPts = [];
  for (const zl of zLines) {
    for (const sx of [-38, 38]) {
      const st = put(g, studGeo, EM.steel);
      st.position.set(sx, (studTop + studBot) / 2, zl);
      nutPts.push([sx, E.deck + 24, zl]);
      washerPts.push([sx, E.deck + 19.5, zl]);
    }
  }
  hexBolts(g, EM.steelDark, nutPts, {r: 7.2, h: 6.5, sides: 6});
  hexBolts(g, EM.steel, washerPts, {r: 9.4, h: 2.2, sides: 24});
}

// ------------------------------------------------------------ crankshaft counterweights (opposite each crank throw)
export function addCounterweights(crank) {
  const sh = new THREE.Shape();
  const a0 = (90 - 55) * D2R;
  const a1 = (90 + 55) * D2R;
  sh.absarc(0, 0, 44, a0, a1, false);
  sh.absarc(0, 0, 16, a1, a0, true);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {depth: 16, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 1, curveSegments: 18});
  geo.translate(0, 0, -8);
  const mat = new THREE.MeshStandardMaterial({color: '#cfd3da', metalness: 1, roughness: 0.26, envMapIntensity: 1.3});
  [45, 165, 285].forEach((ph, idx) => {
    const zz = E.pinZ[idx];
    for (const dz of [-24, 24]) {
      const w = put(crank, geo, mat);
      w.position.z = zz + dz;
      w.rotation.z = (180 - ph) * D2R;
    }
  });
}

// ------------------------------------------------------------ MGU-K: laminations, cooling fins, end-cap bolts, HV terminal block
export function detailMguk(grp, EM) {
  const stack = put(grp, new THREE.CylinderGeometry(52, 52, 150, 40, 1, true), EM.lamination, false);
  stack.rotation.x = Math.PI / 2;
  for (const zz of [-70, -35, 0, 35, 70]) {
    const fin = put(grp, new THREE.TorusGeometry(59, 2.4, 8, 40), EM.castAlu);
    fin.position.z = zz;
  }
  const capPts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    capPts.push([Math.cos(a) * 50, Math.sin(a) * 50, 105], [Math.cos(a) * 50, Math.sin(a) * 50, -105]);
  }
  hexBolts(grp, EM.steelDark, capPts, {r: 3.6, h: 5, axis: 'z'});
  const hv = put(grp, new THREE.BoxGeometry(46, 26, 40), EM.hvOrange);
  hv.position.set(0, 64, -30);
  for (const dx of [-14, 0, 14]) {
    const lug = put(grp, new THREE.CylinderGeometry(5, 5, 14, 12), EM.copperWire);
    lug.position.set(dx, 82, -30);
  }
}

// ------------------------------------------------------------ turbocharger: centre cartridge, V-band clamps, oil fittings, wheel hubs, splitter blades
export function detailTurbo(turboGroup, turboRotor, EM) {
  const cart = put(turboGroup, new THREE.CylinderGeometry(27, 27, 66, 32), EM.machinedAlu);
  cart.rotation.x = Math.PI / 2;
  cart.position.z = 12;
  for (const dz of [-14, 0, 14]) {
    const fin = put(turboGroup, new THREE.TorusGeometry(29, 2.2, 8, 36), EM.castAlu);
    fin.position.z = 12 + dz;
  }
  for (const zz of [-22, 46]) {
    const clamp = put(turboGroup, new THREE.TorusGeometry(38, 4, 10, 40), EM.anoTeal);
    clamp.position.z = zz;
  }
  const oilIn = put(turboGroup, new THREE.CylinderGeometry(7, 7, 22, 14), EM.anoTeal);
  oilIn.position.set(0, 36, 12);
  const oilOut = put(turboGroup, new THREE.CylinderGeometry(7, 7, 22, 14), EM.anoTeal);
  oilOut.position.set(0, -36, 12);

  // turbine side: Inconel disc + nose cone pointing out of the exhaust
  const tDisc = put(turboRotor, new THREE.CylinderGeometry(22, 22, 14, 28), EM.turbineBlade);
  tDisc.rotation.x = Math.PI / 2;
  tDisc.position.z = -44;
  const tCone = put(turboRotor, new THREE.CylinderGeometry(22, 6, 20, 24), EM.turbineBlade);
  tCone.rotation.x = Math.PI / 2;
  tCone.position.z = -58;
  // compressor side: aluminium disc + inducer nose cone with a teal anodised nut
  const cDisc = put(turboRotor, new THREE.CylinderGeometry(20, 20, 14, 28), EM.machinedAlu);
  cDisc.rotation.x = Math.PI / 2;
  cDisc.position.z = 68;
  const cCone = put(turboRotor, new THREE.CylinderGeometry(6, 20, 20, 24), EM.machinedAlu);
  cCone.rotation.x = Math.PI / 2;
  cCone.position.z = 82;
  const nut = put(turboRotor, new THREE.CylinderGeometry(5, 5, 6, 6), EM.anoTeal);
  nut.rotation.x = Math.PI / 2;
  nut.position.z = 93;
}

// ------------------------------------------------------------ plumbing
const orient = (mesh, tangent, from = new V3(0, 1, 0)) => mesh.quaternion.setFromUnitVectors(from, tangent.clone().normalize());

/** Over-braided AN hose with anodised end nuts. pts are [x, y, z] in the parent frame. */
export function buildHose(parent, pts, r, EM) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])));
  const len = curve.getLength();
  const mat = EM.braid.clone();
  mat.map = EM.braidMap.clone();
  mat.map.repeat.set(Math.max(2, Math.round(len / 7)), 3);
  mat.map.needsUpdate = true;
  mat.bumpMap = mat.map;
  put(parent, new THREE.TubeGeometry(curve, 48, r, 12, false), mat);
  for (const u of [0, 1]) {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const sign = u === 0 ? 1 : -1;
    const nutMesh = put(parent, new THREE.CylinderGeometry(r * 1.55, r * 1.55, 12, 6), EM.anoTeal);
    nutMesh.position.copy(p).addScaledVector(t, sign * 6);
    orient(nutMesh, t);
    const sleeve = put(parent, new THREE.CylinderGeometry(r * 1.15, r * 1.15, 18, 14), EM.steel);
    sleeve.position.copy(p).addScaledVector(t, sign * 15);
    orient(sleeve, t);
  }
}

/** Ribbed silicone charge-air hose with aluminium spigots and worm-drive clamps (compressor to plenum). */
export function buildBoostPipe(parent, pts, r, EM) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])));
  put(parent, new THREE.TubeGeometry(curve, 36, r, 20, false), EM.silicone);
  for (const u of [0.04, 0.96]) {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const clamp = put(parent, new THREE.TorusGeometry(r + 2.2, 3.2, 10, 36), EM.steel);
    clamp.position.copy(p);
    clamp.quaternion.setFromUnitVectors(new V3(0, 0, 1), t.clone().normalize());
  }
  for (const u of [0, 1]) {
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const spigot = put(parent, new THREE.CylinderGeometry(r + 1.2, r + 1.2, 16, 24), EM.machinedAlu);
    spigot.position.copy(p);
    orient(spigot, t);
  }
}
