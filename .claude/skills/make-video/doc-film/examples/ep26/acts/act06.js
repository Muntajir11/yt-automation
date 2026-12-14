// Act 6 · The Fourth Attempt (lines 38-43). Dawn on Omelek, the launch, orbit (the film's peak), RatSat, the money.
import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
const { SPACE, EARTH, speedLines, blitPlate, osd } = C;
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc } = S;

const T = {
  t0: ls(38) - 0.6, t1: ls(44) - 0.6,
  A: w(38, '2008'),                                        // card -> dawn wide
  tight: w(39, 'this'), low: w(39, 'it'),                  // close on the rocket, then the rim-lit medium
  B: ls(40) - 0.1, date: w(40, 'september'), ign: w(40, 'falcon'), lift: w(40, 'lifted'),
  climb: w(40, 'first'), sep: w(40, 'separation'), ign2: w(40, 'ignited'), orbit: w(40, 'orbit'),
  fire: w(40, 'fire'), reunion: w(40, 'reunion'), seq: w(40, 'sequence'), seco: w(40, 'do'),
  peak: ls(41) - 0.1, sun: w(41, 'orbit'), first: w(41, 'first'),
  D: ls(42) - 0.1, ratsat: w(42, 'ratsat'), mass: w(42, 'mass'), oper: w(42, 'operational'), satl: w(42, 'satellite'),
  calc: w(42, 'calculated'), lump: w(42, 'lump'), award: w(42, 'award'), pres: w(42, 'presentation'),
  job: w(42, 'its'), prove: w(42, 'prove'), put: w(42, 'put'), inorbit: w(42, 'orbit', 2),
  E: ls(43) - 0.1, crossed: w(43, 'crossed'), thr: w(43, 'threshold'), still: w(43, 'still'), biz: w(43, 'business'), alive: w(43, 'alive'),
};

// ---------- Falcon 1 as a cel: nose up, local origin = middle of the full stack, 440 units tall, 38 wide ----------
const F1 = {
  dawn: { f: '#f4e2d8', s: '#a07c9c', h: '#fff6ea', l: '#3a2a44', k: '#231b2a', kS: '#120c18', b: '#5a5068', bS: '#2e2838' },
  day: { f: '#eef1f6', s: '#9aa4bc', h: '#ffffff', l: '#2a3248', k: '#1c1e28', kS: '#0c0d14', b: '#5a6074', bS: '#2c2f3e' },
  dark: { f: '#3a3650', s: '#22203a', h: '#6a6488', l: '#0e0c1a', k: '#141220', kS: '#0a0812', b: '#2a2840', bS: '#16142a' },
};
const LIT_R = { so: [9, 0], ho: [-5, 0] };   // sun on the right
const LIT_L = { so: [-9, 0], ho: [5, 0] };
// stage 2 (upper stage + fairing); nozzle shows once it is out of the interstage
function drawS2(g, m, x, y, rot, z, lit = LIT_R) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  cel(g, [[-9, -62, 1], [9, -62, 1], [14, -34, 1], [-14, -34, 1]], { f: m.b, s: m.bS, so: lit.so.map((v) => v * .6), l: m.l, lw: 2 });
  cel(g, [[-18, -60, 1], [18, -60, 1], [18, -150], [17, -176], [11, -202], [0, -224], [-11, -202], [-17, -176], [-18, -150], [-18, -60, 1]], { f: m.f, s: m.s, so: lit.so, h: m.h, ho: lit.ho, l: m.l, lw: 2.6 });
  g.strokeStyle = rgba(m.l, .55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-18, -150); g.lineTo(18, -150); g.moveTo(-18, -104); g.lineTo(18, -104); g.stroke();
  g.restore();
}
// stage 1 with the black interstage on top and the Merlin bell
function drawS1(g, m, x, y, rot, z, lit = LIT_R) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  cel(g, [[-11, 200, 1], [11, 200, 1], [17, 230, 1], [-17, 230, 1]], { f: m.b, s: m.bS, so: lit.so.map((v) => v * .6), l: m.l, lw: 2 });
  cel(g, [[-19, 202, 1], [19, 202, 1], [19, -30, 1], [-19, -30, 1]], { f: m.f, s: m.s, so: lit.so, h: m.h, ho: lit.ho, l: m.l, lw: 2.6 });
  cel(g, [[-19, -28, 1], [19, -28, 1], [19, -80, 1], [-19, -80, 1]], { f: m.k, s: m.kS, so: lit.so, l: m.l, lw: 2.6 });
  cel(g, [[-19, 176, 1], [19, 176, 1], [19, 202, 1], [-19, 202, 1]], { f: m.k, s: m.kS, so: lit.so, l: m.l, lw: 2 });
  g.strokeStyle = rgba(m.l, .45); g.lineWidth = 1.5; for (const yy of [30, 90, 140]) { g.beginPath(); g.moveTo(-19, yy); g.lineTo(19, yy); g.stroke(); }
  g.restore();
}
function drawF1(g, m, x, y, rot, z, lit) { drawS2(g, m, x, y, rot, z, lit); drawS1(g, m, x, y, rot, z, lit); }
function stampF1(g, x, y, rot, z, from = -226, to = 232) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); g.fillStyle = '#000'; g.fillRect(-21, from, 42, to - from); g.restore(); }
// a single-nozzle flame from local y0 (the nozzle exit), width wd; vac = wide pale vacuum plume
function f1Flame(g, x, y, rot, z, y0, wd, len, t, a = 1, vac = 0) {
  if (a <= 0) return; const k = twos(t);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); g.globalAlpha = a;
  const L1 = len * (0.92 + 0.1 * Math.sin(k * 37)), sp = wd * (1 + vac * 2.2);
  const gr = g.createLinearGradient(0, y0, 0, y0 + L1);
  if (vac) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#d8e8ff'); gr.addColorStop(.7, 'rgba(150,180,255,.45)'); gr.addColorStop(1, 'rgba(120,140,255,0)'); }
  else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.22, '#ffe08a'); gr.addColorStop(.6, '#ff8a3a'); gr.addColorStop(1, 'rgba(255,60,80,0)'); }
  g.fillStyle = gr; g.beginPath(); g.moveTo(-wd, y0); g.quadraticCurveTo(-sp * 1.5, y0 + L1 * .45, 0, y0 + L1); g.quadraticCurveTo(sp * 1.5, y0 + L1 * .45, wd, y0); g.fill();
  if (!vac) { g.fillStyle = '#fff6d0'; for (let d = 0; d < 3; d++) { const yy = y0 + 22 + d * 30; g.beginPath(); g.moveTo(0, yy - 9); g.lineTo(6, yy); g.lineTo(0, yy + 9); g.lineTo(-6, yy); g.fill(); } }
  g.restore();
}
// local (axis) point of the stack to world
const ax = (x, y, rot, z, ly) => [x - Math.sin(rot) * ly * z, y + Math.cos(rot) * ly * z];

