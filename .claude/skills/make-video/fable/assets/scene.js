// Fable-format pilot, 10 s: "In this town, the sun never sets..." Blender models, animated here.
// Every frame is a pure function of t (HyperFrames seeks frames out of order).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildDetail } from "./detail.js";

const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out3 = (k) => 1 - Math.pow(1 - k, 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

const BLACKOUT = 6.99;           // the word "out."

// ---------- renderer and post ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 900);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.2, 0.55, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- sky: day (physical sky) and night (gradient dome + stars) ----------
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(38), THREE.MathUtils.degToRad(-35));
const sky = new THREE.Mesh(new THREE.SphereGeometry(790, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sunDir: { value: sunDir }, dim: { value: 1 } },
  vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "varying vec3 p; uniform vec3 sunDir; uniform float dim; void main(){ float h = clamp(p.y, 0., 1.); vec3 c = mix(vec3(0.80,0.90,0.98), vec3(0.28,0.56,0.93), pow(h, 0.55)); float d = max(dot(p, normalize(sunDir)), 0.); c += vec3(1.0,0.93,0.75)*(pow(d, 900.)*3.0 + pow(d, 12.)*0.25); gl_FragColor = vec4(c*dim, 1.); }",
}));
sky.renderOrder = -3;
scene.add(sky);

const nightDome = new THREE.Mesh(new THREE.SphereGeometry(780, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, transparent: true,
  uniforms: { k: { value: 0 } },
  vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "varying vec3 p; uniform float k; void main(){ float h = clamp(p.y*1.6, 0., 1.); vec3 c = mix(vec3(0.10,0.09,0.24), vec3(0.015,0.025,0.08), h); gl_FragColor = vec4(c, k); }",
}));
scene.add(nightDome);
nightDome.renderOrder = -2;

const STAR_N = 2600;
const starGeo = new THREE.BufferGeometry();
{
  const r = rng(7), pos = new Float32Array(STAR_N * 3), size = new Float32Array(STAR_N), seed = new Float32Array(STAR_N);
  for (let i = 0; i < STAR_N; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(r() * 0.95 + 0.05); // upper hemisphere
    pos.set([700 * Math.sin(ph) * Math.cos(th), 700 * Math.cos(ph), 700 * Math.sin(ph) * Math.sin(th)], i * 3);
    size[i] = r() < 0.04 ? 9 + r() * 5 : 2.5 + r() * 3.5; seed[i] = r();
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute("size", new THREE.BufferAttribute(size, 1));
  starGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
}
const starMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, appear: { value: 0 } },
  vertexShader: "attribute float size; attribute float seed; uniform float t; uniform float appear; varying float a; void main(){ float on = smoothstep(seed*0.8, seed*0.8+0.2, appear); a = on*(0.65+0.35*sin(t*6.0+seed*40.0)); vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = size; gl_Position = projectionMatrix*mv; }",
  fragmentShader: "varying float a; void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d); float core = smoothstep(0.5,0.0,r); float cr = max(0., 1.-abs(d.x)*14.)*max(0.,1.-abs(d.y)*2.2) + max(0., 1.-abs(d.y)*14.)*max(0.,1.-abs(d.x)*2.2); gl_FragColor = vec4(vec3(1.0,0.97,0.9)*(core*core+cr*0.35)*a*2.2, 1.); }",
});
const stars = new THREE.Points(starGeo, starMat);
stars.frustumCulled = false;
stars.renderOrder = -1;
scene.add(stars);

