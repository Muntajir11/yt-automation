// The avalanche as a real volume: a ray-marched powder-snow cloud that flows down the actual mountain terrain.
// Noise-driven density (a tileable 3D noise texture), self-shadowing toward the sun, sky ambient, forward scattering, fog, and
// occlusion by the real scene geometry (a depth pass). A post pass over the beauty render: out = scene * transmittance + scattered light.
import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { rng } from "./anim.js";

// ---------- a tileable 3D noise texture: R = billowy low frequency, G = fine detail ----------
function noise3D(n = 64) {
  const r = rng(1234), lattice = (cells) => Float32Array.from({ length: cells * cells * cells }, () => r());
  const sm = (t) => t * t * (3 - 2 * t);
  const sample = (L, cells, x, y, z) => {
    const fx = x * cells, fy = y * cells, fz = z * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), z0 = Math.floor(fz), tx = sm(fx - x0), ty = sm(fy - y0), tz = sm(fz - z0);
    const ix = (i) => ((i % cells) + cells) % cells, at = (i, j, k) => L[(ix(k) * cells + ix(j)) * cells + ix(i)];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(at(x0, y0, z0), at(x0 + 1, y0, z0), tx), l(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), tx), ty), l(l(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), tx), l(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), tx), ty), tz);
  };
  const A = [4, 8, 16].map((c) => [c, lattice(c)]), B = [16, 32, 64].map((c) => [c, lattice(c)]), data = new Uint8Array(n * n * n * 4);
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, z = k / n; let a = 0, b = 0, w = 0.55, wb = 0.55, sa = 0, sb = 0;
    for (const [c, L] of A) { const v = sample(L, c, x, y, z); a += w * Math.abs(v * 2 - 1); sa += w; w *= 0.5; }       // billow: |2v-1| gives rounded lumps
    for (const [c, L] of B) { const v = sample(L, c, x, y, z); b += wb * v; sb += wb; wb *= 0.5; }
    const o = ((k * n + j) * n + i) * 4; data[o] = Math.min(255, (a / sa) * 255 * 1.35); data[o + 1] = (b / sb) * 255; data[o + 2] = 0; data[o + 3] = 255;
  }
  const t = new THREE.Data3DTexture(data, n, n, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
// ---------- terrain height as a half-float texture over the mountain's domain ----------
function heightTexture(terrainY, W = 256, H = 128) {
  const d = new Uint16Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = -450 + (i + 0.5) / W * 900, z = -480 + (j + 0.5) / H * 370, o = (j * W + i) * 4; d[o] = THREE.DataUtils.toHalfFloat(terrainY(x, z)); d[o + 3] = THREE.DataUtils.toHalfFloat(1); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

const FRAG = /* glsl */ `
uniform sampler2D tDiffuse, tDepth, heightTex; uniform sampler3D noiseTex;
uniform mat4 invViewProj; uniform vec3 camPos, sunDir, sunCol, skyCol, fogCol;
uniform float uFront, uGrow, uSettle, uClear, uTime;
varying vec2 vUv; float gLod = 0.0;
const float DEPTH = 120.0, SIG = 0.085;
float terr(vec2 xz){ vec2 uv = (xz - vec2(-450., -480.)) / vec2(900., 370.); if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.18; return texture2D(heightTex, uv).r; }
float lobeAt(float x){ float w = 0.5*sin(x*0.043+1.7) + 0.3*sin(x*0.117+0.3) + 0.2*sin(x*0.29+2.2); return -14.0 * (0.5 + 0.5*w/0.75); }   // the front is uneven, and never past 'front'
float towerH(float x){ return 30.0 + 22.0*(0.5+0.5*sin(x*0.045+0.8)) + 9.0*sin(x*0.13+2.0); }
float dens(vec3 p, float detail){
  float g = terr(p.xz), h = p.y - g; if (h < -0.5) return 0.0;
  float front = uFront + lobeAt(p.x), d = front - p.z; if (d < 0.0 || d > DEPTH) return 0.0;
  float u = d / DEPTH, H = towerH(p.x) * uGrow * (1.0 - 0.55*u) * (1.0 - 0.5*uSettle), hv = h / max(H, 1.0);
  float body = smoothstep(0.0, 0.08, hv) * (1.0 - smoothstep(0.5, 1.0, hv)), fr = smoothstep(0.0, 10.0, d), base = body * fr * pow(1.0 - u, 1.35);
  vec3 q = vec3(p.x*0.017, p.y*0.021, (p.z - front)*0.017) + vec3(0.0, -uTime*0.03, uTime*0.012);
  float n = texture(noiseTex, q).r, det = texture(noiseTex, q*3.4 + 0.37).g, det2 = texture(noiseTex, q*9.5 + 0.11).g, s = n*0.56 + det*0.3*detail + det2*0.2*detail*gLod;
  float dd = clamp((s + base*1.15 - 0.93) * 4.6, 0.0, 1.0);
  float flowD = (1.0 - smoothstep(0.0, 3.0 + 6.0*(1.0-u), h)) * fr * pow(1.0-u, 1.2) * clamp(n*1.7 - 0.2, 0.0, 1.0);        // the dense snow flow along the ground
  return max(dd, flowD) * (1.0 - uClear);
}
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec4 scene = texture2D(tDiffuse, vUv);
  vec4 wf = invViewProj * vec4(vUv*2.0-1.0, 1.0, 1.0); wf /= wf.w; vec3 rd = normalize(wf.xyz - camPos);
  vec4 wd = invViewProj * vec4(vUv*2.0-1.0, texture2D(tDepth, vUv).r*2.0-1.0, 1.0); wd /= wd.w; float tmax = length(wd.xyz - camPos);
  vec3 bmin = vec3(-130.0, -2.0, uFront - DEPTH - 5.0), bmax = vec3(150.0, 190.0, uFront + 4.0), inv = 1.0/rd, t0 = (bmin-camPos)*inv, t1 = (bmax-camPos)*inv, tn = min(t0,t1), tf = max(t0,t1);
  float tN = max(max(max(tn.x,tn.y),tn.z), 0.0), tF = min(min(min(tf.x,tf.y),tf.z), tmax);
  if (tF <= tN) { gl_FragColor = scene; return; }
  const int N = 52; float dt = (tF - tN)/float(N), t = tN + dt*ign(gl_FragCoord.xy);
  vec3 col = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++){
    vec3 p = camPos + rd*t; gLod = clamp(1.3 - t/130.0, 0.0, 1.0); float d = dens(p, 1.0) * smoothstep(5.0, 22.0, t);
    if (d > 0.01){
      float ext = d*SIG*dt, ls = 0.0;
      for (int j = 1; j <= 3; j++) ls += dens(p + sunDir*float(j)*10.0, 0.0);
      float Ts = exp(-ls*SIG*10.0), cs = max(dot(rd, sunDir), 0.0), ph = 0.55 + 0.9*pow(cs, 4.0);
      float up = clamp((p.y - terr(p.xz)) / 45.0, 0.0, 1.0);
      vec3 L = sunCol*Ts*ph + skyCol*(0.28 + 0.5*up) * (0.35 + 0.65*Ts);
      float a = 1.0 - exp(-ext); col += T * a * vec3(0.96,0.97,1.0) * L; T *= exp(-ext); if (T < 0.03) break;
    }
    t += dt;
  }
  float dist = 0.5*(tN+tF), fogf = smoothstep(120.0, 900.0, dist) * 0.7; col = mix(col, fogCol*(1.0-T), fogf);
  gl_FragColor = vec4(scene.rgb*T + col, 1.0);
}`;

export class VolumePass extends Pass {
  constructor({ scene, camera, W, H, terrainY, sunDir }) {
    super(); this.scene = scene; this.camera = camera; this.on = false; this.needsSwap = false;
    const dw = Math.round(W / 2), dh = Math.round(H / 2); this.depthRT = new THREE.WebGLRenderTarget(dw, dh, { depthBuffer: true, depthTexture: new THREE.DepthTexture(dw, dh) });
    this.mat = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, tDepth: { value: this.depthRT.depthTexture }, heightTex: { value: heightTexture(terrainY) }, noiseTex: { value: noise3D(64) }, invViewProj: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
        sunDir: { value: sunDir.clone() }, sunCol: { value: new THREE.Color(1.0, 0.7, 0.5).multiplyScalar(2.7) }, skyCol: { value: new THREE.Color(0.36, 0.42, 0.7).multiplyScalar(0.8) }, fogCol: { value: new THREE.Color(0x878bb4) },
        uFront: { value: -240 }, uGrow: { value: 0 }, uSettle: { value: 0 }, uClear: { value: 0 }, uTime: { value: 0 } } });
    this.fsQuad = new FullScreenQuad(this.mat);
  }
  set(av, t) { this.on = !!av && av.on > 0 && av.clear < 0.999; if (!av) return; const u = this.mat.uniforms; u.uFront.value = av.front; u.uGrow.value = av.grow; u.uSettle.value = av.settle; u.uClear.value = av.clear; u.uTime.value = t; }
  render(renderer, writeBuffer, readBuffer) {
    if (!this.on) { this.needsSwap = false; return; }
    const cam = this.camera, u = this.mat.uniforms, prevRT = renderer.getRenderTarget(), prevClear = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), prevAuto = renderer.autoClear;
    renderer.autoClear = true; renderer.setRenderTarget(this.depthRT); renderer.render(this.scene, cam); renderer.autoClear = prevAuto; void prevClear; void prevA;
    cam.updateMatrixWorld(); u.invViewProj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.camPos.value.setFromMatrixPosition(cam.matrixWorld); u.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsQuad.render(renderer); this.needsSwap = true; void prevRT;
  }
}
