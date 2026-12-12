// Mercedes-AMG F1 W17 E PERFORMANCE (2026) & M17 E PERFORMANCE Power Unit 3D builder.
// High-detail sculpted F1 model: lofted bodywork, airfoil wings, teardrop carbon suspension,
// detailed cockpit/mirrors/brakes, finned radiators, Kevlar fuel bladder, gold heat shielding,
// and full Brixworth M17 90° V6 with velocity trumpets, I-beam rods, spiral turbo & twin wastegates.
import * as THREE from 'three';
import {buildAeroStrut, buildAirfoilWing, buildSpiralVolute, loftCurve, makeW17Textures} from './aero.js';
import {BANK, bankXY, CAR, chargeOf, CYL, E, liftEx, liftIn, piston, psi, VALVE} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;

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

function wheelMesh(radius, width, rimR, mats) {
  const g = new THREE.Group();
  const hw = width / 2;
  const prof = [
    new V3(rimR, -hw * 0.86, 0),
    new V3(rimR + 30, -hw * 0.98, 0),
    new V3(radius - 18, -hw, 0),
    new V3(radius, -hw * 0.84, 0),
    new V3(radius, hw * 0.84, 0),
    new V3(radius - 18, hw, 0),
    new V3(rimR + 30, hw * 0.98, 0),
    new V3(rimR, hw * 0.86, 0),
  ];
  const tyreGeo = new THREE.LatheGeometry(prof, 48);
  tyreGeo.rotateZ(Math.PI / 2);
  const tyre = new THREE.Mesh(tyreGeo, mats.rubber);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  g.add(tyre);

  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.RingGeometry(rimR + 6, radius - 14, 48), mats.pirelliDecal);
    decal.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    decal.position.x = s * (hw * 0.985);
    g.add(decal);
  }

  // Sculpted 18-inch OZ forged magnesium barrel + concave wheel aero lip + 10 Y-spokes
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width * 0.84, 36, 1, true), mats.rimDark);
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);

  const aeroRing = new THREE.Mesh(new THREE.RingGeometry(118, rimR - 6, 36), mats.carbonDark);
  aeroRing.rotation.y = Math.PI / 2;
  aeroRing.position.x = hw * 0.56;
  g.add(aeroRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(58, 52, width * 0.58, 24), mats.rimDark);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const nut = new THREE.Mesh(new THREE.CylinderGeometry(28, 22, width * 0.82, 16), mats.petronas);
  nut.rotation.z = Math.PI / 2;
  g.add(nut);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(6, 11, rimR - 46, 8), mats.rimDark);
    spoke.position.set(hw * 0.42, Math.cos(a) * ((rimR + 44) / 2), Math.sin(a) * ((rimR + 44) / 2));
    spoke.rotation.x = a;
    g.add(spoke);
  }
  return g;
}