// ---------- camera helpers for the cel picture ----------
function clearGL() { for (const g of [sg, gg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } }
function cam(cx, cy, z, rot = 0) { for (const g of [sg, gg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, H / 2); g.rotate(rot); g.scale(z, z); g.translate(-cx, -cy); } }
function camOff() { sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0); }

// ---------- the SPY chapter card ----------
function spyCard(t, t0, num, lines) {
  const g = fg; fresh(g);
  g.fillStyle = SPY.red; g.fillRect(0, 0, W, H);
  const push = 1 + .05 * seg(t, t0, t0 + 2); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  const u = back(seg(twos(t), t0, t0 + .3), 1.6);
  g.save(); g.translate(520, 540); g.rotate((t - t0) * .05); g.scale(u, u); piece(g, 'a06disc', circ(0, 0, 330, 96), SPY.mus, { gap: SPY.ink }); g.restore();
  g.save(); g.font = '560px Impact'; const nw = g.measureText(num).width; g.restore();
  cutWord(g, num, 520 - nw / 2, 740, 560, t0 + .12, t, SPY.ink, SPY.mus);
  cutWord(g, 'ACT ' + num, 1000, 330, 54, t0 + .2, t, SPY.paper, SPY.ink);
  lines.forEach((s, i) => cutWord(g, s, 1000, 500 + i * 150, 140, t0 + .32 + i * .2, t, i === lines.length - 1 ? SPY.mus : SPY.paper, SPY.ink));
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---------- dawn on Omelek: sky, sun, sea in screen space; the island in world space ----------
function dawnSky(hy, sunX, sunY, k) {
  const g = sg;
  const gr = g.createLinearGradient(0, hy - 1300, 0, hy);
  gr.addColorStop(0, mix('#0a0a2a', '#1a2460', k)); gr.addColorStop(.45, mix('#2e2464', '#4e4a98', k)); gr.addColorStop(.78, mix('#a04a7a', '#e07a86', k)); gr.addColorStop(.94, mix('#ff8a5a', '#ffb070', k)); gr.addColorStop(1, mix('#ffc070', '#ffe0a0', k));
  g.fillStyle = gr; g.fillRect(0, 0, W, Math.max(0, hy));
  // long thin cloud bands, lit from below, drifting
  for (let i = 0; i < 9; i++) { const y = hy - 120 - rnd(i + 3) * 520, x = ((rnd(i) * 2600 + twos(0) + i * 37 + sunX * .0) % 2600) - 340;
    airbrush(g, x, y, 260 + rnd(i + 1) * 300, 10 + rnd(i + 2) * 14, i % 2 ? '#ffb090' : '#d07aa0', .55, .7); }
  // the sun: a disc on the horizon, half under the sea
  g.save(); g.beginPath(); g.rect(0, 0, W, hy); g.clip(); g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(sunX, sunY, 46, 0, TAU); g.fill(); g.restore();
  gg.save(); gg.setTransform(1, 0, 0, 1, 0, 0); gg.beginPath(); gg.rect(0, 0, W, hy); gg.clip();
  airbrush(gg, sunX, sunY, 70, 70, '#ffffff', .95, .4); airbrush(gg, sunX, sunY, 360, 120, '#ffb060', .45 + .2 * k, 1); airbrush(gg, sunX, hy, 900, 40, '#ff9050', .35, 1);
  gg.restore();
  // the sea
  const sr = g.createLinearGradient(0, hy, 0, H); sr.addColorStop(0, mix('#6a4a78', '#8a6a90', k)); sr.addColorStop(.25, '#2c2a58'); sr.addColorStop(1, '#0c1030');
  g.fillStyle = sr; g.fillRect(0, hy, W, H - hy);
}
function seaSparkle(hy, sunX, t) {
  const k = twos(t);
  for (let i = 0; i < 46; i++) { const d = i / 45, y = hy + 3 + d * d * (H - hy), wd = (16 + d * 160) * (0.5 + rnd(i + k * 11)), x = sunX + (rnd(i * 3 + k * 5) - .5) * (30 + d * 260);
    if (y > H) break; sg.fillStyle = rgba('#ffd8a0', .75 * (1 - d * .7)); sg.fillRect(x - wd / 2, y, wd, 2 + d * 4);
    gg.fillStyle = rgba('#ffb070', .5 * (1 - d)); gg.fillRect(x - wd / 2, y, wd, 2 + d * 3); }
  // wave strokes drifting toward camera
  sg.fillStyle = 'rgba(160,140,200,.22)';
  for (let i = 0; i < 40; i++) { const d = (rnd(i + 70) + t * .03) % 1, y = hy + 8 + d * d * (H - hy); sg.fillRect(((rnd(i + 71) * W + t * 8) % (W + 300)) - 150, y, 40 + d * 260, 2 + d * 3); }
}
const ISLE = { dark: '#2a1e36', darkS: '#170f22', rim: '#ff9a70', line: '#120a1a' };
function palm(g, x, y, h, lean, t, i) {
  const sway = Math.sin(twos(t) * 1.6 + i) * 6;
  const tx = x + lean, ty = y - h;
  g.strokeStyle = ISLE.dark; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .2, y - h * .6, tx + sway * .3, ty); g.stroke();
  for (let f = 0; f < 7; f++) { const a = -Math.PI / 2 + (f - 3) * .55 + Math.sin(twos(t) * 2 + f + i) * .05, r = 70 + (f % 2) * 16;
    const ex = tx + Math.cos(a) * r + sway, ey = ty + Math.sin(a) * r * .55 + Math.abs(f - 3) * 12;
    cel(g, [[tx + sway * .3, ty], [(tx + ex) / 2, ty - 22 + Math.abs(f - 3) * 6], [ex, ey], [(tx + ex) / 2 + 6, ty - 8 + Math.abs(f - 3) * 7]], { f: ISLE.dark, l: ISLE.line, lw: 2 }); }
}
function island(g, t, smoke = 0) {
  gg.fillStyle = '#000'; gg.fillRect(-1500, -70, 3200, 2000);
  // the low coral island; the rim light from the sun on the right edge of everything
  cel(g, [[-1500, 30, 1], [-1380, -30], [-900, -56], [-200, -64], [500, -62], [1200, -50], [1560, -18], [1680, 30, 1]], { f: ISLE.dark, s: ISLE.darkS, so: [-14, 0], h: ISLE.rim, ho: [-6, 6], l: ISLE.line, lw: 3 });
  // hangar, tank, the pad
  cel(g, [[-860, -56, 1], [-860, -170, 1], [-760, -210], [-640, -170, 1], [-640, -56, 1]], { f: '#3a2c48', s: '#22182e', so: [10, 0], h: ISLE.rim, ho: [-4, 0], l: ISLE.line, lw: 3 });
  cel(g, [[560, -60, 1], [560, -130], [600, -160], [640, -130], [640, -60, 1]], { f: '#3e3050', s: '#22182e', so: [8, 0], h: ISLE.rim, ho: [-4, 0], l: ISLE.line, lw: 3 });
  cel(g, [[-60, -60, 1], [300, -60, 1], [280, -84, 1], [-40, -84, 1]], { f: '#4a3a58', s: '#2a1e36', so: [0, 6], h: '#ffb090', ho: [0, 3], l: ISLE.line, lw: 3 });
  for (const [i, x, h, lean] of [[0, -1200, 230, -30], [1, -1080, 280, 26], [2, -460, 250, -20], [3, -360, 200, 34], [4, 820, 260, 30], [5, 960, 210, -24], [6, 1320, 240, 20]]) palm(g, x, -52, h, lean, t, i);
}
// the strongback: a thin lattice mast beside the rocket
function mast(g, x, base, h) {
  cel(g, [[x - 14, base, 1], [x + 14, base, 1], [x + 14, base - h, 1], [x - 14, base - h, 1]], { f: '#3a2c48', s: '#1e1428', so: [6, 0], l: ISLE.line, lw: 2.4 });
  g.strokeStyle = '#1e1428'; g.lineWidth = 3; for (let yy = base; yy > base - h; yy -= 34) { g.beginPath(); g.moveTo(x - 12, yy); g.lineTo(x + 12, yy - 34); g.stroke(); }
  for (const yy of [base - h + 40, base - h + 160]) cel(g, [[x + 14, yy, 1], [x + 70, yy, 1], [x + 70, yy + 8, 1], [x + 14, yy + 8, 1]], { f: '#4a3a58', l: ISLE.line, lw: 2 });
}

