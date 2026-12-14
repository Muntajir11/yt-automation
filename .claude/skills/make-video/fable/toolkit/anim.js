// Animation toolkit for the fable pilots: pure functions of time, no DOM, no renderer (it also runs in Node for the checker).
import * as THREE from "three";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (k) => k * k * (3 - 2 * k);
export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const out3 = (k) => 1 - Math.pow(1 - k, 3);
export const in3 = (k) => k * k * k;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

/** A table of f sampled every dt over [0, T], read back with linear interpolation. */
export function table(fn, T, dt = 1 / 240) {
  const n = Math.ceil(T / dt) + 2, a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = fn(i * dt, i);
  return (t) => { const x = clamp(t / dt, 0, n - 1.001), i = Math.floor(x); return lerp(a[i], a[i + 1], x - i); };
}
/** The running integral of fn, as a function of t. */
export function integral(fn, T, dt = 1 / 240) {
  let s = 0; const a = [0];
  for (let i = 1; i * dt <= T + dt; i++) { s += 0.5 * (fn((i - 1) * dt) + fn(i * dt)) * dt; a.push(s); }
  return (t) => { const x = clamp(t / dt, 0, a.length - 1.001), i = Math.floor(x); return lerp(a[i], a[i + 1], x - i); };
}
/** A distance-along-the-path function: speed ramps up, cruises, brakes to a stop at t1; total `dist` is covered exactly. */
export function walkDistance(t0, t1, dist, ramp = 0.3, brake = 0.55) {
  const prof = (t) => smooth(seg(t, t0, t0 + ramp)) * (1 - smooth(seg(t, t1 - brake, t1)));
  const I = integral(prof, t1 + 1), total = I(t1);
  return { d: (t) => (dist * I(Math.min(t, t1))) / total, speed: (t) => (dist * prof(t)) / total };
}
/** A damped spring chasing a drive signal: x'' = -w²x - 2ζw x' + drive(t). Returns a lookup of x. */
export function spring(drive, T, w = 14, zeta = 0.3, x0 = 0, v0 = 0, dt = 1 / 240) {
  let x = x0, v = v0;
  return table((t, i) => { if (i > 0) { const a = -w * w * x - 2 * zeta * w * v + drive(t); v += a * dt; x += v * dt; } return x; }, T, dt);
}

// ---------- rigs ----------
const Y_NEG = V(0, -1, 0);
const _a = V();
export const FOOT = { heel: -0.58, toe: 1.02 };   // the boot's sole extents along the leg's forward axis, in local units

export function makeRig(root, name, scale = 1) {
  const g = (p) => root.getObjectByName(`${name}_${p}`);
  const r = { name, root, scale, torso: g("Torso"), head: g("Head"), armL: g("ArmL"), armR: g("ArmR"), legL: g("LegL"), legR: g("LegR"),
    handL: g("HandL"), handR: g("HandR"), smile: g("Smile"), endL: g("SmileEndL"), endR: g("SmileEndR"), mouthO: g("MouthO"),
    eyes: [g("EyeL"), g("EyeR")].filter(Boolean), brows: [g("BrowL"), g("BrowR")].filter(Boolean), boots: [g("BootL"), g("BootR")].filter(Boolean), rest: {} };
  for (const k of ["torso", "head", "armL", "armR", "legL", "legR"]) r.rest[k] = { p: r[k].position.clone(), q: r[k].quaternion.clone() };
  r.browRest = r.brows.map((b) => b.position.clone()); r.eyeRest = r.eyes.map((e) => e.scale.clone());
  return r;
}
export function resetRig(r) {
  for (const k of ["torso", "head", "armL", "armR", "legL", "legR"]) { r[k].position.copy(r.rest[k].p); r[k].quaternion.copy(r.rest[k].q); r[k].scale.set(1, 1, 1); }
  r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(r.scale);
  r.smile.visible = true; r.endL.visible = r.endR.visible = true; r.mouthO.visible = false;
  r.eyes.forEach((e, i) => e.scale.copy(r.eyeRest[i])); r.brows.forEach((b, i) => b.position.copy(r.browRest[i]));
  r.root.visible = true;
}
/** Face: mood "smile" | "flat" | "o"; blink 0..1 (1 = closed); brow lift in local units (+ up). */
export function face(r, mood = "smile", blink = 0, brow = 0) {
  r.smile.visible = mood !== "o"; r.endL.visible = r.endR.visible = mood === "smile"; r.mouthO.visible = mood === "o";
  r.eyes.forEach((e, i) => e.scale.set(r.eyeRest[i].x, Math.max(0.08, 1 - blink * 0.92), r.eyeRest[i].z));
  r.brows.forEach((b, i) => { b.position.y = r.browRest[i].y + brow * 0.9; b.position.z = r.browRest[i].z; b.rotation.z = (i ? -1 : 1) * brow * -0.5; });
}
/** A deterministic blink schedule: about every 3 s, 0.14 s long, offset per character. */
export function blinkAt(t, seed = 0) { const period = 3.1 + (seed % 5) * 0.37, ph = (t + seed * 0.83) % period, d = 0.14; return ph < d ? Math.sin((ph / d) * Math.PI) : 0; }