// ---------- light ----------
const hemi = new THREE.HemisphereLight(0xd8ecff, 0x6a8a4c, 1.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 260 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const moon = new THREE.DirectionalLight(0x8fa8ff, 0.0);
const lampFill = new THREE.PointLight(0xffc27a, 0, 18, 1.6); // the street lamps' warm light on the faces at night
scene.add(lampFill);
moon.position.set(-20, 50, 60);
scene.add(moon);
const dayFog = new THREE.Color(0xbcd9ef), nightFog = new THREE.Color(0x0b1030);
scene.fog = new THREE.Fog(dayFog.clone(), 90, 330);

// ---------- procedural textures (seeded, drawn once) ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h, rng(w * 31 + h));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(...repeat); tx.anisotropy = 8; return tx;
}
const grassTex = canvasTex(256, 256, (g, w, h, r) => {
  g.fillStyle = "#5c9e3e"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,95,30,${0.25 + r() * 0.3})` : `rgba(150,200,90,${0.15 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 5); }
}, [70, 70]);
const pathTex = canvasTex(256, 256, (g, w, h, r) => {
  g.fillStyle = "#8f8578"; g.fillRect(0, 0, w, h);
  const n = 8, cw = w / n;
  for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) {
    const off = (y % 2) * cw / 2, l = 168 + r() * 40 | 0;
    g.fillStyle = `rgb(${l},${l - 8},${l - 22})`;
    g.beginPath(); g.roundRect(x * cw + off + 2, y * cw + 2, cw - 4, cw - 4, 8); g.fill();
    g.fillStyle = `rgb(${l + 14},${l + 6},${l - 10})`; g.fillRect(x * cw + off + 5, y * cw + 4, cw - 12, 3);
  }
}, [2, 40]);
const wallTex = canvasTex(128, 128, (g, w, h, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
}, [2, 2]);
const stoneTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = "#e4ddd0"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.strokeStyle = "rgba(90,80,70,.5)"; g.lineWidth = 2; g.strokeRect(x * 32 + (y % 2) * 16, y * 16, 32, 16); }
}, [3, 3]);

// ---------- models ----------
const loader = new GLTFLoader();
const [setG, castG] = await Promise.all([loader.loadAsync("assets/models/set.glb"), loader.loadAsync("assets/models/cast.glb")]);
const windowMats = new Set(), lampMats = new Set();
let clockFaceMat = null;
for (const g of [setG, castG]) g.scene.traverse((o) => {
  if (!o.isMesh) return;
  o.castShadow = !/^(Hill|FarTree|Ground|Path|PlazaDisc)/.test(o.name); o.receiveShadow = true;
  const m = o.material, n = m.name;
  if (n === "grass") m.map = grassTex;
  else if (n === "path") m.map = pathTex;
  else if (n.startsWith("wall")) m.map = wallTex;
  else if (n === "stone" || n === "curb") m.map = stoneTex;
  else if (n === "window") { windowMats.add(m); m.metalness = 0.3; m.roughness = 0.06; }
  else if (n === "lampglow") lampMats.add(m);
  else if (n === "clockface") clockFaceMat = m;
  else if (n.startsWith("hair") || n === "shades") m.roughness = Math.min(m.roughness, 0.3);
  m.needsUpdate = true;
});
scene.add(setG.scene, castG.scene);
const updateDetail = buildDetail(scene);
let lightF = 1, lightN = 0;
const hand = { h: setG.scene.getObjectByName("ClockHour"), m: setG.scene.getObjectByName("ClockMinute") };

function rig(name) {
  const g = (p) => castG.scene.getObjectByName(`${name}_${p}`);
  return { root: castG.scene.getObjectByName(name), torso: g("Torso"), head: g("Head"), armL: g("ArmL"), armR: g("ArmR"),
    legL: g("LegL"), legR: g("LegR"), smile: g("Smile"), mouthO: g("MouthO") };
}
const R = { hero: rig("Hero"), kid1: rig("Kid1"), kid2: rig("Kid2"), mom: rig("Mom"), gramps: rig("Gramps") };
R.mom.root.scale.setScalar(1.12); R.gramps.root.scale.setScalar(1.08);

// A crowd: clones of the side cast walking the sidewalks both ways (seeded), freezing and looking up in the dark.
const WALKERS = [];
{
  const wr = rng(42), names = ["Kid1", "Kid2", "Mom", "Gramps"];
  for (let i = 0; i < 10; i++) {
    const name = names[i % 4], root = castG.scene.getObjectByName(name).clone(true);
    castG.scene.add(root);
    const g = (p) => root.getObjectByName(`${name}_${p}`);
    const dir = i % 2 ? 1 : -1;
    WALKERS.push({ r: { root, torso: g("Torso"), head: g("Head"), armL: g("ArmL"), armR: g("ArmR"), legL: g("LegL"), legR: g("LegR"), smile: g("Smile"), mouthO: g("MouthO") },
      x: (dir > 0 ? -1 : 1) * (4.7 + wr() * 0.9), z0: -30 + wr() * 55, dir, speed: 2.6 + wr() * 1.4, scale: name === "Mom" || name === "Gramps" ? 1.1 : 1 });
  }
}
function face(r, shocked) { r.smile.visible = !shocked; r.mouthO.visible = shocked; }
function walkPose(r, phase, amp) {
  const s = Math.sin(phase);
  r.legL.rotation.x = 0.6 * s * amp; r.legR.rotation.x = -0.6 * s * amp;
  r.armL.rotation.x = -0.5 * s * amp; r.armR.rotation.x = 0.5 * s * amp;
  r.torso.rotation.y = 0.05 * s * amp;
  return Math.abs(Math.cos(phase)) * 0.14 * amp;
}
function rest(r) { for (const k of ["legL", "legR", "armL", "armR", "torso", "head"]) r[k].rotation.set(0, 0, 0); r.root.rotation.set(0, 0, 0); }