const PAD = { x: 120, base: -84 };            // world: rocket stands on the pad
const RY = PAD.base - 230;                    // rocket centre on the pad

function sceneDawn(t) {
  clearGL(); const k = twos(t);
  let cx, cy, z;
  if (t < T.tight) { const u = eio(seg(t, T.A, T.tight)); cx = lerp(-60, 60, u); cy = lerp(-260, -280, u); z = lerp(.42, .52, u); }
  else if (t < T.low) { const u = eio(seg(t, T.tight, T.low)); cx = 120; cy = lerp(-470, -380, u); z = lerp(1.75, 1.85, u); }
  else { const u = eio(seg(t, T.low, T.B)); cx = lerp(220, 180, u); cy = lerp(-300, -320, u); z = lerp(.98, 1.06, u); }
  const hyS = (0 - cy) * z + H / 2;
  const sunP = seg(t, T.A, T.B + 8);
  const sunS = 1560 - cx * z * .15;   // the sun sits far away: little parallax
  const sunY = hyS - 30 - sunP * 70;
  camOff(); dawnSky(hyS, sunS, sunY, sunP); seaSparkle(hyS, sunS, t);
  // seabirds over the wide
  if (t < T.tight) for (let i = 0; i < 3; i++) { const bx = 300 + i * 90 + (t - T.A) * 40, by = 300 + i * 26 + Math.sin(t + i) * 6, f = (Math.floor(t * 8) + i) % 2;
    sg.strokeStyle = '#1e1428'; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(bx - 12, by - (f ? 6 : -2)); sg.lineTo(bx, by); sg.lineTo(bx + 12, by - (f ? 6 : -2)); sg.stroke(); }
  cam(cx, cy, z);
  island(sg, t);
  mast(sg, PAD.x - 60, PAD.base, 420);
  drawF1(sg, F1.dawn, PAD.x, RY, 0, 1, LIT_R); stampF1(gg, PAD.x, RY, 0, 1);
  // LOX vapour curling off the interstage, on twos
  for (let i = 0; i < 7; i++) { const p = (k * .5 + i / 7) % 1; airbrush(sg, PAD.x + 22 + p * 150, RY - 50 - p * 40 + Math.sin(p * 6 + i) * 8, 10 + p * 46, 8 + p * 30, '#fff0f0', .55 * (1 - p), .8); }
  // a slow light band across the body: the sun climbing
  sg.save(); sg.beginPath(); sg.rect(PAD.x - 20, RY - 230, 40, 460); sg.clip();
  const b = ((t - T.A) * .12) % 1; airbrush(sg, PAD.x + 6, RY - 260 + b * 520, 30, 60, '#fff8e8', .35, .9); sg.restore();
  camOff();
  if (t < T.tight) { osd(sg, 'OMELEK ISLAND', 120, 1000, 40); osd(sg, 'SEP. 2008', 1500, 1000); }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { sat: 1.08, power: clamp((t - T.A) / .5 + .3) });
}

