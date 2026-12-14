// Act 10 · The Chopsticks and the Return (lines 59-64). Flight-test montage, the booster catch, the ship comes home
// (Act 1's catch again, now seen from the foot of the tower), the scorecard, demonstration vs operational system.
import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
const { SPACE, EARTH, DUSK, REENTRY, SHIP, drawShip, stampShip, flame, drawTower, speedLines, blitPlate, osd } = C;
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc } = S;

const T = {
  t0: ls(59) - 0.6, t1: ls(65) - 0.6,
  A: w(59, 'integrated'), launch: w(59, 'launch'), staging: w(59, 'staging'), engine: w(59, 'engine'), control: w(59, 'flight', 3), reentry: w(59, 'reentry'),
  ambit: w(59, 'a'), bow: w(59, 'bow'),
  B: ls(60) - 0.1, oct: w(60, 'october'), caught: w(60, 'caught'), mech: w(60, 'mechanical'), chop: w(60, 'chopsticks') - 0.2,
  Cc: ls(61) - 0.1, ship: w(61, 'ship'), ret: w(61, 'return'),
  E: ls(62) - 0.1, launched: w(62, 'launched'), nov: w(62, 'november'), orbit: w(62, 'reached'), payload: w(62, 'deployed'),
  returned: w(62, 'returned'), upright: w(62, 'upright'), fired: w(62, 'fired'), caught2: w(62, 'caught'),
  F: ls(63) - 0.1, booster: w(63, 'booster'), diverted: w(63, 'diverted'), offshore: w(63, 'offshore'), abort: w(63, 'abort'),
  shipW: w(63, 'ship'), home: w(63, 'homecoming'), scenic: w(63, 'scenic'), gulf: w(63, 'gulf'), historic: w(63, 'catch', 2), full: w(63, 'full'), notyet: w(63, 'not', 2),
  G: ls(64) - 0.1, demo: w(64, 'demonstration'), not: w(64, 'not'), oper: w(64, 'operational'), system: w(64, 'system'),
};
T.E4 = T.upright - 0.45;   // the low-angle catch starts just before the flip

// ---------- Super Heavy as a cel: upright, centre 0,0, 790 units tall, 120 wide, engines at the bottom ----------
const SH = {
  dusk: { f: '#c4b4c6', s: '#6a5676', h: '#ffd8c4', l: '#36284a', k: '#2a2034', kS: '#160f1e', fin: '#4a3e5a' },
  day: { f: '#ccd4e0', s: '#7c8aa4', h: '#f6faff', l: '#2e3a54', k: '#22283a', kS: '#121622', fin: '#4a526a' },
};
function drawSH(g, m, x, y, rot, z, soot = .5) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z);
  // grid fins (behind the body), two seen edge-on at the sides
  for (const sx of [-1, 1]) { cel(g, [[sx * 56, -356, 1], [sx * 112, -362, 1], [sx * 112, -306, 1], [sx * 56, -300, 1]], { f: m.fin, s: m.kS, so: [0, 5], l: m.l, lw: 2.6 });
    g.strokeStyle = m.kS; g.lineWidth = 2; for (let i = 1; i < 4; i++) { const xx = sx * (56 + i * 14); g.beginPath(); g.moveTo(xx, -358); g.lineTo(xx, -302); g.stroke(); } }
  const P = cel(g, [[-60, 372, 1], [-60, -350, 1], [60, -350, 1], [60, 372, 1]], { f: m.f, s: m.s, so: [-24, 0], h: m.h, ho: [12, 0], l: m.l, lw: 3.4 });
  g.save(); g.clip(P);
  // soot from the landing burns, heavier toward the engines
  const sg2 = g.createLinearGradient(0, -100, 0, 372); sg2.addColorStop(0, 'rgba(40,24,30,0)'); sg2.addColorStop(1, `rgba(40,24,30,${.75 * soot})`); g.fillStyle = sg2; g.fillRect(-62, -100, 124, 480);
  g.strokeStyle = rgba(m.l, .45); g.lineWidth = 1.6; for (let yy = -300; yy < 372; yy += 46) { g.beginPath(); g.moveTo(-60, yy); g.lineTo(60, yy); g.stroke(); }
  g.fillStyle = rgba(m.l, .35); g.fillRect(30, -300, 6, 660);   // a chine stripe
  g.restore();
  // hot-staging ring with its vents
  cel(g, [[-60, -390, 1], [60, -390, 1], [60, -350, 1], [-60, -350, 1]], { f: m.k, s: m.kS, so: [-10, 0], l: m.l, lw: 3 });
  g.fillStyle = '#7a6a80'; for (let i = 0; i < 7; i++) g.fillRect(-52 + i * 16, -384, 7, 26);
  // catch pins
  for (const sx of [-1, 1]) cel(g, [[sx * 60, -296, 1], [sx * 80, -294, 1], [sx * 80, -280, 1], [sx * 60, -278, 1]], { f: '#ffb03a', s: '#c0701a', l: '#6a3a10', lw: 2 });
  // engine skirt and bells
  cel(g, [[-60, 372, 1], [60, 372, 1], [56, 384, 1], [-56, 384, 1]], { f: m.k, l: m.l, lw: 2.6 });
  for (const ex of [-68, -34, 0, 34, 68]) cel(g, [[ex - 13, 384, 1], [ex + 13, 384, 1], [ex + 17, 410, 1], [ex - 17, 410, 1]], { f: '#4a4f62', s: '#2a2d3a', so: [-5, 0], l: m.l, lw: 2.2 });
  g.restore();
}
function stampSH(g, x, y, rot, z) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); g.fillStyle = '#000'; g.fillRect(-114, -392, 228, 804); g.restore(); }
const ax = (x, y, rot, z, ly) => [x - Math.sin(rot) * ly * z, y + Math.cos(rot) * ly * z];
// the booster's landing/ascent flame, lined up with its bells (st_cel's flame starts at ship-local y 290)
function shFlame(g, x, y, rot, z, len, t, a) { const [fx, fy] = ax(x, y, rot, z, 120); flame(g, fx, fy, rot, z, len, t, a); }
// the full stack: booster centre at x,y; returns the ship centre
function stack(x, y, rot, z, mS, mB, soot = .2) { drawSH(sg, mB, x, y, rot, z, soot); stampSH(gg, x, y, rot, z); const [sx, sy] = ax(x, y, rot, z, -390 - 290); drawShip(sg, mS, sx, sy, rot, z); stampShip(gg, sx, sy, rot, z); return [sx, sy]; }

