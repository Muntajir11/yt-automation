// Act 5 · Flight Three: the stage that came back (lines 31-37). SPY card, CEL night launch, BLU slowed-down staging
// (residual thrust beats the separation push), DOS mission-summary gap, SPY clock, DOS three failures and the last rocket.
import { W, H, ls, w, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, post, sc, sg, gg, cue } from '../core.js';
import { airbrush, vgrad, rgba, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as B from '../st_blue.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
import { sheetCam, chapterCard, F1, falconCel, falconStamp, falconFlame, stage1, stage2, merlinBell, arrow, plume, curve, rotP } from './act04.js';
const { osd } = C;
const { BLUE, TECH, draw, note, hatch, circPts } = B;
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc } = S;

const t0 = ls(31) - 0.6, t1 = ls(38) - 0.6;
const T = {
  cardEnd: w(31, 'august') - 0.3, august: w(31, 'august'), nw: w(31, 'new'), merlin: w(31, 'merlin'),
  b1: ls(32) - 0.2, shut: w(32, 'shut'), sep: w(32, 'separation'), nw2: w(32, 'new'), regen: w(32, 'regeneratively'), cooled: w(32, 'cooled'), behaved: w(32, 'behaved'),
  residual: w(33, 'residual'), fuel: w(33, 'fuel'), shutdown5: w(33, 'shutdown'), cooling: w(33, 'cooling'), manifold: w(33, 'manifold'), continued: w(33, 'continued'), small: w(33, 'small'), thrust: w(33, 'thrust'),
  vacuum: w(33, 'vacuum'), push: w(33, 'push'), enough: w(33, 'enough'), overcome: w(33, 'overcome'), impulse: w(33, 'impulse'),
  moved: w(34, 'moved'), struck: w(34, 'struck'), collision: w(34, 'collision'), doomed: w(34, 'doomed'), failed: w(34, 'failed'),
  d1: ls(35) - 0.25, summary: w(35, 'summary'), slightly: w(35, 'slightly'), delay: w(35, 'delay'), shutdown: w(35, 'shutdown'), separation: w(35, 'separation'), enough2: w(35, 'enough'), prevent: w(35, 'prevent'),
  s1: ls(36) - 0.2, tiny: w(36, 'tiny'), change: w(36, 'change'), different: w(36, 'different'), outcome: w(36, 'outcome'),
  d2: ls(37) - 0.25, three: w(37, 'three'), flights: w(37, 'flights'), three2: w(37, 'three', 2), failures: w(37, 'failures'), one: w(37, 'one'), waiting: w(37, 'waiting'),
  motivational: w(37, 'motivational'), poster: w(37, 'poster'), needed: w(37, 'needed'), rocket: w(37, 'rocket'),
};