function sceneLaunch(t) {
  clearGL(); const k = twos(t);
  const over = {};
  if (t < T.climb) {
    // B1: the pad, ignition, liftoff; the camera tilts up after it
    const up = t > T.lift ? .5 * 210 * (t - T.lift) ** 2 + 30 * (t - T.lift) : 0;
    const shake = t > T.ign ? Math.min(1, (t - T.ign) * 2) * 5 * (1 - seg(t, T.lift + 1, T.climb)) : 0;
    const cx = 160 + (rnd(k * 3) - .5) * shake, cy = -330 - up * .7 + (rnd(k * 7) - .5) * shake, z = lerp(.8, .86, seg(t, T.B, T.climb));
    const hyS = (0 - cy) * z + H / 2, sunS = 1560 - cx * z * .15;
    camOff(); dawnSky(hyS, sunS, hyS - 80, .5); seaSparkle(hyS, sunS, t);
    cam(cx, cy, z);
    island(sg, t); mast(sg, PAD.x - 60, PAD.base, 420);
    const burn = seg(t, T.ign, T.ign + .3), ry = RY - up;
    const pre = t > T.ign && t < T.lift ? (Math.sin(t * 60) * 1.2) : 0;
    for (const g of [sg, gg]) { g.save(); g.beginPath(); g.rect(-5000, -5000, 10000, 5000 + PAD.base - 2); g.clip(); }
    f1Flame(gg, PAD.x, ry, 0, 1, 228, 16, 200 + 160 * seg(t, T.lift, T.climb), t, burn);
    f1Flame(sg, PAD.x + pre, ry, 0, 1, 228, 14, 160 + 120 * seg(t, T.lift, T.climb), t, burn * .9);
    sg.restore(); gg.restore();
    drawF1(sg, F1.dawn, PAD.x + pre, ry, 0, 1, LIT_R); stampF1(gg, PAD.x + pre, ry, 0, 1);
    // smoke billows rolling out along the pad, lit by the flame from underneath
    const sm = seg(t, T.ign + .1, T.climb + 2);
    if (sm > 0)     for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, d = rnd(i) * sm, x = PAD.x + 100 + s * (30 + d * 620), y = PAD.base - 10 - rnd(i + 4) * 70 * sm - d * 40;
      const r = 30 + sm * (60 + rnd(i + 2) * 90); airbrush(sg, x, y, r, r * .75, mix('#f4d8d0', '#ffa86a', .55 * (1 - d)), .85, .45); }
    if (burn > 0) airbrush(gg, PAD.x, PAD.base - 20, 380, 120, '#ff9a4a', .5 * burn, 1);
    camOff();
    if (t > T.date) osd(sg, 'SEP.28 2008', 1440, 1000);
    if (t > T.date) osd(sg, '● REC', 120, 110, 42, '#ff6a5a');
  } else if (t < T.orbit) {
    // B2-B4: tracking alongside in the thin dawn sky; the clean separation; the second stage lights
    const alt = seg(t, T.climb, T.orbit);
    camOff();
    vgrad(sg, 0, 0, W, H, [[0, mix('#141a4a', '#04040e', alt)], [.6, mix('#3a4aa0', '#141a48', alt)], [1, mix('#e08a90', '#5a3a7a', alt)]]);
    // stars come out as the sky thins
    if (alt > .3) for (let i = 0; i < 90; i++) { sg.fillStyle = rgba('#ffffff', (alt - .3) * rnd(i + 5)); sg.fillRect(rnd(i + 11) * W, rnd(i + 23) * H, 2, 2); }
    // cloud decks falling away below and behind
    for (let i = 0; i < 12; i++) { const yy = ((rnd(i) * 1500 + (t - T.climb) * (260 - alt * 200)) % 1500) - 200, xx = ((rnd(i + 9) * 2400 - (t - T.climb) * 160) % 2400 + 2400) % 2400 - 240;
      airbrush(sg, xx, yy + 300 * alt, 240 + rnd(i + 3) * 240, 30 + rnd(i + 4) * 30, '#ffc8c8', .45 * (1 - alt), .7); }
    const rot = lerp(.35, 1.2, eio(seg(t, T.climb, T.ign2)));
    const z = t < T.sep ? 1.05 : lerp(1.05, 1.25, eio(seg(t, T.sep, T.orbit)));
    const x2 = 920 + (t > T.ign2 ? eio(seg(t, T.ign2, T.orbit)) * 220 : 0), y2 = 560 - (t > T.ign2 ? eio(seg(t, T.ign2, T.orbit)) * 90 : 0);
    const meco = T.sep - .2;
    const burn1 = 1 - seg(t, meco, meco + .12);
    // stage 1 drops back along the axis and slowly tumbles away; the gap keeps opening
    const ds = Math.max(0, t - T.sep), back1 = 30 * ds + 26 * ds * ds;
    const [x1, y1] = ax(x2, y2, rot, z, back1 + (t > T.ign2 ? eio(seg(t, T.ign2, T.orbit)) * 160 : 0));
    const rot1 = rot + ds * .12, z1 = z / (1 + ds * .08);
    if (burn1 > 0) { f1Flame(gg, x1, y1, rot1, z1, 230, 16, 420, t, burn1); f1Flame(sg, x1, y1, rot1, z1, 230, 14, 340, t, burn1 * .9); }
    const lit = { so: [7, -4], ho: [-4, 3] };
    drawS1(sg, F1.day, x1, y1, rot1, z1, lit); stampF1(gg, x1, y1, rot1, z1, -80, 232);
    if (ds > 0) {
      const b2 = seg(t, T.ign2, T.ign2 + .25);
      f1Flame(gg, x2, y2, rot, z, -34, 12, 520 * b2, t, b2, 1); f1Flame(sg, x2, y2, rot, z, -34, 10, 380 * b2, t, b2 * .8, 1);
    }
    drawS2(sg, F1.day, x2, y2, rot, z, lit); stampF1(gg, x2, y2, rot, z, -226, ds > 0 ? -34 : 232);
    // separation: a ring of gas puffs at the joint, two drawings of a white pop
    if (ds > 0 && ds < .9) { const [jx, jy] = ax(x2, y2, rot, z, -40 + back1 * .5);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 20 + ds * 160; airbrush(sg, jx + Math.cos(a) * r, jy + Math.sin(a) * r * .6, 16 + ds * 30, 12 + ds * 20, '#ffffff', .6 * (1 - ds / .9), .6); }
      if (ds < 2 / 12) airbrush(gg, jx, jy, 120, 120, '#ffffff', .9, .5); }
    if (t < T.sep) speedLines(sg, x2, y2, t, .18, '#ffffff', 40, 380);
    osd(sg, 'SEP.28 2008', 1440, 1000);
    osd(sg, t < T.sep ? 'STAGE 1' : t < T.ign2 ? 'SEPARATION' : 'STAGE 2', 120, 110, 42);
  } else if (t < T.peak) {
    // B5: the second stage climbs over the curve of the Earth; the OSD ticks the things that did not happen
    const u = seg(t, T.orbit, T.peak), wide = eio(seg(t, T.seq - .3, T.seq + 1.2));
    camOff();
    const z = lerp(1.0, .92, wide);
    blitPlate(sg, SPACE, 'c', -30 + u * 30, 0, 1); blitPlate(gg, SPACE, 'e', -30 + u * 30, 0, 1);
    const oy = lerp(-170, -300, wide) - u * 30; blitPlate(sg, EARTH, 'c', u * 60, oy, z); blitPlate(gg, EARTH, 'e', u * 60, oy, z);
    const x = lerp(lerp(640, 1080, eio(seg(t, T.orbit, T.seq))), lerp(820, 1220, u), wide), y = lerp(lerp(520, 440, seg(t, T.orbit, T.seq)), lerp(470, 400, u), wide);
    const zz = lerp(2.0, 1.25, wide), rot = lerp(1.25, 1.4, u);
    const burn = 1 - seg(t, T.seco, T.seco + .4);
    f1Flame(gg, x, y, rot, zz, -34, 9, 360, t, burn * .7, 1); f1Flame(sg, x, y, rot, zz, -34, 8, 280, t, burn * .55, 1);
    drawS2(sg, F1.day, x, y, rot, zz, { so: [6, -5], ho: [-4, 3] }); stampF1(gg, x, y, rot, zz, -226, -34);
    const ticks = [[T.fire, 'SURPRISE FIRE ...... NONE'], [T.reunion, 'STAGE REUNION ..... NONE'], [T.seq, 'SEQUENCE .......... AS ASKED']];
    ticks.forEach(([ts, s], i) => { if (t > ts) { osd(sg, s, 120, 120 + i * 58, 40); if (t > ts + .25) osd(sg, '✓', 760, 120 + i * 58, 44, '#9aff9a'); } });
    osd(sg, 'SEP.28 2008', 1440, 1000);
  }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// the peak: night over the Earth, the stage gliding, the sun breaks the limb on "orbit"