// ---------- staging ----------
const HERO_Z0 = 6.0, HERO_WALK = [3.74, 4.85];
const heroZ = (t) => HERO_Z0 + 3.6 * clamp(t - HERO_WALK[0], 0, HERO_WALK[1] - HERO_WALK[0]);

function pose(t) {
  const dark = t >= BLACKOUT;
  const look = out3(seg(t, BLACKOUT + 0.03, BLACKOUT + 0.28)); // everyone looks up after the blackout
  for (const r of Object.values(R)) { rest(r); face(r, dark); }

  // Hero: walks during shot 3, stops, looks up at the sun, then at the dark sky.
  const h = R.hero, hz = heroZ(t);
  const walking = t > HERO_WALK[0] && t < HERO_WALK[1] + 0.2;
  const amp = walking ? 1 - seg(t, HERO_WALK[1] - 0.15, HERO_WALK[1] + 0.2) : 0;
  const bob = walkPose(h, (hz - HERO_Z0) * 1.3, amp);
  h.root.position.set(0.3, bob, hz);
  h.torso.scale.y = 1 + Math.sin(t * 2.4) * 0.012;
  h.head.rotation.x = -0.32 * out3(seg(t, 4.7, 4.95)) - 0.18 * look;
  h.head.rotation.y = 0.12 * Math.sin(t * 1.3) * (1 - look);
  if (dark) { h.armL.rotation.z = -0.3 * look; h.armR.rotation.z = 0.3 * look; }

  // Kid1 and Kid2 hop and play in the street, facing each other; they freeze and look up in the dark.
  for (const [r, x, z, ph, ry] of [[R.kid1, -3.0, 1.2, 0, 0.9], [R.kid2, 2.0, -1.0, 1.7, -2.2]]) {
    const s = Math.sin(t * 9.5 + ph);
    r.root.position.set(x, dark ? 0 : Math.max(0, s) * 0.9, z);
    r.root.rotation.y = lerp(ry, 0, look);
    if (!dark) { r.armL.rotation.z = -0.9 - 0.4 * s; r.armR.rotation.z = 0.9 + 0.4 * s; r.legL.rotation.x = 0.35 * s; r.legR.rotation.x = -0.35 * s; }
    r.head.rotation.x = -0.55 * look;
  }
  // Mom walks along the sidewalk toward the camera, then stops in the dark.
  {
    const r = R.mom, z = -8 + 2.6 * Math.min(t, BLACKOUT);
    r.root.position.set(-4.6, walkPose(r, z * 1.25, dark ? 0 : 1), z);
    r.head.rotation.x = -0.5 * look;
  }
  // Gramps sits on the bench (Blender (6.2,-6) -> three (6.2, 0, 6)), facing the street.
  {
    const r = R.gramps;
    r.root.position.set(5.95, -0.62, 6); r.root.rotation.y = -Math.PI / 2;
    r.legL.rotation.x = r.legR.rotation.x = -Math.PI / 2;
    r.armL.rotation.x = r.armR.rotation.x = -0.6;
    r.head.rotation.x = -0.05 + 0.04 * Math.sin(t * 1.7) - 0.6 * look;
    r.head.rotation.y = 0.5 * (1 - look);
  }
  for (const w of WALKERS) {
    rest(w.r); face(w.r, dark);
    const tt = Math.min(t, BLACKOUT), z = w.z0 + w.dir * w.speed * tt;
    w.r.root.scale.setScalar(w.scale);
    w.r.root.position.set(w.x, walkPose(w.r, z * 1.3 * w.dir, dark ? 0 : 1), z);
    w.r.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
    w.r.head.rotation.x = -0.55 * look;
  }
  // The clock: 11:59; the minute hand ticks to 12:00 at 3.0 s, with a little wobble.
  const tick = out3(seg(t, 2.45, 2.57)), wob = seg(t, 2.45, 2.85);
  hand.m.rotation.z = THREE.MathUtils.degToRad(6 - 6 * tick + 2 * Math.sin(wob * Math.PI * 3) * (1 - wob) * (t > 2.45 ? 1 : 0));
  hand.h.rotation.z = THREE.MathUtils.degToRad(0.5 - 0.5 * tick);
  return hz;
}