// ---------- helpers ----------
function clearGL() { for (const g of [sg, gg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } }
function cam(cx, cy, z, rot = 0) { for (const g of [sg, gg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, H / 2); g.rotate(rot); g.scale(z, z); g.translate(-cx, -cy); } }
function camOff() { sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0); }
function fresh(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.setLineDash([]); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function pill(g, txt, x, y, size, u, col = INK.pink, fg2 = INK.paper) {
  if (u <= 0) return; g.save(); g.translate(x, y); g.scale(u, u); g.font = `900 ${size}px 'Arial Black', sans-serif`; const tw = g.measureText(txt).width;
  g.fillStyle = col; g.beginPath(); g.roundRect(-tw / 2 - size * .6, -size * .9, tw + size * 1.2, size * 1.5, size * .75); g.fill();
  g.fillStyle = fg2; g.textAlign = 'center'; g.fillText(txt, 0, size * .2); g.restore();
}
function spyCard(t, t0, num, lines) {
  const g = fg; fresh(g);
  g.fillStyle = SPY.red; g.fillRect(0, 0, W, H);
  const push = 1 + .05 * seg(t, t0, t0 + 2); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  const u = back(seg(twos(t), t0, t0 + .3), 1.6);
  g.save(); g.translate(520, 540); g.rotate((t - t0) * .05); g.scale(u, u); piece(g, 'a10disc', circ(0, 0, 330, 96), SPY.mus, { gap: SPY.ink }); g.restore();
  g.save(); g.font = '460px Impact'; const nw = g.measureText(num).width; g.restore();
  cutWord(g, num, 520 - nw / 2, 700, 460, t0 + .12, t, SPY.ink, SPY.mus);
  cutWord(g, 'ACT ' + num, 960, 330, 54, t0 + .2, t, SPY.paper, SPY.ink);
  lines.forEach((s, i) => cutWord(g, s, 960, 500 + i * 140, 112, t0 + .32 + i * .2, t, i === lines.length - 1 ? SPY.mus : SPY.paper, SPY.ink));
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---------- the launch site at dusk: world ground y = 0, tower at x = 0 ----------
const TS = .78, TWR = { armX: TS * 135, armY: TS * -910 };
const PADX = TWR.armX + 95;                          // the stack / catch line beside the tower
function dusk(cx, cy, z) {
  const hz = (0 - cy) * z + H / 2, oy = clamp(420 - (hz - 540), -324, 324);
  camOff(); blitPlate(sg, DUSK, 'c', (cx - 200) * .05, oy, 1); blitPlate(gg, DUSK, 'e', (cx - 200) * .05, oy, 1);
  cam(cx, cy, z);
}
function mount(g) { cel(g, [[PADX - 120, 0, 1], [PADX - 100, -150, 1], [PADX + 100, -150, 1], [PADX + 120, 0, 1]], { f: '#4a4060', s: '#2a2238', so: [-10, 0], l: '#1c1a30', lw: 3 });
  g.fillStyle = '#1c1a30'; g.fillRect(PADX - 70, -120, 140, 120); }
const STACKY = -150 - 410 * .62;                     // booster centre standing on the mount

// ---------- the montage of early flight tests ----------
function montage(t) {
  clearGL(); const k = twos(t); let over = {};
  if (t < T.launch || t >= T.ambit) {
    // the stack on the mount beside the tower; later a slow crane up to the top, the bow
    const late = t >= T.ambit, u = late ? eio(seg(t, T.ambit, T.bow + .2)) : eio(seg(t, T.A, T.launch));
    const cx = late ? lerp(120, PADX, u) : lerp(60, 140, u), cy = late ? lerp(-560, -1000, u) : -560, z = late ? lerp(.7, 1.25, u) : lerp(.6, .66, u);
    dusk(cx, cy, z);
    drawTower(sg, gg, 0, 0, TS, 0, false, t, 'far'); mount(sg);
    const [sx, sy] = stack(PADX, STACKY, 0, .62, SHIP.dusk, SH.dusk, .1);
    // vents of boil-off along the stack, on twos
    for (let i = 0; i < 6; i++) { const p = (k * .45 + i / 6) % 1; airbrush(sg, PADX + 40 + p * 120, -300 - i * 90 - p * 30, 12 + p * 40, 10 + p * 26, '#f0e0f0', .5 * (1 - p), .8); }
    if (late && t > T.bow - .35) {
      // the ribbon bow drops onto the nose and settles
      const d = t - T.bow, fall = eio(seg(t, T.bow - .35, T.bow)), sq = d > 0 ? 1 + Math.exp(-d * 6) * Math.sin(d * 22) * .25 : 1;
      const bx = sx, by = lerp(sy - 900, sy - 160 * .62 - 26, fall);
      sg.save(); sg.translate(bx, by); sg.scale(1 / sq, sq);
      for (const s of [-1, 1]) { cel(sg, [[0, 0], [s * 46, -40], [s * 70, -6], [s * 40, 18]], { f: '#e8384a', s: '#a01e30', so: [s * 6, 6], h: '#ff8a90', ho: [-s * 3, -3], l: '#5a0e1a', lw: 3 });
        cel(sg, [[s * 6, 8, 1], [s * 30, 56, 1], [s * 18, 60, 1], [s * 2, 14, 1]], { f: '#d02a3c', l: '#5a0e1a', lw: 2.6 }); }
      cel(sg, [[-12, -10], [12, -10], [12, 12], [-12, 12]], { f: '#ff5a6a', l: '#5a0e1a', lw: 3 });
      sg.restore();
    }
    camOff();
    if (!late) { osd(sg, 'INTEGRATED FLIGHT TEST', 120, 1000, 40); osd(sg, 'STARBASE TX', 1500, 1000, 40); }
    over.power = 1;
  } else if (t < T.staging) {
    // liftoff: the stack climbs on a wall of flame
    const d = t - T.launch, up = 260 * d * d + 120 * d;
    const cx = PADX, cy = -620 - up * .6, z = .78;
    dusk(cx, cy, z);
    drawTower(sg, gg, 0, 0, TS, 0, false, t, 'far'); mount(sg);
    const by = STACKY - up;
    shFlame(gg, PADX, by, 0, .62, 520, t, 1); shFlame(sg, PADX, by, 0, .62, 420, t, .9);
    for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, r = rnd(i), x = PADX + s * (60 + r * (400 + d * 600)), y = -40 - rnd(i + 3) * 120; airbrush(sg, x, y, 70 + d * 120, 50 + d * 80, mix('#f0d0d0', '#ffa070', .6 * (1 - r)), .85, .45); }
    stack(PADX, by, 0, .62, SHIP.dusk, SH.dusk, .1);
    airbrush(gg, PADX, -60, 600, 160, '#ffb060', .6, 1);
    camOff(); over.bloom = 1.1;
  } else if (t < T.engine) {
    // hot staging: the ship lights on top of the booster, a flash ring, the two pull apart
    camOff(); vgrad(sg, 0, 0, W, H, [[0, '#06061a'], [.6, '#1a1a50'], [1, '#6a3a7a']]);
    for (let i = 0; i < 80; i++) { sg.fillStyle = rgba('#ffffff', .6 * rnd(i + 5)); sg.fillRect(rnd(i + 11) * W, rnd(i + 23) * H * .7, 2, 2); }
    const d = t - T.staging, rot = .55, z = .7, gap = 40 * d + 90 * d * d;
    const bx = 900 - Math.sin(rot) * 0, by = 640;
    const [bxx, byy] = ax(bx, by, rot, z, gap);
    drawSH(sg, SH.day, bxx, byy, rot + d * .05, z, .3); stampSH(gg, bxx, byy, rot + d * .05, z);
    const [sx, sy] = ax(bx, by, rot, z, -680);
    flame(gg, sx, sy, rot, z, 200 + gap, t, seg(t, T.staging, T.staging + .1)); flame(sg, sx, sy, rot, z, 160 + gap * .8, t, .8);
    drawShip(sg, SHIP.day, sx, sy, rot, z); stampShip(gg, sx, sy, rot, z);
    const [jx, jy] = ax(bx, by, rot, z, -390 + gap * .5);
    if (d < .5) { airbrush(gg, jx, jy, 260 * (1 - d), 200 * (1 - d), '#ffe0b0', .9 * (1 - d * 2), .5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 40 + d * 400; airbrush(sg, jx + Math.cos(a) * r, jy + Math.sin(a) * r, 30, 20, '#ffd8c0', .7 * (1 - d * 2), .6); } }
    osd(sg, 'STAGING', 120, 110, 42);
  } else if (t < T.control) {
    // engines: the booster's base close up; a few jets sputter out
    camOff(); vgrad(sg, 0, 0, W, H, [[0, '#0a0a26'], [1, '#2a1a4a']]);
    const z = 2.0, x = 960, y = -100 + Math.sin(t * 7) * 4;
    for (const [i, ex] of [-68, -34, 0, 34, 68].entries()) { const on = rnd(i * 7 + Math.floor(t * 8)) > (i === 1 || i === 4 ? .55 : .08) ? 1 : .15;
      for (const g of [sg, gg]) { g.save(); g.translate(x + ex * z, y + 410 * z); g.scale(z, z); g.globalAlpha = on;
        const L1 = (240 + 40 * Math.sin(k * 30 + i)) * (on > .5 ? 1 : .3), gr = g.createLinearGradient(0, 0, 0, L1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, '#ffd08a'); gr.addColorStop(1, 'rgba(255,80,60,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-22, L1 * .5, 0, L1); g.quadraticCurveTo(22, L1 * .5, 15, 0); g.fill(); g.restore(); } }
    drawSH(sg, SH.day, x, y, 0, z, .7); stampSH(gg, x, y, 0, z);
    osd(sg, 'ENGINE OUT', 120, 110, 42, '#ff8a7a');
  } else if (t < T.reentry) {
    // flight control: the ship tumbles
    camOff(); vgrad(sg, 0, 0, W, H, [[0, '#04040e'], [1, '#141844']]);
    blitPlate(sg, EARTH, 'c', 0, -260, 1); blitPlate(gg, EARTH, 'e', 0, -260, 1);
    const d = t - T.control, rot = .4 + d * 2.6, x = 960 + d * 60, y = 460;
    speedLines(sg, x, y, t, .2, '#c0d0ff', 50, 320);
    drawShip(sg, SHIP.day, x, y, rot, .62); stampShip(gg, x, y, rot, .62);
    osd(sg, 'ATTITUDE LOST', 120, 110, 42, '#ff8a7a');
  } else {
    // re-entry: the belly glows
    camOff(); const u = seg(t, T.reentry, T.ambit);
    blitPlate(sg, REENTRY, 'c', 0, -u * 80, 1.05);
    const sh = 8, dx = (rnd(k * 31) - .5) * sh, dy = (rnd(k * 17) - .5) * sh, x = 980 + dx, y = 520 + dy, rot = -1.1, z = .95;
    for (let i = 0; i < 12; i++) { const v = i / 11 - .5; airbrush(gg, x + Math.cos(rot + Math.PI / 2) * v * 520 * z - 90 * z, y + Math.sin(rot + Math.PI / 2) * v * 520 * z + 70 * z, 110 * z, 60 * z, i % 2 ? '#ff6ab0' : '#ffb070', .7, .9); }
    speedLines(gg, x, y, t, .6, '#ffc0e0', 80, 320);
    drawShip(sg, SHIP.hot, x, y, rot, z); stampShip(gg, x, y, rot, z);
    osd(sg, 'RE-ENTRY', 120, 110, 42);
    over.bloom = 1.1;
  }
  // a white pop on every montage cut, two frames
  for (const c of [T.launch, T.staging, T.engine, T.control, T.reentry, T.ambit]) if (t >= c && t < c + 2 / 24) { camOff(); airbrush(gg, W / 2, H / 2, 1400, 900, '#ffffff', .6, 1); }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// ---------- October 2024: the booster comes down into the arms ----------
function boosterCatch(t) {
  clearGL(); const k = twos(t);
  const push = eio(seg(t, T.caught + .3, T.mech + .6));
  const cx = lerp(PADX + 60, PADX - 20, push), cy = lerp(-600, -660, push), z = lerp(.86, 1.3, push);
  const sh = t > T.caught && t < T.caught + .8 ? (1 - seg(t, T.caught, T.caught + .8)) * 14 : 0;
  dusk(cx + (rnd(k * 5) - .5) * sh / z, cy + (rnd(k * 9) - .5) * sh / z, z);
  const armClose = clamp(back(seg(t, T.caught - .18, T.caught + .25), 1.4), 0, 1.04);
  drawTower(sg, gg, 0, 0, TS, armClose, true, t, 'far'); mount(sg);
  const yArm = TWR.armY + 296 * .62, fall = eio(seg(t, T.B, T.caught));
  const y = lerp(yArm - 1300, yArm, fall) + (t > T.caught + .1 ? Math.exp(-(t - T.caught - .1) * 5) * Math.sin((t - T.caught) * 18) * 8 : 0);
  const burn = 1 - seg(t, T.caught + .05, T.caught + .4);
  shFlame(gg, PADX, y, 0, .62, 300 + 200 * fall, t, burn); shFlame(sg, PADX, y, 0, .62, 240 + 120 * fall, t, burn * .85);
  for (let i = 0; i < 10; i++) airbrush(sg, PADX + (rnd(i) - .5) * 600, -60 - rnd(i + 3) * 80, 140, 70, '#d8a0a0', .3 * burn * fall, .7);
  drawSH(sg, SH.dusk, PADX, y, 0, .62, .8); stampSH(gg, PADX, y, 0, .62);
  drawTower(sg, gg, 0, 0, TS, armClose, true, t, 'near');
  if (t < T.caught) speedLines(sg, PADX, y, t, .18, '#ffe8d0', 36, 360);
  camOff();
  if (t > T.caught + .4) { const b = ((t - T.caught) * .2) % 1; airbrush(gg, -200 + b * (W + 400), H * .45, 120, 700, '#ffd8b0', .16, 1); }
  if (t >= T.caught && t < T.caught + 2 / 12) { sg.save(); sg.globalCompositeOperation = 'difference'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, W, H); sg.restore(); speedLines(sg, W * .55, H * .5, T.caught, 1, '#000', 120, 120); }
  if (t > T.oct) { osd(sg, 'OCT.13 2024', 1440, 1000); osd(sg, 'STARBASE TX', 120, 1000, 40); }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, {});
}

// ---------- the chopsticks card ----------
function chopCard(t) {
  const g = fg; fresh(g); const t0 = T.chop;
  g.fillStyle = SPY.mus; g.fillRect(0, 0, W, H);
  const push = 1 + .04 * seg(t, t0, T.Cc); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  // the booster lies across the card like a morsel; two chopsticks from the upper right close on it
  const close = eio(seg(twos(t), t0 + .2, t0 + .6)), sIn = eo(seg(twos(t), t0, t0 + .25)), lift = eio(seg(t, t0 + .7, T.Cc)) * 40;
  const px = 1830 + (1 - sIn) * 400, py = 70 - (1 - sIn) * 300 - lift, base = Math.atan2(640 - py, 900 - px), off = lerp(150, 50, close);
  g.save(); g.translate(px, py); g.rotate(base);
  const stick = (s) => { g.save(); g.translate(0, s * off); g.rotate(-s * .012); piece(g, 'a10stick' + s, () => [[0, -16], [1100, -7], [1100, 7], [0, 16]], SPY.red, { gap: SPY.ink }); g.restore(); };
  stick(-1);
  g.save(); g.translate(880, 0); g.rotate(Math.PI / 2); piece(g, 'a10boo', () => [[-40, -300], [40, -300], [40, -250], [70, -250], [70, -220], [40, -220], [40, 300], [-40, 300], [-40, -220], [-70, -220], [-70, -250], [-40, -250]], SPY.ink, { gap: SPY.mus }); g.restore();
  stick(1);
  g.restore();
  cutWord(g, 'THE CHOPSTICKS', 120, 940, 150, t0 + .2, t, SPY.paper, SPY.ink);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---------- the ship alone in orbit ----------
function shipAlone(t) {
  clearGL(); const u = seg(t, T.Cc, T.E), p = eio(seg(t, T.ship - .3, T.ret + .8));
  const z = lerp(1, 1.12, p);
  blitPlate(sg, SPACE, 'c', u * 40, 0, z); blitPlate(gg, SPACE, 'e', u * 40, 0, z);
  blitPlate(sg, EARTH, 'c', 120 + u * 90, lerp(-120, -60, p), z); blitPlate(gg, EARTH, 'e', 120 + u * 90, lerp(-120, -60, p), z);
  const x = lerp(lerp(700, 860, u), 960, p), y = lerp(330, 420, p), zs = lerp(.3, .55, p);
  const rot = lerp(1.5, 1.5 + .9, eio(seg(t, T.ret, T.E + .2)));   // it turns to come home
  drawShip(sg, SHIP.day, x, y, rot, zs); stampShip(gg, x, y, rot, zs);
  airbrush(gg, x + 40, y - 30, 30, 30, '#ffffff', .25, 1);
  if (t > T.ret) for (let i = 0; i < 3; i++) { const [px, py] = ax(x, y, rot, zs, -200 + i * 30); if (Math.floor(t * 8 + i) % 3 === 0) airbrush(gg, px + 70 * zs, py, 18, 12, '#e0f0ff', .7, .6); }   // RCS puffs
  post.render(sc, gg.canvas, Math.floor(t * 24), null, {});
}

// ---------- Flight 15 ----------
const [kc, kg] = canvas(W, H), [ke, keg] = canvas(W, H);   // the low-angle catch is drawn flat, then keystoned
function flight15(t) {
  clearGL(); const k = twos(t); let over = {};
  if (t < T.orbit) {
    // launch from a new framing: close on the mount, the stack leaves the frame upward
    const d = Math.max(0, t - T.launched), up = 220 * d * d + 80 * d;
    const cx = PADX + 160, cy = lerp(-520, -460, seg(t, T.E, T.launched)) - up * .5, z = .9;
    dusk(cx, cy, z);
    drawTower(sg, gg, 0, 0, TS, 0, false, t, 'far'); mount(sg);
    const by = STACKY - up, ig = seg(t, T.launched - .4, T.launched);
    shFlame(gg, PADX, by, 0, .62, 300 + 400 * seg(t, T.launched, T.orbit), t, ig); shFlame(sg, PADX, by, 0, .62, 240 + 300 * seg(t, T.launched, T.orbit), t, ig * .9);
    if (ig > 0) for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, r = rnd(i + 40), x = PADX + s * (60 + r * (300 + d * 700)), y = -30 - rnd(i + 3) * (60 + d * 90); airbrush(sg, x, y, 60 + d * 140, 40 + d * 90, mix('#f0d0d0', '#ffa070', .6 * (1 - r)), .85, .45); }
    stack(PADX, by, 0, .62, SHIP.dusk, SH.dusk, .2);
    if (ig > 0) airbrush(gg, PADX, -60, 700, 180, '#ffb060', .6 * ig, 1);
    camOff();
    if (t > T.nov) osd(sg, 'NOV.13 2026', 1440, 1000);
    osd(sg, 'FLIGHT 15', 120, 1000, 40);
  } else if (t < T.returned) {
    // orbit; the payload door, the satellites leave one by one
    camOff(); const u = seg(t, T.orbit, T.returned);
    blitPlate(sg, SPACE, 'c', u * 30, 0, 1); blitPlate(gg, SPACE, 'e', u * 30, 0, 1);
    blitPlate(sg, EARTH, 'c', u * 120, -200, 1); blitPlate(gg, EARTH, 'e', u * 120, -200, 1);
    const x = lerp(900, 1020, u), y = 430, rot = 1.48, z = .95;
    for (let i = 0; i < 5; i++) { const s0 = T.payload + i * .5; if (t < s0) continue; const d = t - s0, [px, py] = ax(x, y, rot, z, -40 + i * 6);
      const sx = px - 30 * d - d * 10 * i, sy = py + 36 + 70 * d, a = d * (.6 + i * .1);
      sg.save(); sg.translate(sx, sy); sg.rotate(a); cel(sg, [[-46, -8, 1], [46, -8, 1], [46, 8, 1], [-46, 8, 1]], { f: '#3a4a6a', s: '#1e2840', so: [0, 4], h: '#8aa0d0', ho: [0, -2], l: '#0e1424', lw: 2 }); sg.restore(); }
    drawShip(sg, SHIP.day, x, y, rot, z); stampShip(gg, x, y, rot, z);
    if (t > T.payload - .3) { const [px, py] = ax(x, y, rot, z, -40); sg.fillStyle = '#0c0f1a'; sg.save(); sg.translate(px, py); sg.rotate(rot); sg.fillRect(50 * z, -70 * z, 12 * z, 140 * z); sg.restore(); }
    osd(sg, 'ORBIT', 120, 110, 42); if (t > T.payload) osd(sg, 'PAYLOAD DEPLOYED', 120, 168, 42);
  } else if (t < T.E4) {
    // the next day: re-entry, seen from the other side this time
    camOff(); const u = seg(t, T.returned, T.E4);
    sg.save(); sg.translate(W, 0); sg.scale(-1, 1); blitPlate(sg, REENTRY, 'c', 0, -u * 100, 1.06 + u * .05); sg.restore();
    const sh = 5 + 10 * u, dx = (rnd(k * 31) - .5) * sh, dy = (rnd(k * 17) - .5) * sh, x = 1000 + dx, y = 520 + dy, rot = -1.1, z = lerp(.9, 1.15, u);
    for (const g of [sg, gg]) { g.save(); g.translate(W, 0); g.scale(-1, 1); }
    for (let i = 0; i < 14; i++) { const v = i / 13 - .5; airbrush(gg, x + Math.cos(rot + Math.PI / 2) * v * 520 * z - 90 * z, y + Math.sin(rot + Math.PI / 2) * v * 520 * z + 70 * z, 120 * z, 70 * z, i % 2 ? '#ff6ab0' : '#ffb070', .6 + .3 * u, .9); }
    speedLines(gg, x, y, t, .5 + .4 * u, '#ffc0e0', 90, 320); speedLines(sg, x, y, t, .3, '#ffe0f0', 50, 320);
    drawShip(sg, SHIP.hot, x, y, rot, z); stampShip(gg, x, y, rot, z);
    sg.save(); sg.translate(x, y); sg.rotate(rot); sg.scale(z, z); sg.fillStyle = rgba('#ffd0a0', .85); sg.fillRect(-66, -230, 10, 470); sg.restore();
    sg.restore(); gg.restore();
    osd(sg, 'NOV.14 2026', 1440, 1000); osd(sg, 'RE-ENTRY', 120, 110, 42);
    over.bloom = 1.1; over.halo = .35;
  } else {
    // the catch, from the foot of the tower looking up: drawn flat, mirrored and keystoned into the picture
    camOff();
    blitPlate(sg, DUSK, 'c', 0, -324, 1.1); blitPlate(gg, DUSK, 'e', 0, -324, 1.1);
    for (let i = 0; i < 60; i++) { sg.fillStyle = rgba('#ffe8f0', .5 * rnd(i + 5)); sg.fillRect(rnd(i + 11) * W, rnd(i + 23) * H * .6, 2, 2); }
    for (const g of [kg, keg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); }
    const TS2 = 1.25, armY = TS2 * -910, armX = TS2 * 135, zs = 1.0;
    const push = eio(seg(t, T.E4, T.F)) * .06;
    for (const g of [kg, keg]) { g.translate(W / 2, H / 2); g.scale(1 + push, 1 + push); g.translate(-(armX + 60), -(armY + 120)); }
    const armClose = clamp(back(seg(t, T.caught2 - .18, T.caught2 + .25), 1.4), 0, 1.04), lit = true;
    drawTower(kg, keg, 0, 0, TS2, armClose, lit, t, 'far');
    const flipU = eio(seg(twos(t), T.upright, T.upright + .9)), fall = eio(seg(t, T.E4, T.caught2));
    const sx = lerp(armX + 520, armX + 152, eio(seg(t, T.E4, T.caught2))), yC = armY + 90 * zs;
    const sy = lerp(armY - 1500, yC, fall) + (t > T.caught2 + .1 ? Math.exp(-(t - T.caught2 - .1) * 5) * Math.sin((t - T.caught2) * 18) * 10 : 0);
    const rot = lerp(-1.45, 0, flipU), burn = seg(t, T.fired - .05, T.fired + .25) * (1 - seg(t, T.caught2 + .05, T.caught2 + .4));
    flame(keg, sx, sy, rot, zs, 300 + 160 * fall, t, burn); flame(kg, sx, sy, rot, zs, 240 + 100 * fall, t, burn * .85);
    drawShip(kg, SHIP.dusk, sx, sy, rot, zs);
    stampShip(keg, sx, sy, rot, zs);
    drawTower(kg, keg, 0, 0, TS2, armClose, lit, t, 'near');
    // keystone: narrower toward the top of frame (we look up), mirrored left-right, a slight Dutch tilt
    const vx = W / 2, st = 8;
    for (const [src, dst] of [[kc, sg], [ke, gg]]) { dst.save(); dst.translate(W / 2, H / 2); dst.rotate(-.05); dst.translate(-W / 2, -H / 2);
      for (let y = 0; y < H; y += st) { const s = lerp(.72, 1.28, (y + st / 2) / H); dst.save(); dst.translate(vx, 0); dst.scale(-s, 1); dst.drawImage(src, 0, y, W, st + 1, -vx, y, W, st + 1); dst.restore(); }
      dst.restore(); }
    if (t > T.caught2 + .4) { const b = ((t - T.caught2) * .2) % 1; airbrush(gg, -200 + b * (W + 400), H * .45, 120, 700, '#ffd8b0', .18, 1); }
    if (t >= T.caught2 && t < T.caught2 + 2 / 12) { sg.save(); sg.globalCompositeOperation = 'difference'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, W, H); sg.restore(); speedLines(sg, W * .45, H * .4, T.caught2, 1, '#000', 120, 120); }
    osd(sg, 'NOV.14 2026', 1440, 1000); osd(sg, 'STARBASE TX', 120, 1000, 40);
  }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// ---------- the scorecard: ship caught, booster offshore ----------
function shakeOf(t, list) { let s = 0; for (const x of list) { const d = t - x; if (d >= 0 && d < .45) s = Math.max(s, (1 - d / .45) ** 2 * 14); } return s; }
function towerIcon(g, x, y, s, close) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = INK.ink; g.fillRect(-20, -300, 40, 300);
  for (const sx of [-1, 1]) { g.save(); g.translate(20, -200); g.rotate(sx * .5 * (1 - close)); g.fillRect(0, -6 + sx * 14, 120, 12); g.restore(); }
  g.restore();
}
function scorecard(t) {
  const g = fg; fresh(g); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.home, T.notyet]), f = Math.floor(t * 30);
  const pc = eio(seg(t, T.scenic - .3, T.scenic + .4)) * (1 - eio(seg(t, T.historic - .2, T.historic + .5)));
  const cx = lerp(W / 2, 1390, pc), cy = lerp(H / 2, 520, pc), z = lerp(1 + .03 * seg(t, T.F, T.G), 1.35, pc);
  g.translate(W / 2 + (rnd(f) - .5) * sh, H / 2 + (rnd(f + 9) - .5) * sh); g.scale(z, z); g.translate(-cx, -cy);
  hud(g, 'FLIGHT 15 · RECOVERY', 'NOV.14 2026');
  g.fillStyle = rgba(INK.ink, .5); g.fillRect(958, 170, 4, 600);
  // right column: the booster
  headline(g, 'BOOSTER', 1060, 250, 86, T.booster - .1, t);
  const bIn = back(seg(t, T.booster, T.booster + .4));
  if (bIn > 0) { towerIcon(g, 1150, 680, bIn * .9, 0);
    // the sea, the dashed path from the tower out to it, the landing area
    g.fillStyle = '#bcd0f4'; g.fillRect(1380, 640, 480, 50); halftone(g, (c) => c.rect(1380, 640, 480, 50), () => .45, INK.over, 14, .3);
    const p = eio(seg(t, T.diverted - .1, T.offshore + .2));
    if (p > 0) { g.save(); g.setLineDash([18, 12]); g.lineWidth = 7; g.strokeStyle = INK.red; g.beginPath(); const N = 40; for (let i = 0; i <= N * p; i++) { const s = i / N, x = lerp(1230, 1640, s), y = 470 - Math.sin(s * Math.PI) * 140 + s * 150; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
    if (t > T.offshore) { const u = back(seg(t, T.offshore, T.offshore + .3)); g.save(); g.translate(1640, 630); g.scale(u, u); g.strokeStyle = INK.ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-26, -26); g.lineTo(26, 26); g.moveTo(26, -26); g.lineTo(-26, 26); g.stroke(); g.restore(); }
    pill(g, 'OFFSHORE', 1620, 760, 40, back(seg(t, T.offshore, T.offshore + .3)), INK.ink);
    pill(g, 'AUTOMATED ABORT', 1440, 360, 34, back(seg(t, T.abort, T.abort + .3)), INK.pink);
  }
  // left column: the ship
  headline(g, 'SHIP', 160, 250, 86, T.shipW - .1, t);
  const sIn = back(seg(t, T.shipW, T.shipW + .4));
  if (sIn > 0) { towerIcon(g, 360, 680, sIn * .9, eio(seg(t, T.home - .3, T.home)));
    g.save(); g.translate(470, 520 + 30 * (1 - eio(seg(t, T.shipW, T.home)))); g.scale(sIn * .9, sIn * .9); g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-26, -150, 52, 300, [26, 26, 6, 6]); g.fill(); g.restore(); }
  if (t > T.home) { const u = back(seg(t, T.home, T.home + .3)); g.save(); g.translate(700, 500); g.scale(u, u); g.strokeStyle = INK.over; g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-60, 0); g.lineTo(-10, 50); g.lineTo(80, -70); g.stroke(); g.restore(); }
  pill(g, 'CAUGHT', 700, 660, 46, back(seg(t, T.home, T.home + .3)), INK.over);
  // the postcard from the Gulf
  if (t > T.scenic - .2) {
    const u = eo(seg(t, T.scenic - .2, T.scenic + .3)), x = lerp(2300, 1390, u), y = 520, rot = .08 + Math.sin(t * .8) * .01;
    g.save(); g.translate(x, y); g.rotate(rot);
    g.shadowColor = 'rgba(40,30,10,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.fillStyle = '#fbf3e0'; g.fillRect(-300, -190, 600, 380); g.shadowColor = 'transparent';
    g.fillStyle = '#ffcf3a'; g.fillRect(-270, -160, 540, 170); g.fillStyle = '#9fc0f0'; g.fillRect(-270, 10, 540, 120);
    g.fillStyle = '#ff8a3a'; g.beginPath(); g.arc(150, 10, 60, Math.PI, TAU); g.fill();
    g.fillStyle = INK.ink; g.fillRect(-60, -70, 20, 90); g.fillRect(-80, 14, 60, 10);   // a tiny booster on its landing spot
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(31,42,72,.4)'; g.fillRect(-250 + i * 130 + (t * 20) % 40, 50 + i * 16, 90, 5); }
    g.font = "900 34px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('GREETINGS FROM THE GULF', 0, 168);
    g.strokeStyle = INK.ink; g.lineWidth = 6; g.strokeRect(-300, -190, 600, 380);
    g.restore();
  }
  // the bottom line: the full recovery, not yet
  if (t > T.full - .2) { g.save(); g.globalAlpha = eo(seg(t, T.full - .2, T.full + .2)); g.font = "900 54px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('FULL TWO-STAGE RECOVERY', 900, 900); g.restore(); }
  stamp(g, 'NOT YET', 1640, 900, 72, T.notyet, t, INK.red, -.1);
  grain(g, t);
}

