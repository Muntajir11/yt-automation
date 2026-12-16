// Act 3 · The Fitting (lines 19-26): Falcon 1, Omelek, the Flight 1 fire, the board's finding, the trade-off, the
// salt air and the chain of systems. SPY card -> BLU elevation -> CEL island -> CEL liftoff -> BLU sequence sheet ->
// DOS finding -> DOS scale -> CEL dusk + fitting close-up -> BLU chain.
import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
import * as B from '../st_blue.js';
const { plate, blitPlate, osd } = C;
const { INK, pp, halftone, headline, stamp, hud, drawNut } = D;
const { SPY, piece, circ, hexP, cutWord, spc } = S;
const { BLUE, HAND, TECH, sheet, draw, rectPts, circPts, hatch, note, dim, balloon, redStamp } = B;

const T0 = ls(19) - 0.6, T1 = ls(27) - 0.6;
const T = {
  elev: w(19, 'about'), tw21: w(19, 'twentyone'), metres: w(19, 'metres'), tall: w(19, 'tall'),
  isl: w(19, 'omelek'), kwaj: w(19, 'kwajalein'), pac: w(19, 'pacific'), remote: w(19, 'remote'),
  boat: w(19, 'less'), pop: w(19, 'pop'), spare: w(19, 'spare'),
  lift: w(20, 'march'), ign: w(20, 'rocket') + .2, lifted: w(20, 'lifted'), fire: w(20, 'fire'), engine: w(20, 'engine'), before: w(20, 'before'),
  seq: w(21, 'the'), recon: w(21, 'reconstructed'), pv: w(21, 'prevalves'), opened: w(21, 'opened'), fuel: w(21, 'fuel'), leak: w(21, 'leak'),
  plumb: w(21, 'plumbing'), pump: w(21, 'turbopump'), inlet: w(21, 'fuelinlet'), xdcr: w(21, 'transducer'), eng: w(21, 'engine'), ignition: w(21, 'ignition'), lit: w(21, 'lit'),
  t25: w(22, 'twentyfive'), burned: w(22, 'burned'), pneu: w(22, 'pneumatic'), line: w(22, 'line'), pressure: w(22, 'pressure'), fell: w(22, 'fell'),
  began: w(22, 'began'), closing: w(22, 'closing'), t34: w(22, 'thirtyfour'), thrust: w(22, 'thrust'), term: w(22, 'terminated'),
  find: w(23, 'the'), identified: w(23, 'identified'), bnut: w(23, 'bnut'), most: w(23, 'most'), source: w(23, 'source'),
  scc: w(23, 'stresscorrosion'), mech: w(23, 'mechanism'), unc: w(23, 'uncertainty'),
  short: w(23, 'in'), tiny: w(23, 'tiny'), escape: w(23, 'escape'), rocket: w(23, 'rocket'), running: w(23, 'running'), very: w(23, 'very'), badly: w(23, 'badly'),
  scale: w(24, 'there'), important: w(24, 'important'), alu: w(24, 'aluminium'), lighter: w(24, 'lighter'), more: w(24, 'more'), expensive: w(24, 'expensive'),
  steel: w(24, 'stainlesssteel'), bin: w(24, 'bargainbin'), nut: w(24, 'nut'), trade: w(24, 'tradeoff'), env: w(24, 'environment'),
  dusk: w(25, 'the'), campaign: w(25, 'campaign'), tropical: w(25, 'tropical'), island: w(25, 'island'),
  close: w(25, 'the', 2), exposure: w(25, 'exposure'), overcome: w(25, 'overcome'), anod: w(25, 'anodized'), coating: w(25, 'coating'),
  chain: w(26, 'spacex'), hardware: w(26, 'hardware'), procedures: w(26, 'procedures'), lesson: w(26, 'lesson'), rocket2: w(26, 'rocket'),
  chainW: w(26, 'chain'), systems: w(26, 'systems'), one: w(26, 'one'), small: w(26, 'small'), conn: w(26, 'connection'), disable: w(26, 'disable'), whole: w(26, 'whole'),
};

// ---------------------------------------------------------------- shared helpers
/** keyframed camera: keys [[t, {..}], ...], eased between neighbours, so the camera is always on its way somewhere */
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = eio(seg(t, K[i - 1][0], K[i][0])), a = K[i - 1][1], b = K[i][1], o = {}; for (const k in a) o[k] = lerp(a[k], b[k], u); return o; }
  return K[K.length - 1][1];
}
const P = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function dotWipe(g, u, col = '#1b1714') {
  if (u <= 0) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.beginPath();
  const st = 80; for (let i = 0; i <= W / st + 1; i++) for (let j = 0; j <= H / st + 1; j++) { const d = clamp(u * 1.6 - (i + j) / ((W + H) / st) * .6); if (d <= 0) continue; const x = i * st, y = j * st; g.moveTo(x + d * st * .75, y); g.arc(x, y, d * st * .75, 0, TAU); }
  g.fill();
}
function camShake(t, list, amp = 16) { let s = 0; for (const a of list) { const d = t - a; if (d >= 0 && d < .45) s = Math.max(s, (1 - d / .45) ** 2 * amp); } const k = Math.floor(t * 30); return [(rnd(k) - .5) * s, (rnd(k + 9) - .5) * s]; }

// ---------------------------------------------------------------- Falcon 1 as a cel (base of nozzle at 0,0; 520 units tall)
const FAL = {
  noon: { f: '#dfe4ea', s: '#8e9bb0', h: '#ffffff', l: '#2a3348', dk: '#2b2e38', dkS: '#15171d', bell: '#5a5f6e', bellS: '#33363f' },
  dusk: { f: '#d6b8b6', s: '#6a5470', h: '#ffd8c0', l: '#2a1e34', dk: '#251c2a', dkS: '#120c16', bell: '#4a3e50', bellS: '#2a2030' },
};
function falconOutline() {
  const r = 21, pts = [[-r, -22], [-r, -440]];
  for (let i = 1; i <= 8; i++) { const u = i / 8; pts.push([-r * Math.cos(u * Math.PI / 2) ** .7, -440 - 80 * Math.sin(u * Math.PI / 2)]); }
  for (let i = 7; i >= 1; i--) { const u = i / 8; pts.push([r * Math.cos(u * Math.PI / 2) ** .7, -440 - 80 * Math.sin(u * Math.PI / 2)]); }
  pts.push([r, -440], [r, -22]); return pts;
}
const FOUT = falconOutline();
function drawFalcon(g, x, y, s, m) {
  const slw = clamp(s * 5, .6, 3) / s;
  g.save(); g.translate(x, y); g.scale(s, s);
  cel(g, poly([[-8, -24], [8, -24], [17, 0], [-17, 0]]), { f: m.bell, s: m.bellS, so: [5, 0], l: m.l, lw: slw * .8 });
  const body = poly(FOUT);
  cel(g, body, { f: m.f, s: m.s, so: [9, 0], h: m.h, ho: [-5, 0], l: m.l, lw: slw });
  g.save(); g.clip(body);
  cel(g, poly([[-30, -300], [30, -300], [30, -340], [-30, -340]]), { f: m.dk, s: m.dkS, so: [9, 0] });   // the interstage
  cel(g, poly([[-30, -22], [30, -22], [30, -40], [-30, -40]]), { f: m.dk, s: m.dkS, so: [9, 0] });       // the aft skirt
  g.strokeStyle = rgba(m.l, .45); g.lineWidth = slw * .5;
  for (const yy of [-160, -400]) { g.beginPath(); g.moveTo(-21, yy); g.lineTo(21, yy); g.stroke(); }
  g.restore(); g.strokeStyle = m.l; g.lineWidth = slw; g.stroke(body);
  g.restore();
}
function falconPath(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); FOUT.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.lineTo(17, 0); c.lineTo(-17, 0); c.closePath(); c.restore(); }
function exhaust(g, x, y, s, len, t, a = 1) {
  if (a <= 0) return; const k = twos(t); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  const L1 = len * (0.92 + .1 * Math.sin(k * 37));
  const gr = g.createLinearGradient(0, 0, 0, L1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#ffe9a0'); gr.addColorStop(.55, '#ff9a40'); gr.addColorStop(1, 'rgba(255,80,60,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-30, L1 * .45, 0, L1); g.quadraticCurveTo(30, L1 * .45, 15, 0); g.fill();
  g.fillStyle = '#fff7d8'; for (let d = 0; d < 3; d++) { const yy = 22 + d * 30; g.beginPath(); g.moveTo(0, yy - 9); g.lineTo(6, yy); g.lineTo(0, yy + 9); g.lineTo(-6, yy); g.fill(); }
  g.restore();
}
/** the Flight 1 fire: orange tongues licking up around the engine section, outside the plume (cel shapes on twos) */
function bayFire(g, x, y, s, t, a, glow = false) {
  if (a <= 0) return; const k = Math.floor(t * 12);
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, h = (18 + rnd(i * 7 + k) * 34) * (0.6 + .4 * a), x0 = side * (10 + rnd(i * 3 + k * .5) * 14), b = -12 - rnd(i + 40) * 16;
    g.fillStyle = glow ? '#ff7a30' : (i % 3 ? '#ff6a1a' : '#ffb030');
    g.beginPath(); g.moveTo(x0 - 6, b + 4); g.quadraticCurveTo(x0 - 9 + side * 4, b - h * .5, x0 + side * (4 + rnd(i + k) * 8), b - h); g.quadraticCurveTo(x0 + 6, b - h * .4, x0 + 7, b + 4); g.fill();
  }
  g.restore();
}

// ---------------------------------------------------------------- new painted plates: the island ocean at noon and at dusk
const HY = 584;   // horizon on the plate (screen y 260 at oy = 0)
function cloud(g, cx, cy, s, lit, shade) {
  g.save(); g.beginPath(); g.rect(cx - 400 * s, cy - 300 * s, 800 * s, 300 * s + 18 * s); g.clip();
  const bl = [[-150, 0, 70], [-70, -40, 90], [30, -60, 100], [130, -25, 80], [200, 0, 60], [-10, 5, 80]];
  g.fillStyle = shade; for (const [a, b, r] of bl) { g.beginPath(); g.arc(cx + a * s, cy + b * s, r * s, 0, TAU); g.fill(); }
  g.fillStyle = lit; for (const [a, b, r] of bl) { g.beginPath(); g.arc(cx + a * s - 8 * s, cy + b * s - 14 * s, r * s * .92, 0, TAU); g.fill(); }
  g.restore();
}
const ISLAND = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, HY, [[0, '#2a74cc'], [.55, '#6db4ee'], [1, '#cdeefa']]);
  for (let i = 0; i < 16; i++) cloud(g, rnd(i + 400) * pw, HY - 30 - rnd(i + 401) * 200, .45 + rnd(i + 402) * .8, '#ffffff', '#b8c8e8');
  vgrad(g, 0, HY, pw, ph - HY, [[0, '#a6d8ea'], [.03, '#4aa0d4'], [.3, '#2178bc'], [1, '#0f4f92']]);
  for (let i = 0; i < 1800; i++) { const v = rnd(i + 500), y = HY + 4 + v * v * (ph - HY), k = (y - HY) / (ph - HY), len = 5 + k * 70;
    g.fillStyle = i % 3 ? 'rgba(170,225,255,.33)' : 'rgba(8,40,100,.3)'; g.fillRect(rnd(i + 501) * pw, y, len, 1 + k * 3); }
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  const eg = e.createLinearGradient(0, HY - 60, 0, HY + 20); eg.addColorStop(0, 'rgba(200,240,255,0)'); eg.addColorStop(1, 'rgba(200,240,255,.25)'); e.fillStyle = eg; e.fillRect(0, HY - 60, pw, 80);
});
const SUNX = 1900;
const DUSKSEA = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, HY, [[0, '#1e1648'], [.35, '#5a2f78'], [.62, '#c8507a'], [.85, '#ff8e56'], [1, '#ffd08a']]);
  for (let i = 0; i < 14; i++) { const y = HY - 60 - rnd(i + 600) * 330, x = rnd(i + 601) * pw, wd = 260 + rnd(i + 602) * 520;
    g.fillStyle = i % 2 ? 'rgba(255,150,120,.55)' : 'rgba(150,70,130,.55)'; g.beginPath(); g.ellipse(x, y, wd, 10 + rnd(i) * 14, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,215,170,.6)'; g.beginPath(); g.ellipse(x + 20, y + 6, wd * .7, 4, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(SUNX, HY - 16, 64, Math.PI, TAU); g.fill();
  vgrad(g, 0, HY, pw, ph - HY, [[0, '#7a4a78'], [.05, '#4a3068'], [.4, '#2a1e4e'], [1, '#150f2e']]);
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  airbrush(e, SUNX, HY - 16, 260, 140, '#ff9a50', .8, 1); e.fillStyle = '#fff0c0'; e.beginPath(); e.arc(SUNX, HY - 16, 64, Math.PI, TAU); e.fill();
  for (let i = 0; i < 260; i++) { const v = rnd(i + 700), y = HY + 4 + v * v * (ph - HY), k = (y - HY) / (ph - HY), spread = 40 + k * 520, x = SUNX + (rnd(i + 701) - .5) * spread, len = 10 + k * 90;
    g.fillStyle = 'rgba(255,170,110,.7)'; g.fillRect(x - len / 2, y, len, 1 + k * 3); e.fillStyle = 'rgba(255,150,80,.6)'; e.fillRect(x - len / 2, y, len, 1 + k * 3); }
  for (let i = 0; i < 900; i++) { const v = rnd(i + 800), y = HY + 4 + v * v * (ph - HY), k = (y - HY) / (ph - HY); g.fillStyle = i % 2 ? 'rgba(200,120,170,.22)' : 'rgba(5,0,20,.3)'; g.fillRect(rnd(i + 801) * pw, y, 5 + k * 60, 1 + k * 2); }
});

