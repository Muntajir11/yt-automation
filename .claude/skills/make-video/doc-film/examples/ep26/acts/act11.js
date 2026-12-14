// Act 11 · The Real Lesson (lines 65-73), the ending: SPY card, DOS (the nut returns; what it did not do),
// BLU (failures live at the connections; the five lessons), SPY (learning outruns failure; 2006 vs twenty years
// later; the Curiosaurus end card locks in on the score's closing sting, then a fade to black at DUR).
import { W, H, ls, le, w, VOICE_END as DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, cue } from '../core.js';
import { rgba, hash, TAU } from '../engine/cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
import * as B from '../st_blue.js';
const { INK, pp, halftone, headline, stamp, hud, drawNut } = D;
const { SPY, piece, circ, cutWord, spc } = S;
const { BLUE, HAND, TECH, sheet, draw, paper, hatch, note, dim, balloon, titleBlock, rectPts, circPts } = B;

const t0 = ls(65) - 0.6, t1 = DUR;
const T = {
  A: w(65, 'fitting') - 0.05, y2006: w(65, '2006'),
  A2: ls(66) - 0.1, c1: w(66, 'singlehandedly'), x1: w(66, 'create'), c2: w(66, 'cause'), x2: w(66, 'steel'), c3: w(66, 'only'), x3: w(66, 'solve'),
  B: ls(67) - 0.2, central: w(67, 'central'), complex: w(67, 'complex'), conn: w(67, 'connections'), between: w(67, 'between'), spect: w(67, 'spectacular'), notices: w(67, 'notices'),
  C: ls(68) - 0.25, l1: w(68, 'protect'), l2: w(68, 'control'), l3: w(68, 'separate'), l4: w(68, 'land'), l5: w(68, 'bring'), atmo: w(68, 'atmosphere'),
  D: ls(69) - 0.25, mist1: w(69, 'mistakes'), mach: w(69, 'machines'), proc: w(69, 'procedures'), tests: w(69, 'tests'), changed: w(69, 'changed'),
  goal: w(69, 'goal'), rocket: w(69, 'rocket'), fail: w(69, 'fail'), prog: w(69, 'programme'), faster: w(69, 'faster'), failure: w(69, 'failure'),
  E: ls(70) - 0.25, e2006: w(70, '2006'), small: w(70, 'small'), orbit: w(70, 'reach'),
  E2: w(71, 'twenty') - 0.15, later: w(71, 'later'), home: w(71, 'come'), fly: w(71, 'fly'),
  bigger: w(72, 'much'), still: w(73, 'still'), built: w(73, 'built'),
  sting: le(73) + 1.2,
};

// ---------- shared bits ----------
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function shakeOf(t, list, amp = 16) { let s = 0; for (const x of list) { const d = t - x; if (d >= 0 && d < .5) s = Math.max(s, (1 - d / .5) ** 2 * amp); } return s; }
const pop = (t, a, d = .35) => back(seg(t, a, a + d));
function dotWipe(g, t, a, b) {
  const u = seg(t, a, b); if (u <= 0) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1714'; g.beginPath();
  const st = 80; for (let i = 0; i <= W / st + 1; i++) for (let j = 0; j <= H / st + 1; j++) { const d = clamp(u * 1.6 - (i + j) / ((W + H) / st) * .6); if (d <= 0) continue; const x = i * st, y = j * st; g.moveTo(x + d * st * .75, y); g.arc(x, y, d * st * .75, 0, TAU); }
  g.fill();
}
function paperTex(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over'; }
// a hand-painted red X, two strokes drawn on from a
function redX(g, x, y, r, a, t) {
  const p1 = eo(seg(t, a, a + .14)), p2 = eo(seg(t, a + .12, a + .26)); if (p1 <= 0) return;
  g.save(); g.strokeStyle = INK.red; g.lineCap = 'round'; g.lineWidth = r * .22; g.globalAlpha = .92;
  g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x - r + 2 * r * p1, y - r + 2 * r * p1); g.stroke();
  if (p2 > 0) { g.beginPath(); g.moveTo(x + r, y - r); g.lineTo(x + r - 2 * r * p2, y - r + 2 * r * p2); g.stroke(); }
  g.restore();
}

