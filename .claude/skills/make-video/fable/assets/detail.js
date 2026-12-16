// World detail for the fable town: clouds, mountains, grass, flowers, bunting, street props, birds, the Milky Way.
// All seeded and drawn from t, so every frame renders the same.
import * as THREE from "three";

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

// Where houses, the plaza and the street are (three coords: street along z, houses at |x| 6.5-18).
const HOUSE_Z = [30, 14, -2, -18];
function blocked(x, z) {
  if (Math.abs(x) < 6.2) return true;                                       // street and curbs
  if (Math.abs(x) < 18.5 && HOUSE_Z.some((hz) => Math.abs(z - hz) < 6.2)) return true;
  if (Math.abs(x) < 11 && z < -33 && z > -55) return true;                  // plaza
  return false;
}

export function buildDetail(scene) {
  const r = rng(99);
  const group = new THREE.Group(); scene.add(group);

  // ---- clouds: soft billboard puffs drifting slowly ----
  const cloudCanvas = document.createElement("canvas"); cloudCanvas.width = cloudCanvas.height = 256;
  {
    const g = cloudCanvas.getContext("2d"), cr = rng(5);
    for (let i = 0; i < 16; i++) {
      const x = 50 + cr() * 156, y = 110 + cr() * 50 - Math.abs(x - 128) * 0.25, rad = 34 + cr() * 38;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.6, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    // a soft grey underside
    const sh = g.createLinearGradient(0, 120, 0, 200); sh.addColorStop(0, "rgba(160,175,200,0)"); sh.addColorStop(1, "rgba(150,165,190,0.35)");
    g.globalCompositeOperation = "source-atop"; g.fillStyle = sh; g.fillRect(0, 0, 256, 256);
  }
  const cloudTex = new THREE.CanvasTexture(cloudCanvas); cloudTex.colorSpace = THREE.SRGBColorSpace;
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.95 });
    const s = new THREE.Sprite(m);
    const ang = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.6, dist = 220 + r() * 260;
    const base = new THREE.Vector3(Math.cos(ang) * dist, 70 + r() * 90, Math.sin(ang) * dist - 40);
    const sc = 70 + r() * 90;
    s.scale.set(sc * (1.6 + r() * 0.8), sc, 1);
    s.renderOrder = -1;
    group.add(s); clouds.push({ s, base, speed: 1.5 + r() * 2 });
  }

  // ---- mountains: a low-poly ring far behind the town, hazy blue ----
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x6f8fa6, roughness: 1, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.8, flatShading: true });
  for (let i = 0; i < 22; i++) {
    const ang = -Math.PI / 2 + (i / 21 - 0.5) * Math.PI * 1.5, dist = 330 + r() * 120;
    const h = 60 + r() * 90, rad = 50 + r() * 50;
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 5 + (i % 3), 1), mtnMat);
    m.position.set(Math.cos(ang) * dist, h / 2 - 6, Math.sin(ang) * dist - 30); m.rotation.y = r() * 3;
    group.add(m);
    if (h > 100) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.3, h * 0.3, 5 + (i % 3), 1), snowMat);
      cap.position.set(m.position.x, h - 6 - h * 0.15 + 0.5, m.position.z); cap.rotation.y = m.rotation.y; group.add(cap);
    }
  }

  // ---- grass tufts and flowers (instanced) ----
  const blade = new THREE.ConeGeometry(0.09, 0.7, 3, 1); blade.translate(0, 0.35, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const N = 9000, grass = new THREE.InstancedMesh(blade, grassMat, N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  let n = 0;
  while (n < N) {
    const x = (r() - 0.5) * 120, z = -70 + r() * 120;
    if (blocked(x, z)) continue;
    const near = Math.abs(x) < 30;                       // denser near the street, where the camera is
    if (!near && r() < 0.6) continue;
    for (let k = 0; k < 5 && n < N; k++, n++) {        // a tuft: five blades leaning out
      p.set(x + (r() - 0.5) * 0.5, 0, z + (r() - 0.5) * 0.5);
      e.set((r() - 0.5) * 0.6, r() * 6.28, (r() - 0.5) * 0.6); q.setFromEuler(e);
      const hh = 0.6 + r() * 0.9; sc.set(1, hh, 1);
      grass.setMatrixAt(n, m4.compose(p, q, sc));
      grass.setColorAt(n, col.setHSL(0.27 + r() * 0.06, 0.55, 0.28 + r() * 0.14));
    }
  }
  grass.castShadow = false; grass.receiveShadow = true; group.add(grass);

  const petal = new THREE.IcosahedronGeometry(0.16, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const F = 1400, flowers = new THREE.InstancedMesh(petal, flowerMat, F);
  const palette = [0xff5a7a, 0xffd23f, 0xffffff, 0xb27cff, 0xff8a3d];
  n = 0;
  while (n < F) {
    const x = (r() - 0.5) * 80, z = -60 + r() * 100;
    if (blocked(x, z)) continue;
    p.set(x, 0.45 + r() * 0.3, z); sc.setScalar(0.7 + r() * 0.7); q.identity();
    flowers.setMatrixAt(n, m4.compose(p, q, sc)); flowers.setColorAt(n, col.set(palette[n % palette.length])); n++;
  }
  group.add(flowers);

  // ---- bunting across the street between lamp posts ----
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.32, 0, 0, 0.32, 0, 0, 0, -0.62, 0], 3));
  flagGeo.computeVertexNormals();
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7 });
  const flagColors = [0xe63946, 0xffd166, 0x118ab2, 0x06d6a0, 0xf77f00, 0xff70a6];
  const lines = [24, 12, 0, -12, -24];
  const per = 15, flags = new THREE.InstancedMesh(flagGeo, flagMat, lines.length * per);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 });
  n = 0;
  const flagPose = [];
  for (const z of lines) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20, x = -4.4 + 8.8 * u; pts.push(new THREE.Vector3(x, 6.6 - 0.9 * Math.sin(Math.PI * u), z)); }
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 4), ropeMat));
    for (let i = 0; i < per; i++, n++) {
      const u = (i + 0.5) / per, x = -4.4 + 8.8 * u;
      flagPose.push({ x, y: 6.6 - 0.9 * Math.sin(Math.PI * u) - 0.02, z, ph: r() * 6.28 });
      flags.setColorAt(n, col.set(flagColors[n % flagColors.length]));
    }
  }
  flags.castShadow = true; group.add(flags);

  // ---- street props: mailboxes, bins, a hydrant, flower pots, a sign ----
  const mk = (geo, color, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  for (const [x, z, c] of [[-5.6, 20, 0x2b59c3], [5.6, 4, 0xd62828], [-5.6, -10, 0x2a9d8f], [5.6, -24, 0x2b59c3]]) {
    mk(new THREE.BoxGeometry(0.15, 1.3, 0.15), 0x5a4632, x, 0.65, z);
    mk(new THREE.BoxGeometry(0.55, 0.5, 0.8), c, x, 1.45, z);
  }
  for (const [x, z] of [[5.7, 16.5], [-5.7, 8], [5.7, -6.5]]) {
    mk(new THREE.CylinderGeometry(0.45, 0.4, 1.1, 12), 0x4b6b4b, x, 0.55, z);
    mk(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12), 0x3b553b, x, 1.15, z);
  }
  mk(new THREE.CylinderGeometry(0.25, 0.3, 0.9, 10), 0xd62828, -5.5, 0.45, 3);
  mk(new THREE.SphereGeometry(0.26, 10, 8), 0xd62828, -5.5, 0.95, 3);
  for (const [x, z] of [[-6.0, 25.5], [6.0, 9.5], [-6.0, -4.5], [6.0, -14.5], [-6.0, -21]]) {
    mk(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 10), 0xb5651d, x, 0.35, z);
    mk(new THREE.SphereGeometry(0.55, 10, 8), 0x3f8f3a, x, 0.95, z);
    for (let k = 0; k < 4; k++) mk(new THREE.IcosahedronGeometry(0.13, 0), palette[k], x + Math.cos(k * 1.6) * 0.35, 1.25, z + Math.sin(k * 1.6) * 0.35);
  }
  mk(new THREE.BoxGeometry(0.15, 3.2, 0.15), 0x777777, 5.5, 1.6, 28);
  mk(new THREE.BoxGeometry(1.6, 0.5, 0.08), 0x2e7d32, 5.5, 3.1, 28, 0.2);

  // ---- birds: a small flock crossing near the tower ----
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8 });
  const wingGeo = new THREE.BoxGeometry(1.2, 0.06, 0.4); wingGeo.translate(0.55, 0, 0);
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const L = new THREE.Mesh(wingGeo, birdMat), R = new THREE.Mesh(wingGeo, birdMat); L.scale.x = -1;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.8), birdMat);
    b.add(L, R, body); group.add(b);
    birds.push({ b, L, R, x0: -40 + i * 2.2 + r() * 2, y: 30 + r() * 8 + (i % 3) * 1.5, z: -30 - r() * 12, ph: r() * 6.28 });
  }

  // ---- the Milky Way: a band of dense faint stars and a soft glow (night only) ----
  const MW = 4500, mwPos = new Float32Array(MW * 3);
  const axis = new THREE.Vector3(0.3, 0.2, 1).normalize(), u = new THREE.Vector3(1, 0.35, -0.2).normalize().cross(axis).normalize(), w = axis.clone().cross(u);
  for (let i = 0; i < MW; i++) {
    const a = r() * Math.PI * 2, spread = (r() + r() + r() - 1.5) * 0.16;
    const v = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)).addScaledVector(axis, spread).normalize();
    if (v.y < 0.02) v.y = Math.abs(v.y) + 0.02;
    mwPos.set([v.x * 690, v.y * 690, v.z * 690], i * 3);
  }
  const mwGeo = new THREE.BufferGeometry(); mwGeo.setAttribute("position", new THREE.BufferAttribute(mwPos, 3));
  const mwMat = new THREE.PointsMaterial({ color: 0xcfd8ff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const milky = new THREE.Points(mwGeo, mwMat); milky.frustumCulled = false; milky.renderOrder = -1; scene.add(milky);

  // ---- per-frame ----
  return function update(t, dark, nightAmount, flicker) {
    for (const c of clouds) {
      c.s.position.set(c.base.x + t * c.speed, c.base.y, c.base.z);
      c.s.material.color.set(dark ? 0x1d2240 : 0xffffff).multiplyScalar(dark ? 1 : 0.6 + 0.4 * flicker);
      c.s.material.opacity = dark ? 0.35 : 0.95;
    }
    for (let i = 0; i < flagPose.length; i++) {
      const f = flagPose[i];
      p.set(f.x, f.y, f.z); e.set(0.25 * Math.sin(t * 3.2 + f.ph), 0, 0.06 * Math.sin(t * 2.1 + f.ph)); q.setFromEuler(e); sc.set(1, 1, 1);
      flags.setMatrixAt(i, m4.compose(p, q, sc));
    }
    flags.instanceMatrix.needsUpdate = true;
    for (const b of birds) {
      b.b.visible = !dark;
      b.b.position.set(b.x0 + t * 6.5, b.y + Math.sin(t * 1.3 + b.ph) * 0.6, b.z);
      b.b.rotation.set(0.25, 0, 0);  // wings span left-right on screen, tilted toward the camera
      const flap = Math.sin(t * 11 + b.ph) * 0.7;
      b.L.rotation.z = -flap; b.R.rotation.z = flap;
    }
    mwMat.opacity = dark ? 0.9 * nightAmount : 0;
  };
}
