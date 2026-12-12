// Mercedes-AMG F1 W17 E PERFORMANCE & M17 E PERFORMANCE Power Unit kinematics and telemetry model.
// All dimensions in millimetres. Vehicle frame: +Z forward (nose), +Y up (floor at y=0), +X left (port).
// Engine center sits at (0, E.crankY, E.centerZ) with crank axis along Z.

export const CAR = {
  name: 'Mercedes-AMG F1 W17',
  puName: 'M17 E PERFORMANCE',
  wheelbase: 3400,
  frontAxleZ: 1700,
  rearAxleZ: -1700,
  width: 1900,
  frontWingWidth: 1900,
  length: 5420,
  frontTrack: 1620,
  rearTrack: 1580,
  tyreR: 352.5,
  rimR: 228.6,
  frontTyreW: 280,
  rearTyreW: 375,
  rideHeight: 38,
  massKg: 772,
  puMassKg: 185,
  wingZ: {front: 2360, rear: -2140},
  aeroAngles: {
    frontZ: 28,
    frontX: 7,
    rearZ: 36,
    rearX: 9,
  },
};

export const E = {
  bore: 80.0,
  stroke: 53.0,
  r: 26.5, // half-stroke
  rod: 102.0,
  comp: 21.0,
  deck: 166.0,
  cr: 16.0, // 2026 FIA max geometric compression ratio 16.0:1
  crankY: 148.0,
  centerZ: -760.0,
  pinZ: [110, 0, -110], // 3 split-pin throws relative to engine centerZ
  rodOff: 10.5,
  mgukRatio: 4.0, // 60,000 rpm at 15,000 ice rpm
  mgukPos: [148, 172, -715],
  turboPos: [0, 342, -1045],
};

export const STROKE = 2 * E.r;
const S = Math.SQRT1_2;

// 90° V-bank frames in the XY plane: b along cylinder axis, p outward across bank
export const BANK = {
  L: {b: [S, S], p: [S, -S], sign: 1},
  R: {b: [-S, S], p: [-S, -S], sign: -1},
};

// Even-fire 90° V6 with 30° split crankpins:
// Throw 0 (front): Cyl 1 (L, 45°), Cyl 2 (R, 75°)
// Throw 1 (mid):   Cyl 3 (L, 165°), Cyl 4 (R, 195°)
// Throw 2 (rear):  Cyl 5 (L, 285°), Cyl 6 (R, 315°)
export const ORDER = [1, 4, 3, 6, 5, 2];
export const FIRE = {1: 0, 4: 120, 3: 240, 6: 360, 5: 480, 2: 600};
const PIN_PHASE_CYL = {1: 45, 2: 75, 3: 165, 4: 195, 5: 285, 6: 315};

export const CYL = [1, 2, 3, 4, 5, 6].map((c) => {
  const odd = c % 2 === 1;
  const pin = Math.floor((c - 1) / 2);
  return {
    c,
    bank: odd ? 'L' : 'R',
    pin,
    phase: PIN_PHASE_CYL[c],
    z: E.centerZ + E.pinZ[pin] + (odd ? E.rodOff : -E.rodOff),
  };
});

export const PIN_PAIRS = [
  {pin: 0, label: '1·2', phL: 45, phR: 75},
  {pin: 1, label: '3·4', phL: 165, phR: 195},
  {pin: 2, label: '5·6', phL: 285, phR: 315},
];

const mod = (a, m) => ((a % m) + m) % m;

export const bankXY = (bank, w, d) => {
  const B = BANK[bank];
  return [d * B.b[0] + w * B.p[0], E.crankY + d * B.b[1] + w * B.p[1]];
};

export const pinXY = (phaseDeg, th) => {
  const a = ((th + phaseDeg) * Math.PI) / 180;
  return [E.r * Math.sin(a), E.r * Math.cos(a)];
};

/** Cylinder index i (0-based): pin distance along bank axis, crankpin [x,y] rel crank, wristpin [x,y] rel crank */
export const piston = (i, th) => {
  const cy = CYL[i];
  const B = BANK[cy.bank];
  const P = pinXY(cy.phase, th);
  const pb = P[0] * B.b[0] + P[1] * B.b[1];
  const pp = P[0] * B.p[0] + P[1] * B.p[1];
  const s = pb + Math.sqrt(E.rod * E.rod - pp * pp);
  return {s, P, pin: [s * B.b[0], s * B.b[1]]};
};

export const S_TDC = E.r + E.rod;
export const S_BDC = E.rod - E.r;