// ---------------------------------------------------------------- line 31: CEL, night launch from the island
function cel31(t) {
  sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0);
  gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H);
  const rise = eio(seg(t, T.cardEnd - .6, T.b1 + .5));
  const rx = 960, ry = lerp(520, 300, rise), s = 1.15;
  const bellY = ry + 218 * s;
  // camera: a slow push, then into the new engine on "new ... Merlin"
  const pin = eio(seg(t, T.nw - .1, T.merlin + .3));
  const z = lerp(1.0 + .04 * seg(t, T.cardEnd, T.nw), 2.3, pin), fx = lerp(960, rx, pin), fy = lerp(560, bellY - 20, pin);
  for (const g of [sg, gg]) { g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-fx, -fy); }
  vgrad(sg, -400, -400, W + 800, 1170, [[0, '#04061a'], [.6, '#0c1440'], [1, '#22285a']]);
  for (let i = 0; i < 260; i++) { const x = rnd(i + 7) * (W + 400) - 200, y = rnd(i + 8) * 720 - 300, r = rnd(i + 9) < .9 ? 1.4 : 2.6; sg.fillStyle = rnd(i + 2) < .8 ? '#ffffff' : '#ffd9f0'; sg.fillRect(x, y, r, r); if (r > 2) { gg.fillStyle = '#ffffff'; gg.fillRect(x - 1, y - 1, r + 2, r + 2); } }
  // the ocean and the island
  const hy = 770;
  vgrad(sg, -400, hy, W + 800, 700, [[0, '#0a1030'], [1, '#03040c']]);
  for (let i = 0; i < 40; i++) { const y = hy + 8 + rnd(i + 40) * 300, x = rnd(i + 41) * W; sg.fillStyle = `rgba(255,170,90,${.06 + .12 * (1 - (y - hy) / 300)})`; sg.fillRect(x - 60 + Math.sin(twos(t) * 2 + i) * 6, y, 120 + rnd(i) * 160, 2); }
  sg.fillStyle = '#05060e'; sg.beginPath(); sg.moveTo(560, hy + 6); sg.quadraticCurveTo(760, hy - 34, 960, hy - 40); sg.quadraticCurveTo(1180, hy - 34, 1380, hy + 6); sg.closePath(); sg.fill();
  for (const [px, ph] of [[640, 90], [700, 120], [1250, 110], [1310, 80]]) { sg.strokeStyle = '#05060e'; sg.lineWidth = 6; sg.beginPath(); sg.moveTo(px, hy - 10); sg.quadraticCurveTo(px + 8, hy - ph * .6, px + 4, hy - ph); sg.stroke(); sg.fillStyle = '#05060e'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .55; sg.beginPath(); sg.ellipse(px + 4 + Math.cos(a) * 22, hy - ph + Math.sin(a) * 10 + 6, 26, 6, a, 0, TAU); sg.fill(); } }
  // pad tower silhouette with its light
  sg.fillStyle = '#080a16'; sg.fillRect(860, hy - 260, 26, 230); sg.fillRect(840, hy - 40, 240, 34);
  for (let yy = hy - 250; yy < hy - 40; yy += 30) { sg.strokeStyle = '#0d1022'; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(860, yy); sg.lineTo(886, yy + 30); sg.stroke(); }
  const blink = Math.floor(twos(t) * 1.5) % 2; gg.fillStyle = blink ? '#ff3a3a' : '#400'; gg.beginPath(); gg.arc(873, hy - 268, 7, 0, TAU); gg.fill();
  // fire-lit smoke at the pad
  for (let i = 0; i < 12; i++) { const sx = 960 + (rnd(i) - .5) * 600 * (1 + .3 * rise), sy = hy - 30 - rnd(i + 3) * 80 - twos(t) * 6 % 20; airbrush(sg, sx, sy, 110 + rnd(i + 5) * 80, 50 + rnd(i + 6) * 30, i % 2 ? '#d07a4a' : '#8a4a5a', .45, .8); airbrush(gg, sx, sy, 90, 40, '#ff8a3a', .18, .9); }
  // the rocket on its flame
  falconFlame(gg, rx, ry, 0, s, 360, t, 1, 1.1); falconFlame(sg, rx, ry, 0, s, 300, t, .9, 1.1);
  const hot = .35 + .65 * eio(seg(t, T.merlin - .4, T.merlin + .3));
  falconCel(sg, F1.night, rx, ry, 0, s, hot); falconStamp(gg, rx, ry, 0, s);
  // the glowing bell on "Merlin"
  airbrush(gg, rx, bellY - 12, 46, 30, '#ff7a3a', .55 * hot, .8);
  airbrush(sg, rx, ry - 40, 200, 380, '#ffb070', .07, 1);   // flame light on the body
  sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0);
  if (t > T.august) osd(sg, 'AUG.03 2008', 1440, 1000);
  if (t > T.august + .5) osd(sg, 'OMELEK ISLAND', 120, 1000, 40);
  if (t > T.merlin) osd(sg, 'NEW MERLIN', 120, 130, 46, '#ffd6a0');
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { power: clamp((t - T.cardEnd) / .25), halo: .35, bloom: 1.0 });
}