// ---------- SPY chapter card ----------
function card(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SPY.ink; g.fillRect(0, 0, W, H);
  const z = 1 + .035 * seg(t, t0, T.A); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
  const u = back(seg(twos(t), t0 + .02, t0 + .3), 1.6);
  g.save(); g.translate(1440, 560); g.scale(u, u); g.translate(-1440, -560); piece(g, 'a11disc', circ(1440, 560, 340, 96), SPY.mus, { gap: SPY.red }); g.restore();
  cutWord(g, '11', 1185, 790, 500, t0 + .06, t, SPY.ink, SPY.mus);
  cutWord(g, 'ACT ELEVEN', 140, 380, 50, t0 + .1, t, SPY.mus, SPY.ink);
  cutWord(g, 'THE LESSON', 130, 560, 150, t0 + .2, t, SPY.paper, SPY.ink);
  cutWord(g, 'BEHIND THE FAILURES', 130, 720, 88, t0 + .45, t, SPY.red, SPY.ink);
  paperTex(g);
}

// ---------- DOS: the nut returns; what it did not do ----------
function dossier(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  const sh = shakeOf(t, [T.x1, T.x2, T.x3], 10);
  const push = 1 + .05 * seg(t, T.A, T.B);
  g.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sh, H / 2 + (rnd(Math.floor(t * 30) + 9) - .5) * sh); g.scale(push, push); g.translate(-W / 2, -H / 2);
  hud(g, 'EXHIBIT A', t < T.y2006 ? 'RETURN TO THE FITTING' : 'FILE 2006-03-24 · REOPENED');
  // the mugshot from Act 1 (same drawing), the nut lifts up as the cards arrive
  const m = eio(seg(t, T.A2, T.A2 + .8));
  g.save(); g.globalAlpha = 1 - m * .7; g.strokeStyle = rgba(INK.ink, .5); g.lineWidth = 3; g.font = "800 22px Consolas, monospace"; g.fillStyle = rgba(INK.ink, .6);
  for (let i = 0; i <= 14; i++) { const y = 140 + i * 56 - m * 260; if (y < 120 || y > 1000) continue; g.beginPath(); g.moveTo(420, y); g.lineTo(i % 2 ? 1460 : 1500, y); g.stroke(); if (!(i % 2)) g.fillText(`${(14 - i) * 5} mm`, 1520, y + 8); }
  g.restore();
  const nIn = back(seg(t, T.A + .02, T.A + .4));
  const ny = lerp(520, 330, m) + Math.sin(t * 1.3) * 4, ns = lerp(.95, .5, m) * nIn;
  drawNut(g, 940, ny, ns, t);
  if (m < 1) { g.save(); g.globalAlpha = 1 - m; g.fillStyle = INK.ink; g.beginPath(); g.roundRect(640, 820, 600, 110, 14); g.fill(); g.font = "900 54px 'Arial Black', sans-serif"; g.fillStyle = INK.paper; g.textAlign = 'center'; g.fillText('ALUMINIUM B-NUT', 940, 895); g.restore(); }
  if (m > 0) { g.save(); g.globalAlpha = m; g.font = "800 30px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('THE NUT DID NOT...', 940, 500); g.restore(); }
  // three cards, each crossed out on its word
  const cards = [['CREATED', 'FALCON 9', T.c1, T.x1], ['CHOSE', 'STEEL', T.c2, T.x2], ['THE ONLY', 'PROBLEM', T.c3, T.x3]];
  cards.forEach(([a, b, at, xt], i) => {
    const v = pop(t, at - .05, .35); if (v <= 0) return; const x = 400 + i * 560, y = 740;
    g.save(); g.translate(x, y); g.rotate((i - 1) * .03); g.scale(v, v);
    g.fillStyle = 'rgba(31,42,72,.25)'; g.beginPath(); g.roundRect(-230 + 10, -130 + 12, 460, 260, 16); g.fill();
    g.fillStyle = [INK.hi, '#9fd0ff', INK.pink][i]; g.beginPath(); g.roundRect(-230, -130, 460, 260, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = INK.ink; g.stroke();
    g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText(a, 0, -40);
    g.font = "900 62px 'Arial Black', sans-serif"; g.fillText(b, 0, 50);
    g.restore();
    redX(g, x, y, 105, xt, t);
  });
  grain(g, t);
  dotWipe(g, t, T.B - .44, T.B);
}

// ---------- BLU: the connections light up ----------
const BX = {
  TANKS: [560, 520, 360, 180], PLUMBING: [1140, 520, 360, 180], ENGINES: [1780, 540, 440, 260], AVIONICS: [2380, 520, 360, 180],
  STAGING: [560, 1080, 360, 180], LEGS: [1140, 1080, 360, 180], 'HEAT SHIELD': [1780, 1080, 400, 180], 'GROUND SYSTEMS': [2380, 1080, 400, 180],
};
const LINKS = [['TANKS', 'PLUMBING'], ['PLUMBING', 'ENGINES'], ['ENGINES', 'AVIONICS'], ['STAGING', 'LEGS'], ['LEGS', 'HEAT SHIELD'], ['HEAT SHIELD', 'GROUND SYSTEMS'],
  ['TANKS', 'STAGING'], ['PLUMBING', 'LEGS'], ['ENGINES', 'HEAT SHIELD'], ['AVIONICS', 'GROUND SYSTEMS']];
const linkPts = ([a, b]) => { const A = BX[a], Bb = BX[b]; return Math.abs(A[1] - Bb[1]) < 60 ? [[A[0] + A[2] / 2, A[1]], [Bb[0] - Bb[2] / 2, Bb[1]]] : [[A[0], A[1] + A[3] / 2], [Bb[0], Bb[1] - Bb[3] / 2]]; };
const hexPts = (x, y, r) => Array.from({ length: 7 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * r, y + Math.sin(i * Math.PI / 3) * r]);
function schematic(t) {
  const g = fg;
  const cams = [[T.B, 1440, 540, 1.25], [T.B + 1.2, 1440, 560, 1.1], [T.complex, 1440, 800, .667], [T.conn, 1440, 800, .69], [T.spect - .3, 1420, 790, .8], [T.spect + .6, 1700, 640, .95], [T.C, 1720, 640, .98]];
  let k = 0; while (k < cams.length - 2 && t > cams[k + 1][0]) k++;
  const [ta, xa, ya, za] = cams[k], [tb, xb, yb, zb] = cams[k + 1], u = eio(seg(t, ta, tb));
  const { lw } = sheet(g, lerp(xa, xb, u), lerp(ya, yb, u), lerp(za, zb, u));
  titleBlock(g, 'A COMPLEX MACHINE', 'simplified · where failures happen', T.B + .2, t);
  const lit = seg(t, T.conn - .1, T.conn + .4);
  // boxes: drawn on, then dimmed when the connections light
  Object.entries(BX).forEach(([name, [x, y, bw, bh]], i) => {
    const a = T.B + .1 + i * .28, pts = rectPts(x - bw / 2, y - bh / 2, bw, bh);
    paper(g, pts, seg(t, a + .3, a + .6));
    g.save(); g.globalAlpha = 1 - lit * .6;
    draw(g, pts, seg(t, a, a + .7), { w: lw(3) });
    note(g, name, x, y + 14, a + .4, t, name.length > 10 ? 36 : 42, { font: TECH, align: 'center' });
    g.restore();
  });
  // the links, each with a nut at its middle
  LINKS.forEach((L, i) => {
    const [p, q] = linkPts(L), a = T.central + i * .12, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    draw(g, [p, q], seg(t, a, a + .5), { w: lw(2.2 + lit * 3) });
    draw(g, hexPts(mx, my, 22), seg(t, a + .4, a + .7), { w: lw(2.4) });
    if (lit > 0) {
      const pulse = .5 + .5 * Math.sin(t * 5 + i * 1.7);
      g.save(); const gr = g.createRadialGradient(mx, my, 0, mx, my, 90); gr.addColorStop(0, `rgba(255,255,255,${.55 * lit * (.6 + .4 * pulse)})`); gr.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(mx, my, 90, 0, TAU); g.fill();
      // a bright dot travelling along the link
      const f = (t * .6 + i * .37) % 1; g.fillStyle = `rgba(255,255,255,${lit})`; g.beginPath(); g.arc(lerp(p[0], q[0], f), lerp(p[1], q[1], f), 7, 0, TAU); g.fill(); g.restore();
    }
  });
  // notes: where failures happen vs where everyone looks
  if (t > T.between - .1) {
    const [p, q] = linkPts(['PLUMBING', 'LEGS']); const mx = p[0], my = (p[1] + q[1]) / 2;
    draw(g, [[mx + 40, my + 10], [mx + 260, my + 60]], seg(t, T.between - .1, T.between + .2), { w: lw(1.8) });
    note(g, 'FAILURES HAPPEN HERE', mx + 270, my + 75, T.between + .1, t, 44);
  }
  if (t > T.spect - .1) {
    const [x, y, bw, bh] = BX.ENGINES, n = 14, r0 = bw * .62;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + .1, lp = seg(t, T.spect - .1 + i * .02, T.spect + .3 + i * .02); const wob = Math.sin(t * 3 + i) * 8; draw(g, [[x + Math.cos(a) * (r0 + wob), y + Math.sin(a) * (r0 * .7 + wob)], [x + Math.cos(a) * (r0 + 60 + wob), y + Math.sin(a) * (r0 * .7 + 60 + wob)]], lp, { w: lw(2.4) }); }
    note(g, 'EVERYONE LOOKS HERE', x, y - bh / 2 - 110, T.spect + .2, t, 44, { align: 'center' });
  }
}