// ---------------------------------------------------------------- the island on the ocean plane (real perspective, so the camera can crane out)
const FOC = 1500;
function proj(cam, x, z) { const d = Math.max(1, cam.D + z); return [960 + (x - cam.X) * FOC / d, cam.hy + cam.H * FOC / d, FOC / d]; }
function ppoly(g, cam, pts) { g.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = proj(cam, x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); }
const blob = (cx, cz, rx, rz, seed, wob = .14, rot = 0, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = 1 + wob * (Math.sin(3 * a + seed) * .5 + Math.sin(5 * a + seed * 2) * .3 + Math.sin(9 * a + seed * 3) * .2);
  const ex = Math.cos(a) * rx * r, ez = Math.sin(a) * rz * r; return [cx + ex * Math.cos(rot) - ez * Math.sin(rot), cz + ex * Math.sin(rot) + ez * Math.cos(rot)]; });
const ISP = {
  noon: { reef: '#3fc8cc', shal: '#8eeedb', sand: '#f4e4b2', sandS: '#d6bd86', veg: '#3d8a46', vegS: '#28603a', surf: '#ffffff', lagoon: 'rgba(80,205,215,.5)', trunk: '#8a6a4a', frond: '#3f8f3a', frondS: '#25592a', bld: '#f2f1ea', bldS: '#a9b0c0', pad: '#c9c6bc', shadow: 'rgba(10,40,40,.35)' },
  dusk: { reef: '#3a6a8a', shal: '#7a7aa0', sand: '#d89c84', sandS: '#8a5a6a', veg: '#2a3040', vegS: '#171b28', surf: '#ffd8c8', lagoon: 'rgba(120,90,150,.45)', trunk: '#3a2a34', frond: '#2a2a3a', frondS: '#161624', bld: '#e0b0a8', bldS: '#6a4a62', pad: '#a88890', shadow: 'rgba(20,10,30,.45)' },
};
// Kwajalein atoll (stylised): a ring of islets around a lagoon, Omelek on the near rim at the origin
const RX = 6000, RZ = 4500, A0 = -Math.PI / 2 + .3, RC = [-RX * Math.cos(A0), -RZ * Math.sin(A0)];
const ISLETS = [];
for (let i = 0; i < 26; i++) { const a = A0 + .25 + i / 26 * (TAU - .5); const j = rnd(i + 900); ISLETS.push({ x: RC[0] + Math.cos(a) * RX, z: RC[1] + Math.sin(a) * RZ, rx: 160 + j * 520, rz: 70 + rnd(i + 901) * 90, rot: a + Math.PI / 2, seed: i * 1.7 }); }
const OMELEK = { x: 0, z: 0, rx: 170, rz: 62, rot: .08, seed: 3.3 };
const PALMS = Array.from({ length: 26 }, (_, i) => { const a = rnd(i + 950) * TAU, r = Math.sqrt(rnd(i + 951)) * .8; return [-40 + Math.cos(a) * 110 * r, Math.sin(a) * 42 * r]; }).filter(([x]) => x < 40);
function palm(g, sx, sy, sc, m, k) {
  const h = 13 * sc; if (h < 3) return;
  const lean = (rnd(sx * .01) - .5) * .5, tx = sx + h * lean, ty = sy - h, sway = Math.sin(k * 2 + sx) * h * .03;
  g.strokeStyle = m.trunk; g.lineWidth = Math.max(1, h * .07); g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + h * lean * .2, sy - h * .6, tx + sway, ty); g.stroke();
  for (let f = 0; f < 6; f++) { const a = -Math.PI / 2 + (f - 2.5) * .62, L1 = h * .55, ex = tx + sway + Math.cos(a) * L1, ey = ty + Math.sin(a) * L1 * .6 + L1 * .35;
    g.fillStyle = f % 2 ? m.frond : m.frondS; g.beginPath(); g.moveTo(tx + sway, ty); g.quadraticCurveTo((tx + ex) / 2 + Math.cos(a - .6) * L1 * .25, (ty + ey) / 2 - L1 * .25, ex, ey); g.quadraticCurveTo((tx + ex) / 2, (ty + ey) / 2, tx + sway, ty); g.fill(); }
}
function islet(g, cam, I, m, t, detail) {
  const [, , sc] = proj(cam, I.x, I.z);
  ppoly(g, cam, blob(I.x, I.z, I.rx + 120, I.rz + 90, I.seed, .1, I.rot)); g.fillStyle = m.reef; g.fill();
  ppoly(g, cam, blob(I.x, I.z, I.rx + 55, I.rz + 40, I.seed + 1, .12, I.rot)); g.fillStyle = m.shal; g.fill();
  if (detail && sc > .4) { g.save(); g.strokeStyle = m.surf; g.lineWidth = Math.max(1, sc * 2.4); g.setLineDash([sc * 30, sc * 22]); g.lineDashOffset = -twos(t) * 40 * sc; ppoly(g, cam, blob(I.x, I.z, I.rx + 118, I.rz + 88, I.seed, .1, I.rot)); g.stroke(); g.restore(); }
  ppoly(g, cam, blob(I.x, I.z, I.rx, I.rz, I.seed + 2, .16, I.rot)); g.fillStyle = m.sand; g.fill();
  ppoly(g, cam, blob(I.x - I.rx * .05, I.z + 4, I.rx * .78, I.rz * .7, I.seed + 3, .25, I.rot)); g.fillStyle = m.vegS; g.fill();
  ppoly(g, cam, blob(I.x - I.rx * .08, I.z + 8, I.rx * .7, I.rz * .55, I.seed + 3, .25, I.rot)); g.fillStyle = m.veg; g.fill();
}
/** Omelek with its pad, a few buildings, palms and the rocket. Returns the rocket's base on screen and its scale. */
function omelek(g, cam, m, t, opt = {}) {
  islet(g, cam, OMELEK, m, t, true);
  const k = twos(t);
  ppoly(g, cam, [[70, -22], [125, -22], [125, 20], [70, 20]]); g.fillStyle = m.pad; g.fill();
  ppoly(g, cam, [[78, -14], [116, -14], [116, 12], [78, 12]]); g.fillStyle = m.sandS; g.fill();
  // buildings: white boxes with a shaded side
  for (const [bx, bz, bw, bh] of [[20, 14, 22, 6], [44, -18, 16, 5], [-10, -30, 14, 4]]) {
    const [x0, y0, s0] = proj(cam, bx, bz); const wd = bw * s0, ht = bh * s0; if (wd < 1) continue;
    g.fillStyle = m.bldS; g.fillRect(x0 - wd / 2, y0 - ht, wd, ht); g.fillStyle = m.bld; g.fillRect(x0 - wd / 2, y0 - ht, wd * .7, ht); g.fillRect(x0 - wd / 2, y0 - ht - wd * .12, wd, wd * .12);
  }
  const items = PALMS.map(([x, z]) => ({ x, z, kind: 'p' })); items.push({ x: 97, z: 0, kind: 'r' });
  items.sort((a, b) => b.z - a.z);
  let R = null;
  for (const it of items) {
    const [sx, sy, s] = proj(cam, it.x, it.z);
    if (it.kind === 'p') palm(g, sx, sy, s, m, k);
    else {
      if (opt.shadowAng !== undefined) { const L1 = 21 * s * opt.shadowLen; g.save(); g.fillStyle = m.shadow; g.translate(sx, sy); g.rotate(opt.shadowAng); g.beginPath(); g.ellipse(L1 / 2, 0, L1 / 2, Math.max(1, 2 * s), 0, 0, TAU); g.fill(); g.restore(); }
      else { g.fillStyle = m.shadow; g.beginPath(); g.ellipse(sx, sy, 4 * s, 1.5 * s, 0, 0, TAU); g.fill(); }
      // the strongback beside the rocket: a thin dark lattice
      g.strokeStyle = m.l || '#3a3a48'; g.fillStyle = '#4a4a58'; const tw = Math.max(1, 1.4 * s); g.fillRect(sx + 3 * s, sy - 23 * s, tw, 23 * s);
      drawFalcon(g, sx, sy, s * 21 / 520, opt.fal || FAL.noon); R = { x: sx, y: sy, s };
    }
  }
  return R;
}
function atoll(g, cam, m, t) {
  ppoly(g, cam, blob(RC[0], RC[1], RX, RZ, 0, 0, 0, 120)); g.fillStyle = m.lagoon; g.fill();
  g.save(); ppoly(g, cam, blob(RC[0], RC[1], RX, RZ, 0, 0, 0, 120)); const [, , s0] = proj(cam, RC[0], RC[1]); g.strokeStyle = rgba('#5fd6d6', .55); g.lineWidth = Math.max(1, 240 * s0); g.stroke(); g.restore();
  const all = ISLETS.slice().sort((a, b) => b.z - a.z);
  for (const I of all) if (I.z > 0) islet(g, cam, I, m, t, false);
}
function atollNear(g, cam, m, t) { for (const I of ISLETS.slice().sort((a, b) => b.z - a.z)) if (I.z <= 0) islet(g, cam, I, m, t, false); }
function glitter(e, g, t, x0, x1, y0, y1, n = 180, col = '#ffffff') {
  const k = Math.floor(t * 12);
  for (let i = 0; i < n; i++) { const v = rnd(i + 30), y = y0 + v * v * (y1 - y0), x = x0 + rnd(i + 31) * (x1 - x0), a = Math.max(0, Math.sin(k * .9 + i * 2.3)) ** 3; if (a < .05) continue;
    const len = 4 + 30 * (y - y0) / (y1 - y0); e.fillStyle = rgba(col, a * .9); e.fillRect(x - len / 2, y, len, 2); g.fillStyle = rgba('#ffffff', a * .7); g.fillRect(x - len / 2, y, len, 2); }
}
function clearGL() { sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0); sg.fillStyle = '#000'; sg.fillRect(0, 0, W, H); gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H); }