// ---------- light: day, flicker, night ----------
function lightState(t) {
  const dark = t >= BLACKOUT;
  // The sun flickers on "Then, tonight," : two dips, then a deep one right before it goes out.
  let f = 1;
  for (const [c, w] of [[5.98, 0.1], [6.4, 0.12], [6.78, 0.16]]) f -= 0.6 * Math.max(0, 1 - Math.abs(t - c) / w);
  f = clamp(f, 0.25, 1);
  const n = dark ? out3(seg(t, BLACKOUT, BLACKOUT + 0.35)) : 0;
  lightF = f; lightN = n;
  sun.intensity = dark ? 0 : 3.4 * f;
  hemi.intensity = dark ? lerp(0.3, 0.85, n) : 1.5 * (0.45 + 0.55 * f);
  hemi.color.set(dark ? 0x5c6fb0 : 0xd8ecff); hemi.groundColor.set(dark ? 0x141826 : 0x5f7f45);
  moon.intensity = 1.1 * n;
  lampFill.intensity = dark ? 32 * seg(t, BLACKOUT + 0.3, BLACKOUT + 0.5) : 0;
  sky.visible = !dark; sky.material.uniforms.dim.value = 0.55 + 0.45 * f;
  nightDome.material.uniforms.k.value = dark ? 1 : 0;
  starMat.uniforms.appear.value = dark ? seg(t, BLACKOUT + 0.2, BLACKOUT + 1.1) : 0;
  starMat.uniforms.t.value = t;
  scene.fog.color.copy(dark ? nightFog : dayFog).multiplyScalar(dark ? 1 : 0.55 + 0.45 * f);
  scene.fog.near = dark ? 40 : 90; scene.fog.far = dark ? 230 : 330;
  for (const m of windowMats) { m.emissive.set(0xffb45a); m.emissiveIntensity = dark ? 2.2 * seg(t, BLACKOUT + 0.15, BLACKOUT + 0.6) : 0; }
  for (const m of lampMats) { m.emissive.set(0xffd18a); m.emissiveIntensity = dark ? 1.7 * seg(t, BLACKOUT + 0.3, BLACKOUT + 0.5) : 0.1; }
  if (clockFaceMat) { clockFaceMat.emissive.set(0xfff0c8); clockFaceMat.emissiveIntensity = dark ? 0.6 : 0; }
  bloom.strength = dark ? 0.32 : 0.12; bloom.threshold = dark ? 0.85 : 0.95; bloom.radius = dark ? 0.3 : 0.55;
  renderer.toneMappingExposure = dark ? 1.25 : 1.0;
  return dark ? Math.max(0, 1 - (t - BLACKOUT) / 0.12) : 0; // a short cold flash on the blackout
}