// ---------- BLU: the five lessons ----------
const PX = (i) => 560 + i * 440, PY = 800;
const clampX = (x, z) => clamp(x, W / 2 / z + 20, 2880 - W / 2 / z - 20);
function lessons(t) {
  const g = fg;
  const keys = [T.l1, T.l2, T.l3, T.l4, T.l5];
  const cams = [[T.C, 1440, 800, .72], [T.l1 - .4, 1300, 790, .8], [T.l1 + .3, PX(0), PY - 20, 1.15]];
  for (let i = 1; i < 5; i++) cams.push([keys[i] - .5, PX(i - 1) + 40, PY - 20, 1.15], [keys[i] + .1, PX(i), PY - 20, 1.15]);
  cams.push([T.atmo - .2, PX(4) - 40, PY - 10, 1.12], [T.D - .1, 1440, 810, .667]);
  let k = 0; while (k < cams.length - 2 && t > cams[k + 1][0]) k++;
  const [ta, xa, ya, za] = cams[k], [tb, xb, yb, zb] = cams[k + 1], u = eio(seg(t, ta, tb));
  const zc = lerp(za, zb, u), { lw } = sheet(g, clampX(lerp(xa, xb, u), zc), lerp(ya, yb, u), zc);
  titleBlock(g, 'WHAT HAD TO BE LEARNED', 'five lessons · simplified', T.C + .1, t);
  const labels = ['FITTING + COATING', 'TANK + BAFFLES', 'STAGING DELAY', 'LANDING LEGS', 'HEAT SHIELD'];
  keys.forEach((a, i) => {
    const x = PX(i), fr = rectPts(x - 205, PY - 430, 410, 860), f0 = T.C + .3 + i * .15;
    draw(g, fr, seg(t, f0, f0 + .6), { w: lw(1.6), dash: [20, 10] });
    balloon(g, x, PY - 490, x, PY - 430, i + 1, seg(t, a - .3, a + .2));
    note(g, labels[i], x, PY + 400, a + .3, t, 38, { font: TECH, align: 'center' });
    g.save(); g.translate(x, PY - 20); g.scale(.85, .85); lesson(g, i, t, a, (v) => lw(v) / .85); g.restore();
  });
}
function lesson(g, i, t, a, lw) {
  const p = (d0, d1) => seg(t, a + d0, a + d1);
  if (i === 0) {   // fitting with a coating layer; salt drops bounce off it
    draw(g, rectPts(-220, -26, 440, 52), p(0, .5), { w: lw(2.6) });
    draw(g, hexPts(0, 0, 100), p(.2, .7), { w: lw(3.4) }); hatch(g, hexPts(0, 0, 100), p(.5, 1), 12, lw(1.1));
    draw(g, hexPts(0, 0, 124), p(.6, 1.1), { w: lw(2), dash: [14, 8] });
    draw(g, circPts(0, 0, 34), p(.4, .8), { w: lw(2.4) });
    note(g, 'coating', 70, -150, a + .9, t, 32);
    if (t > a + 1) for (let j = 0; j < 6; j++) { const ph = (t * .55 + hash(j * 3.3)) % 1, x0 = -150 + j * 60, y = -360 + ph * 300, hit = y > -150; const out = hit ? (y + 150) : 0;
      draw(g, circPts(x0 + (x0 < 0 ? -1 : 1) * out * 1.2, hit ? -150 - out * 1.1 + out * out * .02 : y, 7, 16), 1, { w: lw(1.6) }); }
  } else if (i === 1) {   // a tank with a sloshing surface; baffles calm it
    const tk = [[-150, -280], [150, -280], [150, 280], [-150, 280], [-150, -280]];
    draw(g, tk, p(0, .6), { w: lw(3) });
    const calm = seg(t, a + 1.2, a + 2.6), amp = lerp(60, 8, calm);
    const surf = Array.from({ length: 31 }, (_, j) => { const x = -150 + j * 10; return [x, -20 + Math.sin(t * 3) * amp * (x / 150)]; });
    draw(g, surf, p(.3, .8), { w: lw(2.4) });
    hatch(g, [...surf, [150, 280], [-150, 280]], p(.5, 1), 14, lw(1.1));
    for (const y of [-160, 60, 200]) for (const s of [-1, 1]) draw(g, [[s * 150, y], [s * 90, y]], p(1.1, 1.5), { w: lw(3) });
    note(g, 'baffles', 160, 70, a + 1.5, t, 32);
  } else if (i === 2) {   // stages separate with a delay before ignition
    const gap = eo(seg(t, a + .5, a + 1.5)) * 90;
    draw(g, rectPts(-50, 40, 100, 300), p(0, .5), { w: lw(3) });
    g.save(); g.translate(0, -gap); draw(g, rectPts(-50, -260, 100, 290), p(.1, .6), { w: lw(3) }); draw(g, [[-30, 30], [-44, 60], [44, 60], [30, 30]], p(.3, .7), { w: lw(2.4) }); g.restore();
    if (gap > 20) dim(g, [110, 40], [110, 40 - gap], '', 1);
    note(g, 'delay', 130, 20 - gap / 2, a + 1.2, t, 32);
    if (t > a + 1.6) { const fl = .7 + .3 * Math.sin(t * 20); draw(g, [[-30, 60 - gap], [0, 60 - gap + 70 * fl], [30, 60 - gap]], 1, { w: lw(2), dash: [8, 6] }); }
  } else if (i === 3) {   // a booster comes down, legs unfold, touches the ground
    const d = eio(seg(t, a + .2, a + 1.8)), y = lerp(-180, 0, d), leg = eo(seg(t, a + .9, a + 1.5));
    draw(g, [[-220, 330], [220, 330]], p(0, .4), { w: lw(2.4) });
    g.save(); g.translate(0, y);
    draw(g, rectPts(-40, -300, 80, 560), p(0, .6), { w: lw(3) });
    for (const s of [-1, 1]) draw(g, [[s * 40, 200], [s * (40 + 90 * leg), 200 + 130 * leg]], p(.6, .9), { w: lw(3) });
    g.restore();
    if (d > .98 && t < a + 2.6) { const r = (t - a - 1.8) * 300; draw(g, [[-r, 330], [-r - 30, 320]], 1, { w: lw(2) }); draw(g, [[r, 330], [r + 30, 320]], 1, { w: lw(2) }); }
  } else {   // a ship's belly with heat-shield tiles, shock arcs from the atmosphere
    const belly = Array.from({ length: 25 }, (_, j) => { const x = -200 + j * 400 / 24; return [x, 40 - Math.sqrt(Math.max(0, 1 - (x / 210) ** 2)) * 60]; });
    draw(g, belly, p(0, .5), { w: lw(3.2) });
    draw(g, [[-200, 40], [-200, -200], [200, -200], [200, 40]], p(.1, .6), { w: lw(3) });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const x = -176 + c * 44 + (r % 2) * 22, yy = 40 - r * 40 - Math.sqrt(Math.max(0, 1 - (x / 210) ** 2)) * 60 + 20; if (x > 190) continue; draw(g, hexPts(x, yy, 18), p(.5 + c * .04, .8 + c * .04), { w: lw(1.2) }); }
    for (let j = 0; j < 3; j++) { const off = 90 + j * 60 + Math.sin(t * 6 + j) * 5; const arc = Array.from({ length: 21 }, (_, q) => { const x = -230 + q * 23; return [x, 40 + off - (1 - (x / 240) ** 2) * 40]; }); draw(g, arc, p(.8 + j * .15, 1.3 + j * .15), { w: lw(2), dash: [16, 10] }); }
  }
}