// ---------------------------------------------------------------- lines 32-34: BLU, slowed-down staging
const X0 = 1000, Y0 = 560;                        // separation plane
const DB = { x: 2060, y: 500, k: 3 };              // detail B: the Merlin bell, 3x
const K5 = [
  [T.b1, 1200, 720, 0.82], [T.shut, 1060, 740, 1.0], [T.sep + 0.6, 1000, 820, 1.06], [T.nw2 - 0.3, 1300, 760, 0.92],
  [T.regen + 0.5, 1980, 720, 1.32], [T.cooling, 2040, 740, 1.48], [T.manifold + 0.3, 2040, 860, 1.62], [T.thrust, 1960, 760, 1.25],
  [T.vacuum + 0.2, 1440, 800, 0.84], [T.overcome, 1150, 830, 1.0], [T.moved, 1060, 760, 1.2], [T.struck, 1010, 700, 1.5], [T.doomed + .6, 1060, 680, 1.15], [T.d1, 1150, 700, 1.0],
];
// stage 1 offset below the separation plane: the push opens a gap, residual thrust closes it again
function s1Pose(t) {
  const dOpen = 160 * eo(seg(t, T.sep, T.sep + 3)) + 70 * Math.sin(Math.PI / 2 * seg(t, T.sep + 3, T.overcome));
  let d = dOpen - 100 * eio(seg(t, T.moved - .6, T.struck));
  let r = 0, e = 14 * eio(seg(t, T.sep + 2, T.moved));
  if (t > T.struck) { const u = eo(seg(t, T.struck, T.struck + 2.4)); d = 130 + 90 * u; r = .07 * u; e = 14 - 30 * u; }
  return { d, r, e };
}
const sepLen = (t) => 240 * eo(seg(t, T.sep, T.sep + .4)) * (1 - .75 * eio(seg(t, T.push, T.impulse + .3)));
const resLen = (t) => t < T.small - .2 ? 0 : lerp(40, 70, seg(t, T.small, T.shutdown5)) + 210 * eio(seg(t, T.push, T.overcome + .2));
function blu32(t) {
  const g = fg, [cx, cy, z] = sheetCam(K5, t);
  const bump = t > T.struck && t < T.struck + .5 ? (1 - seg(t, T.struck, T.struck + .5)) ** 2 * 22 : 0;
  const { lw } = B.sheet(g, cx + (rnd(Math.floor(t * 30)) - .5) * bump, cy + (rnd(Math.floor(t * 30) + 5) - .5) * bump, z);
  B.titleBlock(g, 'FALCON 1 · FLIGHT 3', 'staging, slowed down · simplified reconstruction', T.b1 + .1, t);
  const p0 = seg(t, T.b1 + .05, T.b1 + 1.1);
  const { d, r, e } = s1Pose(t);
  // stage 2: tumbles after the hit
  const tumble = -0.22 * eio(seg(t, T.struck, T.failed + 1.5)), CG = [X0, Y0 - 160];
  g.save(); g.translate(CG[0], CG[1]); g.rotate(tumble); g.translate(-CG[0], -CG[1]); g.translate(X0, Y0); stage2(g, lw, p0, { broken: true }); g.restore();
  // stage 1 with its Merlin; its plume stops on "shut down"
  const s1x = X0 + e, s1y = Y0 + d;
  g.save(); g.translate(s1x, s1y); g.translate(0, 450); g.rotate(r); g.translate(0, -450);
  stage1(g, lw, p0, { cut: 340, merlin: true });
  plume(g, lw, 690, 72, 420, t, 1 - seg(t, T.shut - .05, T.shut + .25));
  // residual puffs from the Merlin after shutdown
  const pf = seg(t, T.residual - .5, T.continued) * .5 + seg(t, T.continued, T.continued + .5) * .5;
  if (pf > 0 && t < T.struck + 1.5) {
    g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(2); g.setLineDash([8, 7]);
    for (let i = 0; i < 6; i++) { const ph = ((t * .9 + i / 6) % 1), rr = 14 + ph * 60, yy = 700 + ph * 170; g.globalAlpha = pf * (1 - ph); g.beginPath(); g.arc((rnd(i) - .5) * 50, yy, rr, 0, TAU); g.stroke(); }
    g.restore();
  }
  // circle B round the Merlin, leader to the detail
  const pB = seg(t, T.nw2 - .2, T.nw2 + .5) * (1 - seg(t, T.vacuum, T.vacuum + .6));
  if (pB > 0) draw(g, circPts(0, 625, 120), pB, { w: lw(2), dash: [12, 9] });
  if (pB > .5) note(g, 'B', 110, 520, T.nw2 + .4, t, 44, { font: TECH });
  g.restore();
  if (pB > 0) draw(g, [[s1x + 122, s1y + 610], [DB.x - 260, DB.y + 40]], seg(t, T.nw2, T.nw2 + .6), { w: lw(1.2), dash: [8, 8] });
  detailB(g, lw, t);
  // labels for the opening
  note(g, 'stage 2', X0 - 120, Y0 - 200, T.b1 + .6, t, 38, { align: 'right' });
  note(g, 'stage 1', X0 + 120 + e, Y0 + d + 260, T.b1 + .9, t, 38);
  if (t > T.shut - .1 && t < T.nw2) note(g, 'engine off', X0 + 140, Y0 + d + 720, T.shut, t, 36);
  // the two pushes on stage 1: separation (down, spent) vs residual thrust (up, growing)
  const ax = X0 - 200 + e, ay = Y0 + d + 90;
  const sl = sepLen(t), rl = resLen(t);
  if (t > T.sep && t < T.struck + .3) {
    arrow(g, [ax - 70, ay], [ax - 70, ay + Math.max(30, sl)], seg(t, T.sep, T.sep + .4), lw(sl > 70 ? 5 : 3), sl > 70 ? 30 : 20);
    note(g, 'SEPARATION', ax - 130, ay + 60, T.sep + .2, t, 34, { font: TECH, align: 'right' });
  }
  if (rl > 0 && t < T.struck + .3) {
    const bx = ax, by = ay + 330;
    arrow(g, [bx, by], [bx, by - rl], seg(t, T.small - .2, T.small + .3), lw(rl > 150 ? 5 : 3), rl > 150 ? 30 : 20);
    note(g, 'RESIDUAL THRUST', bx - 60, by - 20, T.small + .1, t, 34, { font: TECH, align: 'right' });
  }
  if (t > T.overcome && t < T.struck + .3) note(g, 'residual wins', ax - 60, ay + 420, T.overcome + .1, t, 36, { align: 'right' });
  if (t > T.vacuum && t < T.moved) note(g, 'in vacuum, nothing slows it', X0 + 160, Y0 - 330, T.vacuum, t, 36);
  // the hit
  if (t > T.struck - .02) {
    const P = rotP([X0 - 62, Y0 + 130], CG[0], CG[1], tumble), fl = seg(t, T.struck, T.struck + .6);
    g.save(); g.strokeStyle = `rgba(255,255,255,${(1 - fl) * .95})`; g.lineWidth = lw(4);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r0 = 20 + 40 * eo(fl), r1 = r0 + 40 + 60 * eo(fl); g.beginPath(); g.moveTo(P[0] + Math.cos(a) * r0, P[1] + Math.sin(a) * r0); g.lineTo(P[0] + Math.cos(a) * r1, P[1] + Math.sin(a) * r1); g.stroke(); }
    g.restore();
    if (t > T.moved) note(g, 'stage 1 comes back', X0 + 140, Y0 + 330, T.moved, t, 36);
    B.redStamp(g, 'COLLISION', X0 - 380, Y0 + 150, 76, T.struck, t, -0.1);
    if (t > T.doomed) { const pa = seg(t, T.doomed, T.doomed + .6); draw(g, curve((s) => [CG[0] + Math.cos(s) * 260, CG[1] + Math.sin(s) * 260], -1.1, -2.0, 14), pa, { w: lw(2.6) }); }
    note(g, 'no orbit', X0 + 260, Y0 - 330, T.failed, t, 48);
  }
}
function detailB(g, lw, t) {
  const p = seg(t, T.nw2, T.nw2 + 1.4); if (p <= 0) return;
  const { x, y, k } = DB;
  note(g, 'DETAIL B · NEW MERLIN, REGENERATIVELY COOLED', x - 320, y - 60, T.nw2 + .3, t, 30, { font: TECH });
  const bx = (yy) => 26 + 46 * Math.pow(clamp((yy - 586) / 104), 0.7);
  const outer = merlinBell(k, x, y);
  draw(g, outer, p, { w: lw(3.2) });
  // the cooled wall: an inner skin and channel walls between, drawn on "regeneratively cooled"
  const pc = seg(t, T.regen - .1, T.cooled + .5);
  const wall = (sx) => curve((yy) => [x + sx * (bx(yy) - 7) * k, y + (yy - 560) * k], 590, 690, 20);
  for (const sx of [-1, 1]) {
    draw(g, wall(sx), pc, { w: lw(1.8) });
    for (let i = 0; i < 12; i++) { const yy = 592 + i * 8.4, ps = seg(pc, i / 14, i / 14 + .2); if (ps <= 0) continue; const xo = x + sx * bx(yy) * k, xi = x + sx * (bx(yy) - 7) * k, Y = y + (yy - 560) * k; draw(g, [[xo, Y], [xi, Y]], ps, { w: lw(1.4) }); }
    const band = [...curve((yy) => [x + sx * bx(yy) * k, y + (yy - 560) * k], 590, 690, 12), ...curve((yy) => [x + sx * (bx(yy) - 7) * k, y + (yy - 560) * k], 690, 590, 12)];
    hatch(g, band, pc, 8, lw(1));
  }
  if (pc > .3) note(g, 'cooling channels', x + 250, y + 200, T.cooled, t, 34);
  if (pc > .3) draw(g, [[x + 245, y + 190], [x + 120, y + 230]], seg(t, T.cooled + .3, T.cooled + .6), { w: lw(1.4) });
  // the manifold ring (in section: a circle on each side of the exit)
  const pm = seg(t, T.manifold - .2, T.manifold + .5), my = y + (690 - 560) * k - 18, mx = (bx(690) + 9) * k;
  for (const sx of [-1, 1]) { draw(g, circPts(x + sx * mx, my, 22), pm, { w: lw(2.6) }); }
  if (pm > 0) { const hl = .5 + .5 * Math.sin((t - T.manifold) * 8); if (t < T.manifold + 1.5) { g.save(); g.strokeStyle = `rgba(255,255,255,${hl * .6})`; g.lineWidth = lw(6); for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * mx, my, 30, 0, TAU); g.stroke(); } g.restore(); } note(g, 'manifold', x + mx + 40, my + 50, T.manifold + .2, t, 34); }
  // residual fuel: droplets ride the channels down to the exit, and out
  const pr = seg(t, T.residual - .1, T.residual + .5) * (1 - seg(t, T.struck + 1, T.struck + 2));
  if (pr > 0) {
    g.save(); g.fillStyle = BLUE.line; g.globalAlpha = pr;
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const u = (t * .45 + i / 9) % 1, yy = 592 + u * 96; g.beginPath(); g.arc(x + sx * (bx(yy) - 3.5) * k, y + (yy - 560) * k, 5, 0, TAU); g.fill(); }
    g.restore();
    note(g, 'leftover fuel', x - 330, y + 150, T.fuel, t, 34);
  }
  // the puffs at the exit and the small arrow of thrust they make
  const pu = seg(t, T.continued - .2, T.continued + .4) * (1 - seg(t, T.struck + 1, T.struck + 2));
  if (pu > 0) {
    g.save(); g.strokeStyle = BLUE.line; g.lineWidth = lw(2.2); g.setLineDash([10, 8]);
    for (let i = 0; i < 4; i++) { const ph = (t * .7 + i / 4) % 1, rr = 14 + ph * 55; g.globalAlpha = pu * (1 - ph); g.beginPath(); g.arc(x + (rnd(i + 2) - .5) * 120, y + 130 * k + 30 + ph * 200, rr, 0, TAU); g.stroke(); }
    g.restore();
  }
  const pa = seg(t, T.small - .2, T.thrust + .3);
  if (pa > 0) { arrow(g, [x, y + 360], [x, y + 170], pa, lw(4), 26); note(g, 'a small push', x + 30, y + 280, T.thrust, t, 34); }
}

