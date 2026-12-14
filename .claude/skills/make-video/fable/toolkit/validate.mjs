// Physics and framing checker: steps the real stage through every frame and reports clipping, floating feet, camera in walls, pops.
// Run: node validate.mjs   (exit code 1 if anything is flagged)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createStage, DURATION, groundY, terrainY } from "./assets/stage.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const load = (f) => { const b = fs.readFileSync(path.join(here, "assets/models", f)); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), "", res, rej)); };
const words = JSON.parse(fs.readFileSync(path.join(here, "assets/words-stage.json"), "utf8"));
const real = JSON.parse(fs.readFileSync(path.join(here, "assets/words.json"), "utf8"));
const stage = createStage({ cast: await load("cast.glb"), lane: await load("lane.glb") }, words, real); const REAL_DURATION = stage.END + 0.1;
const { world, R } = stage;
world.updateMatrixWorld(true);
const FPS = 30, N = Math.round(REAL_DURATION * FPS);
const issues = {};
const flag = (kind, t, msg) => { (issues[kind] ||= []).push({ t, msg }); };

// ---- static solids from the lane ----
world.updateMatrixWorld(true);
const GRID = [0, 0.5, 1];
function proxy(mesh) {            // an oriented box (the mesh's own geometry box under its world matrix) with 27 sample points
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox, m = mesh.matrixWorld, inv = m.clone().invert(), pts = [];
  for (const gx of GRID) for (const gy of GRID) for (const gz of GRID) pts.push(new THREE.Vector3(lerp(bb.min.x, bb.max.x, gx), lerp(bb.min.y, bb.max.y, gy), lerp(bb.min.z, bb.max.z, gz)).applyMatrix4(m));
  const c = bb.getCenter(new THREE.Vector3()).applyMatrix4(m), s = m.getMaxScaleOnAxis();
  return { bb, inv, s, pts, c, r: bb.getSize(new THREE.Vector3()).length() * 0.5 * s, name: mesh.name };
}
const lerp = (a, b, k) => a + (b - a) * k, _l = new THREE.Vector3();
function depthInto(pts, B) { let d = 0; for (const p of pts) { _l.copy(p).applyMatrix4(B.inv); const inner = Math.min(_l.x - B.bb.min.x, B.bb.max.x - _l.x, _l.y - B.bb.min.y, B.bb.max.y - _l.y, _l.z - B.bb.min.z, B.bb.max.z - _l.z); if (inner > 0) d = Math.max(d, inner * B.s); } return d; }
const pen = (A, B) => (A.c.distanceTo(B.c) > A.r + B.r ? 0 : Math.max(depthInto(A.pts, B), depthInto(B.pts, A)));
const solidsDefs = [];
stage.lane.scene.traverse((o) => { if (o.isMesh && /^(H\d_(Walls|Plinth|Post|Chimney)|School_(Walls|Plinth|Post|Tower)|Fence_Rail|Picket\d|LampPole|Sign_Post|Sign_Board|Snowman_(Base|Mid)|Woodpile)/.test(o.name)) solidsDefs.push(o); });
const solids = solidsDefs.map((o) => ({ name: o.name, box: new THREE.Box3().setFromObject(o), p: proxy(o) }));
const partKeys = ["torso", "head", "armL", "armR", "legL", "legR"];
const partMeshes = (r) => [...partKeys.map((k) => r[k]), ...r.boots];
const names = { niko: "Niko", pip: "Pip", rae: "Rae", brock: "Brock", grandpa: "Grandpa" };
const ray = new THREE.Raycaster(), meshes = []; world.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible) meshes.push(o); });
const laneMeshes = []; stage.lane.scene.traverse((o) => { if (o.isMesh && !/^(Ground|Road|Bank|Drift|.*Snow|.*Sill)/.test(o.name)) laneMeshes.push(o); });
const castMeshes = []; stage.cast.scene.traverse((o) => { if (o.isMesh && !o.userData.ghost) castMeshes.push(o); });
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const staticMeshes = meshes.filter((o) => !/^(Ground|Road|Bank|Drift|Mountain|Crack|SignFace)/.test(o.name) && !o.userData.ghost);
let prevCam = null, prevPos = {};

