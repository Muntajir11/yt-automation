// Act 9 · From a Reusable Booster to a Reusable System (lines 54-58): SPY card, DOS fleet numbers, one BLU sheet
// (Falcon 9 vs Starship, then steel and Raptor), DOS "visual rhyme, not cause".
import { W, H, ls, le, w, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, cue } from '../core.js';
import { rgba, TAU } from '../engine/cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
import * as B from '../st_blue.js';
const { INK, pp, halftone, headline, stamp, hud, drawNut } = D;
const { SPY, piece, cutWord, spc } = S;
const { BLUE, HAND, TECH, sheet, draw, paper, hatch, note, dim, balloon, titleBlock, rectPts, circPts } = B;

const t0 = ls(54) - 0.6, t1 = ls(59) - 0.6;
const T = {
  A: w(54, 'booster') - 0.1, routine: w(54, 'routine'), y2025: w(54, '2025'), rep: w(54, 'reported'),
  A2: w(54, '165') - 0.35, n165: w(54, '165'), launches: w(54, 'launches'), only: w(54, 'only'), eight: w(54, 'eight'), flown: w(54, 'flown'),
  B: ls(55) - 0.3, discards: w(55, 'discards'), upper: w(55, 'upper'),
  ship: w(56, 'starship'), fully: w(56, 'fully'), two: w(56, 'twostage'), sh: w(56, 'super'), st: w(56, 'starship', 2), eff: w(56, 'effect'),
  away: w(56, 'throwing'), stopped: w(56, 'stopped'), too: w(56, 'too'),
  C: ls(57) - 0.3, stainless: w(57, 'stainless'), steel: w(57, 'steel'), raptor: w(57, 'raptor'), methane: w(57, 'methane'), oxygen: w(57, 'oxygen'),
  D: ls(58) - 0.25, nut: w(58, 'nut'), rhyme: w(58, 'rhyme'), cause: w(58, 'causeandeffect'),
  D2: w(58, 'starship') - 0.2, structural: w(58, 'structural'), thermal: w(58, 'thermal'), manuf: w(58, 'manufacturing'),
  D3: w(58, 'the', 3) - 0.1, notmake: w(58, 'not', 2), whole: w(58, 'whole'),
  D4: w(58, 'the', 5) - 0.15, universe: w(58, 'universe'), coinc: w(58, 'coincidences'), docs: w(58, 'documentaries'), promote: w(58, 'promote'), spec: w(58, 'specifications'),
};

// ---------- shared bits ----------
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function shakeOf(t, list, amp = 18) { let s = 0; for (const x of list) { const d = t - x; if (d >= 0 && d < .5) s = Math.max(s, (1 - d / .5) ** 2 * amp); } return s; }
function pop(t, a, d = .35) { return back(seg(t, a, a + d)); }
function label(g, text, x, y, size = 30, col = INK.ink, align = 'center') { g.save(); g.font = `800 ${size}px Consolas, monospace`; g.fillStyle = col; g.textAlign = align; g.fillText(text, x, y); g.restore(); }
// a halftone booster: ink outline, steel fill, legs; (x, y) = base centre, s = scale (220 px tall at 1)
function booster(g, x, y, s, legs = 1, col = '#c8ccd6') {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  g.fillStyle = col; g.strokeStyle = INK.ink; g.lineWidth = 6;
  g.beginPath(); g.roundRect(-18, -220, 36, 220, 4); g.fill(); g.stroke();
  g.fillStyle = INK.ink; g.fillRect(-18, -220, 36, 26); g.fillRect(-18, -120, 36, 6);
  g.fillRect(-28, -214, 10, 12); g.fillRect(18, -214, 10, 12);   // grid fins
  if (legs > 0) { g.lineWidth = 6; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * 16, -40); g.lineTo(k * (16 + 22 * legs), 6); } g.stroke(); }
  g.restore();
}
// a steel Starship stack silhouette in halftone, (x, y) base centre, height h
function steelStack(g, x, y, h, full = true) {
  const wd = h * 0.085, top = y - h, nose = h * .1, split = y - h * .54;
  const out = (c) => { c.moveTo(x - wd / 2, y); c.lineTo(x - wd / 2, top + nose); c.quadraticCurveTo(x - wd / 2, top, x, top); c.quadraticCurveTo(x + wd / 2, top, x + wd / 2, top + nose); c.lineTo(x + wd / 2, y); c.closePath(); };
  g.save(); g.beginPath(); out(g); g.fillStyle = '#cfd4dc'; g.fill(); g.restore();
  halftone(g, out, (px) => clamp((px - x + wd * .2) / wd + .15), INK.over, 12, .5);
  g.save(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - wd * .32, top + nose, wd * .1, h - nose); g.restore();
  g.save(); g.lineWidth = 6; g.strokeStyle = INK.ink; g.lineJoin = 'round';
  g.beginPath(); out(g); g.stroke();
  if (full) { g.beginPath(); g.moveTo(x - wd / 2, split); g.lineTo(x + wd / 2, split); g.stroke(); }
  g.fillStyle = INK.ink;   // flaps and fins
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + k * wd / 2, top + nose * 1.2); g.lineTo(x + k * wd * .95, top + nose * 1.6); g.lineTo(x + k * wd / 2, top + nose * 2.3); g.fill();
    g.beginPath(); g.moveTo(x + k * wd / 2, split - h * .1); g.lineTo(x + k * wd * 1.05, split - h * .02); g.lineTo(x + k * wd / 2, split - h * .01); g.fill();
    if (full) g.fillRect(x + k * wd / 2 - (k < 0 ? wd * .25 : 0), split + h * .03, wd * .25, wd * .12); }
  g.restore();
}
function dotWipe(g, t, a, b) {
  const u = seg(t, a, b); if (u <= 0) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1714'; g.beginPath();
  const st = 80; for (let i = 0; i <= W / st + 1; i++) for (let j = 0; j <= H / st + 1; j++) { const d = clamp(u * 1.6 - (i + j) / ((W + H) / st) * .6); if (d <= 0) continue; const x = i * st, y = j * st; g.moveTo(x + d * st * .75, y); g.arc(x, y, d * st * .75, 0, TAU); }
  g.fill();
}