// ================================================================ 0 · chapter card (SPY)
function card(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SPY.red; g.fillRect(0, 0, W, H);
  const p = 1 + .04 * seg(t, T0, T.elev); g.translate(960, 540); g.scale(p, p); g.translate(-960, -540);
  const r = back(seg(twos(t), T0 + .02, T0 + .3));
  g.save(); g.translate(1430, 520); g.rotate(-.2 + twos(t - T0) * .12); g.scale(r, r); g.translate(-1430, -520);
  piece(g, 'a3hex', hexP(1430, 520, 330), SPY.ink, { gap: SPY.red }); piece(g, 'a3hole', circ(1430, 520, 150), SPY.red, { gap: SPY.ink }); g.restore();
  cutWord(g, '3', 1338, 640, 330, T0 + .18, t, SPY.mus, SPY.ink);
  cutWord(g, 'ACT THREE', 150, 400, 64, T0 + .1, t, SPY.mus, SPY.red);
  cutWord(g, 'ONE TINY NUT.', 140, 560, 130, T0 + .3, t, SPY.paper, SPY.red);
  cutWord(g, 'ONE LOST ROCKET.', 140, 740, 130, T0 + .45, t, SPY.paper, SPY.red);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ================================================================ 1 · BLU elevation of Falcon 1 with the 21 m dimension
const EX = 1250, EB = 1330, ET = 230, ER = 45;   // sheet units: centre x, base, tip, radius (1100 units = 21 m)
function elevOutline() {
  const pts = [[EX - ER, EB - 90], [EX - ER, ET + 150]];
  for (let i = 1; i <= 12; i++) { const u = i / 12; pts.push([EX - ER * Math.cos(u * Math.PI / 2) ** .7, ET + 150 - 150 * Math.sin(u * Math.PI / 2)]); }
  for (let i = 11; i >= 1; i--) { const u = i / 12; pts.push([EX + ER * Math.cos(u * Math.PI / 2) ** .7, ET + 150 - 150 * Math.sin(u * Math.PI / 2)]); }
  pts.push([EX + ER, ET + 150], [EX + ER, EB - 90]); return pts;
}
const EOUT = elevOutline();
function elev(t) {
  const cam = kf(t, [[T.elev, { cx: 1440, cy: 800, z: .7 }], [T.isl, { cx: 1400, cy: 790, z: .76 }]]);
  const g = fg, { lw } = sheet(g, cam.cx, cam.cy, cam.z), a = T.elev;
  draw(g, [[EX, ET - 60], [EX, EB + 50]], seg(t, a, a + .5), { w: lw(1.4), dash: [26, 8, 4, 8] });
  draw(g, EOUT, seg(t, a + .1, a + 1.2), { w: lw(3.4) });
  draw(g, [[EX - ER, EB - 90], [EX + ER, EB - 90]], seg(t, a + 1.0, a + 1.2), { w: lw(3.4) });
  draw(g, [[EX - 16, EB - 90], [EX - 42, EB], [EX + 42, EB], [EX + 16, EB - 90]], seg(t, a + 1.1, a + 1.5), { w: lw(3) });
  for (const [yy, i] of [[EB - 640, 0], [EB - 720, 1], [ET + 150, 2], [ET + 260, 3]]) draw(g, [[EX - ER, yy], [EX + ER, yy]], seg(t, a + 1.2 + i * .1, a + 1.4 + i * .1), { w: lw(2) });
  draw(g, [[EX - ER, EB - 400], [EX + ER, EB - 400]], seg(t, a + 1.5, a + 1.8), { w: lw(1.4), dash: [10, 8] });
  hatch(g, [[EX - ER, EB - 640], [EX + ER, EB - 640], [EX + ER, EB - 720], [EX - ER, EB - 720]], seg(t, a + 1.4, a + 2), 10);
  // the 21 m dimension, drawn on "twenty-one"
  const dx = EX + 230;
  draw(g, [[EX + ER + 20, ET], [dx + 30, ET]], seg(t, T.tw21 - .2, T.tw21), { w: lw(1.3) });
  draw(g, [[EX + 170, EB], [dx + 30, EB]], seg(t, T.tw21 - .2, T.tw21), { w: lw(1.3) });
  dim(g, [dx, EB], [dx, ET], null, seg(t, T.tw21, T.tw21 + .6));
  if (t > T.metres) { const u = back(seg(t, T.metres, T.metres + .35)); g.save(); g.translate(dx + 50, 800); g.scale(u, u); g.font = `bold 92px ${TECH}`; g.fillStyle = BLUE.line; g.fillText('21 m', 0, 30); g.restore(); }
  // a person for scale at the foot of the rocket (1.8 m = 94 units)
  const pu = seg(t, T.tall, T.tall + .8), px = EX + 120;
  draw(g, circPts(px, EB - 84, 10, 24), pu, { w: lw(2) }); draw(g, [[px, EB - 74], [px, EB - 34], [px - 14, EB], [px, EB - 34], [px + 14, EB]], pu, { w: lw(2) }); draw(g, [[px - 18, EB - 62], [px, EB - 56], [px + 18, EB - 62]], pu, { w: lw(2) });
  note(g, '1.8 m person', px, EB + 44, T.tall + .4, t, 26, { align: 'center' });
  // labels with leaders
  const lab = [[ET + 90, 'PAYLOAD FAIRING', 1], [ET + 210, 'STAGE 2', 2], [EB - 520, 'STAGE 1', 3], [EB - 30, 'MERLIN ENGINE', 4]];
  lab.forEach(([yy, txt, n], i) => { const t1 = T.tall + .5 + i * .35; balloon(g, EX - 300, yy, EX - ER - 6, yy, n, seg(t, t1, t1 + .5)); note(g, txt, EX - 350, yy + 10, t1 + .4, t, 34, { align: 'right' }); });
  note(g, 'FALCON 1', 160, 220, a + .2, t, 76, { font: TECH, cps: 30 });
  note(g, 'elevation · simplified', 164, 272, a + .6, t, 32, { cps: 30 });
  note(g, 'one engine, two stages', 164, 316, a + 1.2, t, 32, { cps: 30 });
}

// ================================================================ 2 · CEL: Omelek, the atoll, the ocean, a boat
function island(t) {
  clearGL();
  const over = {};
  if (t < T.boat) {
    const K = kf(t, [[T.isl, { X: -10, lD: Math.log(300), lH: Math.log(42) }], [T.kwaj, { X: -120, lD: Math.log(1500), lH: Math.log(330) }],
      [T.pac + .6, { X: -900, lD: Math.log(24000), lH: Math.log(6200) }], [T.boat, { X: -1050, lD: Math.log(29000), lH: Math.log(7000) }]]);
    const cam = { X: K.X, D: Math.exp(K.lD), H: Math.exp(K.lH), hy: 250 };
    blitPlate(sg, ISLAND, 'c', -(t - T.isl) * 3, 10, 1); blitPlate(gg, ISLAND, 'e', -(t - T.isl) * 3, 10, 1);
    glitter(gg, sg, t, 380, 1540, 300, 760, 200);
    atoll(sg, cam, ISP.noon, t);
    omelek(sg, cam, ISP.noon, t);
    atollNear(sg, cam, ISP.noon, t);
    if (t > T.kwaj - .2) { const [mx, my, ms] = proj(cam, 40, 0), r = Math.max(26, 260 * ms), u = eo(seg(t, T.kwaj - .2, T.kwaj + .3)), rr = r * lerp(2.2, 1, u);
      sg.save(); sg.globalAlpha = u; sg.strokeStyle = '#f6f2c8'; sg.lineWidth = 3; const c = rr * .35;
      for (const [sx2, sy2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { sg.beginPath(); sg.moveTo(mx + sx2 * rr, my + sy2 * rr * .6 - sy2 * c); sg.lineTo(mx + sx2 * rr, my + sy2 * rr * .6); sg.lineTo(mx + sx2 * rr - sx2 * c, my + sy2 * rr * .6); sg.stroke(); }
      sg.restore(); if (u >= 1) osd(sg, 'OMELEK', mx - 60, my - rr * .6 - 14, 28); }
    if (t > T.isl + .2) osd(sg, t < T.kwaj ? 'OMELEK ISLAND' : t < T.pac ? 'KWAJALEIN ATOLL' : 'PACIFIC OCEAN', 120, 1000, 44);
    osd(sg, '12:00', 1640, 1000, 44);
  } else {
    // the boat shot: an empty ocean, the island a speck on the horizon, one boat crawling along
    const cam = { X: -1000 + (t - T.boat) * 3, D: 3000, H: 50, hy: 288 };
    blitPlate(sg, ISLAND, 'c', 0, -40, 1.05); blitPlate(gg, ISLAND, 'e', 0, -40, 1.05);
    glitter(gg, sg, t, 200, 1720, 330, 820, 220);
    omelek(sg, cam, ISP.noon, t);
    const bx = -1110 + (t - T.boat) * 17, bz = -2640, [sx, sy, s] = proj(cam, bx, bz), k = twos(t), bob = Math.sin(k * 5) * 1.5;
    // the wake: two long white lines opening behind the boat
    sg.save(); sg.strokeStyle = 'rgba(235,250,255,.75)'; sg.lineWidth = 2; sg.setLineDash([16, 10]); sg.lineDashOffset = k * 30;
    for (const dz of [-1, 1]) { sg.beginPath(); for (let i = 0; i <= 20; i++) { const [a, b] = proj(cam, bx - 4 - i * 9, bz + dz * i * 4.5); i ? sg.lineTo(a, b) : sg.moveTo(a, b); } sg.stroke(); }
    sg.restore();
    sg.save(); sg.translate(sx, sy + bob); sg.scale(s / 4, s / 4);
    cel(sg, [[-30, 0, 1], [28, 0, 1], [40, -12, 1], [-34, -12, 1]], { f: '#f4f4f0', s: '#9aa6b8', so: [0, -4], l: '#2a3448', lw: 2.4 });
    cel(sg, [[-14, -12, 1], [8, -12, 1], [6, -24, 1], [-12, -24, 1]], { f: '#e04a3a', s: '#902a24', so: [3, 0], l: '#2a3448', lw: 2.4 });
    sg.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) sg.fillRect(-44 - i * 8 - rnd(i + k * 3) * 6, -4 - rnd(i + k) * 6, 8, 3);
    sg.restore();
    osd(sg, 'NEAREST HARDWARE STORE:', 120, 950, 40); if (t > T.spare - .3) osd(sg, 'FAR', 120, 1000, 40);
    osd(sg, '12:00', 1640, 1000, 44);
  }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// ================================================================ 3 · CEL: liftoff, March 24 2006, the fire at the engine
const GROUND = 880;
function liftoff(t) {
  clearGL();
  const k = twos(t), tl = T.lifted;
  const rise = t > tl ? 26 * (t - tl) ** 2 + 20 * (t - tl) : 0;            // world px the rocket has climbed
  const camUp = rise * .9;                                                   // the camera tilts up after it
  const push = eio(seg(t, T.fire - .3, T.seq)), z = 1 + push * 1.1;
  const rx = 960, rbase = GROUND - rise, rs = 1.32;                          // rocket ~690 px tall on screen at z = 1
  const cy = lerp(540 - camUp, rbase - 40 * rs, push);
  const [shx, shy] = camShake(t, [T.ign + .05, tl], 7);
  // background: sky colour, then the plate (far away, so it barely moves with the tilt)
  sg.fillStyle = '#2a74cc'; sg.fillRect(0, 0, W, H);
  for (const [g, w2] of [[sg, 'c'], [gg, 'e']]) { g.save(); g.translate(960 + shx * .3, 540 + shy * .3); const zb = 1 + push * .25; g.scale(zb, zb); g.translate(-960, -540); blitPlate(g, ISLAND, w2, 0, -360 - Math.min(camUp * .12, 240), 1.15); g.restore(); }
  for (const g of [sg, gg]) { g.save(); g.translate(960 + shx, 540 + shy); g.scale(z, z); g.translate(-960, -cy); }
  // the island ground: sand bank, shallow water, bushes and palms either side, the concrete pad
  const m = ISP.noon;
  sg.fillStyle = m.shal; sg.fillRect(-1400, GROUND - 120, 4800, 60);
  cel(sg, [[-1400, GROUND - 74, 1], [300, GROUND - 92], [960, GROUND - 98], [1600, GROUND - 92], [3400, GROUND - 74, 1], [3400, 3400, 1], [-1400, 3400, 1]], { f: m.sand, s: m.sandS, so: [0, -12] });
  for (const [px, ph] of [[120, 1.0], [330, .8], [520, .9], [1420, .95], [1640, 1.1], [1860, .8]]) palm(sg, px, GROUND - 50, 30 * ph, m, k);
  for (let i = 0; i < 16; i++) { const left = i < 8, j = i % 8, bx = left ? -300 + j * 105 : 1350 + j * 105, by = GROUND - 30 + rnd(i + 20) * 40, r = 70 + rnd(i + 21) * 50;
    cel(sg, path(Array.from({ length: 9 }, (_, q) => { const a = Math.PI + q / 8 * Math.PI; return [bx + Math.cos(a) * r * 1.3, by + Math.sin(a) * r * (1 + .15 * Math.sin(q * 2 + i))]; }).concat([[bx + r * 1.3, by + 40, 1], [bx - r * 1.3, by + 40, 1]])), { f: m.veg, s: m.vegS, so: [12, 8], l: '#1e4a2a', lw: 3 }); }
  cel(sg, [[700, GROUND + 6, 1], [1220, GROUND + 6, 1], [1260, GROUND + 60, 1], [660, GROUND + 60, 1]], { f: m.pad, s: '#8f8c84', so: [0, -10], l: '#4a4a52', lw: 3 });
  // the launch mount beside the rocket: a short lattice tower
  cel(sg, [[1030, GROUND + 6, 1], [1064, GROUND + 6, 1], [1064, GROUND - 520, 1], [1030, GROUND - 520, 1]], { f: '#5a5e6c', s: '#34374a', so: [8, 0], l: '#1c1e28', lw: 3 });
  sg.strokeStyle = '#2c2f3a'; sg.lineWidth = 3; for (let yy = GROUND; yy > GROUND - 520; yy -= 52) { sg.beginPath(); sg.moveTo(1030, yy); sg.lineTo(1064, yy - 52); sg.moveTo(1064, yy); sg.lineTo(1030, yy - 52); sg.stroke(); }
  cel(sg, [[900, GROUND + 6, 1], [1020, GROUND + 6, 1], [1000, GROUND - 26, 1], [920, GROUND - 26, 1]], { f: '#5a5e6c', s: '#34374a', so: [6, 0], l: '#1c1e28', lw: 3 });
  // ignition: the plume, then smoke boils out from the pad, lit by the flame
  const burn = seg(t, T.ign, T.ign + .3), smoke = seg(t, T.ign + .1, T.ign + 3.5);
  if (smoke > 0) for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, age = smoke * 1.4 + rnd(i) * .5, r = 50 + age * 90 + rnd(i + 5) * 50;
    const px = rx + side * (60 + age * (150 + rnd(i + 2) * 220)), py = GROUND + 20 - age * (20 + rnd(i + 3) * 70);
    cel(sg, path(Array.from({ length: 10 }, (_, j) => { const a = j / 10 * TAU; return [px + Math.cos(a) * r * (1 + .12 * Math.sin(j * 3 + i)), py + Math.sin(a) * r * .62]; })), { f: '#f6f3f0', s: '#cfc6d0', so: [0, -r * .18], h: '#ffd9a8', ho: [0, r * .12] }); }
  exhaust(gg, rx, rbase, rs * 1.15, 260 + rise * .2, t, burn); exhaust(sg, rx, rbase, rs, 230 + rise * .2, t, burn * .9);
  if (burn > 0) airbrush(gg, rx, rbase + 40, 260, 120, '#ffb060', .5 * burn, 1);
  drawFalcon(sg, rx, rbase, rs, FAL.noon);
  // the fire around the engine bay: there before liftoff; it is what the camera pushes in on
  const fa = .55 + .45 * seg(t, T.fire - .2, T.fire + .4);
  bayFire(sg, rx, rbase, rs, t, fa); bayFire(gg, rx, rbase, rs, t, fa * .9, true);
  airbrush(gg, rx, rbase - 30 * rs, 70 * rs, 40 * rs, '#ff8030', .45 * fa, 1);
  sg.restore(); gg.restore();
  osd(sg, 'MAR.24 2006', 1440, 1000); osd(sg, 'OMELEK', 120, 1000, 40);
  if (t > T.fire + .2) osd(sg, '● REC', 120, 110, 40, '#ff6a5a');
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { bloom: .95 });
}

// ================================================================ 4 · BLU: the sequence sheet (plumbing schematic + timeline strip)
const capsule = (x, y, w2, h2, dh) => { const o = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; o.push([x + w2 / 2 + Math.cos(a) * w2 / 2, y + dh + Math.sin(a) * dh]); } for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; o.push([x + w2 / 2 + Math.cos(a) * w2 / 2, y + h2 - dh + Math.sin(a) * dh]); } o.push(o[0]); return o; };
const SQ = {
  lox: capsule(240, 200, 360, 240, 50), fuel: capsule(720, 200, 360, 240, 50),
  loxL: [[420, 440], [420, 760], [610, 760]], fuelL: [[900, 440], [900, 760], [790, 760]],
  xL: [[900, 700], [1100, 700], ...Array.from({ length: 9 }, (_, i) => [1120 - 20 * Math.cos(i / 8 * Math.PI), 700 - 20 * Math.sin(i / 8 * Math.PI)]), [1140, 700], [1212, 700]],
  xL2: [[1268, 700], [1420, 700], [1420, 610]],
  pneuA: [[1680, 410], [1680, 840], [1300, 840]], pneuB: [[1300, 840], [1120, 840], [1120, 620], [475, 620]],
  nozzle: [[650, 950], [600, 1060], [800, 1060], [750, 950]],
};
function valve(g, x, y, ang, lw, p) {
  if (p <= 0) return;
  draw(g, [[x - 28, y - 22], [x + 28, y + 22], [x + 28, y - 22], [x - 28, y + 22], [x - 28, y - 22]], p, { w: lw(2.4) });
  if (p < 1) return;
  g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = BLUE.line; g.lineWidth = lw(5); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 30); g.stroke(); g.restore();
  g.fillStyle = BLUE.line; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill();
}
/** flowing propellant: white dashes marching along a polyline (frozen, then fading, once the valves close) */
function flow(g, pts, t, a, speed, lw) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = lw(5); g.setLineDash([14, 22]); g.lineDashOffset = -speed; g.lineCap = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
}
function fireBlob(t, grow) {
  const k = Math.floor(t * 12), cx = 1262, cy = 720 + grow * 60, R = 60 + grow * 50;
  return Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, up = Math.sin(a) < 0 ? .9 : 1.2, r = R * up * (1 + .12 * Math.sin(i * 2.7 + k * 1.9) + .08 * rnd(i + k)); return [cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r]; });
}
function sequence(t) {
  const cam = kf(t, [[T.seq, { cx: 1180, cy: 640, z: .64 }], [T.pv - .4, { cx: 1150, cy: 650, z: .7 }], [T.fuel - .2, { cx: 760, cy: 620, z: .96 }],
    [T.plumb, { cx: 1120, cy: 650, z: 1.0 }], [T.xdcr + .3, { cx: 1230, cy: 630, z: 1.06 }], [T.ignition, { cx: 1000, cy: 720, z: .8 }], [T.lit + .5, { cx: 1060, cy: 730, z: .82 }],
    [T.t25 + .6, { cx: 1380, cy: 760, z: .94 }], [T.line, { cx: 1440, cy: 760, z: 1.02 }], [T.fell, { cx: 1580, cy: 700, z: 1.02 }],
    [T.closing, { cx: 960, cy: 650, z: .78 }], [T.t34, { cx: 1140, cy: 700, z: .72 }], [T.find, { cx: 1160, cy: 700, z: .74 }]]);
  const [shx, shy] = camShake(t, [T.term], 14);
  const g = fg, { lw } = sheet(g, cam.cx + shx / cam.z, cam.cy + shy / cam.z, cam.z), a = T.seq;
  note(g, 'SEQUENCE · FALCON 1 FLIGHT 1', 140, 150, a + .1, t, 56, { font: TECH, cps: 34 });
  note(g, 'simplified reconstruction, after the Return to Flight Board', 142, 196, T.recon - .3, t, 28, { cps: 40 });
  // drafting order: tanks, lines, pump, engine, then the transducer branch and the pneumatic system
  draw(g, SQ.lox, seg(t, a + .2, a + 1.2), { w: lw(3) }); draw(g, SQ.fuel, seg(t, a + .4, a + 1.4), { w: lw(3) });
  note(g, 'LOX', 420, 335, a + 1.0, t, 40, { font: TECH, align: 'center' }); note(g, 'FUEL', 900, 335, a + 1.2, t, 40, { font: TECH, align: 'center' });
  draw(g, SQ.loxL, seg(t, a + 1.0, a + 2.0), { w: lw(4) }); draw(g, SQ.fuelL, seg(t, a + 1.1, a + 2.1), { w: lw(4) });
  draw(g, circPts(700, 760, 90), seg(t, a + 1.6, a + 2.4), { w: lw(3) });
  if (t > a + 2.4) { g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(2); g.translate(700, 760); g.rotate(twos(t) * (t > T.ignition && t < T.term + .4 ? 6 : 0)); for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -20, 70, -10); g.stroke(); } g.restore(); }
  draw(g, [[700, 850], [700, 880]], seg(t, a + 2.2, a + 2.4), { w: lw(4) });
  draw(g, rectPts(640, 880, 120, 70), seg(t, a + 2.3, a + 2.8), { w: lw(3) }); draw(g, SQ.nozzle, seg(t, a + 2.5, a + 3.0), { w: lw(3) });
  note(g, 'TURBOPUMP', 560, 920, T.pump - .1, t, 30, { align: 'right' });
  note(g, 'ENGINE', 830, 1030, a + 2.9, t, 30);
  draw(g, SQ.xL, seg(t, a + 2.6, a + 3.4), { w: lw(2.6) }); draw(g, SQ.xL2, seg(t, a + 3.2, a + 3.7), { w: lw(2.6) });
  draw(g, rectPts(1360, 530, 120, 80), seg(t, a + 3.5, a + 3.9), { w: lw(2.6) }); note(g, 'PT', 1420, 582, a + 3.8, t, 34, { font: TECH, align: 'center' });
  // the B-nut: a small hex on the transducer line
  const nutPts = Array.from({ length: 7 }, (_, i) => [1240 + Math.cos(i * Math.PI / 3) * 30, 700 + Math.sin(i * Math.PI / 3) * 30]);
  draw(g, nutPts, seg(t, a + 3.4, a + 3.8), { w: lw(3) }); draw(g, circPts(1240, 700, 12, 24), seg(t, a + 3.7, a + 3.9), { w: lw(2) });
  const broken = t > T.line - .15;
  draw(g, broken ? [[1680, 410], [1680, 840], [1338, 840]] : SQ.pneuA, seg(t, a + 3.6, a + 4.4), { w: lw(2.4), dash: [18, 8] }); draw(g, broken ? [[1262, 840], [1120, 840], [1120, 620], [475, 620]] : SQ.pneuB, seg(t, a + 4.2, a + 5.0), { w: lw(2.4), dash: [18, 8] });
  for (const vx of [955, 475]) draw(g, [[vx, 620], [vx, 578]], seg(t, a + 4.9, a + 5.1), { w: lw(2.4), dash: [18, 8] });
  draw(g, circPts(1680, 330, 80), seg(t, a + 3.4, a + 4.0), { w: lw(3) }); note(g, 'He', 1680, 345, a + 3.9, t, 44, { font: TECH, align: 'center' });
  note(g, 'PNEUMATIC SUPPLY', 1780, 300, a + 4.0, t, 30); note(g, '(works the pre-valves)', 1780, 340, a + 4.3, t, 26);
  note(g, 'PNEUMATIC LINE', 1360, 890, a + 4.6, t, 28);
  draw(g, [[1680, 620], [1738, 620]], seg(t, a + 4.6, a + 4.8), { w: lw(2.4) }); draw(g, circPts(1800, 620, 62), seg(t, a + 4.7, a + 5.3), { w: lw(3) });
  note(g, 'PNEUMATIC', 1880, 712, a + 5.2, t, 26); note(g, 'PRESSURE', 1880, 742, a + 5.4, t, 26);
  // the two pre-valves with their actuators; open on "opened", start closing on "began closing"
  const open = eo(seg(t, T.opened - .1, T.opened + .5)) * (1 - eio(seg(t, T.began, T.closing + .8)));
  for (const [vx, ax] of [[420, 450], [900, 930]]) { valve(g, vx, 560, Math.PI / 2 * (1 - open), lw, seg(t, a + 1.6, a + 2.1)); draw(g, rectPts(ax + 25, 545, 50, 32), seg(t, a + 4.8, a + 5.0), { w: lw(2) }); draw(g, [[ax + 25, 561], [vx + 28, 561]], seg(t, a + 4.9, a + 5.0), { w: lw(2) }); }
  if (t > T.pv - .1) { if (t < T.began) note(g, 'PRE-VALVES', 640, 520, T.pv - .1, t, 32, { align: 'center' }); else note(g, 'PRE-VALVES CLOSING', 640, 520, T.began, t, 32, { align: 'center' }); const u = seg(t, T.pv, T.pv + .4); draw(g, [[560, 528], [455, 548]], u, { w: lw(1.4) }); draw(g, [[720, 528], [865, 548]], u, { w: lw(1.4) }); }
  // propellant flows once the valves are open; the flow freezes as they close
  const fa = seg(t, T.opened, T.opened + .4) * (1 - seg(t, T.closing + .4, T.closing + 1.4));
  const run = (Math.min(t, T.closing + .8) - T.opened) * 70;
  flow(g, SQ.loxL.slice(1), t, fa, run, lw); flow(g, SQ.fuelL.slice(1), t, fa, run, lw);
  flow(g, [[900, 700], [1100, 700]], t, fa * .8, run * .6, lw);
  // the leak at the B-nut: droplets fanning out (dashed spray)
  const lk = seg(t, T.leak - .1, T.leak + .3);
  if (lk > 0) { g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(2); g.setLineDash([6, 12]); g.lineDashOffset = -twos(t) * 60;
    for (let i = 0; i < 7; i++) { const an = .2 + i * .22, L1 = (90 + 50 * rnd(i)) * lk; g.beginPath(); g.moveTo(1240 + Math.cos(an) * 30, 700 + Math.sin(an) * 30); g.quadraticCurveTo(1240 + Math.cos(an) * L1 * .7, 700 + Math.sin(an) * L1 * .5, 1240 + Math.cos(an) * L1, 700 + Math.sin(an) * L1 + L1 * .3); g.stroke(); }
    g.restore(); note(g, 'FUEL LEAK', 1390, 790, T.leak, t, 32); }
  note(g, 'B-NUT', 1240, 622, T.leak + .5, t, 30, { align: 'center' });
  if (t > T.inlet - .1) { note(g, 'FUEL-INLET', 1290, 462, T.inlet - .1, t, 28); note(g, 'PRESSURE TRANSDUCER', 1290, 498, T.xdcr - .1, t, 28); }
  // ignition: the engine fires (hatched plume) and lights the leak
  const plume = seg(t, T.ignition, T.ignition + .4) * (1 - eio(seg(t, T.term - .1, T.term + .5)));
  if (plume > 0) { const k = twos(t), Lp = 120 * plume * (1 + .08 * Math.sin(k * 30)); const pl = [[605, 1064], [700 - 30, 1064 + Lp], [700, 1064 + Lp * 1.1], [730, 1064 + Lp], [795, 1064]];
    draw(g, pl, 1, { w: lw(2.4) }); hatch(g, pl, 1, 10, lw(1.4)); }
  const fz = seg(t, T.lit, T.lit + .5), grow = eio(seg(t, T.lit, T.burned + .4));
  if (fz > 0) { const fb = fireBlob(t, grow); g.save(); g.globalAlpha = fz; hatch(g, fb, 1, 9, lw(1.6)); draw(g, fb, 1, { w: lw(2.2), dash: [10, 6], closed: true });
    const k = Math.floor(t * 12); g.strokeStyle = BLUE.line; g.lineWidth = lw(2.4);
    for (let i = 0; i < 6; i++) { const x0 = 1180 + i * 30 + (grow * 30) * (i - 2.5) / 2.5, y0 = 720 + grow * 20, h2 = (50 + 40 * rnd(i + k)) * (.6 + grow * .6); g.beginPath(); g.moveTo(x0 - 8, y0); g.quadraticCurveTo(x0 - 16, y0 - h2 * .6, x0 + (rnd(i + k * 2) - .5) * 20, y0 - h2); g.quadraticCurveTo(x0 + 10, y0 - h2 * .5, x0 + 8, y0); g.stroke(); }
    g.restore(); note(g, 'FIRE', 1060, 820, T.lit, t, 40, { font: TECH }); }
  // T+25: the fire burns through the pneumatic line; the line parts and the two ends droop, gas puffs out
  const brk = eo(seg(t, T.line - .15, T.line + .6));
  if (t > T.burned) { hatch(g, [[1250, 820], [1350, 820], [1350, 860], [1250, 860]], seg(t, T.burned, T.line), 6, lw(2)); }
  if (brk > 0) {
    const sag = brk * 26; draw(g, [[1262, 840], [1282, 840 + sag * .6], [1290, 840 + sag]], 1, { w: lw(2.6) }); draw(g, [[1338, 840], [1318, 840 + sag * .6], [1310, 840 + sag * 1.2]], 1, { w: lw(2.6) });
    for (let i = 0; i < 4; i++) { const age = ((t - T.line) * 1.4 + i * .25) % 1, r = 8 + age * 40; g.save(); g.globalAlpha = (1 - age) * .8; draw(g, circPts(1300 + (i - 1.5) * 18, 860 + sag + age * 30, r, 20), 1, { w: lw(1.6) }); g.restore(); }
    note(g, 'BURNED THROUGH', 1330, 935, T.line, t, 30);
  }
  // the pneumatic gauge: high, then the needle droops on "fell"
  if (t > a + 5.3) { const pr = lerp(.85, .08, eio(seg(t, T.pressure, T.fell + .6))) + (t > T.fell + .6 ? Math.sin((t - T.fell) * 9) * Math.exp(-(t - T.fell - .6) * 4) * .03 : 0), an = Math.PI * .75 + pr * Math.PI * 1.5;
    g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(1.6); for (let i = 0; i <= 8; i++) { const q = Math.PI * .75 + i / 8 * Math.PI * 1.5; g.beginPath(); g.moveTo(1800 + Math.cos(q) * 46, 620 + Math.sin(q) * 46); g.lineTo(1800 + Math.cos(q) * 56, 620 + Math.sin(q) * 56); g.stroke(); }
    g.lineWidth = lw(4); g.lineCap = 'round'; g.beginPath(); g.moveTo(1800, 620); g.lineTo(1800 + Math.cos(an) * 48, 620 + Math.sin(an) * 48); g.stroke(); g.restore();
    if (t > T.fell) note(g, 'PRESSURE FELL', 1880, 590, T.fell, t, 30); }
  // the one red stamp of the act, on "terminated" (screen space)
  g.setTransform(1, 0, 0, 1, 0, 0);
  redStamp(g, 'THRUST TERMINATED', 1330, 800, 66, T.term, t, -.07);
  timeline(g, t);
}
/** the timeline strip along the bottom (screen space): marks drawn on their words, a playhead that travels with the story */
function timeline(g, t) {
  const a = T.seq + .3, y = 950, x0 = 150, x1 = 1770;
  const u = seg(t, a, a + .8); if (u <= 0) return;
  g.save(); g.globalAlpha = u; g.fillStyle = 'rgba(13,30,70,.82)'; g.beginPath(); g.roundRect(110, 888, 1700, 122, 10); g.fill(); g.strokeStyle = BLUE.faint; g.lineWidth = 1.5; g.stroke(); g.restore();
  draw(g, [[x0, y], [x1, y]], seg(t, a + .1, a + 1.1), { w: 2.4 });
  // the break: before T 0 the strip is not to scale
  draw(g, [[690, y - 16], [700, y + 16]], seg(t, a + .9, a + 1.1), { w: 2 }); draw(g, [[704, y - 16], [714, y + 16]], seg(t, a + .9, a + 1.1), { w: 2 });
  note(g, 'not to scale', 702, 914, a + 1, t, 20, { col: BLUE.faint, align: 'center' });
  const XT0 = 780, PX = 24.6;
  const marks = [[330, 'PRE-VALVES OPEN', T.opened], [600, 'IGNITION', T.ignition], [XT0, 'T 0 · LIFTOFF', T.lit], [XT0 + 25 * PX, 'T+25 s', T.t25], [XT0 + 34 * PX, 'T+34 s', T.t34]];
  // the fire band: from the leak to the end of thrust, hatched along the strip
  const fend = t < T.lit ? lerp(330, 600, seg(t, T.leak, T.ignition)) : t < T.t25 ? lerp(600, XT0 + 25 * PX, seg(t, T.lit, T.t25 + .3)) : lerp(XT0 + 25 * PX, XT0 + 34 * PX, seg(t, T.t25 + .3, T.t34 + .2));
  if (t > T.leak) { const band = [[330, y - 14], [fend, y - 14], [fend, y - 4], [330, y - 4]]; hatch(g, band, 1, 6, 1.6); draw(g, band, 1, { w: 1.2, closed: true }); note(g, t < T.lit ? 'leak' : 'leak + fire', 340, y - 22, T.leak, t, 22); }
  for (const [x, lab, tm] of marks) { draw(g, [[x, y - 18], [x, y + 18]], seg(t, tm - .05, tm + .2), { w: 3 }); note(g, lab, x, y + 46, tm, t, 24, { font: TECH, align: 'center', cps: 40 }); }
  // the playhead
  const ph = t < T.opened ? x0 : t < T.ignition ? lerp(330, 600, eio(seg(t, T.opened, T.ignition))) : t < T.lit ? lerp(600, XT0, eio(seg(t, T.ignition, T.lit))) : t < T.t25 ? lerp(XT0, XT0 + 25 * PX, eio(seg(t, T.lit, T.t25))) : lerp(XT0 + 25 * PX, XT0 + 34 * PX, eio(seg(t, T.t25 + .5, T.t34)));
  if (t > T.opened - .3) { const gr = g.createRadialGradient(ph, y, 0, ph, y, 22); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(220,240,255,.9)'); gr.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(ph, y, 22, 0, TAU); g.fill(); }
}

// ================================================================ 5 · DOS: the board's finding, the crack, "probable, not proven"; then the tiny fitting
const CRACK = (() => { const o = [[-150, -60]]; for (let i = 1; i <= 14; i++) o.push([-150 + i * 22, -60 + i * 9 + (rnd(i + 70) - .5) * 26]); return o; })();
const CRACK2 = (() => { const o = [CRACK[6]]; for (let i = 1; i <= 6; i++) o.push([CRACK[6][0] + i * 10 + (rnd(i + 80) - .5) * 12, CRACK[6][1] - i * 16]); return o; })();
const CRACK3 = (() => { const o = [CRACK[10]]; for (let i = 1; i <= 5; i++) o.push([CRACK[10][0] + i * 6 + (rnd(i + 90) - .5) * 12, CRACK[10][1] + i * 18]); return o; })();
function finding(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  const [shx, shy] = camShake(t, [T.unc], 16);
  if (t < T.short) {
    const push = 1 + .04 * seg(t, T.find, T.short);
    hud(g, 'FINDING', 'RETURN TO FLIGHT BOARD');
    g.translate(960 + shx, 540 + shy); g.scale(push, push); g.translate(-960, -540);
    if (t > T.identified - .1) { g.save(); g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.ink; g.globalAlpha = seg(t, T.identified - .1, T.identified + .2); g.fillText('THE BOARD IDENTIFIED:', 112, 210); g.restore(); }
    headline(g, 'MOST PLAUSIBLE', 104, 340, 104, T.most - .05, t);
    headline(g, 'SOURCE OF THE LEAK', 108, 450, 66, T.source, t, INK.ink, INK.pink);
    // the nut, then the magnifier with the crack
    const pop = back(seg(t, T.bnut - .15, T.bnut + .25));
    if (pop > 0) {
      g.save(); g.beginPath(); g.rect(1000, 120, 900, 840); g.clip(); drawNut(g, 1420, 520, .78 * pop, t); g.restore();
      const np = back(seg(t, T.bnut + .1, T.bnut + .45));
      g.save(); g.translate(1420, 870); g.scale(np, np); g.font = "900 40px 'Arial Black', sans-serif"; const pw2 = g.measureText('FAILED ALUMINIUM B-NUT').width + 64; g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-pw2 / 2, -46, pw2, 92, 14); g.fill(); g.fillStyle = INK.paper; g.textAlign = 'center'; g.fillText('FAILED ALUMINIUM B-NUT', 0, 16); g.restore();
    }
    const mg = back(seg(t, T.scc - .2, T.scc + .2), 1.6);
    if (mg > 0) {
      const mx = 1430, my = 470, mr = 280 * mg;
      g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fillStyle = INK.paper; g.fill(); g.clip();
      drawNut(g, mx + 260, my + 230, 2.3, t);
      g.translate(mx, my);
      const cp = seg(t, T.scc + .1, T.scc + 1.4);
      halftone(g, (c) => { c.save(); c.translate(mx, my); c.arc(0, 0, mr, 0, TAU); c.restore(); }, (x, y) => { const lx = x - mx, ly = y - my; let dmin = 1e9; for (const [cx2, cy2] of CRACK) dmin = Math.min(dmin, Math.hypot(lx - cx2, ly - cy2)); return cp * clamp(1 - dmin / 70) * .9; }, INK.ink, 16, .4);
      draw(g, CRACK, cp, { w: 9, col: INK.ink }); draw(g, CRACK2, seg(t, T.scc + .7, T.scc + 1.4), { w: 6, col: INK.ink }); draw(g, CRACK3, seg(t, T.scc + .9, T.scc + 1.6), { w: 5, col: INK.ink });
      g.restore();
      g.save(); g.lineWidth = 14; g.strokeStyle = INK.ink; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = INK.over; g.beginPath(); g.arc(mx + 6, my + 6, mr + 12, 0, TAU); g.stroke(); g.restore();
    }
    if (t > T.scc - .1) { const u = back(seg(t, T.scc - .1, T.scc + .25)); g.font = "900 42px 'Arial Black', sans-serif"; const pw3 = g.measureText('STRESS-CORROSION CRACKING').width + 80; g.save(); g.translate(110 + pw3 / 2, 610); g.scale(u, u); g.fillStyle = INK.pink; g.beginPath(); g.roundRect(-pw3 / 2, -50, pw3, 100, 50); g.fill(); g.fillStyle = INK.paper; g.font = "900 42px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('STRESS-CORROSION CRACKING', 0, 16); g.restore(); }
    if (t > T.mech - .1) { g.save(); g.font = "800 32px Consolas, monospace"; g.fillStyle = INK.ink; g.globalAlpha = seg(t, T.mech - .1, T.mech + .2); g.fillText('= THE LIKELY MECHANISM', 140, 712); g.restore(); }
    stamp(g, 'PROBABLE, NOT PROVEN', 520, 880, 62, T.unc, t, INK.red, -.07);
  } else {
    // in short: a tiny fitting, a big rocket
    const hold = eio(seg(t, T.very - .2, T.scale)) * .22;
    const nx = 560, ny = 600, push = 1 + hold;
    hud(g, 'IN SHORT', 'FALCON 1 · FLIGHT 1');
    g.translate(960 + shx, 540 + shy); g.scale(push, push); g.translate(-lerp(960, nx, hold * 2.5), -lerp(540, ny, hold * 2.5));
    const np = back(seg(t, T.tiny - .1, T.tiny + .3));
    if (np > 0) {
      g.save(); g.beginPath(); g.rect(nx - 150, ny - 60, 300, 120); g.clip(); drawNut(g, nx, ny, .16 * np, t); g.restore();
      g.save(); g.font = "800 30px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.globalAlpha = np > .5 ? 1 : 0; g.fillText('ONE TINY FITTING', nx, ny + 100); g.restore();
      g.save(); g.strokeStyle = INK.ink; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.arc(nx, ny, 64 * np, 0, TAU); g.stroke(); g.restore();
    }
    // fuel drips out of it on "escape"
    if (t > T.escape - .1) for (let i = 0; i < 4; i++) { const age = ((t - T.escape + .1) * .9 + i * .25) % 1, dy = age * age * 170; g.save(); g.globalAlpha = 1 - age * .6; g.fillStyle = INK.pink; g.beginPath(); g.ellipse(nx + 10, ny + 30 + dy, 7, 10, 0, 0, TAU); g.fill(); g.restore(); }
    // the rocket arrives, enormous by comparison
    const rr = eo(seg(t, T.rocket - .2, T.rocket + .6));
    if (rr > 0) {
      const rx = 1250, rb = 900 + (1 - rr) * 900, rs = 1.35;
      halftone(g, (c) => falconPath(c, rx, rb, rs), (x, y) => .3 + .5 * clamp((x - rx + 30) / 70), INK.over, 16, .3);
      g.save(); g.beginPath(); falconPath(g, rx, rb, rs); g.lineWidth = 8; g.strokeStyle = INK.ink; g.lineJoin = 'round'; g.stroke();
      g.fillStyle = INK.ink; g.fillRect(rx - 34, rb - 340 * rs, 68, 40 * rs); g.restore();
      // ...near a running engine: a halftone fire at its base
      const fr = seg(t, T.running - .1, T.running + .3);
      if (fr > 0) { const k = Math.floor(t * 12); halftone(g, (c) => { c.moveTo(rx - 26, rb + 2); for (let i = 0; i <= 8; i++) { const a = i / 8; c.lineTo(rx - 26 + a * 52, rb + 2 + (30 + 40 * rnd(i + k)) * fr * Math.sin(a * Math.PI) + 6); } c.closePath(); }, () => .85, INK.pink, 16, .2); }
      const lp = seg(t, T.rocket + .5, T.rocket + 1.3); if (lp > 0) { const p0 = [nx + 70, ny - 10], p1 = [rx - 30, rb - 40 * rs]; const pts = Array.from({ length: 21 }, (_, i) => { const a = i / 20; return [lerp(p0[0], p1[0], a), lerp(p0[1], p1[1], a) - Math.sin(a * Math.PI) * 120]; }); g.save(); g.setLineDash([12, 10]); draw(g, pts, lp, { w: 4, col: INK.ink }); g.restore(); if (lp >= 1) { g.save(); g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); g.arc(p1[0] + 30, p1[1], 34, 0, TAU); g.stroke(); g.restore(); } }
    }
  }
  grain(g, t);
}