// ---------- SPY: learning outruns the next failure ----------
const GX0 = 220, GX1 = 1720, GY = 900, K = 624;
const uOf = (t) => seg(t, T.D + .3, T.failure + .3) * 1.0;
const yF = (u) => 820 - 450 * u, stepU = (u) => Math.floor((u + .064) * 10) / 10, yL = (u) => 880 - K * stepU(u) ** 2;
const strip = (fn, th) => { const top = [], bot = []; for (let i = 0; i <= 150; i++) { const u = i / 150, x = GX0 + u * (GX1 - GX0); top.push([x, fn(u) - th]); bot.push([x, fn(u) + th]); } return [...top, ...bot.reverse()]; };
const stairPts = () => { const top = [], bot = []; for (let i = 0; i <= 300; i++) { const u = i / 300, x = GX0 + u * (GX1 - GX0); top.push([x, yL(u) - 14]); bot.push([x, yL(u) + 14]); } return [...top, ...bot.reverse()]; };
function tag(g, text, x, y, col, ink, size = 40) { g.save(); g.font = `${size}px Impact, sans-serif`; const tw = g.measureText(text).width; g.translate(x, y); g.shadowColor = 'rgba(20,12,6,.35)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 4; g.fillStyle = col; g.fillRect(-10, -size, tw + 20, size * 1.25); g.shadowColor = 'transparent'; g.fillStyle = ink; g.fillText(text, 0, 0); g.restore(); }
// a red paper strip struck through the words b (after a prefix a) of a cutWord line, drawn across from at
function strike(g, a, b, x, y, size, at, t) {
  const s = eo(seg(t, at, at + .3)); if (s <= 0) return; g.save(); g.font = `${size}px Impact, 'Bahnschrift Condensed', sans-serif`; const x0 = x + g.measureText(a).width - 8, L = g.measureText(b).width + 16; g.restore();
  g.save(); g.beginPath(); g.rect(x0 - 10, y - size, (L + 20) * s, size * 1.4); g.clip();
  piece(g, 'a11strk' + a, () => [[x0, y - size * .42], [x0 + L, y - size * .5], [x0 + L, y - size * .26], [x0, y - size * .2]], SPY.red, { gap: null }); g.restore();
}
function race(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SPY.paper; g.fillRect(0, 0, W, H);
  const z = 1 + .05 * seg(t, T.D, T.E); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2 - 20 * seg(t, T.D, T.E), -H / 2);
  const u = uOf(t), hx = GX0 + u * (GX1 - GX0);
  // headings on their words
  if (t < T.mach - .15) { cutWord(g, 'NOT: STOPPED MAKING MISTAKES', 130, 200, 70, T.D + .15, t, SPY.ink, SPY.paper); strike(g, 'NOT: ', 'STOPPED MAKING MISTAKES', 130, 200, 70, T.mist1, t); }
  else if (t < T.goal - .15) { cutWord(g, 'MACHINES', 130, 200, 70, T.mach - .1, t, SPY.ink, SPY.paper); cutWord(g, 'PROCEDURES', 470, 200, 70, T.proc - .1, t, SPY.ink, SPY.paper); cutWord(g, 'TESTS', 870, 200, 70, T.tests - .1, t, SPY.ink, SPY.paper); cutWord(g, 'CHANGED', 1080, 200, 70, T.changed - .05, t, SPY.red, SPY.paper); }
  else if (t < T.prog - .3) { cutWord(g, 'NOT A ROCKET THAT CANNOT FAIL', 130, 200, 70, T.goal - .1, t, SPY.ink, SPY.paper); strike(g, 'NOT A ', 'ROCKET THAT CANNOT FAIL', 130, 200, 70, T.fail, t); }
  else cutWord(g, 'A PROGRAMME THAT LEARNS FASTER', 130, 200, 70, T.prog - .25, t, SPY.ink, SPY.paper);
  // axis
  piece(g, 'a11axis', () => [[GX0 - 40, GY], [GX1 + 60, GY], [GX1 + 60, GY + 14], [GX0 - 40, GY + 14]], SPY.ink, { gap: null });
  g.save(); g.font = '30px Impact, sans-serif'; g.fillStyle = SPY.ink; g.fillText('TIME →', GX1 - 60, GY + 56); g.restore();
  // the two strips, revealed up to the playhead
  g.save(); g.beginPath(); g.rect(0, 0, hx, H); g.clip();
  piece(g, 'a11fail', () => strip(yF, 12), SPY.red, { gap: SPY.ink });
  piece(g, 'a11learn', stairPts, SPY.mus, { gap: SPY.ink });
  g.restore();
  // mistakes: a small red X at the foot of each step
  for (let i = 0; i < 10; i++) { const us = (i + 1) / 10 - .064; if (us > u || us < 0) continue; const x = GX0 + us * (GX1 - GX0), v = back(seg(t, T.D + .3 + us * (T.failure - T.D), T.D + .5 + us * (T.failure - T.D)));
    g.save(); g.translate(x - 4, GY - 40); g.scale(v, v); piece(g, 'a11x', () => [[-14, -20], [0, -6], [14, -20], [20, -14], [6, 0], [20, 14], [14, 20], [0, 6], [-14, 20], [-20, 14], [-6, 0], [-20, -14]], SPY.red, { gap: SPY.ink }); g.restore(); }
  // head tags ride the strips
  if (u > .02) { const yf = yF(u), yl = yL(u); const ahead = yl < yf;
    tag(g, 'NEXT FAILURE', Math.min(hx + 20, 1620), yf + (ahead ? 60 : -26), SPY.red, SPY.paper, 36);
    tag(g, 'LEARNING', Math.min(hx + 20, 1620), yl + (ahead ? -26 : 60), SPY.mus, SPY.ink, 36); }
  // the overtake: a brass-stab flash ring at the crossing
  const ct = T.faster; if (t > ct && t < ct + .6) { const r = 40 + (t - ct) * 260; g.save(); g.strokeStyle = SPY.ink; g.lineWidth = 8 * (1 - seg(t, ct, ct + .6)); g.beginPath(); g.arc(GX0 + .836 * (GX1 - GX0), yF(.836), r, 0, TAU); g.stroke(); g.restore(); }
  paperTex(g);
}