// ---------- the SPY chapter card ----------
function card(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SPY.paper; g.fillRect(0, 0, W, H);
  const z = 1 + .035 * seg(t, t0, T.A); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
  const u = back(seg(twos(t), t0 + .02, t0 + .3), 1.6);
  g.save(); g.translate(1460, 560); g.scale(u, u); g.translate(-1460, -560); piece(g, 'a9disc', S.circ(1460, 560, 330, 96), SPY.red, { gap: SPY.ink }); g.restore();
  cutWord(g, '9', 1310, 790, 520, t0 + .06, t, SPY.paper, SPY.ink);
  cutWord(g, 'ACT NINE', 140, 330, 50, t0 + .1, t, SPY.redD, SPY.paper);
  cutWord(g, 'HALF-REUSABLE', 130, 500, 130, t0 + .25, t, SPY.ink, SPY.paper);
  cutWord(g, "WASN'T", 130, 650, 130, t0 + .45, t, SPY.ink, SPY.paper);
  cutWord(g, 'ENOUGH', 130, 800, 130, t0 + .65, t, SPY.red, SPY.paper);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---------- DOS: the fleet numbers ----------
function fleet(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.routine, T.eight + .7]);
  const push = 1 + .04 * seg(t, T.A, T.B);
  g.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sh, H / 2 + (rnd(Math.floor(t * 30) + 9) - .5) * sh); g.scale(push, push); g.translate(-W / 2, -H / 2);
  if (t < T.A2) {
    hud(g, 'FLEET LOG', 'FALCON 9 · BOOSTER REUSE');
    // one booster flying the loop again and again: up an arc, back down to the pad; every landing adds a tally mark
    const per = 1.15, k = (t - T.A) / per, n = Math.floor(k), f = k - n;
    const cx = 1240, base = 860;
    g.save(); g.setLineDash([14, 14]); g.lineDashOffset = -t * 40; g.lineWidth = 5; g.strokeStyle = rgba(INK.over, .6);
    g.beginPath(); g.ellipse(cx, base, 300, 520, 0, Math.PI, 0); g.stroke(); g.restore();
    piece(g, 'a9pad', () => [[cx - 400, base], [cx + 400, base], [cx + 380, base + 40], [cx - 380, base + 40]], INK.ink, { gap: null });
    label(g, 'PAD', cx - 300, base + 30, 22, INK.paper);
    const a = Math.PI + f * Math.PI, bx = cx + Math.cos(a) * 300, by = base + Math.sin(a) * 520;
    g.save(); g.translate(bx, by); g.rotate(Math.cos(a) * .0 + (f - .5) * Math.PI * .9); booster(g, 0, 110, .9, clamp(1 - Math.abs(f - .5) * 3)); g.restore();
    // tally
    const marks = Math.min(40, n);
    g.save(); g.strokeStyle = INK.ink; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < marks; i++) { const grp = Math.floor(i / 5), j = i % 5, x = 150 + grp * 120 + j * 20, y = 300; g.beginPath(); if (j < 4) { g.moveTo(x, y); g.lineTo(x + 3, y + 90); } else { g.moveTo(x - 92, y + 70); g.lineTo(x + 4, y + 18); } g.stroke(); }
    g.restore();
    label(g, 'FLIGHTS', 150, 440, 30, INK.ink, 'left');
    stamp(g, 'ROUTINE', 420, 600, 110, T.routine, t, INK.red, -.12);
    if (t > T.y2025 - .05) headline(g, '2025', 150, 900, 170, T.y2025 - .05, t, INK.ink, INK.hi);
  } else {
    hud(g, 'IN 2025', 'FALCON-FAMILY LAUNCHES · NEW BOOSTERS');
    // giant halftone 165, then "LAUNCHES"
    const u = pop(t, T.n165 - .05, .4);
    g.save(); g.translate(560, 600); g.scale(u, u); g.translate(-560, -600);
    halftone(g, (c) => { c.font = "900 430px 'Arial Black', sans-serif"; c.rect(90, 290, 960, 400); }, (x, y) => clamp(.25 + (x - 90) / 1400 + Math.sin(y * .01) * .05), INK.over, 16, .26);
    g.font = "900 430px 'Arial Black', sans-serif"; g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(INK.hi, .95); g.fillText('165', 100, 680); g.globalCompositeOperation = 'source-over';
    g.lineWidth = 10; g.strokeStyle = INK.ink; g.strokeText('165', 100, 680); g.restore();
    if (t > T.launches - .1) headline(g, 'LAUNCHES', 120, 820, 110, T.launches - .1, t);
    // 165 launch dots fill in, 15 x 11
    const fill = eo(seg(t, T.n165, T.launches + .6)) * 165;
    for (let i = 0; i < 165; i++) {
      const c = i % 15, r = Math.floor(i / 15), x = 1180 + c * 44, y = 240 + r * 44; const on = clamp(fill - i);
      if (on <= 0) { g.fillStyle = rgba(INK.ink, .12); g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); continue; }
      const used = t > T.eight + .7 && i >= 8; g.fillStyle = i < 8 && t > T.eight ? INK.red : (used ? rgba(INK.ink, .55) : INK.ink);
      g.beginPath(); g.arc(x, y, 14 * back(on, 3), 0, TAU); g.fill();
    }
    label(g, 'EACH DOT = ONE LAUNCH', 1180, 780, 24, rgba(INK.ink, .7), 'left');
    // only eight new boosters
    if (t > T.only - .1) {
      g.save(); g.fillStyle = INK.ink; g.beginPath(); g.roundRect(1160, 820, 660, 160, 18); g.fill(); g.restore();
      for (let i = 0; i < 8; i++) { const v = pop(t, T.eight + i * .07, .3); if (v <= 0) continue; booster(g, 1215 + i * 52, 955, .55 * v, 1, '#ffcf3a'); }
      label(g, 'NEW', 1680, 890, 40, INK.paper); label(g, 'BOOSTERS', 1680, 935, 30, INK.paper);
      stamp(g, '8 NEW', 1560, 640, 84, T.eight + .7, t, INK.red, .12);
    }
  }
  grain(g, t);
}