/** Four-stroke phase of cylinder c in degrees after firing TDC */
export const psi = (c, th) => mod(th - FIRE[c], 720);
export const STROKES = ['POWER', 'EXHAUST', 'INTAKE', 'COMPRESSION'];
export const strokeOf = (ps) => STROKES[Math.floor(mod(ps, 720) / 180)];

// High-revving F1 pneumatic-return valve lift curves
export const VALVE = {ex: [130, 380], in: [340, 585], lift: 9.2};
const bump = (ps, [a, b]) => {
  const x = mod(ps - a, 720) / (b - a);
  return x >= 0 && x <= 1 ? Math.sin(Math.PI * x) ** 2 : 0;
};
export const liftEx = (ps) => bump(ps, VALVE.ex);
export const liftIn = (ps) => bump(ps, VALVE.in);

/** Piston position as fraction of stroke from TDC (0 at TDC, 1 at BDC) */
export const pistonFrac = (ps) => {
  const a = (ps * Math.PI) / 180;
  const sp = E.r * Math.cos(a) + Math.sqrt(E.rod * E.rod - (E.r * Math.sin(a)) ** 2);
  return (S_TDC - sp) / STROKE;
};

/** Cylinder volume in units of clearance volume (1 at TDC, 16.0 at BDC) */
export const volume = (ps) => 1 + (E.cr - 1) * pistonFrac(ps);

/** Turbocharged F1 DI chamber pressure (bar): ~3.6 bar boost intake, 16:1 compression, ~118 bar peak combustion */
export const pressure = (ps) => {
  ps = mod(ps, 720);
  const V = volume(ps);
  if (ps >= 360 && ps < 540) return 3.4; // boosted intake plenum
  if (ps >= 180 && ps < 360) return 3.6 + 1.8 * Math.max(0, 1 - (ps - 180) / 45);
  if (ps >= 540) return Math.max(3.4, 3.4 * Math.pow(E.cr / V, 1.32));
  const comp = 3.4 * Math.pow(E.cr / V, 1.32);
  const burn = 118.0 * Math.pow(1 / V, 1.28);
  const k = Math.min(1, ps / 11);
  return Math.max(3.6, comp + (burn - comp) * (k * k * (3 - 2 * k)));
};

/** Charge color key: 0 air & fuel, 1 compressed, 2 combustion, 3 exhaust */
export const chargeOf = (ps) => {
  ps = mod(ps, 720);
  if (ps < 55) return 2;
  if (ps < 360) return 3;
  if (ps < 540) return 0;
  return 1;
};

/** 2026 50:50 Power Unit telemetry model from ICE RPM, ERS boost (0..1), and active aero (0=Z, 1=X) */
export function puTelemetry(rpm, ersBoost = 1, aero = 0) {
  // ICE peaks at 400 kW under 3,000 MJ/h fuel energy flow cap above 10,500 rpm
  const r = Math.max(3000, Math.min(15000, rpm));
  const iceKw = r <= 10500 ? 400 * (r / 10500) * 0.96 : 400 * (0.96 + 0.04 * Math.sin(((r - 10500) / 4500) * (Math.PI / 2)));
  // MGU-K delivers up to 350 kW (60,000 max RPM at 4:1 ratio)
  const mgukRpm = r * E.mgukRatio;
  const mgukKw = ersBoost > 0.05 ? 350 * ersBoost * Math.min(1, r / 7500) : 0;
  const totalKw = iceKw + mgukKw;
  const totalHp = totalKw * 1.34102;
  // Single-stage turbocharger (no MGU-H in 2026) up to 150,000 RPM
  const turboRpm = 42000 + ((r - 3000) / 12000) * 106000;
  // Active aero: Z-Mode (0) vs X-Mode (1)
  const frontFlapDeg = CAR.aeroAngles.frontZ + (CAR.aeroAngles.frontX - CAR.aeroAngles.frontZ) * aero;
  const rearFlapDeg = CAR.aeroAngles.rearZ + (CAR.aeroAngles.rearX - CAR.aeroAngles.rearZ) * aero;
  const speedKmh = 95 + ((r - 3000) / 12000) * (222 + 34 * aero);
  const v = speedKmh / 3.6;
  const cl = 3.85 - 1.7 * aero;
  const cd = 0.98 - 0.36 * aero;
  const downforceKn = (0.5 * 1.225 * cl * 1.45 * v * v) / 1000;
  const dragReductionPct = Math.round(aero * 36.7);
  return {
    iceKw,
    mgukKw,
    totalKw,
    totalHp,
    mgukRpm,
    turboRpm,
    frontFlapDeg,
    rearFlapDeg,
    speedKmh,
    downforceKn,
    dragReductionPct,
  };
}