export function buildW17() {
  const root = new THREE.Group();
  const world = new THREE.Group();
  world.scale.setScalar(0.001);
  root.add(world);

  const tex = makeW17Textures();
  const M = {
    carbon: new THREE.MeshStandardMaterial({
      color: '#252830',
      map: tex.cTex,
      bumpMap: tex.cBump,
      bumpScale: 0.6,
      roughness: 0.44,
      metalness: 0.2,
      envMapIntensity: 0.6,
    }),
    carbonDark: new THREE.MeshStandardMaterial({color: '#17191e', bumpMap: tex.cBump, bumpScale: 0.4, roughness: 0.44, metalness: 0.24, envMapIntensity: 0.55}),
    silver: new THREE.MeshStandardMaterial({color: '#c4c9d1', roughness: 0.36, metalness: 0.85, envMapIntensity: 0.7}),
    petronas: new THREE.MeshStandardMaterial({color: '#00cbb8', roughness: 0.34, metalness: 0.25, envMapIntensity: 0.6}),
    ineos: new THREE.MeshStandardMaterial({color: '#c8102e', roughness: 0.40, metalness: 0.2}),
    rubber: new THREE.MeshStandardMaterial({color: '#1b1d21', roughness: 0.82, metalness: 0.05, envMapIntensity: 0.35}),
    pirelliDecal: new THREE.MeshBasicMaterial({map: tex.pirelliTex, transparent: true, side: THREE.DoubleSide, depthWrite: false}),
    rimDark: new THREE.MeshStandardMaterial({color: '#282c34', roughness: 0.38, metalness: 0.72}),
    brakeDisc: new THREE.MeshStandardMaterial({map: tex.discTex, roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide}),
    caliper: new THREE.MeshStandardMaterial({color: '#c9cfd8', roughness: 0.28, metalness: 0.88}),
    steel: new THREE.MeshStandardMaterial({color: '#d2d6dc', roughness: 0.26, metalness: 0.95}),
    titanium: new THREE.MeshStandardMaterial({color: '#a3a9b2', roughness: 0.32, metalness: 0.88}),
    alu: new THREE.MeshStandardMaterial({color: '#d2d6dc', roughness: 0.34, metalness: 0.82}),
    radiatorCore: new THREE.MeshStandardMaterial({map: tex.radTex, roughness: 0.42, metalness: 0.65}),
    goldFoil: new THREE.MeshStandardMaterial({map: tex.goldTex, roughness: 0.34, metalness: 0.82, envMapIntensity: 0.85}),
    steerScreen: new THREE.MeshBasicMaterial({map: tex.steerTex}),
    bronze: new THREE.MeshStandardMaterial({color: '#b9884e', roughness: 0.32, metalness: 0.88}),
    inconel: new THREE.MeshStandardMaterial({color: '#9b8d7e', roughness: 0.38, metalness: 0.84}),
    copperHV: new THREE.MeshStandardMaterial({color: '#e56318', roughness: 0.34, metalness: 0.38}),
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
    rearWingMat: new THREE.MeshStandardMaterial({map: tex.rearWingTex, roughness: 0.40, metalness: 0.25}),
    endplateMat: new THREE.MeshStandardMaterial({map: tex.endplateTex, roughness: 0.40, metalness: 0.22}),
  };

  const shellMats = {
    nose: new THREE.MeshStandardMaterial({map: tex.noseTex, bumpMap: tex.cBump, bumpScale: 0.25, roughness: 0.36, metalness: 0.4, envMapIntensity: 0.68, transparent: true, opacity: 1, side: THREE.DoubleSide}),
    sidepod: new THREE.MeshStandardMaterial({map: tex.sidepodTex, bumpMap: tex.cBump, bumpScale: 0.35, roughness: 0.38, metalness: 0.28, envMapIntensity: 0.62, transparent: true, opacity: 1, side: THREE.DoubleSide}),
    cover: new THREE.MeshStandardMaterial({map: tex.coverTex, bumpMap: tex.cBump, bumpScale: 0.25, roughness: 0.36, metalness: 0.46, envMapIntensity: 0.68, transparent: true, opacity: 1, side: THREE.DoubleSide}),
    carbon: new THREE.MeshStandardMaterial({color: '#1e2127', map: tex.cTex, bumpMap: tex.cBump, bumpScale: 0.45, roughness: 0.46, metalness: 0.22, envMapIntensity: 0.58, transparent: true, opacity: 1, side: THREE.DoubleSide}),
    petronas: new THREE.MeshStandardMaterial({color: '#00d2be', roughness: 0.34, metalness: 0.25, transparent: true, opacity: 1, side: THREE.DoubleSide}),
  };
  const coreCoverMats = {
    carbon: new THREE.MeshPhysicalMaterial({color: '#1b1e24', roughness: 0.32, metalness: 0.15, transparent: true, opacity: 1, side: THREE.DoubleSide}),
    alu: new THREE.MeshPhysicalMaterial({color: '#cfd4dc', roughness: 0.30, metalness: 0.72, transparent: true, opacity: 1, side: THREE.DoubleSide}),
  };

  const add = (parent, geo, mat, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addAeroLink = (parent, pA, pB, chord = 30, thick = 10) => {
    const {geo, mid, dir} = buildAeroStrut(pA, pB, chord, thick);
    const m = add(parent, geo, M.carbonDark);
    m.position.copy(mid);
    m.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir);
    return m;
  };

  // ============================================================ 1. SCULPTED CARBON FLOOR, FLOOR CURLS & DIFFUSER
  const floorGroup = new THREE.Group();
  world.add(floorGroup);

  const fl = new THREE.Shape();
  fl.moveTo(0, 960);
  fl.bezierCurveTo(220, 940, 390, 740, 620, 620);
  fl.bezierCurveTo(830, 520, 885, 420, 885, 220);
  fl.lineTo(885, -960);
  fl.bezierCurveTo(885, -1080, 660, -1120, 580, -1240);
  fl.bezierCurveTo(540, -1420, 535, -1820, 495, -2170);
  fl.lineTo(-495, -2170);
  fl.bezierCurveTo(-535, -1820, -540, -1420, -580, -1240);
  fl.bezierCurveTo(-660, -1120, -885, -1080, -885, -960);
  fl.lineTo(-885, 220);
  fl.bezierCurveTo(-885, 420, -830, 520, -620, 620);
  fl.bezierCurveTo(-390, 740, -220, 940, 0, 960);
  const floorGeo = extrudeCurved(fl, 16, 2, 24);
  floorGeo.rotateX(Math.PI / 2);
  const floorMesh = add(floorGroup, floorGeo, M.carbon);
  floorMesh.position.y = CAR.rideHeight + 10;

  // Sculpted Airfoil Floor-Edge Wing + Forward Venturi Fences + Vortex Strakes
  for (const s of [-1, 1]) {
    const edgeWing = buildAirfoilWing(
      (u) => ({
        x: s * (872 + Math.sin(u * Math.PI) * 18),
        y: CAR.rideHeight + 24 + Math.sin(u * Math.PI) * 10,
        z: 180 - u * 1100,
        chord: 62,
        thick: 14,
        twistDeg: s * 12,
      }),
      18,
      14,
    );
    add(floorGroup, edgeWing, M.carbonDark);
    add(
      floorGroup,
      tubeFromPts([[s * 876, CAR.rideHeight + 24, 180], [s * 892, CAR.rideHeight + 30, -340], [s * 878, CAR.rideHeight + 24, -910]], 8, 22, 8),
      M.petronas,
    );
    // Forward floor fences (curved vertical vanes)
    for (const [fx, fz, h] of [[420, 620, 95], [560, 570, 105], [700, 490, 90]]) {
      const fsh = new THREE.Shape();
      fsh.moveTo(0, 0);
      fsh.bezierCurveTo(60, h * 0.9, 140, h, 210, h * 0.65);
      fsh.lineTo(220, 0);
      fsh.closePath();
      const fg = extrudeCurved(fsh, 7, 1, 10);
      fg.rotateY(Math.PI / 2);
      const fm = add(floorGroup, fg, M.carbonDark);
      fm.position.set(s * fx, CAR.rideHeight + 16, fz);
    }
  }
  const plank = add(floorGroup, new THREE.BoxGeometry(290, 10, 2600), M.titanium);
  plank.position.set(0, CAR.rideHeight - 1, -460);

  const diffWing = buildAirfoilWing(
    (u) => ({x: (u - 0.5) * 940, y: CAR.rideHeight + 82, z: -1950, chord: 480, thick: 24, twistDeg: -16}),
    16,
    18,
  );
  add(floorGroup, diffWing, M.carbonDark);
  for (const x of [-330, -165, 0, 165, 330]) {
    const strake = new THREE.Shape();
    strake.moveTo(0, 0);
    strake.lineTo(440, 115);
    strake.lineTo(440, 185);
    strake.lineTo(0, 45);
    strake.closePath();
    const sg = extrudeCurved(strake, 8, 1, 8);
    sg.rotateY(Math.PI / 2);
    const sm = add(floorGroup, sg, M.carbonDark);
    sm.position.set(x, CAR.rideHeight + 14, -1740);
  }

  // ============================================================ 2. SCULPTED MONOCOQUE, NOSE, COCKPIT, HALO & MIRRORS
  const chassisGroup = new THREE.Group();
  world.add(chassisGroup);

  const noseLoft = loftCurve(
    [
      {z: 2495, eval: ovalRing(0, 152, 204, 58, 0.72, 0.85)},
      {z: 2220, eval: ovalRing(0, 146, 258, 102, 0.74, 0.8)},
      {z: 1820, eval: ovalRing(0, 128, 338, 154, 0.76, 0.75)},
      {z: 1320, eval: ovalRing(0, 104, 412, 206, 0.78, 0.7)},
      {z: 620, eval: ovalRing(0, 82, 456, 266, 0.82, 0.65)},
    ],
    40,
    36,
  );
  add(chassisGroup, noseLoft, shellMats.nose);

  // Sculpted nose wing mounting pylons + forward nose camera pods + pitot tube
  for (const s of [-1, 1]) {
    const pySh = new THREE.Shape();
    pySh.moveTo(0, 0);
    pySh.lineTo(155, 0);
    pySh.bezierCurveTo(130, 58, 70, 68, 0, 62);
    pySh.closePath();
    const pyg = extrudeCurved(pySh, 14, 1, 10);
    pyg.rotateY(Math.PI / 2);
    const pym = add(chassisGroup, pyg, M.carbonDark);
    pym.position.set(s * 62, 114, 2245);

    // Front wing camera fairing pods on nose flanks
    const camPod = add(chassisGroup, new THREE.CylinderGeometry(11, 14, 72, 12), M.carbonDark);
    camPod.rotation.z = Math.PI / 2;
    camPod.position.set(s * 145, 225, 1980);
  }
  // Nose pitot mast
  const pitot = add(chassisGroup, new THREE.CylinderGeometry(2.5, 4, 95, 8), M.steel);
  pitot.position.set(0, 355, 1540);
  pitot.rotation.x = 0.2;

  // Curved Cockpit Coaming U-Shell + Aero Windscreen Deflector
  for (const s of [-1, 1]) {
    const coam = loftCurve(
      [
        {z: 620, eval: ovalRing(s * 225, 84, 452, 68, 0.68, 0.7)},
        {z: 260, eval: ovalRing(s * 265, 82, 462, 74, 0.68, 0.7)},
        {z: -140, eval: ovalRing(s * 260, 82, 465, 76, 0.68, 0.7)},
        {z: -460, eval: ovalRing(s * 235, 86, 480, 74, 0.68, 0.7)},
      ],
      24,
      20,
    );
    add(chassisGroup, coam, M.carbon);
    add(chassisGroup, tubeFromPts([[s * 252, 444, 580], [s * 282, 452, 180], [s * 276, 456, -240]], 9, 20, 8), M.petronas);
  }

  // Cockpit interior: contoured carbon floor, curved bucket seat + headrest + 6-point harness + gold firewall!
  const cockFloor = add(chassisGroup, new THREE.BoxGeometry(440, 36, 1000), M.carbonDark);
  cockFloor.position.set(0, 78, 40);
  const seatLoft = loftCurve(
    [
      {z: 180, eval: ovalRing(0, 105, 145, 165, 0.85, 0.8)},
      {z: -10, eval: ovalRing(0, 110, 190, 162, 0.85, 0.8)},
      {z: -165, eval: ovalRing(0, 140, 420, 148, 0.8, 0.8)},
    ],
    24,
    14,
  );
  add(chassisGroup, seatLoft, M.carbonDark);
  for (const s of [-1, 1]) {
    add(chassisGroup, tubeFromPts([[s * 72, 360, -145], [s * 76, 225, -40], [s * 55, 155, 65]], 10, 12, 8), M.petronas);
  }
  // Gold Mylar heat-shielded rear survival bulkhead (visible in X-RAY & NAKED!)
  const rearBulkhead = add(chassisGroup, new THREE.BoxGeometry(500, 410, 26), M.carbonDark);
  rearBulkhead.position.set(0, 285, -470);
  const goldShield = add(chassisGroup, new THREE.PlaneGeometry(460, 380), M.goldFoil);
  goldShield.position.set(0, 285, -485);
  goldShield.rotation.y = Math.PI;

  // Detailed F1 Steering Wheel with OLED screen, rotary dials & carbon shift paddles
  const steerCol = add(chassisGroup, new THREE.CylinderGeometry(14, 14, 240, 14), M.steel);
  steerCol.rotation.x = Math.PI / 2 - 0.22;
  steerCol.position.set(0, 378, 410);
  const steerBody = add(chassisGroup, new THREE.BoxGeometry(260, 140, 22), M.carbonDark);
  steerBody.position.set(0, 410, 292);
  steerBody.rotation.x = -0.22;
  const steerDisp = add(chassisGroup, new THREE.PlaneGeometry(246, 126), M.steerScreen);
  steerDisp.position.set(0, 412, 279);
  steerDisp.rotation.x = -0.22;
  steerDisp.rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    const grip = add(chassisGroup, new THREE.CylinderGeometry(18, 18, 125, 12), M.rubber);
    grip.position.set(s * 124, 405, 290);
    grip.rotation.x = -0.22;
  }

  // Sculpted Titanium Halo + Dorsal Aero Fairing + Twin Wing Mirrors on Aero Stalks
  add(chassisGroup, tubeFromPts([[0, 465, 625], [0, 645, 455]], 21, 12, 12), M.titanium);
  for (const s of [-1, 1]) {
    add(
      chassisGroup,
      tubeFromPts([[0, 645, 455], [s * 210, 650, 285], [s * 265, 605, -75], [s * 228, 505, -345]], 24, 28, 12),
      M.carbonDark,
    );
    // Wing mirror aero stalks + sculpted mirror housings on sidepod shoulders
    addAeroLink(chassisGroup, [s * 290, 460, 235], [s * 495, 515, 250], 26, 7);
    addAeroLink(chassisGroup, [s * 440, 470, 245], [s * 495, 515, 250], 22, 6);
    const mirrorLoft = loftCurve(
      [
        {z: 315, eval: ovalRing(s * 505, 492, 542, 48, 0.72, 0.72)},
        {z: 225, eval: ovalRing(s * 508, 496, 538, 52, 0.72, 0.72)},
      ],
      18,
      8,
    );
    add(chassisGroup, mirrorLoft, M.carbon);
  }

  // Sculpted Airbox Roll Hoop + INEOS Intake Lip + T-Cam with Twin Lenses
  const airboxLoft = loftCurve(
    [
      {z: -290, eval: ovalRing(0, 480, 920, 118, 0.56, 0.7)},
      {z: -440, eval: ovalRing(0, 460, 935, 134, 0.52, 0.7)},
    ],
    28,
    12,
  );
  add(chassisGroup, airboxLoft, M.carbon);
  const airboxRim = add(chassisGroup, new THREE.TorusGeometry(82, 15, 12, 28), M.ineos);
  airboxRim.position.set(0, 818, -290);
  const tCamLoft = loftCurve(
    [
      {z: -360, eval: ovalRing(0, 938, 962, 128, 0.75, 0.75)},
      {z: -415, eval: ovalRing(0, 938, 962, 128, 0.75, 0.75)},
    ],
    18,
    6,
  );
  add(chassisGroup, tCamLoft, M.carbonDark);

  // ============================================================ 3. CURVED AIRFOIL ACTIVE AERO WINGS (NO BEAM WING)
  const aeroGroup = new THREE.Group();
  world.add(aeroGroup);

  const fwMainGeo = buildAirfoilWing(
    (s) => {
      const x = (s - 0.5) * CAR.frontWingWidth;
      const ax = Math.abs(x) / 950;
      return {x, y: 102 + ax * 14, z: CAR.wingZ.front + 60 - ax * 130, chord: 220 - ax * 28, thick: 22, twistDeg: 7};
    },
    32,
    24,
  );
  add(aeroGroup, fwMainGeo, M.carbon);

  const fwMidGeo = buildAirfoilWing(
    (s) => {
      const x = (s - 0.5) * 1840;
      const ax = Math.abs(x) / 920;
      return {x, y: 126 + ax * 16, z: CAR.wingZ.front - 75 - ax * 120, chord: 165 - ax * 24, thick: 18, twistDeg: 14};
    },
    32,
    24,
  );
  add(aeroGroup, fwMidGeo, M.carbonDark);

  const fwFlapPivot = new THREE.Group();
  fwFlapPivot.position.set(0, 148, CAR.wingZ.front - 145);
  aeroGroup.add(fwFlapPivot);
  for (const side of [-1, 1]) {
    const flapGeo = buildAirfoilWing(
      (s) => {
        const x = side * (165 + s * 735);
        const ax = Math.abs(x) / 900;
        return {x, y: 14 + ax * 12, z: -65 - ax * 95, chord: 155 - ax * 30, thick: 16, twistDeg: 0};
      },
      20,
      20,
    );
    add(fwFlapPivot, flapGeo, M.carbon);
    add(fwFlapPivot, tubeFromPts([[side * 165, 16, -135], [side * 550, 22, -180], [side * 890, 28, -225]], 6, 16, 8), M.petronas);
  }

  const fwEpShape = new THREE.Shape();
  fwEpShape.moveTo(260, 0);
  fwEpShape.bezierCurveTo(220, 120, 140, 210, -100, 225);
  fwEpShape.lineTo(-280, 200);
  fwEpShape.bezierCurveTo(-290, 90, -280, 20, -260, 0);
  fwEpShape.closePath();
  const fwEpGeo = extrudeCurved(fwEpShape, 14, 2, 16);
  fwEpGeo.rotateY(Math.PI / 2);
  for (const s of [-1, 1]) {
    const ep = add(aeroGroup, fwEpGeo, M.endplateMat);
    ep.position.set(s * 945, 92, CAR.wingZ.front - 140);
    const dive = buildAirfoilWing(
      (u) => ({x: s * (952 + u * 36), y: 190 + u * 8, z: CAR.wingZ.front - 110, chord: 160, thick: 10, twistDeg: 16}),
      6,
      14,
    );
    add(aeroGroup, dive, M.carbonDark);
  }

  for (const s of [-1, 1]) {
    const pCurve = new THREE.Shape();
    pCurve.moveTo(0, 0);
    pCurve.bezierCurveTo(60, 220, 40, 380, -30, 460);
    pCurve.lineTo(-95, 455);
    pCurve.bezierCurveTo(-30, 320, -20, 160, -65, 0);
    pCurve.closePath();
    const pg = extrudeCurved(pCurve, 14, 1.5, 14);
    pg.rotateY(Math.PI / 2);
    const pillar = add(aeroGroup, pg, M.carbonDark);
    pillar.position.set(s * 76, 330, CAR.wingZ.rear + 145);

    const rwEp = new THREE.Shape();
    rwEp.moveTo(220, 0);
    rwEp.bezierCurveTo(210, 190, 175, 340, 95, 415);
    rwEp.lineTo(-220, 425);
    rwEp.bezierCurveTo(-240, 240, -195, 110, -140, 0);
    rwEp.closePath();
    const rweg = extrudeCurved(rwEp, 14, 2, 16);
    rweg.rotateY(Math.PI / 2);
    const rwe = add(aeroGroup, rweg, M.endplateMat);
    rwe.position.set(s * 515, 515, CAR.wingZ.rear - 25);
  }

  const rwMainGeo = buildAirfoilWing(
    (s) => {
      const x = (s - 0.5) * 1010;
      const ax = Math.abs(x) / 505;
      return {x, y: 745 + ax * 18, z: CAR.wingZ.rear + 55, chord: 230, thick: 24, twistDeg: 22};
    },
    24,
    24,
  );
  add(aeroGroup, rwMainGeo, M.carbon);

  const rwMidGeo = buildAirfoilWing(
    (s) => {
      const x = (s - 0.5) * 1000;
      const ax = Math.abs(x) / 500;
      return {x, y: 798 + ax * 14, z: CAR.wingZ.rear - 45, chord: 145, thick: 16, twistDeg: 26};
    },
    24,
    20,
  );
  add(aeroGroup, rwMidGeo, M.carbonDark);

  const rwFlapPivot = new THREE.Group();
  rwFlapPivot.position.set(0, 865, CAR.wingZ.rear - 95);
  aeroGroup.add(rwFlapPivot);
  const rwFlapGeo = buildAirfoilWing((s) => ({x: (s - 0.5) * 995, y: 8, z: -78, chord: 165, thick: 16, twistDeg: 4}), 24, 20);
  add(rwFlapPivot, rwFlapGeo, M.rearWingMat);
  const rwPod = add(rwFlapPivot, new THREE.CylinderGeometry(14, 18, 120, 14), M.carbonDark);
  rwPod.rotation.x = Math.PI / 2;
  rwPod.position.set(0, 14, -22);

  // ============================================================ 4. TEARDROP PUSHROD SUSPENSION, DRILLED BRAKES & 18" WHEELS
  const suspGroup = new THREE.Group();
  world.add(suspGroup);

  const wheels = [];
  const addCorner = (isFront, side) => {
    const z = isFront ? CAR.frontAxleZ : CAR.rearAxleZ;
    const trackHalf = (isFront ? CAR.frontTrack : CAR.rearTrack) / 2;
    const tyreW = isFront ? CAR.frontTyreW : CAR.rearTyreW;
    const xWheel = side * trackHalf;
    const yWheel = CAR.tyreR;
    const innerX = side * (isFront ? 195 : 165);

    // Teardrop aero wishbones & pushrod (no cheap grey tubes!)
    addAeroLink(suspGroup, [innerX, yWheel + 68, z + 190], [xWheel - side * 90, yWheel + 55, z], 34, 10);
    addAeroLink(suspGroup, [innerX, yWheel + 68, z - 190], [xWheel - side * 90, yWheel + 55, z], 34, 10);
    addAeroLink(suspGroup, [innerX, yWheel - 115, z + 175], [xWheel - side * 90, yWheel - 105, z], 36, 11);
    addAeroLink(suspGroup, [innerX, yWheel - 115, z - 175], [xWheel - side * 90, yWheel - 105, z], 36, 11);
    addAeroLink(suspGroup, [innerX, yWheel + 125, z - 35], [xWheel - side * 105, yWheel - 85, z + 28], 28, 10);

    // Drilled Carbone Industries C/C brake rotor + sculpted Brembo 6-piston caliper + carbon brake duct scoop
    const disc = add(suspGroup, new THREE.CylinderGeometry(164, 164, 30, 32), M.brakeDisc);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(xWheel - side * 42, yWheel, z);
    const caliper = add(suspGroup, new THREE.CylinderGeometry(42, 46, 128, 12), M.caliper);
    caliper.position.set(xWheel - side * 42, yWheel - 55, z - 85);
    caliper.rotation.x = 0.55;
    const scoop = add(suspGroup, new THREE.CylinderGeometry(165, 165, 24, 24, 1, false, -0.75, 1.5), M.carbonDark);
    scoop.rotation.z = Math.PI / 2;
    scoop.position.set(xWheel - side * 72, yWheel, z);

    const w = wheelMesh(CAR.tyreR, tyreW, CAR.rimR, M);
    w.position.set(xWheel, yWheel, z);
    if (side < 0) w.rotation.y = Math.PI;
    suspGroup.add(w);
    wheels.push({mesh: w, side});
  };
  addCorner(true, 1);
  addCorner(true, -1);
  addCorner(false, 1);
  addCorner(false, -1);

  // ============================================================ 5. SCULPTED KINKED-UPWARD SIDEPODS, ENGINE COVER & SHARK FIN
  const bodyShell = new THREE.Group();
  world.add(bodyShell);

  for (const s of [-1, 1]) {
    const spGeo = loftCurve(
      [
        {z: 365, eval: ovalRing(s * 395, 225, 485, 138, 0.74, 0.85)},
        {z: 100, eval: ovalRing(s * 448, 125, 505, 192, 0.72, 0.75)},
        {z: -320, eval: ovalRing(s * 425, 112, 480, 190, 0.68, 0.7)},
        {z: -740, eval: ovalRing(s * 325, 148, 430, 152, 0.66, 0.68)},
        {z: -1160, eval: ovalRing(s * 215, 185, 365, 108, 0.64, 0.68)},
        {z: -1580, eval: ovalRing(s * 125, 205, 315, 68, 0.65, 0.7)},
      ],
      36,
      34,
    );
    add(bodyShell, spGeo, shellMats.sidepod);

    const inlet = add(bodyShell, new THREE.CylinderGeometry(116, 94, 46, 24), M.carbonDark);
    inlet.rotation.x = Math.PI / 2;
    inlet.scale.set(1.06, 0.84, 1);
    inlet.position.set(s * 398, 355, 362);
  }

  const cowlLoft = loftCurve(
    [
      {z: -150, eval: ovalRing(0, 260, 485, 255, 0.74, 0.7)},
      {z: -320, eval: ovalRing(0, 255, 520, 268, 0.7, 0.7)},
      {z: -480, eval: ovalRing(0, 250, 540, 272, 0.68, 0.7)},
    ],
    28,
    14,
  );
  add(bodyShell, cowlLoft, shellMats.carbon);

  const coverLoft = loftCurve(
    [
      {z: -295, eval: ovalRing(0, 445, 922, 138, 0.52, 0.7)},
      {z: -490, eval: ovalRing(0, 320, 892, 248, 0.44, 0.65)},
      {z: -840, eval: ovalRing(0, 225, 765, 242, 0.36, 0.65)},
      {z: -1260, eval: ovalRing(0, 165, 595, 178, 0.32, 0.65)},
      {z: -1720, eval: ovalRing(0, 145, 415, 108, 0.35, 0.7)},
    ],
    40,
    34,
  );
  add(bodyShell, coverLoft, shellMats.cover);

  const finCurve = new THREE.Shape();
  finCurve.moveTo(-460, 880);
  finCurve.lineTo(-1680, 415);
  finCurve.lineTo(-1725, 415);
  finCurve.lineTo(-1725, 625);
  finCurve.bezierCurveTo(-1540, 710, -1100, 835, -460, 918);
  finCurve.closePath();
  const finGeo = extrudeCurved(finCurve, 10, 1, 18);
  finGeo.rotateY(-Math.PI / 2);
  add(bodyShell, finGeo, shellMats.carbon);
  add(bodyShell, tubeFromPts([[0, 915, -475], [0, 785, -1120], [0, 625, -1715]], 7, 18, 8), shellMats.petronas);

  // ============================================================ 6. INTERNAL PACKAGING: FINNED RADIATORS, KEVLAR BLADDER, INTERCOOLER, ROCKERS
  const pkgGroup = new THREE.Group();
  world.add(pkgGroup);

  // Finned Sidepod Radiators with cast end-tanks & silicone coolant hoses
  for (const s of [-1, 1]) {
    const radGrp = new THREE.Group();
    radGrp.position.set(s * 418, 275, -115);
    radGrp.rotation.z = s * 0.42;
    radGrp.rotation.y = s * -0.14;
    pkgGroup.add(radGrp);
    add(radGrp, new THREE.BoxGeometry(72, 215, 490), M.radiatorCore);
    for (const yTank of [-114, 114]) {
      const tank = add(radGrp, new THREE.CylinderGeometry(24, 24, 500, 14), M.alu);
      tank.rotation.x = Math.PI / 2;
      tank.position.y = yTank;
    }
    add(
      pkgGroup,
      tubeFromPts([[s * 380, 248, -370], [s * 235, 260, -540], [s * 115, 290, -665]], 16, 16, 10),
      M.carbonDark,
    );
  }

  // Finned Charge-Air Intercooler with aluminum end-tanks
  const icGrp = new THREE.Group();
  icGrp.position.set(0, 395, -565);
  pkgGroup.add(icGrp);
  add(icGrp, new THREE.BoxGeometry(195, 112, 95), M.radiatorCore);
  for (const xT of [-108, 108]) {
    const itk = add(icGrp, new THREE.CylinderGeometry(28, 28, 116, 14), M.alu);
    itk.position.x = xT;
  }

  // Sculpted Kevlar Fuel Cell Bladder (no yellow cube!) + billet filler cap & braided fuel rail line
  const fuelLoft = loftCurve(
    [
      {z: -215, eval: ovalRing(0, 165, 385, 145, 0.72, 0.72)},
      {z: -340, eval: ovalRing(0, 160, 415, 165, 0.68, 0.75)},
      {z: -458, eval: ovalRing(0, 175, 405, 152, 0.70, 0.75)},
    ],
    26,
    14,
  );
  add(pkgGroup, fuelLoft, M.fuelCell);
  const fuelCap = add(pkgGroup, new THREE.CylinderGeometry(24, 26, 22, 16), M.alu);
  fuelCap.position.set(0, 422, -335);

  // Detailed Energy Store (ES) HV Battery Pack + finned Control Electronics + Orange HV conduits & connectors
  const esLoft = loftCurve(
    [
      {z: 40, eval: ovalRing(0, 74, 142, 168, 0.85, 0.85)},
      {z: -460, eval: ovalRing(0, 74, 142, 168, 0.85, 0.85)},
    ],
    20,
    8,
  );
  add(pkgGroup, esLoft, M.alu);
  for (const zz of [-50, -170, -290, -410]) {
    const rib = add(pkgGroup, new THREE.BoxGeometry(342, 12, 18), M.petronas);
    rib.position.set(0, 140, zz);
  }
  const ceLoft = loftCurve(
    [
      {z: -465, eval: ovalRing(-145, 162, 222, 78, 0.8, 0.8)},
      {z: -620, eval: ovalRing(-145, 162, 222, 78, 0.8, 0.8)},
    ],
    16,
    6,
  );
  add(pkgGroup, ceLoft, M.carbonDark);

  for (const xOff of [145, 175]) {
    add(
      pkgGroup,
      tubeFromPts([[xOff, 118, -460], [xOff + 18, 125, -575], [E.mgukPos[0], E.mgukPos[1], E.mgukPos[2] + 95]], 10, 18, 10),
      M.copperHV,
    );
  }

  // Sculpted 8-Speed Longitudinal Carbon Gearbox + Inboard Pushrod Torsion Dampers / Bellcranks
  const gbLoft = loftCurve(
    [
      {z: -1110, eval: ovalRing(0, 92, 345, 138, 0.65, 0.7)},
      {z: -1440, eval: ovalRing(0, 102, 325, 126, 0.65, 0.7)},
      {z: -1760, eval: ovalRing(0, 118, 305, 105, 0.68, 0.72)},
    ],
    28,
    18,
  );
  add(pkgGroup, gbLoft, M.carbonDark);
  // Visible inboard damper coil-overs & rocker bellcranks atop gearbox!
  for (const s of [-1, 1]) {
    const damper = add(pkgGroup, new THREE.CylinderGeometry(18, 18, 135, 14), M.titanium);
    damper.rotation.x = Math.PI / 2;
    damper.position.set(s * 72, 345, -1625);
    const coil = add(pkgGroup, helixGeo(22, 3.2, 6, 95, 70), M.petronas);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(s * 72, 345, -1675);
    const ds = add(pkgGroup, new THREE.CylinderGeometry(18, 18, 660, 14), M.steel);
    ds.rotation.z = Math.PI / 2;
    ds.rotation.y = s * -0.14;
    ds.position.set(s * 455, 295, CAR.rearAxleZ);
  }

  const crashLoft = loftCurve(
    [
      {z: -1765, eval: ovalRing(0, 155, 305, 78, 0.7, 0.7)},
      {z: -2340, eval: ovalRing(0, 185, 275, 42, 0.75, 0.75)},
    ],
    20,
    12,
  );
  add(pkgGroup, crashLoft, M.carbon);
  const rainLight = add(pkgGroup, new THREE.BoxGeometry(44, 68, 16), M.ineos);
  rainLight.position.set(0, 230, -2345);

  // ============================================================ 7. BRIXWORTH M17 1.6L 90° V6 POWER UNIT CORE
  const puGroup = new THREE.Group();
  puGroup.position.set(0, E.crankY, E.centerZ);
  world.add(puGroup);

  // Sculpted dry-sump crankcase + ribbed billet bedplate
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

    // Contoured rounded cylinder head & cam cover (no boxy blocks!)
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

    // Individual Bell-Mouth Velocity Stack (Intake Trumpet) above each cylinder's intake port!
    const trumpet = add(g, trpGeo, M.alu);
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

    // Forged Tapered I-Beam Titanium Con-Rod
    const rod = new THREE.Group();
    puGroup.add(rod);
    rod.position.z = cy.z - E.centerZ;
    const rodBeam = add(rod, new THREE.CylinderGeometry(5.5, 9, E.rod - 16, 12), M.titanium);
    rodBeam.position.y = E.rod / 2;
    const bigEnd = add(rod, new THREE.CylinderGeometry(18, 18, 16, 20), M.titanium);
    bigEnd.rotation.x = Math.PI / 2;

    return {cy, g, charge, chargeMat, valves, sparkTip, pist, rod};
  });

  // 4 Overhead Camshafts + 350-bar Fuel Rails
  const cams = [];
  for (const bank of ['L', 'R']) {
    const out = bank === 'L' ? 1 : -1;
    for (const w of [-out * 17, out * 17]) {
      const [cx, cy] = bankXY(bank, w, E.deck + 84);
      const camGrp = new THREE.Group();
      camGrp.position.set(cx, cy - E.crankY, 0);
      puGroup.add(camGrp);
      const shaft = add(camGrp, new THREE.CylinderGeometry(6, 6, 350, 14), M.steel);
      shaft.rotation.x = Math.PI / 2;
      for (const zz of [110, 0, -110]) {
        const lobe = add(camGrp, new THREE.CylinderGeometry(7, 11, 12, 12), M.steel);
        lobe.rotation.x = Math.PI / 2;
        lobe.position.set(0, 4, zz);
      }
      cams.push(camGrp);
    }
    // 350-bar Anodized Fuel Rail per bank
    const [fx, fy] = bankXY(bank, -out * 12, E.deck + 48);
    const fRail = add(puGroup, new THREE.CylinderGeometry(7, 7, 310, 12), M.copperHV);
    fRail.rotation.x = Math.PI / 2;
    fRail.position.set(fx, fy - E.crankY, 0);
  }

  // Sculpted Carbon Intake Airbox Plenum (glass-cutaway in CORE mode to expose all 6 trumpets!)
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

  // ============================================================ 8. 350 kW MGU-K, SPIRAL TURBOCHARGER, WASTEGATES & EXHAUST
  const mgukPosLocal = [E.mgukPos[0], E.mgukPos[1] - E.crankY, E.mgukPos[2] - E.centerZ];
  const mgukGroup = new THREE.Group();
  mgukGroup.position.set(...mgukPosLocal);
  puGroup.add(mgukGroup);

  const mgukHousing = add(mgukGroup, new THREE.CylinderGeometry(58, 58, 195, 24, 1, true, 0, Math.PI * 1.45), M.alu);
  mgukHousing.rotation.x = Math.PI / 2;
  // Copper Stator Windings inside MGU-K housing
  const statorRing = add(mgukGroup, new THREE.TorusGeometry(45, 10, 10, 24), M.copperWire);
  statorRing.position.z = 74;
  const statorRingR = add(mgukGroup, new THREE.TorusGeometry(45, 10, 10, 24), M.copperWire);
  statorRingR.position.z = -74;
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

  // True Spiral-Volute Single Turbocharger + 3-into-1 Hydroformed Headers + Twin Wastegates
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
      // Machined header flange collar at cylinder exit
      const col = add(puGroup, new THREE.CylinderGeometry(20, 20, 12, 14), M.alu);
      col.rotation.z = s * 0.8;
      col.position.set(...pt);
    });
    // Twin Mechanical Wastegate Actuators + Bypass Pipes
    const wgPod = add(turboGroup, new THREE.CylinderGeometry(16, 16, 44, 16), M.alu);
    wgPod.position.set(s * 84, -28, -42);
    add(turboGroup, tubeFromPts([[s * 68, -22, -44], [s * 54, -18, -95], [s * 18, 0, -135]], 10, 12, 8), M.inconel);
  }

  // True Spiral Snail Volutes (Turbine & Compressor)
  const turbSpiral = add(turboGroup, buildSpiralVolute(34, 62, 16, 26, Math.PI * 1.55, 42), M.turboGlow);
  turbSpiral.position.z = -44;
  const turbGlass = add(turboGroup, new THREE.TorusGeometry(48, 23, 12, 20, Math.PI * 0.45), M.glass, false);
  turbGlass.position.z = -44;
  turbGlass.rotation.z = Math.PI * 1.55;

  const compMat = M.alu.clone();
  compMat.side = THREE.DoubleSide;
  const compSpiral = add(turboGroup, buildSpiralVolute(36, 66, 17, 27, Math.PI * 1.55, 42), compMat);
  compSpiral.position.z = 68;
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
    const tb = add(turboRotor, new THREE.BoxGeometry(3.5, 38, 18), M.bronze);
    tb.position.set(Math.cos(a) * 20, Math.sin(a) * 20, -44);
    tb.rotation.z = a + 0.4;
    const cb = add(turboRotor, new THREE.BoxGeometry(3.5, 42, 20), M.petronas);
    cb.position.set(Math.cos(a) * 22, Math.sin(a) * 22, 68);
    cb.rotation.z = a - 0.4;
  }

  const tailpipe = add(
    puGroup,
    tubeFromPts([[0, E.turboPos[1] - E.crankY, E.turboPos[2] - E.centerZ - 64], [0, E.turboPos[1] - E.crankY + 18, -560], [0, 185, -1480]], 28, 20, 14),
    M.inconel,
  );

  add(
    puGroup,
    tubeFromPts([[58, E.turboPos[1] - E.crankY + 28, E.turboPos[2] - E.centerZ + 72], [65, 320, -120], [0, 315, 65]], 24, 18, 12),
    M.carbonDark,
  );

  // ============================================================ 9. POSE / UPDATE FUNCTION
  const CHARGE_COLORS = ['#3d8fe0', '#5d6670', '#ff731c', '#8b8f95'].map((c) => new THREE.Color(c));

  const update = (th, ops = {}) => {
    const {
      aero = 0,
      shell = 'body',
      ersBoost = 1,
      solo = -1,
      chargeOn = true,
      wheelSpinDeg = th * 0.08,
    } = ops;

    const fwDeg = CAR.aeroAngles.frontZ + (CAR.aeroAngles.frontX - CAR.aeroAngles.frontZ) * aero;
    const rwDeg = CAR.aeroAngles.rearZ + (CAR.aeroAngles.rearX - CAR.aeroAngles.rearZ) * aero;
    fwFlapPivot.rotation.x = -(fwDeg - 18) * D2R;
    rwFlapPivot.rotation.x = (36 - rwDeg) * D2R;

    for (const w of wheels) {
      w.mesh.rotation.x = -wheelSpinDeg * D2R * (w.side > 0 ? 1 : -1);
    }

    const isBody = shell === 'body';
    const isXray = shell === 'xray';
    const isCore = shell === 'core';

    bodyShell.visible = isBody || isXray;
    for (const [k, m] of Object.entries(shellMats)) {
      if (k === 'nose') continue;
      m.opacity = isXray ? 0.24 : 1.0;
      m.depthWrite = !isXray;
    }
    shellMats.nose.opacity = isXray ? 0.45 : 1.0;
    shellMats.nose.depthWrite = !isXray;

    pkgGroup.visible = !isCore;
    floorGroup.visible = !isCore;
    aeroGroup.visible = !isCore;
    suspGroup.visible = !isCore;
    chassisGroup.visible = !isCore;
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

  return {root, world, update, M};
}