// ---------- demonstration vs operational system ----------
function plates(t) {
  const g = fg; fresh(g); g.drawImage(pp, 0, 0);
  const u = seg(t, T.G, T.t1), cx = lerp(820, 1100, eio(u)), z = lerp(1.06, 1.12, u);
  hud(g, 'THE DISTINCTION', 'WHAT COUNTS');
  g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -H / 2);
  headline(g, 'THAT DISTINCTION MATTERS', 330, 300, 76, w(64, 'distinction') - .1, t);
  const plate = (x, y, wd, txt, u2, sub) => { if (u2 <= 0) return; g.save(); g.translate(x, y + (1 - u2) * 80); g.globalAlpha = clamp(u2);
    g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-wd / 2, -150, wd, 300, 18); g.fill();
    halftone(g, (c) => c.rect(-wd / 2 + 16, -134, wd - 32, 268), (px, py) => clamp((px + wd / 2) / wd * .5), INK.over, 16, .3);
    g.fillStyle = INK.paper; g.font = "900 58px 'Arial Black', sans-serif"; g.textAlign = 'center'; txt.forEach((s, i) => g.fillText(s, 0, -10 + i * 70 - (txt.length - 1) * 35));
    g.font = "800 30px Consolas, monospace"; g.fillStyle = INK.hi; g.fillText(sub, 0, 115); g.restore(); };
  plate(560, 560, 640, ['DEMONSTRATION'], back(seg(t, T.demo - .1, T.demo + .3)), 'IT WORKED ONCE');
  plate(1500, 560, 760, ['FULLY OPERATIONAL', 'REUSABLE SYSTEM'], back(seg(t, T.oper - .1, T.oper + .3)), 'EVERY FLIGHT, BOTH STAGES');
  // the gap and the not-equal sign
  if (t > T.not - .1) { const s = back(seg(t, T.not - .1, T.not + .25)); g.save(); g.translate(1030, 560); g.scale(s, s); g.fillStyle = INK.red; g.fillRect(-46, -30, 92, 16); g.fillRect(-46, 14, 92, 16); g.save(); g.rotate(-.5); g.fillRect(-7, -66, 14, 132); g.restore(); g.restore(); }
  // under the right plate: the tally of flights that would have to repeat the catch, ticking on
  if (t > T.oper + .3) { const n = Math.floor(seg(t, T.oper + .3, T.system + .6) * 12); g.strokeStyle = INK.ink; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = 1170 + i * 56, y = 820; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x - 2, y + 14); g.lineTo(x + 18, y - 16); g.stroke(); } }
  if (t > T.demo + .3) { g.strokeStyle = INK.ink; g.lineWidth = 7; g.lineCap = 'round'; const x = 560, y = 820; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x - 2, y + 14); g.lineTo(x + 18, y - 16); g.stroke(); }
  grain(g, t);
}