for (let f = 0; f <= N; f++) {
  const t = Math.min(f / FPS, REAL_DURATION), cam = stage.update(t);
  world.updateMatrixWorld(true);
  // A. camera
  for (const s of solids) { if (s.roof) continue; if (s.box.containsPoint(cam.pos)) flag("camera inside a solid", t, s.name); }
  if (cam.pos.y < 0.15) flag("camera too close to the ground", t, `y=${cam.pos.y.toFixed(2)}`);
  const ty = terrainY(cam.pos.x, cam.pos.z); if (ty > 0.5 && cam.pos.y < ty + 3) flag("camera inside the mountain", t, `y=${cam.pos.y.toFixed(1)}`);
  const dir = cam.target.clone().sub(cam.pos).normalize(); ray.set(cam.pos, dir); ray.near = 0; ray.far = 0.9;
  const hit = ray.intersectObjects([...staticMeshes.filter(shown), ...castMeshes.filter(shown)], false)[0]; if (hit) flag("view blocked within 0.9 of the lens", t, `${hit.object.name} at ${hit.distance.toFixed(2)}`);
  const toT = cam.target.clone().sub(cam.pos), dT = toT.length(); ray.set(cam.pos, toT.normalize()); ray.far = dT;
  const occ = ray.intersectObjects(cam.shot >= 2 ? [...laneMeshes, ...castMeshes.filter(shown)] : laneMeshes, false).find((h) => h.distance < dT - 0.5 && h.point.distanceTo(cam.target) > 3.2); if (occ && cam.target.y < 7.5 && cam.shot < 5) flag("subject hidden behind scenery", t, `${occ.object.name} at ${occ.distance.toFixed(1)} of ${dT.toFixed(1)}`);
  ray.far = 0.9;
  if (prevCam && prevCam.shot === cam.shot) {            // a pop is a sudden change of velocity (the fast fly-in is intended; a jump is not)
    const d = cam.pos.clone().sub(prevCam.pos); if (!cam.shake && prevCam.d && d.distanceTo(prevCam.d) > 0.45) flag("camera pop", t, `velocity jumps ${d.distanceTo(prevCam.d).toFixed(2)} in one frame`); cam.d = d;
  }
  const cut = !!(prevCam && prevCam.shot !== cam.shot);
  prevCam = cam;
  // B/C/D. actors
  const prox = {}; for (const [k, r] of Object.entries(R)) { if (!r.root.visible) continue; r.root.updateMatrixWorld(true); prox[k] = partMeshes(r).map((m, i) => ({ part: i < 6 ? partKeys[i] : `boot${i - 6}`, p: proxy(m) })); }
  for (const [k, r] of Object.entries(R)) {
    if (!r.root.visible) { delete prevPos[k]; continue; }
    const pos = r.root.position.clone(); if (prevPos[k] && !cut && prevPos[k].distanceTo(pos) > 0.45) flag("actor pop", t, `${names[k]} moved ${prevPos[k].distanceTo(pos).toFixed(2)} in one frame`); prevPos[k] = pos;
    for (const { part, p } of prox[k]) {
      for (const s of solids) { const d = pen(p, s.p); if (d > 0.1) flag("character clips scenery", t, `${names[k]}.${part} into ${s.name} by ${d.toFixed(2)}`); }
    }
    for (const k2 of Object.keys(R)) if (k2 > k && prox[k2]) for (const A of prox[k]) for (const B of prox[k2]) { const d = pen(A.p, B.p); if (d > 0.12) flag("characters overlap", t, `${names[k]}.${A.part} / ${names[k2]}.${B.part} by ${d.toFixed(2)}`); }
    for (const a of ["armL", "armR"]) { const d = pen(prox[k].find((x) => x.part === a).p, prox[k].find((x) => x.part === "torso").p); if (d > 0.45) flag("arm inside its own body", t, `${names[k]}.${a} by ${d.toFixed(2)}`); }
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(r.root.getWorldQuaternion(new THREE.Quaternion())), seated = k === "grandpa" && r.root.position.y < 1;
    if (up.y > 0.9 && !seated && !(r.name === "Grandpa")) {         // standing or walking: every sole stays on the surface under it
      const gaps = [0, 1].map((i) => { const b = new THREE.Box3().setFromObject(r.root.getObjectByName(`${r.name}_Sole${i ? "R" : "L"}`)), c = b.getCenter(new THREE.Vector3()); return b.min.y - groundY(c.x, c.z); });
      if (Math.min(...gaps) < -0.16) flag("feet below the ground", t, `${names[k]} ${Math.min(...gaps).toFixed(2)}`);
      if (Math.min(...gaps) > 0.12) flag("feet floating", t, `${names[k]} ${Math.min(...gaps).toFixed(2)}`);
    }
  }
}

// ---- report ----
let total = 0;
console.log(`Checked ${N + 1} frames at ${FPS} fps (${REAL_DURATION.toFixed(1)}s).`);
for (const [kind, list] of Object.entries(issues)) {
  total += list.length;
  const frames = [...new Set(list.map((x) => x.t.toFixed(2)))];
  console.log(`\n${kind}: ${list.length} hits on ${frames.length} frames`);
  if (kind === 'actor pop' || kind === 'feet below the ground') console.log('  at', [...new Set(list.map((x) => x.t.toFixed(2) + ':' + x.msg.split(' ')[0]))].join(' '));
  const byMsg = {}; for (const x of list) (byMsg[x.msg.replace(/[\d.]+/g, "#")] ||= []).push(x);
  for (const [m, xs] of Object.entries(byMsg).slice(0, 6)) console.log(`  ${xs[0].msg}  [${xs.length}x, t=${xs[0].t.toFixed(2)}..${xs[xs.length - 1].t.toFixed(2)}]`);
}
if (!total) console.log("\nAll clear: no clipping, floating feet, camera-in-wall or pops found.");
process.exit(total ? 1 : 0);