function scenePeak(t) {
  clearGL();
  const u = seg(t, T.peak, T.D), dawn = eio(seg(t, T.sun - .3, T.sun + 2.2));
  const z = 1 + .07 * eio(u);
  blitPlate(sg, SPACE, 'c', u * 30, 0, z); blitPlate(gg, SPACE, 'e', u * 30, 0, z);
  const oy = -210 + u * 20; blitPlate(sg, EARTH, 'c', 40 + u * 40, oy, z); blitPlate(gg, EARTH, 'e', 40 + u * 40, oy, z);
  // the night side: everything left of the moving terminator is dark; it sweeps across as the sun rises
  const term = lerp(1.25, .58, dawn);
  sg.save(); { const ex = (1536 - W * .3 - W / 2 - 40 - u * 40) * z + W / 2, ey = (3888 - H * .3 - H / 2 - oy) * z + H / 2; sg.beginPath(); sg.arc(ex, ey, 3024 * z + 30, 0, TAU); sg.clip(); } sg.globalCompositeOperation = 'multiply';
  const ng = sg.createLinearGradient(0, 0, W, 0); ng.addColorStop(0, '#16163a'); ng.addColorStop(clamp(term - .2), '#1c1c44'); ng.addColorStop(clamp(term), '#ffffff'); ng.addColorStop(1, '#ffffff');
  sg.fillStyle = ng; sg.fillRect(0, 0, W, H); sg.restore();
  // the sun breaking over the limb (right), with ghosts across the frame
  const limbY = 540 + 210 * z - 20 * z, sx = 1500, sy = limbY - 6 - dawn * 26;
  if (dawn > 0) {
    airbrush(gg, sx, sy, 26 + 54 * dawn, 26 + 54 * dawn, '#ffffff', .95 * dawn, .6);
    airbrush(gg, sx, sy, 900 * dawn, 36, '#ffd8a0', .7 * dawn, 1);
    airbrush(gg, sx - 600 * dawn, limbY, 1100 * dawn, 22, '#ff9a5a', .5 * dawn, 1);
    for (let i = 1; i < 4; i++) airbrush(gg, sx + (W / 2 - sx) * i * .6, sy + (H / 2 - sy) * i * .6, 20 + i * 12, 20 + i * 12, ['#7ad8ff', '#ff9ad8', '#ffe08a'][i - 1], .35 * dawn, .5);
    // the light wash: a slow band
    const b = ((t - T.sun) * .16) % 1; airbrush(gg, -300 + b * (W + 600), H * .4, 260, 700, '#ffd8b0', .06 * dawn, 1);
  }
  // the stage: a dark silhouette, then lit and rimmed once the sun is up
  const x = lerp(560, 1020, eio(u)), y = 520 - Math.sin(u * 2) * 14, rot = 1.5, zz = 1.7;
  const m = dawn < .5 ? F1.dark : F1.day;
  drawS2(sg, m, x, y, rot, zz, { so: [10, 0], ho: [-5, 0] }); stampF1(gg, x, y, rot, zz, -226, -34);
  if (dawn > .5) { sg.save(); sg.translate(x, y); sg.rotate(rot); sg.scale(zz, zz); sg.fillStyle = rgba('#ffe0b0', .9 * dawn); sg.fillRect(15, -150, 4, 90); sg.restore(); }
  if (t > T.first) { osd(sg, 'ORBIT: YES', 120, 1000, 54, '#f6f2c8'); }
  osd(sg, 'SEP.28 2008', 1440, 1000);
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { bloom: .85 + .4 * dawn, halo: .22 + .2 * dawn, sat: 1.05 + .08 * dawn });
}