export const act = {
  name: 'The Chopsticks and the Return', t0: T.t0, t1: T.t1,
  render(t) {
    if (t < T.A) { spyCard(t, T.t0, '10', ['THE CATCH WAS', 'ONLY HALF', 'THE STORY']); return 'flat'; }
    if (t < T.B) { montage(t); return 'gl'; }
    if (t < T.chop) { boosterCatch(t); return 'gl'; }
    if (t < T.Cc) { chopCard(t); return 'flat'; }
    if (t < T.E) { shipAlone(t); return 'gl'; }
    if (t < T.F) { flight15(t); return 'gl'; }
    if (t < T.G) { scorecard(t); return 'flat'; }
    plates(t); return 'flat';
  },
};

const EV10 = [
  [T.t0, 'stab'], [T.t0 + .12, 'slap'], [T.t0 + .32, 'slap'], [T.A, 'music:tension'],
  [T.launch, 'ignite'], [T.staging, 'flash'], [T.engine, 'boom'], [T.control, 'stab'], [T.reentry, 'flash'], [T.ambit, 'roar_end'], [T.bow, 'pop'],
  [T.B, 'music:wonder'], [T.B, 'ignite'], [T.caught - .2, 'rise'], [T.caught, 'catch'], [T.chop, 'slap'], [T.chop + .55, 'stab'],
  [T.Cc, 'silence'], [T.ret, 'tick'],
  [T.E, 'music:triumph'], [T.launched - .4, 'ignite'], [T.orbit, 'roar_end'], [T.payload, 'pop'], [T.returned, 'flash'],
  [T.E4, 'wipe'], [T.fired, 'ignite'], [T.caught2 - .2, 'rise'], [T.caught2, 'catch'],
  [T.F, 'page'], [T.F, 'music:reflect'], [T.booster, 'pop'], [T.diverted - .1, 'draw'], [T.offshore, 'pop'], [T.abort, 'pop'], [T.shipW, 'pop'], [T.home, 'stamp'],
  [T.scenic - .2, 'page'], [T.full - .2, 'pop'], [T.notyet, 'stamp'],
  [T.G, 'page'], [T.demo - .1, 'slap'], [T.not - .1, 'stamp'], [T.oper - .1, 'slap'],
];
for (const [t, type] of EV10) cue(t, type);