// ================================================================ 6 · DOS: the trade-off on a balance scale
function hexFace(g, x, y, r, fill, shade) {
  g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .55) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r * .55); } g.closePath();
  g.fillStyle = fill; g.fill(); g.fillStyle = shade; g.fillRect(-r * .87, 0, r * 1.74, r * .4); g.lineWidth = 7; g.strokeStyle = INK.ink; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = '#7f8aa0'; g.beginPath(); g.ellipse(0, 0, r * .36, r * .2, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
}
function tradeoff(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  const [shx, shy] = camShake(t, [T.nut], 16);
  const push = 1 + .05 * seg(t, T.scale, T.dusk);
  g.translate(960 + shx, 540 + shy); g.scale(push, push); g.translate(-960, -540);
  hud(g, 'DESIGN NOTE', 'MATERIAL CHOICE');
  headline(g, 'AN IMPORTANT DETAIL', 104, 220, 78, T.important - .1, t);
  headline(g, 'A DESIGN TRADE-OFF', 108, 320, 56, T.trade - .05, t, INK.ink, INK.pink);
  const PX = 760, PY = 430, BL = 360, SL = 230;
  const sIn = back(seg(t, T.scale + .1, T.scale + .6)); if (sIn <= 0) { grain(g, t); return; }
  g.save(); g.translate(PX, 960); g.scale(1, sIn); g.translate(-PX, -960);
  // the stand
  g.fillStyle = INK.ink; g.beginPath(); g.roundRect(PX - 200, 930, 400, 30, 8); g.fill(); g.fillRect(PX - 14, PY, 28, 500);
  // beam angle: the aluminium side rises on "lighter"; it settles with a little overshoot
  const ang = -.2 * back(seg(t, T.lighter - .1, T.lighter + .6), 2.6) + Math.sin(t * 1.3) * .006;
  const ends = [-1, 1].map((s2) => [PX + Math.cos(ang) * BL * s2, PY + Math.sin(ang) * BL * s2]);
  g.save(); g.translate(PX, PY); g.rotate(ang); g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-BL - 20, -14, 2 * BL + 40, 28, 14); g.fill(); g.restore();
  g.fillStyle = INK.hi; g.beginPath(); g.arc(PX, PY, 26, 0, TAU); g.fill(); g.lineWidth = 7; g.strokeStyle = INK.ink; g.stroke();
  const labs = [['ALUMINIUM', '#c8d2e2', '#9aa8c0', T.alu, '$$$', 1.35], ['STAINLESS STEEL', '#8f97a6', '#5f6878', T.alu + .4, '$', .75]];
  ends.forEach(([ex, ey], i) => {
    const [lab, fill, shade, tl, price, ps] = labs[i];
    const sw = Math.sin(t * 2.1 + i) * .02, px = ex + Math.sin(sw) * SL, py = ey + SL;
    g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(ex, ey); g.lineTo(px - 110, py); g.moveTo(ex, ey); g.lineTo(px + 110, py); g.stroke();
    g.fillStyle = INK.ink; g.beginPath(); g.moveTo(px - 140, py); g.lineTo(px + 140, py); g.quadraticCurveTo(px, py + 70, px - 140, py); g.fill();
    hexFace(g, px, py - 30, i ? 70 : 76, fill, shade);
    const lu = back(seg(t, tl - .1, tl + .25));
    if (lu > 0) { g.save(); g.translate(px, py + 110); g.scale(lu, lu); g.font = "900 40px 'Arial Black', sans-serif"; g.textAlign = 'center'; const tw = g.measureText(lab).width; g.fillStyle = i ? INK.ink : INK.over; g.beginPath(); g.roundRect(-tw / 2 - 24, -42, tw + 48, 60, 30); g.fill(); g.fillStyle = INK.paper; g.fillText(lab, 0, 2); g.restore(); }
    // the price tags swing in on "more expensive": aluminium's is the bigger one
    const pu = back(seg(t, T.expensive - .15 + i * .2, T.expensive + .3 + i * .2));
    if (pu > 0) { const swing = Math.sin((t - T.expensive) * 5) * Math.exp(-(t - T.expensive) * 1.6) * .3 + Math.sin(t * 1.7 + i) * .03;
      const s3 = i ? 1 : -1; g.save(); g.translate(PX + Math.cos(ang) * (BL - 180) * s3, PY + Math.sin(ang) * (BL - 180) * s3 + 8); g.rotate(swing); g.scale(pu * ps, pu * ps); g.strokeStyle = INK.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 50); g.stroke(); g.fillStyle = INK.ink; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
      g.fillStyle = INK.hi; g.beginPath(); g.moveTo(-60, 70); g.lineTo(-30, 50); g.lineTo(60, 50); g.lineTo(60, 140); g.lineTo(-60, 140); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
      g.fillStyle = INK.ink; g.font = "900 48px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText(price, 0, 118); g.restore(); }
  });
  if (t > T.lighter) { const u = back(seg(t, T.lighter, T.lighter + .3)); g.save(); g.translate(ends[0][0] - 10, ends[0][1] - 80); g.scale(u, u); g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.over; g.textAlign = 'center'; g.fillText('LIGHTER ↑', 0, 0); g.restore(); }
  g.restore();
  // the bargain bin: not this
  const bu = back(seg(t, T.bin - .2, T.bin + .25));
  if (bu > 0) {
    g.save(); g.translate(1560, 820); g.scale(bu, bu);
    halftone(g, (c) => { c.save(); c.translate(1560, 820); c.scale(bu, bu); c.moveTo(-150, -80); c.lineTo(150, -80); c.lineTo(120, 100); c.lineTo(-120, 100); c.closePath(); c.restore(); }, () => .35, INK.over, 14, .3);
    g.strokeStyle = INK.ink; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-150, -80); g.lineTo(150, -80); g.lineTo(120, 100); g.lineTo(-120, 100); g.closePath(); g.stroke();
    g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-150 + i * 50, -80); g.lineTo(-120 + i * 40, 100); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.save(); g.translate(-90 + i * 36, -92 + (i % 2) * 8); g.rotate(i * .5); g.fillStyle = '#b7c3d6'; g.beginPath(); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; j ? g.lineTo(Math.cos(a) * 20, Math.sin(a) * 20) : g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); } g.closePath(); g.fill(); g.lineWidth = 4; g.stroke(); g.restore(); }
    g.fillStyle = INK.pink; g.beginPath(); g.roundRect(-150, -210, 300, 80, 8); g.fill(); g.fillStyle = INK.paper; g.font = "900 38px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('BARGAIN BIN', 0, -156);
    g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(-80, -130); g.lineTo(-80, -80); g.moveTo(80, -130); g.lineTo(80, -80); g.stroke();
    g.restore();
    stamp(g, 'NOT THIS', 1560, 800, 70, T.nut, t, INK.red, .14);
  }
  // "the environment it was exposed to": a halftone sun and a wave rise in the corner, then the dot wipe
  const eu = eo(seg(t, T.env - .1, T.env + .9));
  if (eu > 0) { halftone(g, (c) => { c.arc(1760, 230, 150 * eu, 0, TAU); }, (x, y) => .55 + .3 * Math.sin(x * .02), INK.hi, 16, .2); }
  dotWipe(g, seg(t, T.dusk - .44, T.dusk));
  grain(g, t);
}