// ---------------------------------------------------------------- line 35: DOS, the mission summary gap
const GREEN = '#2f8a4a';
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function dosCam(g, t, ta, stamps) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pp, 0, 0);
  let shake = 0; for (const s of stamps) { const dd = t - s; if (dd >= 0 && dd < .5) shake = Math.max(shake, (1 - dd / .5) ** 2 * 16); }
  const push = 1 + .035 * seg(t, ta, ta + 10);
  g.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * shake, H / 2 + (rnd(Math.floor(t * 30) + 9) - .5) * shake); g.scale(push, push); g.translate(-W / 2, -H / 2);
}
function marker(g, x, y, lab, u, col = INK.ink, hi = 0, align = 'center') {
  if (u <= 0) return; g.save(); g.translate(x, y); g.scale(back(u), back(u));
  g.fillStyle = col; g.beginPath(); g.arc(0, 0, 18 + 6 * hi, 0, TAU); g.fill(); g.fillRect(-3, -70, 6, 70);
  g.font = "800 30px Consolas, monospace"; g.textAlign = align; g.fillText(lab, align === 'right' ? 14 : align === 'left' ? -14 : 0, -86); g.restore();
}
function dos35(t) {
  const g = fg; dosCam(g, t, T.d1, [T.struck]);
  hud(g, 'MISSION SUMMARY', 'FALCON 1 · FLIGHT 3');
  headline(g, 'THE GAP', 120, 250, 120, T.summary - .3, t);
  const rows = [[480, 'FLIGHT 3', T.summary + .2, 700], [800, 'A HAIR LONGER', T.slightly - .1, lerp(700, 800, eio(seg(t, T.delay - .1, T.delay + .7)))]];
  rows.forEach(([y, lab, ts, sepX], i) => {
    const u = seg(t, ts, ts + .35); if (u <= 0) return;
    const L1 = eo(seg(t, ts, ts + .6));
    g.save(); g.font = "800 40px Consolas, monospace"; g.fillStyle = INK.ink; g.globalAlpha = u; g.fillText(lab, 140, y - 120); g.restore();
    g.fillStyle = INK.ink; g.fillRect(140, y - 4, 1500 * L1, 8);
    const hiS = t > T.shutdown - .1 && t < T.shutdown + .6 ? 1 - seg(t, T.shutdown, T.shutdown + .6) : 0, hiP = t > T.separation - .1 && t < T.separation + .6 ? 1 - seg(t, T.separation, T.separation + .6) : 0;
    // the gap, halftone-filled
    const gu = seg(t, ts + .3, ts + .7);
    if (gu > 0) { halftone(g, (c) => c.rect(560, y - 40, (sepX - 560) * gu, 80), () => .55, i ? INK.over : INK.pink, 14, .3); g.save(); g.font = "800 26px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText('GAP', (560 + sepX) / 2, y + 74); g.restore(); }
    marker(g, 560, y, 'SHUTDOWN', seg(t, ts + .15, ts + .45), INK.ink, hiS, 'right');
    marker(g, sepX, y, 'SEPARATION', seg(t, ts + .3, ts + .6), INK.ink, hiP, 'left');
  });
  // row 1 ends in a collision; row 2 is clear
  stamp(g, 'COLLISION', 1240, 490, 54, T.summary + 1.0, t, INK.red, -0.08);
  if (t > T.enough2 - .1) {
    const u = back(seg(t, T.enough2 - .1, T.enough2 + .3));
    g.save(); g.translate(1240, 790); g.scale(u, u); g.strokeStyle = GREEN; g.lineWidth = 30; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-70, 0); g.lineTo(-15, 55); g.lineTo(95, -80); g.stroke(); g.font = "900 54px 'Arial Black', sans-serif"; g.fillStyle = GREEN; g.fillText('CLEAR', 130, 20); g.restore();
  }
  grain(g, t);
}