// ---------- SPY ending: 2006, twenty years later, the end card ----------
const STACK = () => [[-34, 0], [-34, -420], [-34, -680], [-24, -730], [0, -760], [24, -730], [34, -680], [34, -420], [34, 0]];
const F1 = () => [[-10, 0], [-10, -170], [-6, -192], [0, -200], [6, -192], [10, -170], [10, 0], [18, 6], [-18, 6]];
function ending(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0);
  const dark = eio(seg(t, T.still - .2, T.built + .9));   // ground goes from paper to ink for the end card
  g.fillStyle = SPY.paper; g.fillRect(0, 0, W, H); if (dark > 0) { g.fillStyle = rgba(SPY.ink, dark); g.fillRect(0, 0, W, H); }
  const hold = seg(t, T.sting, DUR), zz = 1 + .02 * seg(t, T.E2, T.still) + .025 * hold;
  g.translate(W / 2, H / 2); g.scale(zz, zz); g.translate(-W / 2, -H / 2);
  // the sun: mustard over paper, then red over ink, rising slowly from twenty years later on
  const rise = eio(seg(t, T.E2, T.built)), sunY = lerp(820, 520, rise), sunA = seg(t, T.E2 - .1, T.E2 + .6);
  if (sunA > 0) { g.save(); g.translate(1500, sunY); g.scale(sunA, sunA); piece(g, 'a11sun', circ(0, 0, 300, 120), SPY.mus, { gap: SPY.red }); if (dark > 0) { g.globalAlpha = dark; piece(g, 'a11sunR', circ(0, 0, 300, 120), SPY.red, { gap: SPY.ink }); } g.restore(); }
  // the sea / ground strip
  piece(g, 'a11ground', () => [[-40, 900], [W + 40, 900], [W + 40, H + 40], [-40, H + 40]], SPY.ink, { gap: SPY.red });
  // 2006: the small Falcon 1 on its island; it slides left and shrinks twenty years later, then leaves for the end card
  const slide = eio(seg(t, T.E2, T.E2 + 1.4)), gone = eio(seg(t, T.still, T.built + .5));
  const fx = lerp(760, 330, slide) - gone * 500, fs = lerp(1.6, 1.0, slide), push = 1 + .08 * eio(seg(t, T.small - .2, T.E2));
  g.save(); g.translate(fx, 900); g.scale(fs * push, fs * push);
  piece(g, 'a11island', () => [[-120, 0], [-80, -26], [60, -30], [120, 0]], SPY.ink, { gap: SPY.red });
  g.restore();
  g.save(); g.translate(fx, 900 - 26 * fs * push); g.scale(fs * push, fs * push); piece(g, 'a11f1b', F1, SPY.ink, { gap: SPY.red }); g.restore();
  // "reach orbit": a dotted orbit arc of paper dashes over the little rocket
  const ob = seg(t, T.orbit - .1, T.orbit + .9) * (1 - slide);
  for (let i = 0; i < 18; i++) { if (i / 18 >= ob) break; const a = Math.PI * 1.05 + i / 17 * Math.PI * .9; const x = fx + Math.cos(a) * 330, y = 640 + Math.sin(a) * 200; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.fillStyle = SPY.red; g.fillRect(-10, -4, 20, 8); g.restore(); }
  // the years
  const y06 = 1 - seg(t, T.E2, T.E2 + .4);
  if (y06 > 0) { g.save(); g.translate(0, -(1 - eio(y06)) * 420); cutWord(g, '2006', 130, 330, 220, T.e2006 - .05, t, SPY.red, SPY.paper); g.restore(); }
  const tw = 1 - seg(t, T.still - .3, T.still + .2); if (t > T.E2 && tw > 0) { g.save(); g.translate(0, -(1 - eio(tw)) * 320); cutWord(g, 'TWENTY YEARS LATER', 130, 230, 76, T.E2 + .05, t, SPY.ink, SPY.paper); g.restore(); }
  // the stack and the tower rise in at right
  const up = eio(seg(twos(t), T.E2 + .2, T.later + 1.2));
  if (up > 0) {
    g.save(); g.beginPath(); g.rect(-200, -200, W + 400, 1103); g.clip();   // rises from behind the horizon
    const sx = 1500, base = 900 + (1 - up) * 820;
    g.save(); g.translate(0, (1 - up) * 820);
    piece(g, 'a11tower', () => [[1340, 900], [1340, 120], [1410, 120], [1410, 900]], SPY.ink, { gap: SPY.red });
    // lattice cut-outs in the tower
    for (let i = 0; i < 9; i++) piece(g, 'a11lat' + i, () => [[1352, 160 + i * 82], [1398, 160 + i * 82], [1398, 200 + i * 82], [1352, 200 + i * 82]], dark > .5 ? SPY.redD : SPY.paper, { gap: null });
    g.restore();
    g.save(); g.translate(sx, base); piece(g, 'a11stack', STACK, SPY.ink, { gap: SPY.red });
    for (const s of [-1, 1]) piece(g, 'a11flap' + s, () => [[s * 34, -640], [s * 62, -610], [s * 34, -590]], SPY.ink, { gap: SPY.red });
    g.restore();
    // the arms: open, then close slowly from "built", locking on the sting
    const close = eio(seg(t, T.built, T.sting)), lock = t > T.sting ? Math.exp(-(t - T.sting) * 6) * Math.sin((t - T.sting) * 30) * 4 : 0;
    g.save(); g.translate(0, (1 - up) * 820);
    for (const s of [-1, 1]) { const ay = 470 + s * (30 + 60 * (1 - close)) + lock * s;
      g.save(); g.translate(1410, ay); piece(g, 'a11arm' + s, () => [[0, -13], [190, -13], [190, 13], [0, 13]], SPY.ink, { gap: SPY.red }); g.restore(); }
    g.restore(); g.restore();
  }
  // "come home and fly again": a dashed return path from the top of the stack back to the tower
  const rh = seg(t, T.home - .2, T.fly + .4) * (1 - dark);
  for (let i = 0; i < 22; i++) { if (i / 22 >= rh) break; const q = i / 21; const x = 1500 + Math.sin(q * Math.PI) * 300, y = 120 + q * 330; g.save(); g.translate(x, y); g.rotate(Math.atan2(330, Math.cos(q * Math.PI) * 300 * Math.PI)); g.fillStyle = SPY.red; g.fillRect(-11, -4, 22, 8); g.restore(); }
  // the end card: the Curiosaurus brand, landing so the last letter locks on the sting
  if (t > T.built) {
    const c0 = T.sting - .85;
    const s = t > T.sting ? 1 + Math.exp(-(t - T.sting) * 7) * .05 : 1;
    g.save(); g.translate(560, 560); g.scale(s, s); g.translate(-560, -560);
    S.curioLogo(g, 230, 400, 82, c0 - .15, t);
    cutWord(g, 'CURIOSAURUS', 130, 680, 170, c0 + .1, t, SPY.paper, SPY.ink);
    if (t > T.sting + .3) { g.globalAlpha = seg(t, T.sting + .3, T.sting + 1.1); g.fillStyle = SPY.mus; g.fillRect(136, 730, 760, 8); g.font = '44px Impact, sans-serif'; g.fillText('THE $1.6 BILLION COMEBACK', 136, 800); g.fillStyle = SPY.paper; g.font = '34px Impact, sans-serif'; g.fillText('CURIOUS ABOUT EVERYTHING', 136, 856); }
    g.restore();
  }
  paperTex(g);
  // fade to black only in the last 0.6 s
  g.setTransform(1, 0, 0, 1, 0, 0); const f = seg(t, DUR - .6, DUR - 1 / 24); if (f > 0) { g.fillStyle = `rgba(0,0,0,${f})`; g.fillRect(0, 0, W, H); }
}