// ================================================================ 7 · CEL: months of salt air at dusk, then the fitting itself
const FLAKES = Array.from({ length: 30 }, (_, i) => { const x = -170 + rnd(i + 300) * 340, y = -130 + rnd(i + 301) * 260, r = 16 + rnd(i + 302) * 26; const pts = Array.from({ length: 7 }, (_, j) => { const a = j / 7 * TAU, rr = r * (.6 + .5 * rnd(i * 7 + j)); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * .8]; }); return { x, y, pts, tf: rnd(i + 303) }; });
function dusk(t) {
  clearGL(); const over = {};
  if (t < T.close) {
    // time-lapse: days roll over the island (noon / dusk / night) until the light settles on dusk
    const tl = seg(t, T.campaign - .3, T.island + .2), ph = (tl * 3 + .25) % 1, settled = tl <= 0 || tl >= 1;
    const dayA = settled ? 0 : Math.max(0, Math.cos(ph * TAU)), night = settled ? 0 : Math.max(0, -Math.cos(ph * TAU)) * .7;
    const K = kf(t, [[T.dusk, { X: 60, D: 300, H: 32 }], [T.close, { X: 80, D: 210, H: 26 }]]); const cam = { ...K, hy: 400 };
    blitPlate(sg, DUSKSEA, 'c', 0, -150, 1); blitPlate(gg, DUSKSEA, 'e', 0, -150, 1);
    if (dayA > 0) { sg.save(); sg.globalAlpha = dayA; blitPlate(sg, ISLAND, 'c', 0, -150, 1); sg.restore(); }
    const m = dayA > .5 ? ISP.noon : ISP.dusk;
    const sa = settled ? -.25 : lerp(-1.2, 1.2, ph);
    omelek(sg, cam, m, t, { fal: dayA > .5 ? FAL.noon : FAL.dusk, shadowAng: Math.PI + sa, shadowLen: settled ? 2.6 : .4 + Math.abs(sa) * 1.6 });
    // waves breaking on the reef and salt spray blowing across the island
    const k = twos(t);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, wx = Math.cos(a) * 300, wz = Math.sin(a) * 160; if (wz > 60 || wz < -60) continue; const [sx, sy, s] = proj(cam, wx, wz), age = ((t * .6 + rnd(i)) % 1); if (s > 12) continue;
      cel(sg, path(Array.from({ length: 8 }, (_, j) => { const b = j / 8 * TAU, r = (1 + age * 3.5) * s; return [sx + Math.cos(b) * r * 1.6, sy - age * 2 * s + Math.sin(b) * r * .7]; })), { f: rgba('#fff2ea', .9 * (1 - age)), s: rgba('#d8b8c8', .9 * (1 - age)), so: [0, -4] }); }
    for (let i = 0; i < 40; i++) { const sp = ((t * (.18 + rnd(i) * .1) + rnd(i + 1)) % 1), x = 2100 - sp * 2400, y = 380 + rnd(i + 2) * 520 + Math.sin(t + i) * 14; airbrush(sg, x, y, 90 + rnd(i + 3) * 120, 10 + rnd(i + 4) * 10, '#ffe8e0', .1 + .08 * rnd(i + 5), 1); }
    if (night > 0) { sg.fillStyle = `rgba(8,6,30,${night})`; sg.fillRect(0, 0, W, H); gg.fillStyle = `rgba(0,0,0,${night})`; gg.fillRect(0, 0, W, H); }
    if (!settled && tl > 0) osd(sg, '▶▶', 120, 110, 56);
    osd(sg, 'OMELEK', 120, 1000, 40);
    over.sat = 1.08;
  } else {
    // the fitting in close-up: salt beads on it, a white crust grows, the anodized coating flakes off
    const push = 1 + .14 * eio(seg(t, T.close, T.chain)); const k = twos(t);
    blitPlate(sg, DUSKSEA, 'c', -300, -260, 1.5); blitPlate(gg, DUSKSEA, 'e', -300, -260, 1.5);
    sg.fillStyle = 'rgba(20,10,40,.35)'; sg.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) airbrush(gg, rnd(i + 60) * W, 200 + rnd(i + 61) * 600, 40 + rnd(i) * 40, 40 + rnd(i) * 40, '#ff9a6a', .25, .6);   // bokeh
    for (const g of [sg, gg]) { g.save(); g.translate(960, 560); g.scale(push, push); }
    // the tube
    cel(sg, [[-1300, -64, 1], [1300, -64, 1], [1300, 64, 1], [-1300, 64, 1]], { f: '#b6bdc8', s: '#6c6f84', so: [0, -22], h: '#f4f0ec', hi: [[[-1300, -50, 1], [1300, -50, 1], [1300, -40, 1], [-1300, -40, 1]]], l: '#2a2236', lw: 4 });
    gg.fillStyle = 'rgba(255,150,90,.35)'; gg.fillRect(-1300, -64, 2600, 8);
    // threads on the right
    sg.strokeStyle = '#4a4a5e'; sg.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = 250 + i * 18; sg.beginPath(); sg.moveTo(x, -82); sg.lineTo(x + 8, 82); sg.stroke(); }
    cel(sg, [[240, -84, 1], [420, -84, 1], [420, 84, 1], [240, 84, 1]], { f: rgba('#9aa2b0', .35), l: '#2a2236', lw: 3 });
    // the nut: three hex faces seen side-on, blue anodized
    const nut = [[-200, -160, 1], [200, -160, 1], [230, -80, 1], [230, 80, 1], [200, 160, 1], [-200, 160, 1], [-230, 80, 1], [-230, -80, 1]];
    const NP = cel(sg, nut, { f: '#3f7cc4', s: '#23497e', sh: [[[-240, 80, 1], [240, 80, 1], [240, 170, 1], [-240, 170, 1]]], h: '#9cc8f2', hi: [[[-200, -160, 1], [200, -160, 1], [216, -120, 1], [-216, -120, 1]]], l: '#141a30', lw: 5 });
    sg.save(); sg.clip(NP);
    sg.fillStyle = '#6aa6e4'; sg.fillRect(-240, -170, 480, 90); sg.fillStyle = '#2a5a9c'; sg.fillRect(-240, 80, 480, 90);
    for (const sx2 of [-1, 1]) { sg.fillStyle = 'rgba(10,20,50,.35)'; sg.beginPath(); sg.ellipse(sx2 * 236, 0, 30, 170, 0, 0, TAU); sg.fill(); }
    sg.strokeStyle = '#141a30'; sg.lineWidth = 3; for (const yy of [-80, 80]) { sg.beginPath(); sg.moveTo(-240, yy); sg.lineTo(240, yy); sg.stroke(); }
    sg.fillStyle = 'rgba(255,170,110,.45)'; sg.fillRect(-200, -160, 400, 10);   // the dusk rim on the top edge
    // revealed metal where flakes have gone: dull grey with pits
    for (const f of FLAKES) { const tf = lerp(T.overcome, T.coating + .3, f.tf); if (t < tf) continue;
      sg.fillStyle = '#8a8e98'; sg.fill(P(f.pts)); sg.fillStyle = '#4a4c58'; for (let j = 0; j < 5; j++) { sg.beginPath(); sg.arc(f.x + (rnd(j + f.x) - .5) * 24, f.y + (rnd(j + f.y) - .5) * 18, 2 + rnd(j) * 3, 0, TAU); sg.fill(); } sg.strokeStyle = '#2a2a38'; sg.lineWidth = 2; sg.stroke(P(f.pts)); }
    // hairline cracks in the coating on "exposure"
    const ck = seg(t, T.exposure, T.overcome);
    if (ck > 0) for (const f of FLAKES) { const tf = lerp(T.overcome, T.coating + .3, f.tf); if (t >= tf) continue; sg.save(); sg.globalAlpha = ck * .45; sg.strokeStyle = '#122040'; sg.lineWidth = 1.4; sg.stroke(P(f.pts)); sg.restore(); }
    // salt crust: white speckles that thicken
    const sc2 = seg(t, T.exposure - .6, T.coating);
    for (let i = 0; i < 420 * sc2; i++) { const c = Math.floor(rnd(i + 499) * 14), x = -220 + rnd(c + 500) * 440 + (rnd(i + 504) - .5) * 60, y = -150 + rnd(c + 501) * 300 + (rnd(i + 505) - .5) * 40; sg.fillStyle = `rgba(250,246,240,${.45 + rnd(i + 502) * .4})`; sg.save(); sg.translate(x, y); sg.rotate(rnd(i) * 3); sg.fillRect(-1, -1, 2 + rnd(i + 503) * 4, 2 + rnd(i + 506) * 3); sg.restore(); }
    sg.restore();
    // flakes peeling away and falling (on twos)
    for (const f of FLAKES) { const tf = lerp(T.overcome, T.coating + .3, f.tf), d = twos(t) - tf; if (d < 0 || d > 1.4) continue;
      sg.save(); sg.translate(f.x + d * 40, f.y + d * d * 500); sg.rotate(d * (rnd(f.x) - .5) * 6); sg.translate(-f.x, -f.y); sg.globalAlpha = 1 - d / 1.4; cel(sg, poly(f.pts), { f: '#3f7cc4', s: '#23497e', so: [3, 3], l: '#141a30', lw: 2 }); sg.restore(); }
    // beads of salt water on the tube
    for (let i = 0; i < 26; i++) { const appear = T.close + rnd(i + 40) * 4; if (t < appear) continue; const x = -900 + rnd(i + 41) * 1800, y = -60 + rnd(i + 42) * 110; if (Math.abs(x) < 250) continue; const r = 5 + rnd(i + 43) * 7;
      sg.fillStyle = 'rgba(220,235,255,.55)'; sg.beginPath(); sg.arc(x, y, r, 0, TAU); sg.fill(); sg.fillStyle = '#ffffff'; sg.beginPath(); sg.arc(x - r * .3, y - r * .3, r * .3, 0, TAU); sg.fill(); }
    for (const g of [sg, gg]) g.restore();
    // spray flying through the frame
    for (let i = 0; i < 26; i++) { const sp = ((k * (.5 + rnd(i) * .4) + rnd(i + 1)) % 1), x = -100 + sp * 2200, y = 120 + rnd(i + 2) * 820 - sp * 160; sg.strokeStyle = `rgba(255,240,235,${.35 + .3 * rnd(i + 3)})`; sg.lineWidth = 2 + rnd(i + 4) * 2; sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x - 50, y + 10); sg.stroke(); }
    over.bloom = .8;
  }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// ================================================================ 8 · BLU: a rocket is a chain of systems
