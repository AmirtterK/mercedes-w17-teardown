// Mercedes-AMG F1 W17 E PERFORMANCE (2026) & M17 E PERFORMANCE Power Unit 3D builder.
// Uses the real 29-mesh 2026 Mercedes W17 GLB exterior/cockpit/wheels/brakes with surgical engine-bay
// cutaway & X-ray transparency, integrated directly around the animated Brixworth M17 90° V6 power unit.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {buildSpiralVolute, loftCurve, makeW17Textures} from './aero.js';
import {bootBytes, bootStatus} from './boot.js';
import {BANK, bankXY, CAR, chargeOf, CYL, E, FIRE, liftEx, liftIn, piston, psi, VALVE} from './kin.js';
import {
  addCounterweights,
  addHeadDetail,
  addValveGear,
  buildBank,
  buildBoostPipe,
  buildHose,
  camLobeGeo,
  detailMguk,
  detailTurbo,
  hexBolts,
  makeEngineMats,
} from './engine-detail.js';
import glbUrl from './assets/w17_web.glb?url';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

// On-disk size of src/assets/w17_web.glb, used for the download bar because a
// Brotli response is chunked and carries no Content-Length. Update if the model
// is re-encoded.
const MODEL_BYTES = 3650760;

// Read the response body in chunks so the boot overlay can show real progress
// instead of a frozen spinner while the model streams in.
async function readBody(res, total) {
  if (!res.body?.getReader) {
    const buf = await res.arrayBuffer();
    bootBytes(buf.byteLength, total);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  let shown = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.byteLength;
    if (got - shown >= 131072) {
      shown = got;
      bootBytes(got, total);
    }
  }
  bootBytes(got, total);
  const out = new Uint8Array(got);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out.buffer;
}

function ovalRing(cx, y0, y1, rx, skewTop = 0.72, botFlat = 0.72) {
  const ym = (y0 + y1) * 0.5;
  const yh = (y1 - y0) * 0.5;
  return (u) => {
    const a = (u - 0.5) * Math.PI * 2 + Math.PI / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const taper = sa > 0 ? 1 - (1 - skewTop) * sa : 1;
    const x = cx + ca * rx * taper;
    const sy = sa >= 0 ? Math.pow(sa, 0.85) : -Math.pow(-sa, botFlat);
    return [x, ym + sy * yh];
  };
}

function extrudeCurved(shape, depth, bevel = 1.5, curveSeg = 20) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: curveSeg,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function gearGeo(teeth, rOut, rRoot, width, holeR = 0) {
  const sh = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const da = (Math.PI * 2) / teeth;
    const pts = [
      [rRoot, a0],
      [rRoot, a0 + da * 0.2],
      [rOut, a0 + da * 0.34],
      [rOut, a0 + da * 0.62],
      [rRoot, a0 + da * 0.76],
    ];
    pts.forEach(([r, a], k) =>
      i === 0 && k === 0 ? sh.moveTo(r * Math.cos(a), r * Math.sin(a)) : sh.lineTo(r * Math.cos(a), r * Math.sin(a)),
    );
  }
  sh.closePath();
  if (holeR) {
    const h = new THREE.Path();
    h.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    sh.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(sh, {depth: width, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.8, bevelSegments: 1});
  g.translate(0, 0, -width / 2);
  g.computeVertexNormals();
  return g;
}

function helixGeo(r, wire, turns, len, seg = 140) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const a = u * turns * Math.PI * 2;
    pts.push(new V3(Math.cos(a) * r, u * len, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, wire, 7, false);
}

function tubeFromPts(arr, radius, tubularSeg = 36, radialSeg = 12) {
  const curve = new THREE.CatmullRomCurve3(arr.map(([x, y, z]) => new V3(x, y, z)));
  return new THREE.TubeGeometry(curve, tubularSeg, radius, radialSeg, false);
}