// ---------- BLU: one sheet, Falcon 9 then Starship, then steel and Raptor ----------
// sheet units (2880 x 1620); not to scale
const F9 = { x: 700, base: 1430 }, SS = { x: 1960, base: 1440 };
const f9s1 = rectPts(F9.x - 40, 680, 80, 750), f9is = rectPts(F9.x - 40, 600, 80, 80), f9s2 = rectPts(F9.x - 40, 420, 80, 180);
const f9fair = [[F9.x - 52, 420], [F9.x - 52, 330], [F9.x - 30, 268], [F9.x, 250], [F9.x + 30, 268], [F9.x + 52, 330], [F9.x + 52, 420], [F9.x - 52, 420]];
const shB = rectPts(SS.x - 64, 800, 128, 640);
const stB = [[SS.x - 64, 800], [SS.x - 64, 330], [SS.x - 52, 250], [SS.x - 26, 200], [SS.x, 188], [SS.x + 26, 200], [SS.x + 52, 250], [SS.x + 64, 330], [SS.x + 64, 800]];
const stBody = [...stB, [SS.x - 64, 800]];
const ch4 = [[SS.x - 50, 380], [SS.x + 50, 380], [SS.x + 50, 560], [SS.x - 50, 560]], lox = [[SS.x - 50, 590], [SS.x + 50, 590], [SS.x + 50, 760], [SS.x - 50, 760]];
const tank = (q, p) => { const [x0, y0] = q[0], [x1, y1] = q[2]; const pts = [[x0, y0 + 20], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i / 12 * Math.PI; return [(x0 + x1) / 2 + Math.cos(a) * (x1 - x0) / 2, y0 + 20 + Math.sin(a) * 20]; }), [x1, y1 - 20], ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [(x0 + x1) / 2 + Math.cos(a) * (x1 - x0) / 2, y1 - 20 + Math.sin(a) * 20]; }), [x0, y0 + 20]]; return pts; };
// Raptor detail, inside callout circle centred (RX, RY)
const RX = 2560, RY = 1130, RR = 240, RK = RR / 300;
const bell = [[-46, 10], [-30, 40], [-120, 260], [120, 260], [30, 40], [46, 10]];
const chamber = rectPts(-60, -110, 120, 120);
const pumpL = rectPts(-200, -180, 90, 90), pumpR = rectPts(110, -180, 90, 90);
function blue(t) {
  const g = fg;
  // camera keys
  const cams = [
    [T.B, 1160, 760, .82], [T.ship - .3, 1180, 770, .86],
    [T.ship + 1.2, 1700, 760, .8], [T.eff - .2, 1710, 770, .84],
    [T.eff + 1.6, 1440, 810, .667], [T.C, 1440, 810, .69],
    [T.stainless - .2, 1780, 760, .9], [T.raptor - .3, 1790, 770, .92], [T.raptor + .6, 1800, 780, .92], [T.D, 1805, 785, .94],
  ];
  let k = 0; while (k < cams.length - 2 && t > cams[k + 1][0]) k++;
  const [ta, xa, ya, za] = cams[k], [tb, xb, yb, zb] = cams[k + 1], u = eio(seg(t, ta, tb));
  const cam = sheet(g, lerp(xa, xb, u), lerp(ya, yb, u), lerp(za, zb, u)); const lw = cam.lw;
  titleBlock(g, 'FROM BOOSTER TO SYSTEM', 'simplified reconstruction · not to scale', T.B, t);
  g.save(); g.translate(0, -70);
  // ---- Falcon 9 ----
  const a = T.B + .1;
  draw(g, [[F9.x, 220], [F9.x, 1480]], seg(t, a, a + .6), { w: lw(1.2), dash: [30, 10, 6, 10] });
  draw(g, [[F9.x - 260, F9.base], [F9.x + 260, F9.base]], seg(t, a, a + .5), { w: lw(2) });
  paper(g, f9s1, seg(t, a + .3, a + .5)); draw(g, f9s1, seg(t, a + .2, a + 1.2), { w: lw(3.4) });
  draw(g, f9is, seg(t, a + .9, a + 1.4), { w: lw(3) }); hatch(g, f9is, seg(t, a + 1.2, a + 1.8), 12, lw(1.2));
  for (const k2 of [-1, 1]) draw(g, [[F9.x + k2 * 30, 1350], [F9.x + k2 * 110, F9.base]], seg(t, a + 1, a + 1.5), { w: lw(3) });
  const up = T.upper - .15, ghost = t > up;
  if (!ghost) { draw(g, f9s2, seg(t, a + 1.2, a + 1.8), { w: lw(3) }); draw(g, f9fair, seg(t, a + 1.5, a + 2.1), { w: lw(3) }); }
  else { const blink = t < up + 1 ? (Math.floor((t - up) * 8) % 2 ? .4 : 1) : 1; g.save(); g.globalAlpha = blink; draw(g, f9s2, 1, { w: lw(3), dash: [16, 12] }); draw(g, f9fair, 1, { w: lw(3), dash: [16, 12] }); g.restore(); }
  note(g, 'FALCON 9', F9.x - 90, 1530, a + .8, t, 44, { font: TECH });
  dim(g, [F9.x - 200, 680], [F9.x - 200, 1430], 'STAGE 1 · LANDS', seg(t, a + 1.6, a + 2.2), 28);
  // the discarded tag
  if (t > T.discards - .1) {
    draw(g, [[F9.x + 50, 470], [F9.x + 230, 400]], seg(t, T.discards - .1, T.discards + .2), { w: lw(1.6) });
    note(g, 'UPPER STAGE', F9.x + 240, 390, T.discards, t, 34);
    note(g, 'DISCARDED', F9.x + 240, 440, T.discards + .25, t, 46, { font: TECH });
    draw(g, [[F9.x + 230, 452], [F9.x + 480, 412]], seg(t, T.stopped, T.stopped + .25), { w: lw(4) });
    draw(g, [[F9.x + 230, 410], [F9.x + 480, 450]], seg(t, T.stopped + .2, T.stopped + .45), { w: lw(4) });
  }
  // ---- Starship + Super Heavy ----
  const b = T.ship;
  draw(g, [[SS.x, 140], [SS.x, 1490]], seg(t, b - .2, b + .4), { w: lw(1.2), dash: [30, 10, 6, 10] });
  draw(g, [[SS.x - 330, SS.base], [SS.x + 330, SS.base]], seg(t, b - .2, b + .3), { w: lw(2) });
  paper(g, shB, seg(t, b + .3, b + .6)); draw(g, shB, seg(t, b, b + 1.2), { w: lw(3.4) });
  paper(g, stBody, seg(t, b + .8, b + 1.1)); draw(g, stB, seg(t, b + .6, b + 1.8), { w: lw(3.4) });
  for (const k2 of [-1, 1]) {   // grid fins, flaps, engine bells
    draw(g, rectPts(SS.x + (k2 < 0 ? -104 : 64), 820, 40, 26), seg(t, b + 1.2, b + 1.5), { w: lw(2) });
    draw(g, [[SS.x + k2 * 64, 290], [SS.x + k2 * 112, 330], [SS.x + k2 * 64, 380]], seg(t, b + 1.6, b + 2), { w: lw(2.4) });
    draw(g, [[SS.x + k2 * 64, 690], [SS.x + k2 * 128, 770], [SS.x + k2 * 128, 800], [SS.x + k2 * 64, 800]], seg(t, b + 1.6, b + 2), { w: lw(2.4) });
  }
  for (let i = 0; i < 4; i++) { const x = SS.x - 48 + i * 32; draw(g, [[x - 8, 1440], [x - 14, 1470], [x + 14, 1470], [x + 8, 1440]], seg(t, b + 1.4 + i * .08, b + 1.7 + i * .08), { w: lw(2) }); }
  draw(g, [[SS.x - 64, 1180], [SS.x + 64, 1180]], seg(t, b + 1.3, b + 1.6), { w: lw(1.4) });
  note(g, 'STARSHIP + SUPER HEAVY', SS.x, 1510, b + .6, t, 40, { font: TECH, align: 'center' });
  note(g, 'FULLY REUSABLE', SS.x + 330, 300, T.fully, t, 50, { font: TECH });
  draw(g, [[SS.x + 320, 312], [SS.x + 720, 312]], seg(t, T.fully + .3, T.fully + .7), { w: lw(2) });
  // the two stages: brackets on "two-stage", balloons (left side) on "below" / "above"
  dim(g, [SS.x + 200, 1440], [SS.x + 200, 800], '', seg(t, T.two, T.two + .4));
  dim(g, [SS.x + 200, 800], [SS.x + 200, 188], '', seg(t, T.two + .2, T.two + .6));
  balloon(g, SS.x - 300, 1120, SS.x - 70, 1120, 1, seg(t, T.sh - .05, T.sh + .45)); note(g, 'SUPER HEAVY · BELOW', SS.x - 345, 1132, T.sh + .3, t, 40, { align: 'right' });
  balloon(g, SS.x - 300, 520, SS.x - 70, 520, 2, seg(t, T.st - .1, T.st + .4)); note(g, 'STARSHIP · ABOVE', SS.x - 345, 532, T.st + .25, t, 40, { align: 'right' });
  // "stopped doing that too": a return arrow from the top of the stack back to the ground
  if (t > T.stopped + .4) {
    const ra = Array.from({ length: 30 }, (_, i) => { const q = i / 29; return [SS.x - 110 - Math.sin(q * Math.PI) * 170, 200 + q * 1200]; });
    draw(g, ra, seg(t, T.stopped + .4, T.too + .6), { w: lw(2.4), dash: [18, 12] });
    if (t > T.too + .6) { g.save(); g.fillStyle = BLUE.line; g.translate(SS.x - 110, 1400); g.rotate(1.1); g.beginPath(); g.moveTo(0, 0); g.lineTo(-24, -12); g.lineTo(-24, 12); g.fill(); g.restore(); }
    note(g, 'BOTH STAGES', SS.x - 330, 820, T.too - .3, t, 40, { align: 'right' }); note(g, 'COME BACK', SS.x - 330, 870, T.too, t, 40, { align: 'right' });
  }
  // ---- line 57: steel hull, tanks, Raptor ----
  const c = T.stainless;
  hatch(g, stBody, seg(t, c, c + 1.3), 14, lw(1.4)); hatch(g, shB, seg(t, c + .3, c + 1.6), 14, lw(1.4));
  if (t > c) { draw(g, stB, 1, { w: lw(4.4) }); draw(g, shB, 1, { w: lw(4.4) }); }
  note(g, 'STAINLESS STEEL', SS.x + 300, 578, T.steel, t, 42, { font: TECH });
  draw(g, [[SS.x + 290, 566], [SS.x + 66, 600]], seg(t, T.steel + .3, T.steel + .6), { w: lw(1.6) });
  // tanks drawn in the ship's hull, balloons on the propellants (right side)
  for (const [q, at] of [[ch4, T.raptor - .2], [lox, T.raptor]]) { const pts = tank(q); paper(g, pts, seg(t, at, at + .3)); draw(g, pts, seg(t, at, at + .7), { w: lw(2.6) }); }
  balloon(g, SS.x + 300, 440, SS.x + 52, 440, 3, seg(t, T.methane - .1, T.methane + .4)); note(g, 'CH4 · liquid methane', SS.x + 345, 452, T.methane + .2, t, 36);
  balloon(g, SS.x + 300, 680, SS.x + 52, 680, 4, seg(t, T.oxygen - .1, T.oxygen + .4)); note(g, 'LOX · liquid oxygen', SS.x + 345, 692, T.oxygen + .2, t, 36);
  // Raptor detail callout, lower right, led from the engine bells
  const r = T.raptor;
  draw(g, circPts(SS.x, 1460, 60, 40), seg(t, r - .1, r + .2), { w: lw(1.6) });
  draw(g, [[SS.x + 60, 1450], [RX - RR, RY + 60]], seg(t, r - .1, r + .2), { w: lw(1.6), dash: [12, 8] });
  draw(g, circPts(RX, RY, RR, 96), seg(t, r, r + .6), { w: lw(2.4) });
  g.save(); g.translate(RX, RY); g.scale(RK, RK);
  paper(g, bell, seg(t, r + .5, r + .7)); draw(g, bell, seg(t, r + .4, r + 1.1), { w: lw(3) / RK });
  draw(g, chamber, seg(t, r + .3, r + .8), { w: lw(3) / RK }); hatch(g, chamber, seg(t, r + .7, r + 1.2), 10, lw(1.1) / RK);
  draw(g, pumpL, seg(t, r + .6, r + 1), { w: lw(2.4) / RK }); draw(g, pumpR, seg(t, r + .7, r + 1.1), { w: lw(2.4) / RK });
  draw(g, [[-155, -90], [-155, -50], [-60, -50]], seg(t, T.methane, T.methane + .4), { w: lw(2) / RK });
  draw(g, [[155, -90], [155, -50], [60, -50]], seg(t, T.oxygen, T.oxygen + .4), { w: lw(2) / RK });
  draw(g, [[-155, -180], [-155, -250]], seg(t, T.methane, T.methane + .3), { w: lw(2) / RK });
  draw(g, [[155, -180], [155, -250]], seg(t, T.oxygen, T.oxygen + .3), { w: lw(2) / RK });
  note(g, 'CH4', -195, -262, T.methane + .2, t, 36, { font: TECH }); note(g, 'LOX', 120, -262, T.oxygen + .2, t, 36, { font: TECH });
  // a soft flame flicker in the bell once both propellants are named
  if (t > T.oxygen + .3) { const fl = .5 + .5 * Math.sin(t * 23) * Math.sin(t * 7.3); g.save(); g.globalAlpha = .25 + .15 * fl; g.fillStyle = BLUE.line; g.beginPath(); g.moveTo(-90, 262); g.quadraticCurveTo(0, 262 + 30 + fl * 20, 90, 262); g.fill(); g.restore(); }
  g.restore();
  note(g, 'DETAIL A · RAPTOR', RX, RY - RR - 24, r + .3, t, 36, { font: TECH, align: 'center' });
  g.restore();
}
// ---------- DOS: visual rhyme, not cause ----------
function rhyme(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.cause, T.notmake, T.spec]);
  const push = 1 + .04 * seg(t, T.D, t1);
  g.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sh, H / 2 + (rnd(Math.floor(t * 30) + 9) - .5) * sh); g.scale(push, push); g.translate(-W / 2, -H / 2);
  if (t < T.D2) {
    hud(g, 'VISUAL RHYME', '2006 NUT · 2026 HULL');
    const z = 1 + .05 * seg(t, T.D, T.D2);
    g.save(); g.translate(960, 560); g.scale(z, z); g.translate(-960, -560);
    drawNut(g, 470, 560, .55 * pop(t, T.D + .05, .4), t);
    const u = eo(seg(t, T.D + .1, T.D + .7)); steelStack(g, 1450, 960 + (1 - u) * 900, 800);
    label(g, '2006 · ALUMINIUM B-NUT', 470, 760, 30); if (t > w(58, 'steel') + .2) label(g, 'STARSHIP · STAINLESS STEEL', 1450, 1000, 30);
    const e = pop(t, T.rhyme - .1, .3);
    if (e > 0) { g.save(); g.translate(960, 560); g.scale(e, e); g.fillStyle = INK.ink; g.fillRect(-90, -50, 180, 34); g.fillRect(-90, 16, 180, 34); g.restore(); }
    g.restore();
    if (t > T.rhyme - .3) headline(g, 'VISUAL RHYME', 160, 300, 96, T.rhyme - .3, t);
    stamp(g, 'NOT CAUSE', 960, 600, 110, T.cause, t, INK.red, -.14);
  } else if (t < T.D3) {
    hud(g, 'WHY STEEL', 'A RANGE OF REASONS');
    const u = eo(seg(t, T.D2, T.D2 + .8)); steelStack(g, lerp(560, 400, u), 1000, 880);
    const cards = [['STRUCTURAL', T.structural, 0], ['THERMAL', T.thermal, 1], ['MANUFACTURING', T.manuf, 2]];
    for (const [txt, at, i] of cards) {
      const v = pop(t, at - .08, .35); if (v <= 0) continue; const y = 290 + i * 230;
      g.save(); g.translate(1200, y); g.rotate((i - 1) * .025); g.scale(v, v);
      g.fillStyle = 'rgba(31,42,72,.25)'; g.beginPath(); g.roundRect(-430 + 10, -90 + 12, 860, 180, 16); g.fill();
      g.fillStyle = [INK.hi, INK.pink, '#9fd0ff'][i]; g.beginPath(); g.roundRect(-430, -90, 860, 180, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = INK.ink; g.stroke();
      g.font = "900 66px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.textAlign = 'left'; g.fillText(txt, -250, 24);
      // icon
      g.save(); g.translate(-340, 0); g.fillStyle = INK.ink; g.strokeStyle = INK.ink; g.lineWidth = 8;
      if (i === 0) { g.fillRect(-50, -50, 100, 20); g.fillRect(-12, -30, 24, 60); g.fillRect(-50, 30, 100, 20); }
      else if (i === 1) { const f = Math.sin(t * 9) * 5; g.beginPath(); g.moveTo(0, -60 - f); g.quadraticCurveTo(46, -10, 30, 30); g.quadraticCurveTo(0, 60, -30, 30); g.quadraticCurveTo(-46, -10, 0, -60 - f); g.fill(); }
      else { const a = t * 2; for (const dx of [-28, 28]) { g.beginPath(); g.arc(dx, 0, 26, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(dx, 0); g.lineTo(dx + Math.cos(a) * 26, Math.sin(a) * 26); g.stroke(); } g.fillRect(-60, 32, 120, 12); }
      g.restore(); g.restore();
    }
  } else if (t < T.D4) {
    hud(g, 'CAUSE?', 'NUT → STEEL HULL');
    const z = 1 + .06 * seg(t, T.D3, T.D4); g.save(); g.translate(960, 560); g.scale(z, z); g.translate(-960, -560);
    drawNut(g, 380, 560, .42, t);
    steelStack(g, 1560, 980, 820);
    // the arrow is drawn, then snaps in the middle on "not"
    const p = eo(seg(t, T.D3 + .1, T.D3 + .7)), snap = eo(seg(t, T.notmake, T.notmake + .4));
    g.save(); g.strokeStyle = INK.ink; g.lineWidth = 16; g.lineCap = 'round';
    const x0 = 560, x1 = 1440, xm = (x0 + x1) / 2, xe = lerp(x0, x1, p);
    g.beginPath(); g.moveTo(x0, 560); g.lineTo(Math.min(xe, xm - 20 * snap), 560 + snap * 60); g.stroke();
    if (xe > xm) { g.beginPath(); g.moveTo(xm + 20 * snap, 560 - snap * 50); g.lineTo(xe, 560); g.stroke(); if (p >= 1) { g.fillStyle = INK.ink; g.beginPath(); g.moveTo(x1 + 30, 560); g.lineTo(x1 - 20, 530); g.lineTo(x1 - 20, 590); g.fill(); } }
    g.restore();
    if (t > T.D3 + .3) { g.save(); g.fillStyle = INK.ink; g.font = "900 60px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('MADE THEM CHOOSE STEEL?', 960, 440 - 10 * eo(seg(t, T.D3 + .3, T.D3 + .6))); g.restore(); }
    g.restore();
    stamp(g, 'NO', 960, 650, 120, T.notmake, t, INK.red, .1);
    if (t > T.whole - .05) { g.save(); g.fillStyle = INK.ink; g.beginPath(); g.roundRect(1270, 860, 580, 70, 35); g.fill(); g.restore(); label(g, 'NOT FOR THE WHOLE VEHICLE', 1560, 906, 30, INK.paper); }
  } else {
    hud(g, 'COINCIDENCE', 'NOT A SPECIFICATION');
    // a universe of halftone stars across the top on "universe"
    const sv = seg(t, T.universe - .2, T.universe + .8);
    if (sv > 0) halftone(g, (c) => c.rect(0, 120, W, 260), (x, y) => { const h = rnd(Math.floor(x / 22) * 31 + Math.floor(y / 22) * 7); return h > .86 ? sv * (.3 + .4 * Math.sin(t * 2 + h * 40) ** 2) : 0; }, INK.ink, 22, 0);
    // the documentary: a TV with the nut on it, a coincidence tag hanging off it
    const tv = pop(t, T.D4 + .05, .4);
    g.save(); g.translate(560, 600); g.scale(tv, tv);
    g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-300, -220, 600, 420, 30); g.fill();
    g.fillStyle = '#cfd8e6'; g.beginPath(); g.roundRect(-260, -185, 520, 340, 20); g.fill();
    g.save(); g.beginPath(); g.roundRect(-260, -185, 520, 340, 20); g.clip(); g.restore();
    g.fillStyle = INK.ink; g.fillRect(-120, 200, 40, 40); g.fillRect(80, 200, 40, 40);
    g.restore();
    if (tv > 0) { g.save(); g.beginPath(); g.rect(560 - 260 * tv, 600 - 185 * tv, 520 * tv, 340 * tv); g.clip(); drawNut(g, 560, 590, .32 * tv, t); g.restore(); }
    if (t > T.coinc - .1) {
      const sw = Math.sin((t - T.coinc) * 5) * Math.exp(-(t - T.coinc) * 1.5) * .35;
      g.save(); g.translate(800, 380); g.rotate(.25 + sw); g.strokeStyle = INK.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.stroke();
      g.translate(0, 90); const v = pop(t, T.coinc - .1, .3); g.scale(v, v);
      g.fillStyle = INK.hi; g.beginPath(); g.moveTo(-40, 0); g.lineTo(40, 0); g.lineTo(190, 30); g.lineTo(190, 110); g.lineTo(-190, 110); g.lineTo(-190, 30); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
      g.font = "900 40px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('COINCIDENCE', 0, 88); g.restore();
    }
    if (t > T.docs - .1) label(g, 'ENGINEERING DOCUMENTARY', 560, 900, 30);
    // promote: an arrow up and over to the spec sheet
    const pa = eo(seg(t, T.promote - .1, T.promote + .5));
    if (pa > 0) { g.save(); g.strokeStyle = INK.ink; g.lineWidth = 12; g.lineCap = 'round'; g.setLineDash([24, 18]); g.beginPath();
      const pts = Array.from({ length: 31 }, (_, i) => { const q = i / 30 * pa; return [900 + q * 380, 460 - Math.sin(q * Math.PI) * 180]; });
      pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); }
    const sp = pop(t, T.promote - .3, .4);
    if (sp > 0) {
      g.save(); g.translate(1500, 590); g.rotate(.03); g.scale(sp, sp);
      g.fillStyle = 'rgba(31,42,72,.25)'; g.fillRect(-250 + 12, -320 + 14, 500, 640);
      g.fillStyle = '#f8f3e4'; g.fillRect(-250, -320, 500, 640); g.lineWidth = 5; g.strokeStyle = INK.ink; g.strokeRect(-250, -320, 500, 640);
      g.font = "900 34px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('DESIGN', 0, -250); g.fillText('SPECIFICATION', 0, -208);
      g.fillStyle = rgba(INK.ink, .35); for (let i = 0; i < 9; i++) g.fillRect(-200, -150 + i * 46, 400 - (i % 3) * 90, 14);
      g.restore();
    }
    stamp(g, 'NOT A DESIGN SPEC', 1500, 640, 62, T.spec, t, INK.red, -.18);
  }
  grain(g, t);
  dotWipe(g, t, t1 - .44, t1);
}