// ---------------------------------------------------------------- line 36: SPY, the clock hand moves one tick
function spy36(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0);
  const red = t > T.different; g.fillStyle = red ? SPY.red : SPY.paper; g.fillRect(0, 0, W, H);
  const push = 1 + .05 * seg(t, T.s1, T.d2); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  const cx = 960, cy = 540, pin = back(seg(twos(t), T.s1, T.s1 + .3), 1.5);
  g.save(); g.translate(cx, cy); g.scale(pin, pin); g.translate(-cx, -cy);
  // the orbit ring sweeps round on "different": the outcome changes
  const orb = eio(seg(t, T.different, T.outcome + .6));
  if (orb > 0) {
    const n = Math.max(2, Math.round(orb * 36)), a0 = -Math.PI / 2;
    piece(g, 'a5orb' + n, () => { const o = []; for (let i = 0; i <= n; i++) o.push([cx + Math.cos(a0 + i / 36 * TAU) * 420, cy + Math.sin(a0 + i / 36 * TAU) * 420]); for (let i = n; i >= 0; i--) o.push([cx + Math.cos(a0 + i / 36 * TAU) * 392, cy + Math.sin(a0 + i / 36 * TAU) * 392]); return o; }, SPY.mus, { gap: SPY.ink });
    const fx = cx + Math.cos(a0 + n / 36 * TAU) * 406, fy = cy + Math.sin(a0 + n / 36 * TAU) * 406;
    g.save(); g.translate(fx, fy); g.rotate(a0 + n / 36 * TAU + Math.PI); piece(g, 'a5f1', () => [[-10, -60], [0, -78], [10, -60], [10, 50], [16, 62], [-16, 62], [-10, 50]], SPY.ink, { gap: SPY.mus }); g.restore();
  }
  piece(g, 'a5face', circ(cx, cy, 330), SPY.ink, { gap: red ? SPY.red : SPY.paper });
  piece(g, 'a5face2', circ(cx, cy, 300), SPY.paper, { gap: SPY.ink });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L1 = i % 3 ? 24 : 46; g.save(); g.translate(cx + Math.cos(a) * 262, cy + Math.sin(a) * 262); g.rotate(a); piece(g, 'a5tick' + (i % 3 ? 's' : 'b'), () => [[-L1 / 2, -6], [L1 / 2, -6], [L1 / 2, 6], [-L1 / 2, 6]], SPY.ink, { gap: SPY.paper }); g.restore(); }
  // the hand: one tick on "change", with a small overshoot on twos
  const nudge = back(seg(twos(t), T.change - .04, T.change + .14), 2.5);
  const ang = -Math.PI / 2 - 0.62 + nudge * (TAU / 60);
  g.save(); g.translate(cx, cy); g.rotate(ang); piece(g, 'a5hand', () => [[-30, -14], [250, -6], [272, 0], [250, 6], [-30, 14]], SPY.red, { gap: SPY.ink }); g.restore();
  piece(g, 'a5pin', circ(cx, cy, 22), SPY.mus, { gap: SPY.ink });
  g.restore();
  if (t > T.tiny - .1) cutWord(g, 'TINY CHANGE', 120, 190, 96, T.tiny - .1, t, red ? SPY.paper : SPY.ink, red ? SPY.red : SPY.paper);
  if (t > T.different - .05) cutWord(g, 'DIFFERENT OUTCOME', 1080, 960, 96, T.different - .05, t, SPY.paper, SPY.red);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- line 37: DOS, three failures, a poster, the last rocket