// ---------- dossier pages ----------
function fresh(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.setLineDash([]); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function shakeOf(t, list) { let s = 0; for (const x of list) { const d = t - x; if (d >= 0 && d < .45) s = Math.max(s, (1 - d / .45) ** 2 * 14); } return s; }
const LUMP = [[-150, 120], [-170, -20], [-120, -130], [10, -160], [130, -120], [175, -10], [150, 120], [0, 150]];
function lump(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); LUMP.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath();
  g.fillStyle = '#b9c0cc'; g.fill(); g.restore();
  halftone(g, (c) => { c.save(); c.translate(x, y); c.scale(s, s); LUMP.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.restore(); },
    (px, py) => clamp(((px - x) * .6 + (py - y)) / (300 * s) + .35), INK.over, 15, .5);
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = INK.ink; g.beginPath(); LUMP.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.stroke();
  g.fillStyle = '#e4e9f0'; g.beginPath(); g.moveTo(-120, -130); g.lineTo(10, -160); g.lineTo(-20, -60); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
  g.fillStyle = INK.ink; for (const [a, b] of [[-110, 80], [100, 80], [-120, -60], [120, -40]]) { g.beginPath(); g.arc(a, b, 9, 0, TAU); g.fill(); }
  g.restore();
}
function pill(g, txt, x, y, size, u, col = INK.pink, fg2 = INK.paper) {
  if (u <= 0) return; g.save(); g.translate(x, y); g.scale(u, u); g.font = `900 ${size}px 'Arial Black', sans-serif`; const tw = g.measureText(txt).width;
  g.fillStyle = col; g.beginPath(); g.roundRect(-tw / 2 - size * .6, -size * .9, tw + size * 1.2, size * 1.5, size * .75); g.fill();
  g.fillStyle = fg2; g.textAlign = 'center'; g.fillText(txt, 0, size * .2); g.restore();
}
function sceneRatsat(t) {
  const g = fg; fresh(g); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.lump, T.inorbit]), f = Math.floor(t * 30);
  if (t < T.job) {
    // page 1: the lump on a scale; the judges slide in from the right on "award"
    const pan = eio(seg(t, T.award - .5, T.award + .3)) * 720, push = 1 + .04 * seg(t, T.D, T.award);
    g.translate(W / 2 + (rnd(f) - .5) * sh, H / 2 + (rnd(f + 9) - .5) * sh); g.scale(push, push); g.translate(-W / 2 - pan, -H / 2);
    hud(g, 'PAYLOAD', 'FALCON 1 · FLIGHT 4');
    // the kitchen scale: base, platform, dial; the needle settles on "calculated"
    const sIn = back(seg(t, T.D + .1, T.D + .5));
    g.save(); g.translate(560, 790); g.scale(sIn, sIn);
    g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-260, 0, 520, 150, 20); g.fill(); g.fillRect(-300, -24, 600, 30);
    g.fillStyle = INK.paper; g.beginPath(); g.arc(0, 78, 58, 0, TAU); g.fill();
    g.strokeStyle = INK.ink; g.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.1 + i * .08); g.beginPath(); g.moveTo(Math.cos(a) * 44, 78 + Math.sin(a) * 44); g.lineTo(Math.cos(a) * 54, 78 + Math.sin(a) * 54); g.stroke(); }
    const dn = t - T.calc, na = Math.PI * (1.1 + .8 * (t < T.ratsat ? 0 : t < T.calc ? .3 + .25 * Math.sin((t - T.ratsat) * 5) : .62 + Math.exp(-dn * 4) * Math.sin(dn * 16) * .12));
    g.strokeStyle = INK.red; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 78); g.lineTo(Math.cos(na) * 50, 78 + Math.sin(na) * 50); g.stroke();
    g.restore();
    const lIn = t < T.ratsat - .2 ? 0 : eo(seg(t, T.ratsat - .2, T.ratsat + .15));
    const bob = t > T.ratsat + .15 ? Math.exp(-(t - T.ratsat - .15) * 5) * Math.sin((t - T.ratsat) * 18) * 10 : 0;
    if (lIn > 0) lump(g, 560, lerp(-300, 610, lIn) + bob + Math.sin(t * 1.3) * 3, 1.15);
    headline(g, 'RATSAT', 980, 380, 170, T.ratsat, t);
    pill(g, 'MASS SIMULATOR', 1300, 520, 50, back(seg(t, T.mass - .05, T.mass + .3)));
    if (t > T.oper - .1) { const u = eo(seg(t, T.oper - .1, T.oper + .2)); g.save(); g.globalAlpha = u; g.font = "900 46px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.fillText('OPERATIONAL SATELLITE', 1000, 680); g.restore();
      const s = eo(seg(t, T.satl + .3, T.satl + .6)); if (s > 0) { g.strokeStyle = INK.red; g.lineWidth = 10; g.beginPath(); g.moveTo(990, 664); g.lineTo(990 + 680 * s, 664); g.stroke(); } }
    // the panel: three judges behind a desk, the score cards go up one after another on "presentation"
    if (t > T.award - .6) {
      for (let i = 0; i < 3; i++) {
        const x = 1990 + i * 215, by = 760 + Math.sin(t * 1.2 + i) * 2;
        g.fillStyle = INK.ink; g.beginPath(); g.arc(x, by - 150, 52, 0, TAU); g.fill(); g.beginPath(); g.roundRect(x - 90, by - 92, 180, 160, 50); g.fill();
        const cu = back(seg(t, T.pres + i * .22, T.pres + i * .22 + .3));
        if (cu > 0) { const cy = by - 90 - 150 * cu; g.fillStyle = INK.ink; g.fillRect(x - 4, cy + 60, 8, 120 * cu);
          g.save(); g.translate(x, cy); g.rotate((i - 1) * .06); g.fillStyle = '#fbf6e8'; g.strokeStyle = INK.ink; g.lineWidth = 8; g.beginPath(); g.roundRect(-70, -60, 140, 120, 10); g.fill(); g.stroke();
            g.fillStyle = INK.red; g.font = "900 96px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('0', 0, 34); g.restore(); }
      }
      g.fillStyle = INK.ink; g.fillRect(1850, 800, 690, 34); g.fillStyle = '#a9bde6'; g.fillRect(1870, 834, 650, 140);
      g.strokeStyle = INK.ink; g.lineWidth = 8; g.strokeRect(1870, 834, 650, 140);
      g.font = "800 30px Consolas, monospace"; g.fillStyle = INK.paper; g.textAlign = 'center'; g.fillText('POINTS FOR PRESENTATION', 2195, 826);
    }
  } else {
    // page 2: the job. A small Earth, the orbit drawn on, the lump riding it
    const push = 1 + .05 * seg(t, T.job, T.E);
    g.translate(W / 2 + (rnd(f) - .5) * sh, H / 2 + (rnd(f + 9) - .5) * sh); g.scale(push, push); g.translate(-W / 2, -H / 2);
    hud(g, 'THE JOB', 'PROVE IT');
    const eIn = back(seg(t, T.job, T.job + .4));
    g.save(); g.translate(660, 590); g.scale(eIn, eIn);
    g.fillStyle = '#bfd6ff'; g.beginPath(); g.arc(0, 0, 190, 0, TAU); g.fill(); g.restore();
    if (eIn > 0) halftone(g, (c) => c.arc(660, 590, 190 * eIn, 0, TAU), (px, py) => clamp(((px - 660) + (py - 590)) / 380 + .45), INK.over, 16, .4);
    g.save(); g.translate(660, 590); g.scale(eIn, eIn); g.lineWidth = 12; g.strokeStyle = INK.ink; g.beginPath(); g.arc(0, 0, 190, 0, TAU); g.stroke(); g.restore();
    const o = eio(seg(t, T.prove - .2, T.put)), rx = 400, ry = 150, oa = -.2;
    if (o > 0) { g.save(); g.translate(660, 590); g.rotate(oa); g.setLineDash([22, 16]); g.lineWidth = 7; g.strokeStyle = INK.ink; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI * .5, Math.PI * .5 + o * TAU); g.stroke(); g.restore(); }
    if (t > T.put - .3) { const a = Math.PI * .5 + (t - T.put + .3) * 1.1; const px = Math.cos(a) * rx, py = Math.sin(a) * ry;
      const X = 660 + px * Math.cos(oa) - py * Math.sin(oa), Y = 590 + px * Math.sin(oa) + py * Math.cos(oa); lump(g, X, Y, .32 * back(seg(t, T.put - .3, T.put))); }
    headline(g, 'PUT SOMETHING', 1080, 470, 76, T.prove, t);
    headline(g, 'INTO ORBIT', 1080, 580, 76, T.put, t);
    stamp(g, 'PROVED', 1420, 800, 110, T.inorbit, t, INK.red, -.12);
  }
  grain(g, t);
}