/** Point a limb (a pivot at the shoulder that hangs along -y) toward a world point. The limb keeps its length. */
export function aimLimb(limb, worldTarget) {
  limb.parent.updateWorldMatrix(true, false);
  _a.copy(worldTarget); limb.parent.worldToLocal(_a); _a.sub(limb.position);
  if (_a.lengthSq() < 1e-8) return;
  limb.quaternion.setFromUnitVectors(Y_NEG, _a.normalize());
}

/**
 * Walk cycle locked to distance walked: no foot slide. dist = world distance covered; amp 0..1 fades the cycle out at a stop.
 * Legs swing about the hip; the swing foot lifts; arms counter-swing. Returns the phase (for contact events).
 */
export function gait(r, dist, { stride = 1.35, swing = 0.5, lift = 0.3, amp = 1, lean = 0 } = {}) {
  const A = Math.asin(Math.min(0.9, stride / 4)) * amp;
  const phi = Math.PI * (dist / r.scale) / stride, sn = Math.sin(phi), cs = Math.cos(phi);
  r.legL.rotation.x = -A * sn; r.legR.rotation.x = A * sn;
  r.legL.position.y = r.rest.legL.p.y + lift * amp * Math.pow(Math.max(0, cs), 1.5);
  r.legR.position.y = r.rest.legR.p.y + lift * amp * Math.pow(Math.max(0, -cs), 1.5);
  r.armL.rotation.x = swing * amp * sn; r.armR.rotation.x = -swing * amp * sn;
  r.torso.rotation.y = 0.08 * amp * sn; r.head.rotation.y = -0.05 * amp * sn; r.torso.rotation.x = lean * amp;
  return phi;
}
/** The root height that puts the lowest sole point exactly on the surface at y = floor, given the legs' current rotation and lift. */
export function groundOffset(r, floor = 0) {
  const L = 2; let low = Infinity;
  for (const leg of [r.legL, r.legR]) {
    const a = leg.rotation.x, lift = leg.position.y - r.rest.legL.p.y;
    const bottom = 2 + lift - L * Math.cos(a) - Math.max(FOOT.heel * Math.sin(a), FOOT.toe * Math.sin(a));
    low = Math.min(low, bottom);
  }
  return floor - low * r.scale;
}
/** A resting standing pose with a little breath and weight shift. */
export function idle(r, t, seed = 0, amt = 1) {
  const b = Math.sin(t * 2.3 + seed) * 0.5 + 0.5;
  r.torso.scale.y = 1 + 0.012 * b * amt; r.torso.rotation.z = 0.012 * Math.sin(t * 0.9 + seed) * amt;
  r.armL.rotation.z = -0.04 * amt - 0.015 * b; r.armR.rotation.z = 0.04 * amt + 0.015 * b;
  r.armL.rotation.x = 0.03 * Math.sin(t * 0.8 + seed); r.armR.rotation.x = -0.03 * Math.sin(t * 0.8 + seed);
  r.head.rotation.y = 0.05 * Math.sin(t * 0.7 + seed * 2) * amt;
}
export function sitLegs(r) { r.legL.rotation.x = r.legR.rotation.x = -Math.PI / 2; }
/** Heading so that the character's front (+z at heading 0) points along (dx, dz). */
export const headingOf = (dx, dz) => Math.atan2(dx, dz);