function falconDos(g, x, y, s) {
  // nose up, centred, 430 x 40 units like the cel: ink outline, flat fill, halftone shade on the left
  const body = new Path2D(); body.moveTo(-20, 190); body.lineTo(-20, -128); body.quadraticCurveTo(-19, -190, 0, -213); body.quadraticCurveTo(19, -190, 20, -128); body.lineTo(20, 190); body.closePath();
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = INK.ink; g.beginPath(); g.moveTo(-11, 188); g.lineTo(11, 188); g.lineTo(20, 220); g.lineTo(-20, 220); g.closePath(); g.fill();
  g.fillStyle = '#e4e8ef'; g.fill(body); g.fillStyle = INK.ink; g.fillRect(-20, -64, 40, 44);
  g.restore();
  halftone(g, (c) => { c.save(); c.translate(x, y); c.scale(s, s); c.rect(-20, -128, 18, 318); c.restore(); }, () => .45, INK.over, 12, .5);
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 6 / s * 1.4; g.strokeStyle = INK.ink; g.lineJoin = 'round'; g.stroke(body); g.fillStyle = INK.ink; g.fillRect(-20, -131, 40, 4 / s * 1.4); g.restore();
}
function card(g, x, y, u, num, lab, col) {
  if (u <= 0) return; const s = back(u, 1.6);
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate((rnd(num) - .5) * .06);
  g.fillStyle = 'rgba(31,42,72,.25)'; g.beginPath(); g.roundRect(-160 + 14, -210 + 16, 320, 420, 18); g.fill();
  g.fillStyle = '#fbf5e3'; g.beginPath(); g.roundRect(-160, -210, 320, 420, 18); g.fill(); g.lineWidth = 6; g.strokeStyle = INK.ink; g.stroke();
  g.font = "900 260px 'Arial Black', sans-serif"; g.textAlign = 'center';
  g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.over; g.fillText(String(num), 10, 90 + 10); g.globalCompositeOperation = 'source-over'; g.fillStyle = col; g.fillText(String(num), 0, 90);
  g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.ink; g.fillText(lab, 0, 170); g.restore();
}
function dos37(t) {
  const g = fg; dosCam(g, t, T.d2, [T.failures, T.failures + .16, T.failures + .32, T.poster]);
  hud(g, 'FALCON 1', 'THREE FLIGHTS · ONE LEFT');
  const out = eio(seg(t, T.needed - .1, T.needed + .6));
  const shiftL = eio(seg(t, T.one - .2, T.one + .4)) * 60;
  [[360, T.three], [770, T.flights + .2], [1180, T.three2]].forEach(([x, ts], i) => {
    const xx = x - shiftL - out * 1400;
    card(g, xx, 560, seg(t, ts - .1, ts + .25), i + 1, 'FLIGHT ' + (i + 1), INK.hi);
    stamp(g, 'FAILED', xx, 560, 58, T.failures + i * .16, t, INK.red, -.16 + i * .08);
  });
  // the fourth: the last Falcon 1, waiting; at the end it is alone, large, centre frame
  const u4 = seg(t, T.one - .15, T.one + .25);
  if (u4 > 0) {
    const x4 = lerp(1600 - shiftL, 960, out), sc4 = lerp(1, 1.0, out);
    if (out < 1) { g.save(); g.globalAlpha = 1 - out; card(g, x4, 560, u4, 4, 'FLIGHT 4', INK.pink); g.restore(); }
    const fs = lerp(.48, 1.75, out) * back(u4), fy = lerp(530, 560, out) - 14 * seg(t, T.needed, t1) * 3;
    falconDos(g, x4, fy - (out > 0 ? 0 : 60), fs * sc4);
    if (t > T.waiting - .1 && t < T.needed) stamp(g, 'WAITING', x4, 830, 40, T.waiting, t, INK.ink, .08);
    if (out > 0) { g.save(); g.globalAlpha = seg(t, T.rocket - .2, T.rocket + .4); g.font = "800 34px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'left'; g.fillText('THE LAST FALCON 1', 1140, 520); g.fillText('IT HAS TO WORK', 1140, 570); g.restore(); }
  }
  // the motivational poster swings down, gets a NO, and drops out
  const pin = back(seg(t, T.motivational - .25, T.motivational + .3), 1.3), drop = eio(seg(t, T.needed - .3, T.needed + .5));
  if (pin > 0 && drop < 1) {
    const PY = lerp(-500, 520, pin) + drop * 1200, PR = .04 + drop * .5;
    g.save(); g.translate(960, PY); g.rotate(PR);
    g.fillStyle = 'rgba(31,42,72,.3)'; g.fillRect(-300 + 16, -380 + 18, 600, 740);
    g.fillStyle = INK.ink; g.fillRect(-300, -380, 600, 740);
    g.restore();
    halftone(g, (c) => c.arc(960 + 40 * Math.sin(PR), PY - 40 * Math.cos(PR), 150, 0, TAU), () => .6, INK.hi, 16, .3);   // the sun, in screen space
    g.save(); g.translate(960, PY); g.rotate(PR);
    g.fillStyle = INK.over; g.beginPath(); g.moveTo(-300, 200); g.lineTo(-90, -40); g.lineTo(20, 70); g.lineTo(130, -10); g.lineTo(300, 200); g.closePath(); g.fill();
    g.fillStyle = INK.paper; g.beginPath(); g.moveTo(-90, -40); g.lineTo(-50, 5); g.lineTo(-120, -6); g.closePath(); g.fill();
    g.font = "900 56px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillStyle = INK.paper; g.fillText('PERSEVERANCE', 0, 300);
    g.restore();
    if (drop <= 0) stamp(g, 'NO', 1080, 560, 150, T.poster, t, INK.red, -.2);
  }
  grain(g, t);
}

// ---------------------------------------------------------------- the act
export const act = {
  name: 'Flight Three', t0, t1,
  render(t) {
    if (t < T.cardEnd) { chapterCard(t, t0, 5, 'FIVE', 'THE ROCKET', 'THAT HIT ITSELF'); return 'flat'; }
    if (t < T.b1) { cel31(t); return 'gl'; }
    if (t < T.d1) { blu32(t); return 'flat'; }
    if (t < T.s1) { dos35(t); return 'flat'; }
    if (t < T.d2) { spy36(t); return 'flat'; }
    dos37(t); return 'flat';
  },
};
for (const [tt, ty] of [
  [t0 + .02, 'stab'], [t0 + .06, 'slap'], [t0 + .3, 'slap'], [t0 + .75, 'slap'], [T.cardEnd, 'music:tension'], [T.cardEnd + .05, 'ignite'], [T.august, 'pop'], [T.merlin, 'pop'],
  [T.b1, 'page'], [T.b1 + .05, 'music:blueprint'], [T.b1 + .1, 'draw'], [T.shut, 'roar_end'], [T.sep, 'tick'], [T.nw2, 'draw'], [T.regen, 'draw'], [T.manifold, 'draw'],
  [T.continued, 'draw'], [T.small, 'pop'], [T.overcome - 1.2, 'rise'], [T.struck, 'boom'], [T.struck + .02, 'stamp'], [T.collision, 'silence'],
  [T.d1, 'page'], [T.d1 + .05, 'music:reflect'], [T.summary - .3, 'pop'], [T.summary + 1.0, 'stamp'], [T.slightly - .1, 'pop'], [T.delay - .1, 'pop'], [T.enough2 - .1, 'pop'],
  [T.s1, 'silence'], [T.s1 + .02, 'slap'], [T.change, 'tick'], [T.different, 'stab'], [T.different + .05, 'music:spy'],
  [T.d2, 'page'], [T.three - .1, 'slap'], [T.flights + .1, 'slap'], [T.three2 - .1, 'slap'], [T.failures, 'stamp'], [T.failures + .16, 'stamp'], [T.failures + .32, 'stamp'],
  [T.one - .15, 'pop'], [T.waiting, 'stamp'], [T.motivational - .25, 'page'], [T.poster, 'stamp'], [T.needed - .1, 'wipe'], [T.needed + .2, 'music:reflect'],
]) cue(tt, ty);