function sceneMoney(t) {
  const g = fg; fresh(g); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.crossed]), f = Math.floor(t * 30);
  const pan = eio(seg(t, T.still - .3, T.still + .6));
  const cx = lerp(700, 1300, pan), z = lerp(1.1, 1.18, pan) + .03 * seg(t, T.E, T.t1);
  g.translate(W / 2 + (rnd(f) - .5) * sh, H / 2 + (rnd(f + 9) - .5) * sh); g.scale(z, z); g.translate(-cx, -H / 2);
  hud(g, 'STATUS · SEPT 2008', 'TWO THRESHOLDS');
  // left: the technical threshold, crossed by a rising arrow
  g.save(); g.setLineDash([20, 14]); g.strokeStyle = INK.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(180, 470); g.lineTo(1060, 470); g.stroke(); g.restore();
  g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.ink; g.fillText('TECHNICAL THRESHOLD: ORBIT', 190, 450);
  const ar = eio(seg(t, T.E + .2, T.crossed + .2));
  const P0 = [260, 860], P1 = [560, 700], P2 = [880, 300];
  const pt = (s) => s < .5 ? [lerp(P0[0], P1[0], s * 2), lerp(P0[1], P1[1], s * 2)] : [lerp(P1[0], P2[0], s * 2 - 1), lerp(P1[1], P2[1], s * 2 - 1)];
  if (ar > 0) { const [ex, ey] = pt(ar); g.strokeStyle = INK.over; g.lineWidth = 22; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...P0); if (ar > .5) g.lineTo(...P1); g.lineTo(ex, ey); g.stroke();
    const [px, py] = pt(Math.max(0, ar - .04)), an = Math.atan2(ey - py, ex - px); g.save(); g.translate(ex, ey); g.rotate(an); g.fillStyle = INK.over; g.beginPath(); g.moveTo(30, 0); g.lineTo(-20, -28); g.lineTo(-20, 28); g.closePath(); g.fill(); g.restore(); }
  stamp(g, 'CROSSED', 380, 330, 70, T.thr, t, INK.red, -.1);
  // right: the bank balance gauge, its needle sinking to nearly empty
  const gx = 1450, gy = 720, R = 300, gin = back(seg(t, T.still - .2, T.still + .3));
  g.save(); g.translate(gx, gy); g.scale(gin, gin);
  const segs = [[INK.red, 0, .2], ['#f0b03a', .2, .45], [INK.over, .45, 1]];
  for (const [c, a0, a1] of segs) { g.strokeStyle = c; g.lineWidth = 60; g.beginPath(); g.arc(0, 0, R - 30, Math.PI + a0 * Math.PI, Math.PI + a1 * Math.PI); g.stroke(); }
  g.strokeStyle = INK.ink; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, R, Math.PI, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, R - 60, Math.PI, TAU); g.stroke();
  g.font = "800 30px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('EMPTY', -R + 40, 50); g.fillText('FULL', R - 40, 50);
  const dn = t - T.biz, sink = t < T.biz ? lerp(.55, .3, eio(seg(t, T.still, T.biz))) : .09 + Math.exp(-dn * 3) * Math.sin(dn * 10) * .07;
  const jit = t > T.alive ? Math.sin(t * 50) * .006 * (1 - seg(t, T.alive + .8, T.alive + 1.4)) : 0;
  const na = Math.PI * (1 + sink + jit);
  g.strokeStyle = INK.ink; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(na) * (R - 40), Math.sin(na) * (R - 40)); g.stroke();
  g.fillStyle = INK.ink; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill();
  // the low-balance lamp blinks once the needle is down
  if (t > T.biz + .4) { const on = Math.floor(t * 3) % 2; g.fillStyle = on ? INK.red : '#7a2a24'; g.beginPath(); g.arc(-R + 30, -R + 40, 24, 0, TAU); g.fill(); g.strokeStyle = INK.ink; g.lineWidth = 6; g.stroke();
    g.fillStyle = INK.ink; g.textAlign = 'left'; g.fillText('LOW', -R + 66, -R + 50); }
  g.restore();
  headline(g, 'BUSINESS', 1170, 300, 110, T.biz - .1, t);
  grain(g, t);
}