export const act = {
  name: 'The Real Lesson', t0, t1,
  render(t) { if (t < T.A) card(t); else if (t < T.B) dossier(t); else if (t < T.C) schematic(t); else if (t < T.D) lessons(t); else if (t < T.E) race(t); else ending(t); return 'flat'; },
};

for (const [tt, ty] of [
  [t0, 'music:spy'], [t0 + .05, 'stab'], [t0 + .06, 'slap'], [t0 + .2, 'slap'], [t0 + .45, 'slap'],
  [T.A, 'page'], [T.A + .05, 'music:reflect'], [T.A + .02, 'tick'], [T.c1 - .05, 'pop'], [T.x1, 'stamp'], [T.c2 - .05, 'pop'], [T.x2, 'stamp'], [T.c3 - .05, 'pop'], [T.x3, 'stamp'],
  [T.B - .44, 'wipe'], [T.B + .1, 'draw'], [T.central, 'draw'], [T.conn - .1, 'flash'], [T.spect - .1, 'draw'],
  [T.C, 'page'], [T.l1 - .35, 'draw'], [T.l2 - .35, 'draw'], [T.l3 - .35, 'draw'], [T.l4 - .35, 'draw'], [T.l5 - .35, 'draw'],
  [T.D, 'page'], [T.D + .15, 'slap'], [T.mach - .1, 'slap'], [T.proc - .1, 'slap'], [T.tests - .1, 'slap'], [T.changed - .05, 'slap'], [T.goal - .1, 'slap'], [T.prog - .25, 'slap'], [T.faster, 'stab'],
  [T.E, 'page'], [T.e2006 - .05, 'slap'], [T.E2 + .05, 'slap'], [T.E2 + .2, 'rise'], [T.built, 'rise'], [T.sting, 'title'],
]) cue(tt, ty);