// ---------- cameras: a new shot on every line ----------
const SHOTS = [
  // [start, end, from pos, to pos, from target, to target, fov]  cuts on the voice's phrases; the camera never rests
  [0.0, 1.05, V(14, 40, 52), V(7, 13, 28), V(0, 10, -30), V(0, 4, 0), 44],                     // fast crane drop over the town
  [1.05, 2.04, V(0.6, 3.6, 34), V(0.4, 3.2, 18), V(0, 5, -20), V(0, 6, -30), 48],             // fly-through down the street
  [2.04, 3.74, V(6, 14.5, -20), V(0.8, 18.7, -33), V(0, 18.2, -40.3), V(0, 19, -40.3), 36],   // rush in to the clock at midnight
  [3.74, 4.62, null, null, null, null, 44],                                                    // tracking shot in front of the walking hero
  [4.62, 5.57, null, null, null, null, 36],                                                    // hero close, orbit, looks up
  [5.57, 6.97, V(3.6, 1.2, 30), V(1.2, 3.8, 19), V(0, 7, -8), V(0, 9, -12), 50],               // wide low dolly-in, the sun flickers
  [6.97, 7.9, null, null, null, null, 38],                                                     // hero close, snap push-in, shocked
  [7.9, 9.0, null, null, null, null, 56],                                                      // orbit around everyone under the stars
  [9.0, 10.01, V(1.5, 2.2, 18), V(0.8, 3.4, 15), V(0, 30, -40), V(0, 90, -60), 62],             // tilt up into the stars
];
function placeCamera(t, hz) {
  const s = SHOTS.find((x) => t >= x[0] && t < x[1]) || SHOTS[SHOTS.length - 1];
  const u = seg(t, s[0], s[1]);
  const k = 0.45 * u + 0.55 * out3(u);          // fast start, still moving at the cut
  let p, q;
  if (s[2]) { p = s[2].clone().lerp(s[3], k); q = s[4].clone().lerp(s[5], k); }
  else if (s[0] === 3.74) { p = V(lerp(-2.6, 1.8, k), lerp(3.8, 3.4, k), hz + lerp(12.5, 11.0, k)); q = V(0.3, 3.3, hz - 2); }
  else if (s[0] === 4.62) { const a = lerp(-0.35, 0.3, k); p = V(0.3 + Math.sin(a) * lerp(7.2, 5.6, k), lerp(2.5, 2.8, k), hz + Math.cos(a) * lerp(7.2, 5.6, k)); q = V(0.3, lerp(4.3, 5.0, k), hz); }
  else if (s[0] === 6.97) { p = V(lerp(1.0, 0.6, k), lerp(3.0, 3.3, k), hz + lerp(7.5, 4.6, out3(u))); q = V(0.3, 4.75, hz); }
  else { const a = lerp(0.38, -0.38, k); p = V(0.3 + Math.sin(a) * 9, lerp(1.4, 2.3, k), hz + Math.cos(a) * 9); q = V(0, lerp(9, 13, k), hz - 25); }
  // a light handheld drift so the frame is never still
  p.x += Math.sin(t * 1.9) * 0.09 + Math.sin(t * 4.3) * 0.03; p.y += Math.sin(t * 2.6 + 1) * 0.07;
  const sh = Math.max(0, 1 - Math.abs(t - BLACKOUT - 0.05) / 0.35) * 0.22; // a small shake on the blackout
  p.x += sh * Math.sin(t * 90); p.y += sh * Math.cos(t * 77);
  camera.position.copy(p); camera.fov = s[6]; camera.updateProjectionMatrix(); camera.lookAt(q);
  // Keep the shadow map tight around what the shot looks at.
  const c = q.clone(); c.y = 0;
  if (c.length() > 45) c.setLength(45);
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 140);
}

// ---------- word-by-word captions ----------
const WORDS = await (await fetch("assets/words.json")).json();
const wordEl = document.getElementById("word"), flashEl = document.getElementById("flash");
function caption(t) {
  let i = -1;
  for (let j = 0; j < WORDS.length; j++) if (t >= WORDS[j].s - 0.03) i = j;
  if (i < 0 || t > WORDS[WORDS.length - 1].e + 0.45) { wordEl.textContent = ""; return; }
  const w = WORDS[i];
  wordEl.textContent = w.w.replace(/[.,]/g, "").toLowerCase();
  const pop = out3(seg(t, w.s - 0.03, w.s + 0.09));
  wordEl.style.transform = `scale(${lerp(0.72, 1, pop)}) rotate(${(i % 2 ? 1 : -1) * 1.5 * (1 - pop)}deg)`;
}

function render(t) {
  const hz = pose(t);
  const flash = lightState(t);
  updateDetail(t, t >= BLACKOUT, lightN, lightF);
  placeCamera(t, hz);
  lampFill.position.set(-2.2, 4.2, hz + 3.0);
  caption(t);
  flashEl.style.opacity = flash.toFixed(3);
  composer.render();
}

await renderer.compileAsync(scene, camera);
window.__render = render;
render(window.__seekT || 0);
window.__sceneReady();
