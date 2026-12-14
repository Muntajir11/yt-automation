// Act 4 · Flight Two: the wobble (lines 27-30). SPY card, CEL climb to space, BLU staging contact, BLU slosh loop.
// Also exports the Falcon 1 helpers (cel, blueprint, chapter card) that Act 5 reuses.
import { W, H, ls, w, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, airbrush, vgrad, mix, rgba, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as B from '../st_blue.js';
import * as S from '../st_spy.js';
const { SPACE, EARTH, blitPlate, osd } = C;
const { SPY, piece, circ, cutWord, spc } = S;
const { BLUE, HAND, TECH, draw, note, hatch, dim, balloon, rectPts, circPts } = B;

// ---------------------------------------------------------------- shared helpers (Act 5 imports these)
/** camera keyframes [[t, cx, cy, z], ...] eased between keys */
export function camAt(K, t) {
  if (t <= K[0][0]) return K[0].slice(1);
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const a = K[i - 1], b = K[i], u = eio(seg(t, a[0], b[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; }
  return K[K.length - 1].slice(1);
}
/** camAt for the blueprint sheet, kept inside the sheet so the table never shows */
export function sheetCam(K, t) {
  const [cx, cy, z] = camAt(K, t), mx = 960 / z, my = 540 / z;
  return [clamp(cx, Math.min(mx, B.SHEET.W / 2), Math.max(B.SHEET.W - mx, B.SHEET.W / 2)), clamp(cy, Math.min(my, B.SHEET.H / 2), Math.max(B.SHEET.H - my, B.SHEET.H / 2)), z];
}
/** SPY chapter card: cut-paper numeral on a red disc, the title slapped on, slow push */
export function chapterCard(t, t0, num, word, title, sub) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SPY.ink; g.fillRect(0, 0, W, H);
  const push = 1 + 0.04 * seg(t, t0, t0 + 1.8);
  g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  const sIn = back(seg(twos(t), t0, t0 + 0.3), 1.6), drift = (t - t0) * 14;
  g.save(); g.translate(470 + drift, 560); g.scale(sIn, sIn); g.translate(-470, -560); piece(g, 'a' + num + 'sun', circ(470, 560, 290), SPY.red, { gap: SPY.ink }); g.restore();
  // brass rule that slides in under the title
  const rule = eo(seg(t, t0 + 0.55, t0 + 0.95));
  if (rule > 0) piece(g, 'a' + num + 'rule' + Math.round(rule * 8), () => [[880, 742], [880 + 900 * rule / 1, 738], [880 + 900 * rule, 752], [880, 756]], SPY.mus, { gap: SPY.ink });
  cutWord(g, String(num), 330, 790, 560, t0 + 0.06, t, SPY.paper, SPY.ink);
  cutWord(g, 'ACT ' + word, 884, 410, 54, t0 + 0.2, t, SPY.mus, SPY.ink);
  cutWord(g, title, 876, 610, 168, t0 + 0.3, t, SPY.paper, SPY.ink);
  cutWord(g, sub, 884, 840, 62, t0 + 0.5, t, SPY.mus, SPY.ink);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// Falcon 1 as a cel: nose up, centred at 0,0, about 430 units long, 40 wide
export const F1 = {
  day: { f: '#e9edf3', s: '#8e9ab0', h: '#ffffff', l: '#25304a', band: '#23272f', bell: '#4a4f62', bellS: '#2a2d3a' },
  night: { f: '#9aa3c4', s: '#3a3f60', h: '#ffc89a', l: '#10142a', band: '#13151d', bell: '#3a3f52', bellS: '#1e2030' },
};
export function falconCel(g, m, x, y, rot, s, hot = 0) {
  const hw = 20;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  cel(g, [[-11, 190, 1], [11, 190, 1], [19, 218, 1], [-19, 218, 1]], { f: hot ? mix(m.bell, '#ff6a2a', hot) : m.bell, s: hot ? mix(m.bellS, '#c0401a', hot) : m.bellS, so: [-5, 0], l: m.l, lw: 2.2 });
  const P = cel(g, [[-hw, 190, 1], [-hw, -128, 1], [-hw * .92, -160], [-hw * .62, -190], [0, -213], [hw * .62, -190], [hw * .92, -160], [hw, -128, 1], [hw, 190, 1]],
    { f: m.f, s: m.s, so: [-10, 0], h: m.h, ho: [6, 0], l: m.l, lw: 2.4 });
  g.save(); g.clip(P);
  g.fillStyle = m.band; g.fillRect(-hw - 2, -64, 2 * hw + 4, 44);                     // interstage
  g.fillStyle = rgba(m.l, .55); g.fillRect(-hw - 2, -130, 2 * hw + 4, 2.4);            // fairing seam
  g.fillStyle = rgba(m.l, .25); for (let yy = 10; yy < 190; yy += 46) g.fillRect(-hw - 2, yy, 2 * hw + 4, 1.6);
  g.fillStyle = rgba(m.s, .9); g.fillRect(-hw - 2, -64, 9, 44);
  g.restore();
  g.strokeStyle = m.l; g.lineWidth = 2.4; g.stroke(P);
  g.restore();
}
export function falconStamp(g, x, y, rot, s) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = '#000'; g.fillRect(-23, -215, 46, 436); g.restore(); }
/** single-engine plume from the Merlin exit; spread > 1 widens it in vacuum */
export function falconFlame(g, x, y, rot, s, len, t, a = 1, spread = 1) {
  if (a <= 0) return; const k = twos(t);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = a;
  const L1 = len * (0.92 + 0.1 * Math.sin(k * 37)), wd = 17 * spread;
  const gr = g.createLinearGradient(0, 218, 0, 218 + L1);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#ffe6a0'); gr.addColorStop(.55, '#ff9a4a'); gr.addColorStop(1, 'rgba(255,70,90,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-18, 218); g.quadraticCurveTo(-wd * 2.2, 218 + L1 * .45, 0, 218 + L1); g.quadraticCurveTo(wd * 2.2, 218 + L1 * .45, 18, 218); g.fill();
  g.fillStyle = '#fff6d6'; for (let d = 0; d < 3; d++) { const yy = 240 + d * 30; g.beginPath(); g.moveTo(0, yy - 9); g.lineTo(6, yy); g.lineTo(0, yy + 9); g.lineTo(-6, yy); g.fill(); }
  g.restore();
}

// Falcon 1 in blueprint, local units, R = 80. Stage 2: origin at its aft plane, up is -y. Stage 1: origin at its front rim, down is +y.
export const curve = (f, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
const q = (p, a, b) => clamp((p - a) / (b - a));
const bellX = (y) => 22 + 40 * Math.pow(clamp((y - 24) / 106), 0.7);
export const KESTREL = {
  chamber: rectPts(-22, 0, 44, 24),
  bell: [...curve((y) => [-bellX(y), y], 24, 130, 16), ...curve((y) => [bellX(y), y], 130, 24, 16)],
  exit: [[-62, 130], [62, 130]],
};
export function breakLine(y, x0 = -96, x1 = 96) { return [[x0, y], [-30, y], [-20, y - 16], [-6, y + 16], [4, y], [x1, y]]; }
/** stage 2 (p = draw-on 0..1); broken = cut off at y = -300 with a break line; gimbal = engine angle */
export function stage2(g, lw, p, { broken = false, gimbal = 0, ring = 0 } = {}) {
  const top = broken ? -300 : -420;
  draw(g, [[0, 40], [0, broken ? -330 : -680]], q(p, 0, .3), { w: lw(1.2), dash: [26, 8, 4, 8] });           // centre line
  const ogive = broken ? [] : curve((s) => [-80 * Math.pow(1 - Math.pow(s, 1.8), 0.6), -420 - 220 * s], 0, 1, 18).concat(curve((s) => [80 * Math.pow(1 - Math.pow(s, 1.8), 0.6), -420 - 220 * s], 1, 0, 18));
  draw(g, [[-80, 0], [-80, top], ...ogive, [80, top], [80, 0], [-80, 0]], q(p, .05, .55), { w: lw(3.2) });
  if (broken) draw(g, breakLine(top), q(p, .4, .6), { w: lw(1.6) });
  else draw(g, [[-80, -420], [80, -420]], q(p, .45, .6), { w: lw(1.6) });
  draw(g, curve((x) => [x, -240 - 30 * (1 - (x / 80) ** 2)], -80, 80, 20), q(p, .5, .7), { w: lw(1.6) });   // common bulkhead
  draw(g, curve((x) => [x, -30 + 24 * (1 - (x / 80) ** 2)], -80, 80, 20), q(p, .55, .75), { w: lw(1.6) });  // aft dome
  g.save(); g.rotate(gimbal);
  draw(g, KESTREL.chamber, q(p, .6, .75), { w: lw(2.4) });
  draw(g, KESTREL.bell, q(p, .65, .95), { w: lw(2.8) });
  draw(g, KESTREL.exit, q(p, .9, 1), { w: lw(1.4), dash: [8, 6] });
  g.restore();
  if (ring > 0) draw(g, KESTREL.bell, 1, { w: lw(6), col: `rgba(255,255,255,${ring})` });
}
/** stage 1 with its interstage drawn in section (hatched walls), cut at y = cut; merlin adds the lower section and bell */
export function stage1(g, lw, p, { cut = 520, merlin = false } = {}) {
  draw(g, [[0, -30], [0, merlin ? 700 : cut + 30]], q(p, 0, .3), { w: lw(1.2), dash: [26, 8, 4, 8] });
  for (const sx of [-1, 1]) {
    draw(g, [[sx * 80, 0], [sx * 80, cut]], q(p, .05, .5), { w: lw(3.2) });
    draw(g, [[sx * 72, 0], [sx * 72, 170]], q(p, .1, .45), { w: lw(1.6) });
    draw(g, [[sx * 72, 0], [sx * 80, 0]], q(p, .05, .2), { w: lw(3) });
    const wall = sx < 0 ? [[-80, 0], [-72, 0], [-72, 170], [-80, 170]] : [[72, 0], [80, 0], [80, 170], [72, 170]];
    hatch(g, wall, q(p, .5, .8), 7, lw(1.2));
  }
  draw(g, [[-80, 170], [80, 170]], q(p, .35, .55), { w: lw(1.6) });
  draw(g, curve((x) => [x, 196 - 24 * (1 - (x / 80) ** 2)], -80, 80, 20), q(p, .45, .65), { w: lw(1.6) });
  draw(g, breakLine(cut), q(p, .5, .7), { w: lw(1.6) });
  if (merlin) {
    const y0 = cut + 44;
    draw(g, breakLine(y0), q(p, .55, .75), { w: lw(1.6) });
    for (const sx of [-1, 1]) draw(g, [[sx * 80, y0], [sx * 80, 560]], q(p, .6, .8), { w: lw(3.2) });
    draw(g, [[-80, 560], [80, 560]], q(p, .7, .85), { w: lw(2.4) });
    draw(g, merlinBell(1, 0, 560), q(p, .7, 1), { w: lw(2.8) });
  }
}
/** the Merlin bell below stage 1 (k = scale), from y = 560 (k = 1 units) */
export function merlinBell(k = 1, ox = 0, oy = 0) {
  const bx = (y) => 26 + 46 * Math.pow(clamp((y - 586) / 104), 0.7);
  const P = [[-30, 560], [-30, 586], ...curve((y) => [-bx(y), y], 586, 690, 14), [bx(690), 690], ...curve((y) => [bx(y), y], 690, 586, 14), [30, 586], [30, 560]];
  return P.map(([x, y]) => [ox + x * k, oy + (y - 560) * k]);
}
/** blueprint arrow, drawn on with p; head appears at the end */
export function arrow(g, a, b, p, w = 3, head = 22, col = BLUE.line) {
  if (p <= 0) return; draw(g, [a, b], p, { w, col });
  if (p < .85) return; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.save(); g.translate(b[0], b[1]); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(head * .3, 0); g.lineTo(-head, -head * .5); g.lineTo(-head * .7, 0); g.lineTo(-head, head * .5); g.closePath(); g.fill(); g.restore();
}
/** dashed exhaust lines below an engine exit at (0, y0), half-width hw */
export function plume(g, lw, y0, hw, len, t, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = BLUE.line; g.lineWidth = lw(1.6); g.setLineDash([22, 14]); g.lineDashOffset = -t * 160;
  for (const f of [-1, -.45, 0, .45, 1]) { g.beginPath(); g.moveTo(f * hw * .9, y0 + 6); g.lineTo(f * hw * 2.3, y0 + len); g.stroke(); }
  g.restore();
}
export const rotP = ([x, y], cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };

// ---------------------------------------------------------------- Act 4 timing
const t0 = ls(27) - 0.6, t1 = ls(31) - 0.6;
const T = {
  cardEnd: w(27, 'march') - 0.15, march: w(27, 'march'), space: w(27, 'space'), orbit: w(27, 'orbit'),
  b1: ls(28) - 0.22, staging: w(28, 'staging'), first: w(28, 'first'), contacted: w(28, 'contacted'), engine: w(28, 'engine'), bell: w(28, 'bell'),
  contact: w(28, 'contact'), disturbed: w(28, 'disturbed'), sensitive: w(28, 'sensitive'),
  osc: w(29, 'oscillating'), prop: w(29, 'propellant'), sloshed: w(29, 'sloshed'), lox: w(29, 'liquidoxygen'), control: w(29, 'control'),
  struggled: w(29, 'struggled'), grew: w(29, 'grew'), starved: w(29, 'starved'), shut: w(29, 'shut'),
  fix: w(30, 'fix'), baffles: w(30, 'baffles'), csys: w(30, 'controlsystem'), lesson: w(30, 'lesson'), liquid: w(30, 'liquid'),
  tank: w(30, 'tank', 2), motion: w(30, 'motion'), ctrl: w(30, 'control'), interact: w(30, 'interact'), amplified: w(30, 'amplified'),
  small: w(30, 'small'), disturbance: w(30, 'disturbance'),
};

// ---------------------------------------------------------------- line 27: CEL, climbing to space
function cel27(t) {
  sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0);
  const u = seg(t, T.cardEnd, T.b1), sp = eio(seg(t, T.space - 0.7, T.space + 1.1));
  vgrad(sg, 0, 0, W, H, [[0, '#0a1a4e'], [.55, '#1e4796'], [1, '#6a98d8']]);
  gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H);
  const zc = 1 + 0.07 * eio(u);
  for (const g of [sg, gg]) { g.translate(W / 2, H / 2); g.scale(zc, zc); g.translate(-W / 2, -H / 2); }
  if (sp > 0) { sg.save(); sg.globalAlpha = sp; blitPlate(sg, SPACE, 'c', (t - T.cardEnd) * 6, 0, 1.0); sg.restore(); gg.save(); gg.globalAlpha = sp; blitPlate(gg, SPACE, 'e', (t - T.cardEnd) * 6, 0, 1.0); gg.restore(); }
  // thin cloud streaks stream down past the climbing rocket, gone by space
  if (sp < 1) for (let i = 0; i < 16; i++) { const y = ((twos(t) * 340 + rnd(i) * 1500) % 1500) - 220, x = rnd(i + 20) * W * 1.1 - 80; airbrush(sg, x, y, 240 + rnd(i + 3) * 320, 14 + rnd(i + 5) * 18, '#e6efff', .32 * (1 - sp), .85); }
  const ey = eio(seg(t, T.space - .3, T.orbit + .7));
  if (ey > 0) { const oy = lerp(-780, -300, ey); blitPlate(sg, EARTH, 'c', -200 + (t - T.space) * 14, oy, 1.0); blitPlate(gg, EARTH, 'e', -200 + (t - T.space) * 14, oy, 1.0); }
  // the rocket: held cel, tiny wobble on twos; pitching over as it climbs
  const k = twos(t), x = lerp(840, 1000, eio(u)), y = lerp(600, 470, eio(u)) + Math.sin(k * 1.7) * 3, rot = lerp(.14, .36, eio(u)), s = 1.12;
  const spread = 1 + 1.4 * sp;
  falconFlame(gg, x, y, rot, s, 330 + 90 * sp, t, 1, spread); falconFlame(sg, x, y, rot, s, 260 + 70 * sp, t, .85, spread);
  falconCel(sg, F1.day, x, y, rot, s); falconStamp(gg, x, y, rot, s);
  // sunlight band sliding along the body
  const band = ((t - T.cardEnd) * .35) % 1; sg.save(); sg.translate(x, y); sg.rotate(rot); sg.scale(s, s); sg.fillStyle = 'rgba(255,255,255,.35)'; sg.fillRect(-20, -210 + band * 400, 40, 14); sg.restore();
  sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0);
  if (t > T.march) osd(sg, 'MAR.21 2007', 1440, 1000);
  if (t > T.space) osd(sg, 'SPACE: YES', 120, 130);
  if (t > T.orbit) osd(sg, 'ORBIT: NO', 120, 200, 46, '#ffb4a4');
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { power: clamp((t - T.cardEnd) / .25), halo: .3 });
}