export const act = {
  name: 'From a Reusable Booster to a Reusable System', t0, t1,
  render(t) { if (t < T.A) card(t); else if (t < T.B) fleet(t); else if (t < T.D) blue(t); else rhyme(t); return 'flat'; },
};

for (const [tt, ty] of [
  [t0, 'music:spy'], [t0 + .05, 'stab'], [t0 + .06, 'slap'], [t0 + .25, 'slap'], [t0 + .65, 'slap'],
  [T.A, 'page'], [T.A + .1, 'music:triumph'], [T.routine, 'stamp'], [T.y2025 - .05, 'pop'], [T.A2, 'page'], [T.n165 - .05, 'pop'], [T.launches - .1, 'pop'],
  [T.eight, 'pop'], [T.eight + .7, 'stamp'],
  [T.B, 'music:blueprint'], [T.B + .1, 'draw'], [T.discards, 'draw'], [T.ship - .2, 'draw'], [T.sh, 'pop'], [T.st, 'pop'], [T.stopped, 'draw'],
  [T.stainless, 'draw'], [T.raptor, 'draw'], [T.methane, 'pop'], [T.oxygen, 'pop'],
  [T.D, 'page'], [T.D + .1, 'music:sneak'], [T.rhyme - .1, 'pop'], [T.cause, 'stamp'], [T.D2, 'page'], [T.structural - .08, 'pop'], [T.thermal - .08, 'pop'], [T.manuf - .08, 'pop'],
  [T.D3, 'page'], [T.notmake, 'stamp'], [T.D4, 'page'], [T.coinc - .1, 'pop'], [T.promote - .3, 'pop'], [T.spec, 'stamp'], [t1 - .44, 'wipe'],
]) cue(tt, ty);