const CH = { ax: 500, bx: 2380, y: 600, sag: 50, n: 9, br: 4 };
const CLAB = ['ENGINE', 'TANKS', 'AVIONICS', 'PUMPS', 'B-NUT', 'VALVES', 'STRUCTURE', 'GUIDANCE', 'STAGING'];
function chainLayout(t) {
  const sp = (CH.bx - CH.ax) / CH.n, mid = (CH.ax + CH.bx) / 2, half = (CH.bx - CH.ax) / 2;
  const before = Array.from({ length: CH.n }, (_, i) => { const x = CH.ax + (i + .5) * sp, y = CH.y + CH.sag * (1 - ((x - mid) / half) ** 2); const slope = -2 * CH.sag * (x - mid) / half ** 2; return [x, y, Math.atan(slope)]; });
  const d = t - T.disable; if (d <= 0) return { L: before, sp };
  // after the break: each half swings down from its anchor, a damped pendulum
  const sw = (th0) => Math.PI / 2 - (Math.PI / 2 - th0) * Math.cos(d * 3.2) * Math.exp(-d * 1.4);
  const thL = sw(.06), thR = Math.PI - sw(.06);
  const Lo = before.map((p, i) => { if (i < CH.br) { const r = (i + .5) * sp * .92; return [CH.ax + Math.cos(thL) * r, CH.y + Math.sin(thL) * r, thL]; } if (i > CH.br) { const r = (CH.n - 1 - i + .5) * sp * .92; return [CH.bx + Math.cos(thR) * r, CH.y + Math.sin(thR) * r, thR]; } return p; });
  return { L: Lo, sp };
}
function linkPts(x, y, a, i, small) { if (small) return Array.from({ length: 7 }, (_, j) => [x + Math.cos(a + j * Math.PI / 3) * 62, y + Math.sin(a + j * Math.PI / 3) * 62]); const rx = 150, ry = 46; if (i % 2 && !small) return Array.from({ length: 5 }, (_, j) => { const q = [[-rx, -11], [rx, -11], [rx, 11], [-rx, 11], [-rx, -11]][j]; return [x + q[0] * Math.cos(a) - q[1] * Math.sin(a), y + q[0] * Math.sin(a) + q[1] * Math.cos(a)]; });
  return circPts(0, 0, 1, 40).map(([cx, cy]) => [x + cx * rx * Math.cos(a) - cy * ry * Math.sin(a), y + cx * rx * Math.sin(a) + cy * ry * Math.cos(a)]); }