// ---------------------------------------------------------------- lines 28-30: BLU, staging contact, slosh loop, the fix
const X0 = 760, Y0 = 900;                 // separation plane of the rocket on the sheet
const DC = { x: 1320, top: 610, bot: 1000, R: 180, dh: 60, yL: 820 };   // detail A: the LOX tank, 2.4x
const CH = { x0: 1720, x1: 2640, ya: 650, aa: 105, yt0: 950, yt1: 860, span: 5.5 };   // strip chart
const LP = { x: 2140, y: 800, r: 230 };   // the loop diagram
const OM = TAU / 1.45;
const K4 = [
  [T.b1, 1000, 860, 0.72], [T.staging + 0.2, 880, 900, 0.8], [T.first, 800, 940, 1.1], [T.contacted + 0.35, 760, 975, 1.6], [T.bell + 0.5, 760, 975, 1.66],
  [T.disturbed + 0.2, 800, 820, 1.05], [T.sensitive + 0.4, 860, 790, 0.9], [T.osc - 0.3, 1000, 780, 0.85], [T.sloshed - 0.4, 1140, 800, 0.95],
  [T.lox + 0.5, 1300, 830, 1.38], [T.control - 0.2, 1340, 830, 1.28], [T.control + 1.0, 1700, 800, 0.82], [T.grew, 1700, 800, 0.82],
  [T.starved + 0.2, 1320, 900, 1.45], [T.shut - 0.5, 1390, 860, 1.2], [T.shut + 0.4, 1700, 800, 0.84], [T.fix + 0.5, 1540, 800, 0.9],
  [T.baffles - 0.3, 1320, 830, 1.38], [T.csys + 0.6, 1160, 820, 0.98], [T.lesson + 0.3, 1240, 810, 0.95], [T.lesson + 1.8, 1740, 820, 0.9],
  [T.motion, 1960, 820, 1.04], [T.amplified, 2080, 810, 1.14], [t1, 2120, 800, 1.2],
];
// the oscillation: amplitude grows from "oscillating" to beyond full at "starved"; after the fix it starts moderate and dies away
const grow = (x) => 0.1 * Math.exp(Math.log(10) * (x - T.osc) / (T.starved - T.osc));
function amp(x) {
  if (x < T.osc) return 0;
  if (x < T.shut) return Math.min(1.25, grow(x)) * seg(x, T.osc, T.osc + .3);
  if (x < T.fix) return Math.min(1.25, grow(T.shut)) * Math.exp(-(x - T.shut) * 1.3);
  return 0.55 * seg(x, T.fix, T.fix + .8) * (x < T.baffles + .3 ? 1 : Math.exp(-(x - T.baffles - .3) / 1.0));
}
const att = (x) => amp(x) * Math.sin(OM * (x - T.osc));
const thrust = (x) => x < T.starved - .2 ? 1 : x < T.shut ? 1 - .55 * seg(x, T.starved - .2, T.shut) * (.5 + .5 * Math.sin(x * 29)) : x < T.shut + .25 ? lerp(.5, 0, seg(x, T.shut, T.shut + .25)) : 0;
const kick = (x) => x < T.contacted ? 0 : -0.06 * Math.exp(-(x - T.contacted) * .9) * Math.sin((x - T.contacted) * 2.6 + .4);
// stage 2's attitude (radians) and the engine's gimbal; before the fix the engine lags (struggles), after it leads (damps)
function stage2Pose(t) {
  const fixed = t >= T.fix, A = amp(t), ph = OM * (t - T.osc);
  const th = kick(t) + 0.14 * A * Math.sin(ph) * (t < T.shut ? 1 : 1);
  const gim = (fixed ? -0.22 * A * Math.sin(ph - 0.3) : -0.18 * A * Math.sin(ph - 1.5)) * (t > T.shut && !fixed ? 0 : 1);
  return { th, gim };
}
function tankPts(cx, top, bot, R, dh) {
  return [[cx - R, top], [cx - R, bot], ...curve((s) => [cx - R * Math.cos(s), bot + dh * Math.sin(s)], 0, Math.PI, 24), [cx + R, top], ...curve((s) => [cx + R * Math.cos(s), top - dh * Math.sin(s)], 0, Math.PI, 24)];
}
function blu28(t) {
  const g = fg, [cx, cy, z] = sheetCam(K4, t);
  // camera bump on contact
  const bump = t > T.contacted && t < T.contacted + .4 ? (1 - seg(t, T.contacted, T.contacted + .4)) ** 2 * 10 : 0;
  const { lw } = B.sheet(g, cx + (rnd(Math.floor(t * 30)) - .5) * bump, cy + (rnd(Math.floor(t * 30) + 5) - .5) * bump, z);
  B.titleBlock(g, 'FALCON 1 · FLIGHT 2', 'staging and slosh · simplified reconstruction', T.b1 + .1, t);
  const p0 = seg(t, T.b1 + .05, T.staging + .9);
  // stage 1 drops away with a sideways drift: its rim reaches the bell's exit lip (contact at x = -62, y = 130)
  const sep = eio(seg(t, T.first - .1, T.contacted));
  const after = seg(t, T.contacted + .3, T.contacted + 3.4);
  const d1 = 128 * sep + 1100 * after * after, e1 = 12 * sep + 40 * after, r1 = 0.22 * after * after;
  const s1a = 1 - seg(t, T.contacted + 2.4, T.contacted + 3.4);
  if (s1a > 0) { g.save(); g.globalAlpha = s1a; g.translate(X0 + e1, Y0 + d1); g.translate(0, 450); g.rotate(r1); g.translate(0, -450); stage1(g, lw, p0); if (t > T.contacted) note(g, 'stage 1 rim', 100, 120, T.contacted + .5, t, 32); g.restore(); }
  // stage 2, rocking about its centre of mass
  const { th, gim } = stage2Pose(t), CG = [X0, Y0 - 250];
  // stage 2 lights after separation, sputters while starved, stops at "shut", runs again after the fix
  const thr = t < T.fix ? thrust(t) * seg(t, T.contacted + 2.0, T.contacted + 2.4) : seg(t, T.fix + .3, T.fix + .8);
  g.save(); g.translate(CG[0], CG[1]); g.rotate(th); g.translate(0, 250);
  const ring = t > T.engine - .1 && t < T.bell + .9 ? .5 + .4 * Math.sin((t - T.engine) * 9) : 0;
  stage2(g, lw, p0, { gimbal: gim, ring });
  g.save(); g.rotate(gim); plume(g, lw, 130, 62, 380, t, thr); g.restore();
  // detail circle A around the LOX tank
  const pA = seg(t, T.prop - .1, T.prop + .6);
  if (pA > 0) { draw(g, circPts(0, -130, 125), pA, { w: lw(2), dash: [12, 9] }); if (pA >= 1) note(g, 'A', 104, -230, T.prop + .5, t, 44, { font: TECH }); }
  if (t > T.struggled - .2 && t < T.lesson) {   // the engine pushes back: a curved arrow at the bell
    const pa = seg(t, T.struggled - .2, T.struggled + .5), dir = Math.sign(gim) || 1;
    draw(g, curve((s) => [Math.sin(s) * 120, 70 + Math.cos(s) * 70], -0.9, 0.9, 16), pa, { w: lw(2) });
    note(g, t < T.fix ? 'engine steers' : 'engine damps', 138, 120, T.struggled + .3, t, 30);
    void dir;
  }
  g.restore();
  // the parts, called out while the drawing goes down
  if (t < T.contacted + .2) {
    const pb = seg(t, T.staging - .2, T.staging + .6), pc = seg(t, T.staging + .3, T.staging + 1.1);
    balloon(g, X0 + 300, Y0 - 470, X0 + 80, Y0 - 330, 1, pb); note(g, 'stage 2', X0 + 345, Y0 - 458, T.staging + .4, t, 40);
    balloon(g, X0 + 300, Y0 + 320, X0 + 80, Y0 + 300, 2, pc); note(g, 'stage 1', X0 + 345, Y0 + 332, T.staging + .9, t, 40);
  }
  // separation labels on line 28
  if (t > T.contacted - .05 && t < T.osc - .5) {
    const P = rotP([X0 - 62, Y0 + 130], CG[0], CG[1], th);
    const fl = seg(t, T.contacted, T.contacted + .5);
    g.save(); g.strokeStyle = `rgba(255,255,255,${(1 - fl) * .9})`; g.lineWidth = lw(3); g.beginPath(); g.arc(P[0], P[1], 12 + 70 * eo(fl), 0, TAU); g.stroke(); g.restore();
    const pb = seg(t, T.contacted, T.contacted + .7);
    draw(g, [[P[0] - 8, P[1] + 4], [P[0] - 150, P[1] + 120]], pb, { w: lw(1.6) });
    if (pb > .6) {
      const u = back(seg(t, T.contacted + .4, T.contacted + .75));
      g.save(); g.translate(P[0] - 240, P[1] + 160); g.scale(u, u); g.strokeStyle = BLUE.line; g.lineWidth = lw(2.6); g.beginPath(); g.roundRect(-110, -40, 220, 80, 40); g.stroke();
      g.fillStyle = 'rgba(231,240,249,.12)'; g.fill(); g.font = `bold 40px ${TECH}`; g.fillStyle = BLUE.line; g.textAlign = 'center'; g.fillText('CONTACT', 0, 14); g.restore();
    }
    note(g, 'stage 2 engine bell', X0 + 120, Y0 + 70, T.bell - .3, t, 32);
    if (t > T.bell - .3) draw(g, [[X0 + 115, Y0 + 60], [X0 + 60, Y0 + 80]], seg(t, T.bell - .3, T.bell + .1), { w: lw(1.4) });
    // the disturbance: a curved arrow round stage 2
    const pd = seg(t, T.disturbed - .1, T.disturbed + .6);
    if (pd > 0) { const arc = curve((s) => [CG[0] + Math.cos(s) * 210, CG[1] + Math.sin(s) * 210], -2.6, -1.9, 12); draw(g, arc, pd, { w: lw(2.6) }); if (pd >= 1) arrow(g, arc[10], arc[12], 1, lw(2.6), 22); }
    note(g, 'a nudge at the worst moment', X0 + 170, Y0 - 520, T.sensitive - .2, t, 36);
  }
  // line 29: the oscillation
  if (t > T.osc - .2 && t < T.fix) note(g, 'upper stage begins to rock', X0 + 150, Y0 - 560, T.osc - .2, t, 34);
  detailA(g, lw, t);
  chart(g, lw, t);
  loopDiagram(g, lw, t);
  if (t > T.shut && t < T.fix - .1) B.redStamp(g, 'EARLY SHUTDOWN', CH.x0 + 620, 790, 62, T.shut, t, -0.08);
}
function detailA(g, lw, t) {
  const pD = seg(t, T.prop + .2, T.sloshed + .2); if (pD <= 0) return;
  const { x, top, bot, R, dh, yL } = DC, { th } = stage2Pose(t), CG = [X0, Y0 - 250];
  // leader from circle A to the detail
  const A0 = rotP([X0 + 125, Y0 - 130], CG[0], CG[1], th);
  draw(g, [A0, [x - R - 30, top - 20]], seg(t, T.prop + .2, T.prop + .7), { w: lw(1.2), dash: [8, 8] });
  note(g, 'DETAIL A · LOX TANK, CUTAWAY', x - R - 10, top - dh - 40, T.prop + .5, t, 30, { font: TECH });
  const tp = tankPts(x, top, bot, R, dh);
  // the liquid (only once the outline is closed)
  const lq = seg(t, T.sloshed - .4, T.sloshed + .2);
  if (lq > 0) {
    const A = amp(t), ph = OM * (t - T.osc) - 0.7;
    const phi = 0.42 * A * Math.sin(ph);
    const dip = 250 * eio(seg(t, T.starved - .5, T.starved + .9)) * (1 - eio(seg(t, T.shut + .2, T.fix + .6)));
    const surf = curve((xx) => [x + xx, yL + Math.tan(phi) * xx + (4 + 10 * A) * Math.sin(xx * .045 - t * 6) + dip * Math.exp(-((xx / (R * .3)) ** 2))], -R - 30, R + 30, 48);
    const poly = [...surf, [x + R + 30, bot + dh + 400], [x - R - 30, bot + dh + 400]];
    g.save(); g.globalAlpha = lq; g.beginPath(); tp.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.clip();
    g.fillStyle = 'rgba(231,240,249,.13)'; g.beginPath(); poly.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill();
    hatch(g, poly, 1, 13, lw(1.3));
    g.strokeStyle = BLUE.line; g.lineWidth = lw(2.6); g.beginPath(); surf.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
    g.restore();
    note(g, 'LOX', x - R + 26, bot + 10, T.lox, t, 48, { font: TECH });
    note(g, 'gas', x - 30, top + 60, T.lox + .4, t, 34);
  }
  draw(g, tp, pD, { w: lw(3.2), closed: true });
  // the outlet and feed line to the engine
  const po = seg(t, T.sloshed, T.sloshed + .6);
  for (const sx of [-1, 1]) draw(g, [[x + sx * 16, bot + dh - 2], [x + sx * 16, bot + dh + 170]], po, { w: lw(2.2) });
  note(g, 'to the engine', x + 34, bot + dh + 90, T.sloshed + .5, t, 28);
  // starvation: gas bubbles ride down the feed line
  const st = seg(t, T.starved - .2, T.starved + .4) * (1 - seg(t, T.shut, T.shut + .6));
  if (st > 0) {
    g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(2); g.globalAlpha = st;
    for (let i = 0; i < 7; i++) { const yy = bot + dh + ((t * 140 + i * 29) % 170), r = 4 + rnd(i) * 5; g.beginPath(); g.arc(x + (rnd(i + 3) - .5) * 12, yy, r, 0, TAU); g.stroke(); }
    g.restore();
    note(g, 'gas reaches the engine feed', x - 34, bot + dh + 90, T.starved + .1, t, 30, { align: 'right' });
  }
  // the fix: ring baffles in section
  const bf = [690, 780, 870];
  bf.forEach((yb, i) => {
    const pb = seg(t, T.baffles - .15 + i * .14, T.baffles + .35 + i * .14); if (pb <= 0) return;
    for (const sx of [-1, 1]) { const x0 = x + sx * R, x1 = x + sx * (R - 62), pts = [[x0, yb - 7], [x1, yb - 7], [x1, yb + 7], [x0, yb + 7]]; draw(g, pts, pb, { w: lw(2.2), closed: true }); hatch(g, pts, pb, 6, lw(1.2)); }
  });
  if (t > T.baffles) { draw(g, [[x + R - 40, 880], [x + R + 60, 1080]], seg(t, T.baffles + .2, T.baffles + .6), { w: lw(1.4) }); note(g, 'slosh baffles', x + R + 50, 1120, T.baffles + .5, t, 36); }
}
function chart(g, lw, t) {
  const { x0, x1, ya, aa, yt0, yt1, span } = CH;
  // the first recording runs control -> fix; the second (after the fix) from fix -> lesson
  const second = t >= T.fix, start = second ? T.fix + .25 : T.control - .2;
  const vis = second ? seg(t, T.fix + .1, T.fix + .5) * (1 - seg(t, T.lesson, T.lesson + .6)) : seg(t, T.control - .3, T.control + .3) * (1 - seg(t, T.fix - .25, T.fix + .05));
  if (vis <= 0) return;
  g.save(); g.globalAlpha = vis;
  const pa = seg(t, start - .1, start + .6);
  draw(g, [[x0, ya - aa - 30], [x0, yt0 + 20]], pa, { w: lw(2) });
  draw(g, [[x0, ya], [x1, ya]], pa, { w: lw(1.2), dash: [6, 10] });
  draw(g, [[x0, yt0], [x1, yt0]], pa, { w: lw(1.6) });
  // moving grid: the paper scrolls left
  g.strokeStyle = BLUE.faint; g.lineWidth = lw(1);
  const gx = 120, off = ((t - start) * (x1 - x0) / span) % gx;
  for (let xx = x1 - off; xx > x0; xx -= gx) { g.beginPath(); g.moveTo(xx, ya - aa - 20); g.lineTo(xx, yt0 + 10); g.stroke(); }
  note(g, 'ATTITUDE', x0 + 14, ya - aa - 36, start + .2, t, 26, { font: TECH });
  note(g, 'ENGINE THRUST', x0 + 14, yt1 - 22, start + .4, t, 26, { font: TECH });
  note(g, second ? 'after the fix' : 'control system vs slosh', x1, ya - aa - 36, start + .6, t, 30, { align: 'right' });
  // the traces
  const tr = (fn, y0, k, scale) => { const P = []; for (let xx = x0; xx <= x1; xx += 4) { const tau = t - (x1 - xx) / (x1 - x0) * span; if (tau < start) continue; P.push([xx, y0 - fn(tau) * scale * k]); } return P; };
  const attF = (tau) => clamp(att(tau), -1.12, 1.12);
  const thrF = (tau) => second ? 1 : thrust(tau);
  const A = tr(attF, ya, 1, aa), Th = tr(thrF, yt0, 1, yt0 - yt1);
  for (const [P, wd] of [[A, 3.2], [Th, 2.6]]) { if (P.length < 2) continue; g.strokeStyle = BLUE.line; g.lineWidth = lw(wd); g.lineJoin = 'round'; g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); }
  // pen nibs at the right edge
  for (const P of [A, Th]) { if (!P.length) continue; const [hx, hy] = P[P.length - 1]; const gr = g.createRadialGradient(hx, hy, 0, hx, hy, 18); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, 18, 0, TAU); g.fill(); }
  g.restore();
}
function loopDiagram(g, lw, t) {
  if (t < T.lesson + .8) return;
  const { x, y, r } = LP;
  const nodes = [[-Math.PI / 2, 'TANK', T.lesson + .9], [Math.PI / 6, 'MOTION', T.motion - .5], [5 * Math.PI / 6, 'CONTROL', T.ctrl - .4]];
  const pos = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  // the pulse: a small disturbance amplified around the loop, then it settles (the fix)
  const gr = seg(t, T.amplified - .3, T.disturbance + .2), settle = 1 - eio(seg(t, T.disturbance + .5, t1 - .1));
  const pulse = gr * settle;
  const arcs = [[nodes[0][0] + .42, nodes[1][0] - .42, T.tank], [nodes[1][0] + .42, nodes[2][0] - .42, T.motion + .2], [nodes[2][0] + .42, nodes[0][0] + TAU - .42, T.interact - .1]];
  arcs.forEach(([a0, a1, ts], i) => {
    const P = curve((a) => pos(a), a0, a1, 30), p = seg(t, ts, ts + .7);
    if (pulse > 0) { g.save(); g.shadowColor = 'rgba(200,230,255,.95)'; g.shadowBlur = 30 * pulse; draw(g, P, p, { w: lw(3 + 4 * pulse) }); g.restore(); }
    draw(g, P, p, { w: lw(3) });
    if (p >= 1) arrow(g, P[27], P[30], 1, lw(3), 26 + 8 * pulse);
    void i;
  });
  nodes.forEach(([a, lab, ts], i) => {
    const [nx, ny] = pos(a), p = seg(t, ts, ts + .6); if (p <= 0) return;
    const hi = (lab === 'TANK' && t > T.tank - .1 && t < T.tank + .8) || (lab === 'MOTION' && t > T.motion - .1 && t < T.motion + .8) || (lab === 'CONTROL' && t > T.ctrl - .1 && t < T.ctrl + .8);
    const bw = 250, bh = 96;
    if (hi) { g.save(); g.fillStyle = 'rgba(231,240,249,.16)'; g.beginPath(); g.roundRect(nx - bw / 2, ny - bh / 2, bw, bh, 18); g.fill(); g.restore(); }
    draw(g, rectPts(nx - bw / 2, ny - bh / 2, bw, bh), p, { w: lw(hi ? 3.6 : 2.4) });
    note(g, lab, nx, ny + 15, ts + .3, t, 44, { font: TECH, align: 'center' });
    void i;
  });
  // the small disturbance enters at the tank: a little wave mark
  if (t > T.small - .2) { const p = seg(t, T.small - .2, T.small + .3); draw(g, curve((s) => [x - 70 + s * 140, y - r - 90 + Math.sin(s * TAU * 2) * 10], 0, 1, 24), p, { w: lw(2.4) }); note(g, 'small disturbance', x, y - r - 120, T.small, t, 30, { align: 'center' }); }
  if (pulse > 0) {
    const a = -Math.PI / 2 + (t - T.amplified + .3) * 2.7, [px, py] = pos(a), rr = 10 + 26 * pulse;
    const gg2 = g.createRadialGradient(px, py, 0, px, py, rr * 2.2); gg2.addColorStop(0, 'rgba(255,255,255,.95)'); gg2.addColorStop(1, 'rgba(160,210,255,0)');
    g.fillStyle = gg2; g.beginPath(); g.arc(px, py, rr * 2.2, 0, TAU); g.fill();
  }
  note(g, 'a loop that can amplify', x, y + 30, T.interact + .4, t, 34, { align: 'center' });
}