function trumpetGeo() {
  const pts = [
    new V3(14, 0, 0),
    new V3(14.5, 16, 0),
    new V3(16.5, 32, 0),
    new V3(22, 46, 0),
    new V3(29, 52, 0),
    new V3(26, 54, 0),
    new V3(19, 46, 0),
    new V3(13, 28, 0),
    new V3(12, 0, 0),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

// Materials in the GLB that make up the outer bodywork/engine-cover/sidepods (cut open in NAKED, ghosted in X-RAY)
const CUT_MATS = new Set([
  'mercedes_paint.007',
  'mercedes_paint2.007',
  'mercedes_decals.005',
  'mercedes_number_63.005',
  'mercedes_carbon1.007',
  'mercedes_carbon3.007',
  'generics.007',
  'mercedes_detail.007',
]);

function attachCutawayShader(mat, cutUniform) {
  mat.customProgramCacheKey = () => 'w17_cutaway';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cutUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCut;\nvarying vec3 vWPos;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (uCut > 0.5) {
          bool inBay = vWPos.z < -0.14 && vWPos.z > -1.70 && vWPos.y > 0.14 && abs(vWPos.x) < 0.66;
          if (inBay) discard;
        }`,
      );
  };
}

export async function buildW17() {
  const root = new THREE.Group();

  // ------------------------------------------------------------ 1. LOAD REAL 2026 MERCEDES W17 GLB
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  bootStatus('Downloading the W17…');
  // credential mode must match the <link rel=preload crossorigin> injected by
  // vite.config.js or the browser downloads the model twice.
  const glbRes = await fetch(glbUrl, {mode: 'cors', credentials: 'include'});
  if (!glbRes.ok) throw new Error(`W17 model failed to load (${glbRes.status})`);
  const glbBuf = await readBody(glbRes, MODEL_BYTES);
  bootStatus('Parsing the W17…');
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(glbBuf, '', resolve, reject);
  });
  bootStatus('Assembling the W17…');

  const glbGroup = gltf.scene;
  // GLB tyres rest at Y = -0.044 m -> lift +0.044 m so tyres rest flush on y = 0 studio floor
  glbGroup.position.set(0, 0.044, 0);
  root.add(glbGroup);

  const cutUniform = {value: 0};
  const glbMeshes = [];
  glbGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const origMat = obj.material;
    const matName = origMat?.name || '';
    const isCuttable = CUT_MATS.has(matName);

    if (origMat) {
      origMat.envMapIntensity = 0.72;
      if (isCuttable) attachCutawayShader(origMat, cutUniform);
    }

    let xrayMat = null;
    if (isCuttable && origMat) {
      xrayMat = origMat.clone();
      xrayMat.transparent = true;
      xrayMat.opacity = matName.includes('paint') || matName.includes('decals') ? 0.18 : 0.24;
      xrayMat.depthWrite = false;
      xrayMat.side = THREE.DoubleSide;
      xrayMat.customProgramCacheKey = () => 'w17_xray';
    }
    glbMeshes.push({mesh: obj, origMat, xrayMat, isCuttable, matName});
  });

  // ------------------------------------------------------------ 2. INTERNAL PACKAGING & BRIXWORTH M17 V6 CORE (millimetres -> metres)
  const world = new THREE.Group();
  world.scale.setScalar(0.001);
  root.add(world);

  const tex = makeW17Textures();
  const EM = makeEngineMats(tex); // realism pack: cast/brushed metals, clearcoat carbon, heat-tinted Inconel, braid, silicone
  const M = {
    carbonDark: EM.carbon,
    petronas: new THREE.MeshStandardMaterial({color: '#00cbb8', roughness: 0.34, metalness: 0.25, envMapIntensity: 0.6}),
    steel: EM.steel,
    titanium: EM.titanium,
    alu: EM.castAlu,
    radiatorCore: new THREE.MeshStandardMaterial({map: tex.radTex, roughness: 0.42, metalness: 0.65}),
    goldFoil: new THREE.MeshStandardMaterial({map: tex.goldTex, roughness: 0.34, metalness: 0.82, envMapIntensity: 0.85}),
    bronze: new THREE.MeshStandardMaterial({color: '#b9884e', roughness: 0.32, metalness: 0.88}),
    inconel: EM.inconelHeat,
    copperHV: EM.hvOrange,
    copperWire: new THREE.MeshStandardMaterial({color: '#c46c32', roughness: 0.32, metalness: 0.85}),
    ceramic: new THREE.MeshStandardMaterial({color: '#ebe8e0', roughness: 0.36, metalness: 0}),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 1.4,
    }),
    fuelCell: new THREE.MeshStandardMaterial({color: '#b88e48', roughness: 0.55, metalness: 0.12, transparent: true, opacity: 0.90}),
    mgukGlow: new THREE.MeshStandardMaterial({color: '#00d2be', roughness: 0.32, metalness: 0.4, emissive: '#00a896', emissiveIntensity: 0.35}),
    turboGlow: new THREE.MeshStandardMaterial({color: '#d4743b', roughness: 0.36, metalness: 0.78, emissive: '#a83c0c', emissiveIntensity: 0.25, side: THREE.DoubleSide}),
  };

  const coreCoverMats = {
    carbon: new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: EM.carbonMap,
      bumpMap: EM.carbonBump,
      bumpScale: 0.5,
      roughness: 0.34,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    }),
    alu: new THREE.MeshPhysicalMaterial({
      color: '#d7dce3',
      roughness: 1,
      roughnessMap: EM.castRough,
      bumpMap: EM.castRough,
      bumpScale: 0.6,
      metalness: 0.9,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    }),
  };

  const add = (parent, geo, mat, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Packaging group seated INSIDE the real W17 GLB engine bay (visible in X-RAY & NAKED)
  const pkgGroup = new THREE.Group();
  world.add(pkgGroup);

  // Gold Mylar heat-shielded survival bulkhead firewall
  const goldShield = add(pkgGroup, new THREE.PlaneGeometry(420, 340), M.goldFoil);
  goldShield.position.set(0, 290, -455);
  goldShield.rotation.y = Math.PI;

  // Twin Angled Finned Sidepod Radiators (tucked cleanly inside GLB sidepod cavity)
  for (const s of [-1, 1]) {
    const radGrp = new THREE.Group();
    radGrp.position.set(s * 310, 260, -345);
    radGrp.rotation.z = s * 0.44;
    radGrp.rotation.y = s * -0.18;
    pkgGroup.add(radGrp);
    add(radGrp, new THREE.BoxGeometry(52, 165, 360), M.radiatorCore);
    for (const yTank of [-88, 88]) {
      const tank = add(radGrp, new THREE.CylinderGeometry(17, 17, 368, 14), M.alu);
      tank.rotation.x = Math.PI / 2;
      tank.position.y = yTank;
    }
    add(
      pkgGroup,
      tubeFromPts([[s * 290, 245, -520], [s * 205, 265, -605], [s * 115, 295, -675]], 14, 16, 10),
      M.carbonDark,
    );
  }

  // Finned Charge-Air Intercooler forward of V6 plenum
  const icGrp = new THREE.Group();
  icGrp.position.set(0, 385, -545);
  pkgGroup.add(icGrp);
  add(icGrp, new THREE.BoxGeometry(190, 105, 90), M.radiatorCore);
  for (const xT of [-104, 104]) {
    const itk = add(icGrp, new THREE.CylinderGeometry(24, 24, 108, 14), M.alu);
    itk.position.x = xT;
  }

  // Sculpted Kevlar Fuel Cell Bladder + billet cap
  const fuelLoft = loftCurve(
    [
      {z: -210, eval: ovalRing(0, 175, 375, 138, 0.72, 0.72)},
      {z: -330, eval: ovalRing(0, 170, 405, 155, 0.68, 0.75)},
      {z: -445, eval: ovalRing(0, 180, 395, 144, 0.70, 0.75)},
    ],
    26,
    14,
  );
  add(pkgGroup, fuelLoft, M.fuelCell);
  const fuelCap = add(pkgGroup, new THREE.CylinderGeometry(22, 24, 20, 16), M.alu);
  fuelCap.position.set(0, 412, -325);

  // Energy Store (ES) HV Battery Pack + Control Electronics (CE) + Orange HV Busbars
  const esLoft = loftCurve(
    [
      {z: 20, eval: ovalRing(0, 105, 168, 155, 0.85, 0.85)},
      {z: -455, eval: ovalRing(0, 105, 168, 155, 0.85, 0.85)},
    ],
    20,
    8,
  );
  add(pkgGroup, esLoft, M.alu);
  for (const zz of [-60, -180, -300, -410]) {
    const rib = add(pkgGroup, new THREE.BoxGeometry(316, 12, 18), M.petronas);
    rib.position.set(0, 166, zz);
  }
  const ceLoft = loftCurve(
    [
      {z: -465, eval: ovalRing(-145, 175, 232, 74, 0.8, 0.8)},
      {z: -620, eval: ovalRing(-145, 175, 232, 74, 0.8, 0.8)},
    ],
    16,
    6,
  );
  add(pkgGroup, ceLoft, M.carbonDark);
  for (const xOff of [140, 168]) {
    add(
      pkgGroup,
      tubeFromPts([[xOff, 145, -455], [xOff + 16, 150, -575], [E.mgukPos[0], E.mgukPos[1], E.mgukPos[2] + 95]], 10, 18, 10),
      M.copperHV,
    );
  }

  // Sculpted 8-Speed Longitudinal Carbon Gearbox + Inboard Pushrod Coil-Over Dampers
  const gbLoft = loftCurve(
    [
      {z: -1100, eval: ovalRing(0, 115, 345, 130, 0.65, 0.7)},
      {z: -1420, eval: ovalRing(0, 125, 325, 118, 0.65, 0.7)},
      {z: -1720, eval: ovalRing(0, 138, 305, 98, 0.68, 0.72)},
    ],
    28,
    18,
  );
  add(pkgGroup, gbLoft, M.carbonDark);
  for (const s of [-1, 1]) {
    const damper = add(pkgGroup, new THREE.CylinderGeometry(17, 17, 130, 14), M.titanium);
    damper.rotation.x = Math.PI / 2;
    damper.position.set(s * 70, 345, -1590);
    const coil = add(pkgGroup, helixGeo(21, 3.0, 6, 92, 70), M.petronas);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(s * 70, 345, -1635);
    const ds = add(pkgGroup, new THREE.CylinderGeometry(16, 16, 620, 14), M.steel);
    ds.rotation.z = Math.PI / 2;
    ds.rotation.y = s * -0.14;
    ds.position.set(s * 430, 315, -1760);
  }

  // ------------------------------------------------------------ 3. BRIXWORTH M17 1.6L 90° V6 POWER UNIT CORE
  const puGroup = new THREE.Group();
  puGroup.position.set(0, E.crankY + 28, E.centerZ); // raised 28mm cleanly above GLB floor inside bay
  world.add(puGroup);

  const sumpLoft = loftCurve(
    [
      {z: 175, eval: ovalRing(0, -72, -32, 92, 0.8, 0.8)},
      {z: -175, eval: ovalRing(0, -72, -32, 92, 0.8, 0.8)},
    ],
    20,
    8,
  );
  add(puGroup, sumpLoft, M.carbonDark);
  for (const zz of [165, 55, -55, -165]) {
    const bhSh = new THREE.Shape();
    bhSh.moveTo(-88, -38);
    bhSh.lineTo(88, -38);
    bhSh.lineTo(75, 42);
    bhSh.lineTo(0, 72);
    bhSh.lineTo(-75, 42);
    bhSh.closePath();
    const bh = add(puGroup, extrudeCurved(bhSh, 16, 1.5, 8), M.alu);
    bh.position.z = zz;
  }
  for (const bank of ['L', 'R']) {
    const B = BANK[bank];
    for (const w of [-48, 48]) {
      const rail = add(puGroup, new THREE.BoxGeometry(12, 14, 340), M.alu);
      rail.position.set((E.deck - 14) * B.b[0] + w * B.p[0], (E.deck - 14) * B.b[1] + w * B.p[1], 0);
      rail.rotation.z = Math.atan2(B.b[1], B.b[0]) - Math.PI / 2;
    }
  }

  const crank = new THREE.Group();
  puGroup.add(crank);
  const mainJournalGeo = new THREE.CylinderGeometry(20, 20, 385, 24);
  mainJournalGeo.rotateX(Math.PI / 2);
  add(crank, mainJournalGeo, M.steel);

  const crankGear = add(crank, gearGeo(28, 36, 30, 14, 16), M.steel);
  crankGear.position.z = 175;

  const clutch = add(crank, new THREE.CylinderGeometry(72, 72, 34, 32), M.titanium);
  clutch.rotation.x = Math.PI / 2;
  clutch.position.z = -195;

  const webSh = new THREE.Shape();
  [[-32, -46], [32, -46], [24, 12], [18, 42], [-18, 42], [-24, 12]].forEach(([x, y], i) => (i ? webSh.lineTo(x, y) : webSh.moveTo(x, y)));
  webSh.closePath();
  const webGeo = extrudeCurved(webSh, 10, 1.5, 8);
  [45, 165, 285].forEach((ph, idx) => {
    const zz = E.pinZ[idx];
    for (const dz of [-24, 24]) {
      const w = add(crank, webGeo, M.steel);
      w.position.z = zz + dz;
      w.rotation.z = -ph * D2R;
    }
    for (const [dp, dz] of [[0, E.rodOff], [30, -E.rodOff]]) {
      const a = (ph + dp) * D2R;
      const pin = add(crank, new THREE.CylinderGeometry(12, 12, 22, 18), M.steel);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(E.r * Math.sin(a), E.r * Math.cos(a), zz + dz);
    }
  });

  // Realism: crank counterweights + cast V-bank hardware (deck plates, jacket webs, head studs, ghosted skirts)
  addCounterweights(crank);
  buildBank(puGroup, 'L', EM);
  buildBank(puGroup, 'R', EM);

  const trpGeo = trumpetGeo();
  const cylMeshes = CYL.map((cy) => {
    const B = BANK[cy.bank];
    const g = new THREE.Group();
    g.position.z = cy.z - E.centerZ;
    g.rotation.z = Math.atan2(B.b[1], B.b[0]) - Math.PI / 2;
    puGroup.add(g);

    const out = cy.bank === 'L' ? 1 : -1;
    const liner = add(g, new THREE.CylinderGeometry(E.bore / 2 + 2.5, E.bore / 2 + 2.5, 90, 32, 1, true), M.glass, false);
    liner.position.y = E.deck - 45;
    liner.renderOrder = 3;
    for (const yy of [E.deck - 90, E.deck]) {
      const ring = add(g, new THREE.TorusGeometry(E.bore / 2 + 3, 2.5, 8, 32), M.alu);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = yy;
    }

    const headLoft = loftCurve(
      [
        {z: 42, eval: ovalRing(0, E.deck, E.deck + 36, 46, 0.78, 0.85)},
        {z: -42, eval: ovalRing(0, E.deck, E.deck + 36, 46, 0.78, 0.85)},
      ],
      20,
      4,
    );
    const headCover = add(g, headLoft, coreCoverMats.alu, false);
    headCover.renderOrder = 4;

    const camCovLoft = loftCurve(
      [
        {z: 44, eval: ovalRing(0, E.deck + 36, E.deck + 84, 50, 0.7, 0.85)},
        {z: -44, eval: ovalRing(0, E.deck + 36, E.deck + 84, 50, 0.7, 0.85)},
      ],
      20,
      4,
    );
    const camCover = add(g, camCovLoft, coreCoverMats.carbon, false);
    camCover.renderOrder = 4;

    const trumpet = add(g, trpGeo, EM.machinedAlu);
    trumpet.position.set(-out * 22, E.deck + 66, 0);
    trumpet.rotation.z = out * 0.42;

    const chargeMat = new THREE.MeshBasicMaterial({color: '#3d8fe0', transparent: true, opacity: 0.42, depthWrite: false});
    const charge = new THREE.Mesh(new THREE.CylinderGeometry(E.bore / 2 - 1, E.bore / 2 - 1, 1, 28), chargeMat);
    charge.renderOrder = 2;
    g.add(charge);

    const valves = [];
    for (const zz of [-16, 16]) {
      for (const [vx, kind] of [[-out * 17, 'in'], [out * 17, 'ex']]) {
        const vg = new THREE.Group();
        g.add(vg);
        vg.position.set(vx, 0, zz);
        const stem = add(vg, new THREE.CylinderGeometry(2.6, 2.6, 74, 10), M.steel);
        stem.position.y = E.deck + 34;
        const disc = add(vg, new THREE.CylinderGeometry(13, 5, 4.5, 18), M.titanium);
        disc.position.y = E.deck - 2;
        addValveGear(vg, EM); // keepers, retainer, DLC bucket tappet + shim (all lift with the valve)
        const spring = new THREE.Group();
        g.add(spring);
        spring.position.set(vx, E.deck + 22, zz);
        add(spring, helixGeo(10.5, 1.8, 7, 30, 80), M.steel);
        valves.push({vg, spring, kind});
      }
    }

    const plug = add(g, new THREE.CylinderGeometry(5, 5, 42, 12), M.ceramic);
    plug.position.set(0, E.deck + 26, 0);
    const sparkTip = new THREE.Mesh(
      new THREE.SphereGeometry(6.5, 10, 10),
      new THREE.MeshBasicMaterial({color: '#ff9030', transparent: true, opacity: 0, depthWrite: false}),
    );
    sparkTip.position.set(0, E.deck - 2, 0);
    g.add(sparkTip);
    addHeadDetail(g, EM); // coil-on-plug + side-mounted direct injector

    const pist = new THREE.Group();
    g.add(pist);
    const crown = add(pist, new THREE.CylinderGeometry(E.bore / 2 - 0.8, E.bore / 2 - 0.8, E.comp + 10, 32), M.alu);
    crown.position.y = E.comp / 2 - 5;
    for (const ry of [E.comp - 4, E.comp - 9]) {
      const rRing = add(pist, new THREE.TorusGeometry(E.bore / 2 - 0.4, 1.1, 6, 32), M.steel);
      rRing.rotation.x = Math.PI / 2;
      rRing.position.y = ry;
    }
    const wPin = add(pist, new THREE.CylinderGeometry(7, 7, 54, 14), M.steel);
    wPin.rotation.x = Math.PI / 2;

    const rod = new THREE.Group();
    puGroup.add(rod);
    rod.position.z = cy.z - E.centerZ;
    const rodBeam = add(rod, new THREE.CylinderGeometry(5.5, 9, E.rod - 16, 12), M.titanium);
    rodBeam.position.y = E.rod / 2;
    const bigEnd = add(rod, new THREE.CylinderGeometry(18, 18, 16, 20), M.titanium);
    bigEnd.rotation.x = Math.PI / 2;

    return {cy, g, charge, chargeMat, valves, sparkTip, pist, rod};
  });

  const cams = [];
  const CAM_LOBE = camLobeGeo();
  for (const bank of ['L', 'R']) {
    const out = bank === 'L' ? 1 : -1;
    for (const kind of ['in', 'ex']) {
      const w = kind === 'in' ? -17 : 17;
      const [cx, cy] = bankXY(bank, w, E.deck + 84);
      const camGrp = new THREE.Group();
      camGrp.position.set(cx, cy - E.crankY, 0);
      puGroup.add(camGrp);
      const shaft = add(camGrp, new THREE.CylinderGeometry(6, 6, 350, 14), M.steel);
      shaft.rotation.x = Math.PI / 2;
      // Real teardrop lobes, phased so each nose points at its bucket exactly when that valve peaks.
      const peak = kind === 'in' ? (VALVE.in[0] + VALVE.in[1]) / 2 : (VALVE.ex[0] + VALVE.ex[1]) / 2;
      const aimDeg = bank === 'L' ? 225 : 315;
      for (const cl of CYL.filter((c) => c.bank === bank)) {
        const phi = (aimDeg + 0.5 * (peak + FIRE[cl.c])) * D2R;
        const zc = cl.z - E.centerZ;
        for (const dz of [-16, 16]) {
          const lobe = add(camGrp, CAM_LOBE, EM.camLobe);
          lobe.position.z = zc + dz;
          lobe.rotation.z = phi;
        }
        const journal = add(camGrp, new THREE.CylinderGeometry(8.6, 8.6, 9, 16), EM.steelDark);
        journal.rotation.x = Math.PI / 2;
        journal.position.z = zc;
      }
      cams.push(camGrp);
    }
    const [fx, fy] = bankXY(bank, -out * 12, E.deck + 48);
    const fRail = add(puGroup, new THREE.CylinderGeometry(7, 7, 310, 12), EM.machinedAlu);
    fRail.rotation.x = Math.PI / 2;
    fRail.position.set(fx, fy - E.crankY, 0);
  }

  const plenumGeo = loftCurve(
    [
      {z: 165, eval: ovalRing(0, 245, 340, 88, 0.72, 0.72)},
      {z: 0, eval: ovalRing(0, 245, 355, 102, 0.72, 0.72)},
      {z: -175, eval: ovalRing(0, 245, 335, 86, 0.72, 0.72)},
    ],
    24,
    12,
  );
  const plenum = add(puGroup, plenumGeo, coreCoverMats.carbon, false);
  plenum.renderOrder = 4;
  const plenumStripe = add(puGroup, tubeFromPts([[0, 344, 155], [0, 357, 0], [0, 337, -165]], 9, 12, 8), M.petronas);

  // 350 kW MGU-K
  const mgukPosLocal = [E.mgukPos[0], E.mgukPos[1] - E.crankY, E.mgukPos[2] - E.centerZ];
  const mgukGroup = new THREE.Group();
  mgukGroup.position.set(...mgukPosLocal);
  puGroup.add(mgukGroup);

  const mgukHousing = add(mgukGroup, new THREE.CylinderGeometry(58, 58, 195, 24, 1, true, 0, Math.PI * 1.45), M.alu);
  mgukHousing.rotation.x = Math.PI / 2;
  add(mgukGroup, new THREE.TorusGeometry(45, 10, 10, 24), M.copperWire).position.z = 74;
  add(mgukGroup, new THREE.TorusGeometry(45, 10, 10, 24), M.copperWire).position.z = -74;
  const mgukEndF = add(mgukGroup, new THREE.CylinderGeometry(58, 58, 16, 24), M.carbonDark);
  mgukEndF.rotation.x = Math.PI / 2;
  mgukEndF.position.z = 96;
  const mgukEndR = add(mgukGroup, new THREE.CylinderGeometry(58, 58, 16, 24), M.carbonDark);
  mgukEndR.rotation.x = Math.PI / 2;
  mgukEndR.position.z = -96;
  const mgukWindow = add(mgukGroup, new THREE.CylinderGeometry(58, 58, 185, 20, 1, true, Math.PI * 1.45, Math.PI * 0.55), M.glass, false);
  mgukWindow.rotation.x = Math.PI / 2;

  const mgukRotor = new THREE.Group();
  mgukGroup.add(mgukRotor);
  const rotorCore = add(mgukRotor, new THREE.CylinderGeometry(30, 30, 165, 18), M.mgukGlow);
  rotorCore.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fin = add(mgukRotor, new THREE.BoxGeometry(6, 14, 160), M.steel);
    fin.position.set(Math.cos(a) * 32, Math.sin(a) * 32, 0);
    fin.rotation.z = a;
  }
  const mgukPinion = add(mgukRotor, gearGeo(16, 22, 17, 14, 10), M.steel);
  mgukPinion.position.z = 126;
  detailMguk(mgukGroup, EM);

  // Spiral-Volute Single Turbocharger + Twin Mechanical Wastegates + Inconel Headers
  const turboGroup = new THREE.Group();
  turboGroup.position.set(E.turboPos[0], E.turboPos[1] - E.crankY, E.turboPos[2] - E.centerZ);
  puGroup.add(turboGroup);

  for (const bank of ['L', 'R']) {
    const s = bank === 'L' ? 1 : -1;
    const exCoords = CYL.filter((c) => c.bank === bank).map((c) => {
      const [bx, by] = bankXY(bank, s * 52, E.deck + 10);
      return [bx, by - E.crankY, c.z - E.centerZ];
    });
    exCoords.forEach((pt) => {
      add(
        puGroup,
        tubeFromPts([pt, [s * 185, pt[1] + 25, pt[2] - 60], [s * 72, E.turboPos[1] - E.crankY, E.turboPos[2] - E.centerZ - 42]], 16, 18, 10),
        M.inconel,
      );
      const fl = new THREE.Group();
      fl.position.set(...pt);
      fl.rotation.z = s * 0.8;
      puGroup.add(fl);
      add(fl, new THREE.CylinderGeometry(25, 25, 8, 28), EM.steel);
      hexBolts(fl, EM.steelDark, [[17, 6, 17], [-17, 6, 17], [17, 6, -17], [-17, 6, -17]], {r: 3.8, h: 6});
    });
    const wgPod = add(turboGroup, new THREE.CylinderGeometry(16, 16, 44, 16), M.alu);
    wgPod.position.set(s * 84, -28, -42);
    add(turboGroup, tubeFromPts([[s * 68, -22, -44], [s * 54, -18, -95], [s * 18, 0, -135]], 10, 12, 8), M.inconel);

    // Merge collector where the three primaries of this bank meet before the turbine inlet
    const collGeo = new THREE.CylinderGeometry(30, 44, 56, 28, 1, true);
    collGeo.rotateZ(Math.PI / 2);
    const coll = add(puGroup, collGeo, EM.inconelPlain);
    coll.position.set(s * 100, E.turboPos[1] - E.crankY, E.turboPos[2] - E.centerZ - 42);
    if (s < 0) coll.rotation.y = Math.PI;
  }

  add(turboGroup, buildSpiralVolute(34, 62, 16, 26, Math.PI * 1.55, 42), M.turboGlow).position.z = -44;
  const turbGlass = add(turboGroup, new THREE.TorusGeometry(48, 23, 12, 20, Math.PI * 0.45), M.glass, false);
  turbGlass.position.z = -44;
  turbGlass.rotation.z = Math.PI * 1.55;

  const compMat = M.alu.clone();
  compMat.side = THREE.DoubleSide;
  add(turboGroup, buildSpiralVolute(36, 66, 17, 27, Math.PI * 1.55, 42), compMat).position.z = 68;
  const compGlass = add(turboGroup, new THREE.TorusGeometry(50, 23, 12, 20, Math.PI * 0.45), M.glass, false);
  compGlass.position.z = 68;
  compGlass.rotation.z = Math.PI * 1.55;

  const turboRotor = new THREE.Group();
  turboGroup.add(turboRotor);
  const tShaft = add(turboRotor, new THREE.CylinderGeometry(8, 8, 160, 14), M.steel);
  tShaft.rotation.x = Math.PI / 2;
  tShaft.position.z = 12;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const tb = add(turboRotor, new THREE.BoxGeometry(3.5, 38, 18), EM.turbineBlade);
    tb.position.set(Math.cos(a) * 20, Math.sin(a) * 20, -44);
    tb.rotation.z = a + 0.4;
    const cb = add(turboRotor, new THREE.BoxGeometry(3.5, 42, 20), EM.machinedAlu);
    cb.position.set(Math.cos(a) * 22, Math.sin(a) * 22, 68);
    cb.rotation.z = a - 0.4;
    // short splitter blade between each pair of full compressor blades
    const a2 = a + Math.PI / 11;
    const sb = add(turboRotor, new THREE.BoxGeometry(2.6, 26, 12), EM.machinedAlu);
    sb.position.set(Math.cos(a2) * 27, Math.sin(a2) * 27, 66);
    sb.rotation.z = a2 - 0.4;
  }
  detailTurbo(turboGroup, turboRotor, EM);

  const tailpipe = add(
    puGroup,
    tubeFromPts([[0, E.turboPos[1] - E.crankY, E.turboPos[2] - E.centerZ - 64], [0, E.turboPos[1] - E.crankY + 18, -560], [0, 175, -1480]], 26, 20, 14),
    M.inconel,
  );
  buildBoostPipe(
    puGroup,
    [[58, E.turboPos[1] - E.crankY + 28, E.turboPos[2] - E.centerZ + 72], [65, 320, -120], [0, 315, 65]],
    24,
    EM,
  );
  // Braided AN oil feed (to turbo bearing) and scavenge return (to sump)
  buildHose(puGroup, [[0, 226, -272], [-34, 190, -262], [-78, 112, -214], [-88, 56, -190]], 6.2, EM);
  buildHose(puGroup, [[0, 160, -272], [40, 100, -250], [72, 20, -205], [70, -28, -192]], 6.2, EM);

  // ------------------------------------------------------------ 4. POSE / UPDATE FUNCTION
  const CHARGE_COLORS = ['#3d8fe0', '#5d6670', '#ff731c', '#8b8f95'].map((c) => new THREE.Color(c));

  const update = (th, ops = {}) => {
    const {
      shell = 'body',
      ersBoost = 1,
      solo = -1,
      chargeOn = true,
    } = ops;

    const isBody = shell === 'body';
    const isXray = shell === 'xray';
    const isNaked = shell === 'naked';
    const isCore = shell === 'core';

    // Real GLB exterior visibility, X-ray glass swap, and surgical engine-bay cutaway!
    glbGroup.visible = !isCore;
    cutUniform.value = isNaked ? 1.0 : 0.0;
    for (const item of glbMeshes) {
      if (item.xrayMat) {
        item.mesh.material = isXray ? item.xrayMat : item.origMat;
      }
      // Hide driver helmet/number 63 in NAKED so seat/firewall & engine bay read super cleanly
      if (item.matName === 'mercedes_colordriver.005') {
        item.mesh.visible = isBody || isXray;
      }
    }

    // Internal packaging + V6 Power Unit: hidden in BODY (pure exterior car), revealed in X-RAY/NAKED, zoomed in CORE
    pkgGroup.visible = isXray || isNaked;
    puGroup.visible = !isBody;
    tailpipe.visible = !isCore;
    plenum.visible = !isCore;
    plenumStripe.visible = !isCore;

    for (const m of Object.values(coreCoverMats)) {
      m.opacity = isCore ? 0.14 : 1.0;
      m.depthWrite = !isCore;
    }

    crank.rotation.z = -th * D2R;
    mgukRotor.rotation.z = th * E.mgukRatio * D2R;
    turboRotor.rotation.z = th * 9.5 * D2R;
    M.mgukGlow.emissiveIntensity = ersBoost > 0.05 ? 0.45 : 0.05;
    for (const c of cams) c.rotation.z = -th * 0.5 * D2R;

    cylMeshes.forEach((cm, i) => {
      const cy = cm.cy;
      const {s, P, pin} = piston(i, th);

      cm.pist.position.y = s;
      cm.rod.position.set(P[0], P[1], cy.z - E.centerZ);
      cm.rod.rotation.z = Math.atan2(P[0] - pin[0], pin[1] - P[1]);

      const ps = psi(cy.c, th);
      const inL = liftIn(ps) * VALVE.lift;
      const exL = liftEx(ps) * VALVE.lift;
      for (const v of cm.valves) {
        const lift = v.kind === 'in' ? inL : exL;
        v.vg.position.y = -lift;
        v.spring.scale.y = (30 - lift) / 30;
      }

      const h = Math.max(4, E.deck - (s + E.comp));
      cm.charge.visible = chargeOn && isCore;
      cm.charge.scale.y = h;
      cm.charge.position.y = s + E.comp + h / 2;
      const ck = chargeOf(ps);
      cm.chargeMat.color.copy(CHARGE_COLORS[ck]);
      cm.chargeMat.opacity = ck === 2 ? 0.76 : ck === 1 ? 0.50 : 0.36;
      cm.sparkTip.material.opacity = isCore && ps < 18 ? (1 - ps / 18) * 0.9 : 0;

      cm.g.visible = solo < 0 || solo === i || !isCore;
      cm.rod.visible = cm.g.visible;
    });
  };

  // Apply a higher-contrast studio env to the engine hardware only (keeps the tuned exterior look untouched)
  const setEngineEnv = (envTex) => {
    for (const mat of [...EM.list, ...Object.values(M), ...Object.values(coreCoverMats)]) {
      mat.envMap = envTex;
      mat.needsUpdate = true;
    }
  };

  return {root, world, update, M, EM, setEngineEnv};
}