function chainScene(t) {
  const cam = kf(t, [[T.chain, { cx: 900, cy: 500, z: 1.12 }], [T.procedures + .6, { cx: 940, cy: 520, z: 1.06 }], [T.chainW - .3, { cx: 1440, cy: 640, z: .74 }], [T.systems + .6, { cx: 1440, cy: 700, z: .76 }], [T.conn + .2, { cx: 1440, cy: 690, z: 1.05 }], [T.whole + .4, { cx: 1440, cy: 840, z: .73 }], [T1, { cx: 1440, cy: 850, z: .72 }]]);
  const g = fg, { lw } = sheet(g, cam.cx, cam.cy, cam.z), a = T.chain;
  note(g, 'LESSONS · FALCON 1 FLIGHT 1', 300, 180, a + .05, t, 56, { font: TECH, cps: 34 });
  // what was fixed: two ticked boxes
  for (const [yy, txt, tm] of [[440, 'hardware changed', T.hardware], [520, 'procedures changed', T.procedures]]) { draw(g, rectPts(560, yy - 40, 46, 46), seg(t, tm - .1, tm + .2), { w: lw(2.4) }); draw(g, [[568, yy - 20], [582, yy - 2], [614, yy - 54]], seg(t, tm + .25, tm + .45), { w: lw(4) }); note(g, txt, 630, yy, tm, t, 52); }
  note(g, 'the harder lesson:', 1440, 360, T.lesson, t, 40, { align: 'center' });
  note(g, 'A ROCKET IS A CHAIN OF SYSTEMS', 1440, 430, T.chainW, t, 52, { font: TECH, align: 'center', cps: 36 });
  // the anchors
  for (const ax of [CH.ax, CH.bx]) { const s2 = ax < 1000 ? -1 : 1; const blk = [[ax, CH.y - 90], [ax + s2 * 70, CH.y - 90], [ax + s2 * 70, CH.y + 90], [ax, CH.y + 90]]; draw(g, [...blk, blk[0]], seg(t, T.rocket2 - .2, T.rocket2 + .4), { w: lw(3) }); hatch(g, blk, seg(t, T.rocket2, T.rocket2 + .6), 12); }
  const { L } = chainLayout(t);
  L.forEach(([x, y, an], i) => {
    const t1 = T.chainW + i * .14, p = seg(t, t1, t1 + .35), small = i === CH.br;
    if (small && t > T.disable) {
      // the broken link: two halves fly apart and fall
      const d = twos(t) - T.disable;
      for (const s2 of [-1, 1]) { const half = circPts(0, 0, 1, 20, s2 > 0 ? -Math.PI / 2 : Math.PI / 2).slice(0, 11).map(([cx, cy]) => [cx * 54, cy * 22]);
        g.save(); g.globalAlpha = clamp(1 - d / 1.2); g.translate(x + s2 * (20 + d * 90), y + d * d * 600); g.rotate(an + s2 * d * 3); draw(g, half, 1, { w: lw(3.4) }); g.restore(); }
      return;
    }
    draw(g, linkPts(x, y, an, i, small), p, { w: lw(small ? 3.4 : 3), closed: false });
    if (small) draw(g, circPts(x, y, 24, 24), p, { w: lw(2.4) });
    else if (i % 2 === 0) draw(g, circPts(0, 0, 1, 40).map(([cx, cy]) => [x + cx * 104 * Math.cos(an) - cy * 16 * Math.sin(an), y + cx * 104 * Math.sin(an) + cy * 16 * Math.cos(an)]), p, { w: lw(2) });
    const vert = Math.abs(Math.sin(an)) > .5;
    note(g, CLAB[i], vert ? x + (x < 1440 ? 60 : -60) : x, vert ? y + 10 : y + 90, t1 + .2, t, small ? 34 : 28, { align: vert ? (x < 1440 ? 'left' : 'right') : 'center', font: TECH });
  });
  // "one small connection": circle it
  if (t > T.one - .1 && t < T.disable + .3) { const [x, y] = L[CH.br]; draw(g, circPts(x, y, 110, 48), seg(t, T.one - .1, T.small + .3), { w: lw(2), dash: [12, 8] }); note(g, 'one small connection', x, y - 140, T.conn, t, 36, { align: 'center' }); }
  if (t > T.whole) note(g, 'the whole vehicle goes with it', 1440, 1400, T.whole, t, 40, { align: 'center' });
}