// ---------------------------------------------------------------- the act
export const act = {
  name: 'Flight Two', t0, t1,
  render(t) {
    if (t < T.cardEnd) { chapterCard(t, t0, 4, 'FOUR', 'SO CLOSE', 'TO ORBIT'); return 'flat'; }
    if (t < T.b1) { cel27(t); return 'gl'; }
    blu28(t); return 'flat';
  },
};
for (const [tt, ty] of [
  [t0 + .02, 'stab'], [t0 + .06, 'slap'], [t0 + .3, 'slap'], [t0 + .75, 'slap'], [T.cardEnd, 'music:tension'], [T.space - 1.2, 'rise'], [T.space, 'pop'], [T.orbit, 'pop'],
  [T.b1, 'page'], [T.b1 + .05, 'music:blueprint'], [T.b1 + .1, 'draw'], [T.contacted, 'tick'], [T.contacted + .4, 'pop'], [T.disturbed, 'draw'],
  [T.osc, 'draw'], [T.prop, 'draw'], [T.sloshed, 'draw'], [T.control - .2, 'draw'], [T.grew, 'rise'], [T.shut, 'stamp'], [T.shut + .05, 'silence'],
  [T.fix, 'music:blueprint'], [T.fix + .1, 'draw'], [T.baffles, 'draw'], [T.liquid, 'draw'], [T.tank, 'draw'], [T.interact, 'draw'], [T.amplified - .8, 'rise'],
]) cue(tt, ty);