export const act = {
  name: 'The Fourth Attempt', t0: T.t0, t1: T.t1,
  render(t) {
    if (t < T.A) { spyCard(t, T.t0, '6', ['ONE ROCKET', 'LEFT']); return 'flat'; }
    if (t < T.B) { sceneDawn(t); return 'gl'; }
    if (t < T.peak) { sceneLaunch(t); return 'gl'; }
    if (t < T.D) { scenePeak(t); return 'gl'; }
    if (t < T.E) { sceneRatsat(t); return 'flat'; }
    sceneMoney(t); return 'flat';
  },
};

const EV6 = [
  [T.t0, 'stab'], [T.t0 + .12, 'slap'], [T.t0 + .32, 'slap'], [T.A, 'music:reflect'], [T.tight, 'wipe'],
  [T.date, 'pop'], [T.ign, 'ignite'], [T.lift, 'rise'], [T.climb, 'music:triumph'], [T.sep - .2, 'roar_end'], [T.sep, 'flash'], [T.ign2, 'ignite'],
  [T.fire, 'pop'], [T.reunion, 'pop'], [T.seq, 'pop'], [T.seco, 'roar_end'],
  [T.peak, 'silence'], [T.sun, 'music:triumph'], [T.sun, 'flash'], [T.first, 'pop'],
  [T.D, 'page'], [T.D, 'music:sneak'], [T.ratsat - .2, 'pop'], [T.mass, 'pop'], [T.satl + .3, 'draw'], [T.award - .5, 'page'],
  [T.pres, 'pop'], [T.pres + .22, 'pop'], [T.pres + .44, 'pop'], [T.job, 'page'], [T.prove - .2, 'draw'], [T.inorbit, 'stamp'],
  [T.E, 'page'], [T.E, 'music:tension'], [T.thr, 'stamp'], [T.still - .3, 'wipe'], [T.biz, 'tick'], [T.alive, 'tick'],
];
for (const [t, type] of EV6) cue(t, type);