// ================================================================ the act
export const act = {
  name: 'The Fitting', t0: T0, t1: T1,
  render(t) {
    if (t < T.elev) { card(t); return 'flat'; }
    if (t < T.isl) { elev(t); return 'flat'; }
    if (t < T.lift) { island(t); return 'gl'; }
    if (t < T.seq) { liftoff(t); return 'gl'; }
    if (t < T.find) { sequence(t); return 'flat'; }
    if (t < T.scale) { finding(t); return 'flat'; }
    if (t < T.dusk) { tradeoff(t); return 'flat'; }
    if (t < T.chain) { dusk(t); return 'gl'; }
    chainScene(t); return 'flat';
  },
};

const EV3 = [
  [T0 + .02, 'slap'], [T0 + .45, 'stab'], [T0 + .45, 'music:spy'],
  [T.elev, 'music:blueprint'], [T.elev, 'draw'], [T.tw21, 'draw'], [T.metres, 'pop'],
  [T.isl, 'music:wonder'], [T.isl, 'flash'], [T.boat, 'stab'],
  [T.lift, 'music:tension'], [T.ign, 'ignite'], [T.fire, 'flash'],
  [T.seq, 'music:blueprint'], [T.seq, 'draw'], [T.opened, 'draw'], [T.leak, 'pop'], [T.lit, 'boom'], [T.t25, 'draw'], [T.line, 'boom'],
  [T.fell, 'silence'], [T.t34, 'rise'], [T.term, 'stamp'], [T.term, 'roar_end'],
  [T.find, 'page'], [T.find, 'music:sneak'], [T.bnut - .15, 'pop'], [T.scc - .2, 'pop'], [T.unc, 'stamp'],
  [T.short, 'page'], [T.tiny - .1, 'tick'], [T.rocket - .2, 'pop'],
  [T.scale, 'page'], [T.lighter, 'pop'], [T.expensive - .15, 'pop'], [T.bin - .2, 'pop'], [T.nut, 'stamp'], [T.dusk - .44, 'wipe'],
  [T.dusk, 'music:reflect'], [T.close, 'tick'], [T.overcome, 'tick'],
  [T.chain, 'music:blueprint'], [T.chain, 'draw'], [T.chainW, 'draw'], [T.disable, 'tick'], [T.disable + .05, 'boom'],
];
for (const [tm, ty] of EV3) cue(tm, ty);
