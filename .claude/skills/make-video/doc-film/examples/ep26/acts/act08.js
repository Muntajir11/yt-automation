// Act 8 · Stop Throwing the Rocket Away (lines 47-53). SPY chapter card and truck gag, SPY conveyor, BLU reuse loop,
// CEL Grasshopper + cowboy dummy, DOS failed attempts + CRS-7, CEL night landing (set piece), CEL reflight, SPY cards.
import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU, LWK } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
import * as B from '../st_blue.js';
const { plate, blitPlate, osd, DUSK } = C;
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc } = S;

const T = {
  t0: ls(47) - 0.6, card: w(47, 'not'),
  launch: w(47, 'spend'), minutes: w(47, 'minutes'), fall: w(47, 'fall'), ocean: w(47, 'ocean'),
  imagine: w(47, 'imagine'), truck: w(47, 'delivery'), one: w(47, 'one'), drive: w(47, 'driving'), sea: w(47, 'sea'),
  old: w(47, 'old'), just: w(47, 'with'), fire: w(47, 'more'),
  b48: ls(48) - 0.2, another: w(48, 'booster'), set: w(48, 'set'),
  tanks: w(48, 'tanks'), engines: w(48, 'engines'), plumbing: w(48, 'plumbing'), avionics: w(48, 'avionics'),
  b49: ls(49) - 0.2, recover: w(49, 'recover'), inspect: w(49, 'inspect'), refurbish: w(49, 'refurbish'), launch2: w(49, 'launch'), again: w(49, 'again'),
  b50: ls(50) - 0.2, take: w(50, 'take'), control: w(50, 'control'), descent: w(50, 'descent'), land: w(50, 'land'),
  early: w(50, 'early'), hops: w(50, 'hops'), polite: w(50, 'polite'), cowboy: w(50, 'cowboy'), least: w(50, 'least'), ride: w(50, 'ride'),
  b51: ls(51) - 0.2, f51: w(51, 'falcon'), missed: w(51, 'missed'), broke: w(51, 'broke'), apart: w(51, 'apart'), nofin: w(51, 'failed'),
  june: w(51, 'june'), lost: w(51, 'lost'), after: w(51, 'after'), strut: w(51, 'strut'), helium: w(51, 'helium'), sfail: w(51, 'failed', 2),
  b52: ls(52) - 0.25, december: w(52, 'december'), f9: w(52, 'falcon'), stage: w(52, 'stage'), land52: w(52, 'land'), cape: w(52, 'cape'),
  came: w(52, 'came'), started: w(52, 'started'),
  b53: ls(53) - 0.2, march: w(53, 'march'), previously: w(53, 'previously'), launched: w(53, 'launched'), reuse: w(53, 'reuse'),
  landing: w(53, 'landing'), stunt: w(53, 'stunt'), flying: w(53, 'flying'), business: w(53, 'business'),
  t1: ls(54) - 0.6,
};
T.gh2 = T.early - 0.25; T.gh3 = T.cowboy - 0.5;          // Grasshopper: wide -> medium -> close on the dummy
T.wipe51 = T.june - 0.9;                                  // dot wipe from the attempt grid to CRS-7
T.b52b = T.f9 - 0.15; T.b52c = T.land52 + 1.45;          // night: streak -> descent -> aftermath
T.b53b = T.launched - 0.1; T.cards = T.landing - 0.05; T.card2 = T.flying - 0.05;

// ---------------------------------------------------------------- shared helpers
const SC = (g) => g.setTransform(1, 0, 0, 1, 0, 0);
function clearGL() { SC(sg); SC(gg); sg.fillStyle = '#000'; sg.fillRect(0, 0, W, H); gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H); }
function camOn(cx, cy, z, sx = 0, sy = 0) { for (const g of [sg, gg]) { g.save(); g.translate(W / 2 + sx, H / 2 + sy); g.scale(z, z); g.translate(-cx, -cy); } }
function camOff() { sg.restore(); gg.restore(); }
// blit a plate so that its horizon (plate y = hp) lands on screen y = Y, never showing the plate's edge
function skyTo(P, hp, Y, zp, ox = 0) {
  Y = clamp(Y, H - zp * (H * 1.6 - hp) + 2, zp * hp - 2);
  const oy = hp - H * .3 - H / 2 - (Y - H / 2) / zp;
  blitPlate(sg, P, 'c', ox, oy, zp); blitPlate(gg, P, 'e', ox, oy, zp);
}
const HP = H * 1.6 * .6;
const flatGrain = (g, t) => { SC(g); const f = Math.floor(t * 12); for (let i = 0; i < 220; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } };
const spyPaper = (g) => { SC(g); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over'; };

// ---------------------------------------------------------------- new plates
const TEXAS = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, HP, [[0, '#4f8fd0'], [.55, '#93c2e6'], [.9, '#e6dcc0'], [1, '#f2d6a6']]);
  for (let i = 0; i < 16; i++) airbrush(g, rnd(i + 500) * pw, HP * (.12 + rnd(i + 501) * .5), 220 + rnd(i + 502) * 320, 30 + rnd(i + 503) * 40, '#ffffff', .5, .85);
  vgrad(g, 0, HP, pw, ph - HP, [[0, '#b9ab78'], [.35, '#a69c60'], [1, '#77753f']]);
  g.strokeStyle = 'rgba(80,72,30,.22)'; g.lineWidth = 3;
  for (let i = -40; i <= 40; i++) { g.beginPath(); g.moveTo(pw / 2 + i * 8, HP + 2); g.lineTo(pw / 2 + i * 150, ph); g.stroke(); }
  for (let i = 0; i < 120; i++) { const x = rnd(i + 600) * pw; g.fillStyle = i % 3 ? '#5f6e40' : '#4d5a34'; g.beginPath(); g.ellipse(x, HP + 2, 20 + rnd(i + 601) * 60, 8 + rnd(i + 602) * 14, 0, Math.PI, TAU); g.fill(); }
  for (let i = 0; i < 60; i++) { const y = HP + 20 + rnd(i + 700) * (ph - HP - 40); g.fillStyle = 'rgba(70,80,40,.35)'; g.beginPath(); g.ellipse(rnd(i + 701) * pw, y, 30 + (y - HP) * .12, 6 + (y - HP) * .02, 0, 0, TAU); g.fill(); }
  // far water tower
  const tx = pw * .2, ty = HP; g.strokeStyle = '#6a7686'; g.lineWidth = 4; g.beginPath(); g.moveTo(tx - 22, ty); g.lineTo(tx - 12, ty - 90); g.moveTo(tx + 22, ty); g.lineTo(tx + 12, ty - 90); g.stroke();
  g.fillStyle = '#7c8898'; g.beginPath(); g.ellipse(tx, ty - 106, 34, 22, 0, 0, TAU); g.fill();
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
});
const NIGHT = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, HP, [[0, '#02030b'], [.5, '#08102c'], [.9, '#1a2550'], [1, '#34385c']]);
  for (let i = 0; i < 10; i++) airbrush(g, rnd(i + 800) * pw, HP * (.55 + rnd(i + 801) * .4), 400, 60, '#2a3a74', .25, .9);
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  for (let i = 0; i < 700; i++) { const x = rnd(i + 900) * pw, y = rnd(i + 901) * HP * .92, r = rnd(i + 902) < .94 ? 1.3 : 2.6; g.fillStyle = rnd(i) < .8 ? '#ffffff' : '#bcd4ff'; g.globalAlpha = .4 + rnd(i + 3) * .6; g.fillRect(x, y, r, r); if (r > 2) { e.fillStyle = '#9ab8ff'; e.fillRect(x - 1, y - 1, r + 2, r + 2); } }
  g.globalAlpha = 1;
  vgrad(g, 0, HP, pw, ph - HP, [[0, '#121424'], [.2, '#0b0c16'], [1, '#05060a']]);
  for (let i = 0; i < 200; i++) { const x = rnd(i + 1000) * pw, y = HP + 3 + rnd(i + 1001) * 14; const c = rnd(i + 1002) < .6 ? '#ffd890' : rnd(i) < .5 ? '#ffffff' : '#ff6a5a'; g.fillStyle = c; g.fillRect(x, y, 3, 2); e.fillStyle = c; e.fillRect(x - 1, y - 1, 5, 4); }
  for (let i = 0; i < 6; i++) { const x = pw * (.08 + i * .17 + rnd(i + 1100) * .05), hh = 18 + rnd(i + 1101) * 34; g.fillStyle = '#0a0b14'; g.fillRect(x, HP - hh, 10, hh); e.fillStyle = '#ff3a3a'; e.fillRect(x + 3, HP - hh - 6, 8, 6); g.fillStyle = '#ff6a5a'; g.fillRect(x + 4, HP - hh - 5, 6, 4); }
});

// ---------------------------------------------------------------- Falcon 9 booster (cel). Origin: bottom of the engine section.
const F9N = { f: '#c4cde0', s: '#56628a', h: '#eef2ff', l: '#161c34', band: '#15161e', bandS: '#08090e', leg: '#262832', legS: '#131419', eng: '#3a3e4c', glow: '#ffb070' };
const F9D = { f: '#dccfd2', s: '#7a6682', h: '#fff1e6', l: '#2c2036', band: '#1b1720', bandS: '#0c0a10', leg: '#2a2430', legS: '#141018', eng: '#3e3646', glow: '#ffb070' };
const R9 = 30, HB = 560, LEG = 190, LEGA = 2.45;
const LEGS = [[.5, .87], [-.87, .5], [.87, -.5], [-.5, -.87]];   // [x factor, depth] of the four legs, seen from 30 degrees
function drawF9(g, m, x, y, s, o = {}) {
  const legs = o.legs || 0, fins = o.fins || 0, soot = o.soot || 0, glow = o.glow || 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  const leg = ([xf, dp], front) => {
    const a = legs * LEGA, hx = R9 * xf, hy = -14, dir = Math.sign(xf), spread = Math.abs(xf) * .55 + .45;
    const tx = hx + dir * Math.sin(a) * LEG * spread, ty = hy - Math.cos(a) * LEG + Math.sin(a) * dp * 14;
    let nx = -(ty - hy), ny = tx - hx; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const wv = 7;
    if (legs > .04) { const mx = lerp(hx, tx, .55), my = lerp(hy, ty, .55); g.strokeStyle = front ? '#4a4c58' : '#24252e'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx * .8, -150); g.lineTo(mx, my); g.stroke(); }
    cel(g, [[hx + nx * wv, hy + ny * wv, 1], [tx + nx * wv * .6, ty + ny * wv * .6, 1], [tx - nx * wv * .6, ty - ny * wv * .6, 1], [hx - nx * wv, hy - ny * wv, 1]], { f: front ? m.leg : m.legS, l: m.l, lw: 2 });
    if (legs > .6) cel(g, [[tx - 13, ty + 4, 1], [tx + 13, ty + 4, 1], [tx + 8, ty - 4, 1], [tx - 8, ty - 4, 1]], { f: m.eng, l: m.l, lw: 2 });
  };
  for (const Lg of LEGS) if (Lg[1] < 0) leg(Lg, false);
  for (const ex of [-19, 0, 19]) cel(g, [[ex - 6, 0, 1], [ex + 6, 0, 1], [ex + 10, 22, 1], [ex - 10, 22, 1]], { f: m.eng, s: '#1c1e26', so: [-3, 0], l: m.l, lw: 2 });
  cel(g, [[-R9 - 2, 2, 1], [R9 + 2, 2, 1], [R9 + 2, -28, 1], [-R9 - 2, -28, 1]], { f: m.eng, s: '#1c1e26', so: [-7, 0], l: m.l, lw: 2.2 });
  const body = o.stack
    ? [[-R9, -28, 1], [R9, -28, 1], [R9, -760, 1], [42, -772, 1], [42, -850], [34, -888], [17, -914], [0, -922], [-17, -914], [-34, -888], [-42, -850], [-42, -772, 1], [-R9, -760, 1]]
    : [[-R9, -28, 1], [R9, -28, 1], [R9, -HB, 1], [-R9, -HB, 1]];
  cel(g, body, { f: m.f, s: m.s, so: [-13, 0], h: m.h, ho: [11, 0], l: m.l, lw: 2.6, clipFn: (c) => {
    c.fillStyle = rgba(m.l, .28); c.fillRect(-R9, -330, 2 * R9, 2); c.fillRect(-R9, -200, 2 * R9, 1.5);   // tank domes
    c.fillStyle = m.band; c.fillRect(-R9 - 2, -560, 2 * R9 + 4, 58); c.fillStyle = m.bandS; c.fillRect(-R9 - 2, -560, 12, 58);   // black interstage
    if (o.stack) { c.fillStyle = rgba(m.l, .3); c.fillRect(-1, -920, 2, 150); c.fillRect(-R9, -700, 2 * R9, 1.5); }
    if (soot > 0) {
      const gr = c.createLinearGradient(0, 0, 0, -360); gr.addColorStop(0, `rgba(34,28,26,${.9 * soot})`); gr.addColorStop(.45, `rgba(48,40,36,${.55 * soot})`); gr.addColorStop(1, 'rgba(48,40,36,0)');
      c.fillStyle = gr; c.fillRect(-R9 - 2, -360, 2 * R9 + 4, 360);
      for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(30,24,22,${(.25 + rnd(i + 40) * .35) * soot})`; c.fillRect(-R9 + rnd(i + 41) * 2 * R9, -28 - 60 - rnd(i + 42) * 300, 2 + rnd(i + 43) * 5, 60 + rnd(i + 44) * 200); }
      for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(30,24,22,${.3 * soot})`; c.fillRect(-R9 + rnd(i + 60) * 2 * R9, -505, 2 + rnd(i + 61) * 4, 40 + rnd(i + 62) * 90); }
    }
    if (glow > 0) { const gr = c.createLinearGradient(0, 0, 0, -320); gr.addColorStop(0, rgba(m.glow, .7 * glow)); gr.addColorStop(1, rgba(m.glow, 0)); c.fillStyle = gr; c.fillRect(-R9 - 2, -320, 2 * R9 + 4, 320); }
  } });
  // grid fins at the top of the booster: folded flat, or out
  for (const sx of [-1, 1]) {
    const wd = lerp(5, 36, fins), y0 = lerp(-558, -550, fins), y1 = lerp(-520, -524, fins), x0 = sx * R9, x1 = sx * (R9 + wd);
    cel(g, [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], { f: m.eng, l: m.l, lw: 2 });
    if (fins > .3) { g.strokeStyle = m.l; g.lineWidth = 1.4; g.beginPath(); for (let k = 1; k < 4; k++) { const xx = lerp(x0, x1, k / 4); g.moveTo(xx, y0); g.lineTo(xx, y1); } for (let k = 1; k < 3; k++) { const yy = lerp(y0, y1, k / 3); g.moveTo(x0, yy); g.lineTo(x1, yy); } g.stroke(); }
  }
  for (const Lg of LEGS) if (Lg[1] > 0) leg(Lg, true);
  g.restore();
}
function stampF9(g, x, y, s, stack) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#000'; const top = stack ? -925 : -HB - 2; g.fillRect(-R9 - 4, top, 2 * R9 + 8, -top + 24); g.restore(); }
// a single engine plume pointing down from (x, y) (the engine exit), cel on twos with shock diamonds
function plume(g, x, y, s, len, t, a = 1, wide = 1) {
  if (a <= 0 || len <= 0) return; const k = twos(t);
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  const L1 = len * (.92 + .1 * Math.sin(k * 37));
  const gr = g.createLinearGradient(0, 0, 0, L1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#ffe8a8'); gr.addColorStop(.6, '#ff9a4a'); gr.addColorStop(1, 'rgba(255,80,60,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-11 * wide, 0); g.quadraticCurveTo(-28 * wide, L1 * .45, 0, L1); g.quadraticCurveTo(28 * wide, L1 * .45, 11 * wide, 0); g.fill();
  g.fillStyle = '#fff6d8'; for (let d = 0; d < 3; d++) { const yy = 22 + d * 28 * wide; if (yy > L1 * .6) break; g.beginPath(); g.moveTo(0, yy - 9); g.lineTo(6 * wide, yy); g.lineTo(0, yy + 9); g.lineTo(-6 * wide, yy); g.fill(); }
  g.restore();
}

// ---------------------------------------------------------------- Grasshopper (cel): a short stage on four fixed steel legs. Origin: ground under the feet.
const GHM = { f: '#e4e8ec', s: '#9ea8b6', h: '#ffffff', l: '#323a48', steel: '#8a929e', steelS: '#5a626e', dark: '#4a4e5a' };
function drawGH(g, x, y, s, t, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const legA = (xa, xf, col) => { cel(g, [[xa - 6, -150, 1], [xa + 6, -150, 1], [xf + 8, 0, 1], [xf - 8, 0, 1]], { f: col, l: GHM.l, lw: 2 }); cel(g, [[xa - 5, -78, 1], [xa + 5, -78, 1], [xf + 6, -2, 1], [xf - 6, -2, 1]], { f: col, l: GHM.l, lw: 1.8 }); cel(g, [[xf - 18, 0, 1], [xf + 18, 0, 1], [xf + 12, -8, 1], [xf - 12, -8, 1]], { f: GHM.dark, l: GHM.l, lw: 1.8 }); };
  legA(-20, -96, GHM.steelS); legA(20, 96, GHM.steelS);                 // back pair
  cel(g, [[-14, -64, 1], [14, -64, 1], [24, -22, 1], [-24, -22, 1]], { f: GHM.dark, s: '#2a2c34', so: [-5, 0], l: GHM.l, lw: 2 });   // engine bell
  cel(g, [[-42, -64, 1], [42, -64, 1], [42, -92, 1], [-42, -92, 1]], { f: '#6a6e78', s: '#44464e', so: [-8, 0], l: GHM.l, lw: 2 });
  cel(g, [[-40, -92, 1], [40, -92, 1], [40, -380, 1], [32, -398], [0, -408], [-32, -398], [-40, -380, 1]], { f: GHM.f, s: GHM.s, so: [-14, 0], h: GHM.h, ho: [10, 0], l: GHM.l, lw: 2.4, clipFn: (c) => {
    c.fillStyle = '#23252c'; c.fillRect(-42, -362, 84, 14); c.fillRect(-42, -112, 84, 8);
    c.fillStyle = 'rgba(50,58,72,.25)'; for (const yy of [-160, -230, -300]) c.fillRect(-40, yy, 80, 1.6);
    c.fillStyle = '#9aa2ae'; c.fillRect(26, -350, 5, 250);   // cable raceway
  } });
  legA(-30, -150, GHM.steel); legA(30, 150, GHM.steel);                 // front pair, splayed wider
  if (o.dummy) {
    // the bracket and the cowboy dummy: a silhouette only, no face
    cel(g, [[38, -94, 1], [70, -94, 1], [70, -88, 1], [38, -88, 1]], { f: GHM.dark, l: GHM.l, lw: 1.5 });
    const k = twos(t), sway = o.sway ? Math.sin(k * 23) * .03 * o.sway : 0;
    g.save(); g.translate(56, -94); g.rotate(sway); const ink = '#2a2320';
    g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
    g.lineWidth = 3.4; g.beginPath(); g.moveTo(-2.5, 0); g.lineTo(-2, -15); g.moveTo(2.5, 0); g.lineTo(2, -15); g.stroke();   // legs
    g.beginPath(); g.moveTo(-5, -14); g.lineTo(5, -14); g.lineTo(5.5, -29); g.lineTo(-5.5, -29); g.closePath(); g.fill();      // torso
    g.lineWidth = 2.6; g.beginPath(); g.moveTo(-4.5, -27); g.lineTo(-12, -24); g.lineTo(-15, -30); g.moveTo(4.5, -27); g.lineTo(7, -18); g.stroke();   // one hand on the vehicle
    g.beginPath(); g.arc(0, -33, 3.6, 0, TAU); g.fill();
    g.save(); g.translate(0, -36.5); g.rotate(sway * 2 - .04); g.beginPath(); g.ellipse(0, 0, 8.5, 1.6, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-4, 0); g.lineTo(-3.4, -4.5); g.lineTo(0, -3.4); g.lineTo(3.4, -4.5); g.lineTo(4, 0); g.fill(); g.restore();
    g.restore();
  }
  g.restore();
}

// ---------------------------------------------------------------- chapter card (SPY)
function sCard(t) {
  const g = fg; SC(g); g.fillStyle = SPY.ink; g.fillRect(0, 0, W, H);
  const push = 1 + .03 * seg(t, T.t0, T.card);
  g.save(); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  piece(g, 'c8sun', circ(1620, 430, 230, 100), SPY.red, { gap: SPY.ink });
  // a cut-paper booster tumbling slowly into paper waves
  const u = seg(t, T.t0, T.card + .3), by = lerp(250, 600, u * u);
  g.save(); g.translate(1600, by); g.rotate(.35 + u * .9);
  piece(g, 'c8b', () => [[-26, 150], [26, 150], [26, -150], [-26, -150]], SPY.paper, { gap: SPY.ink });
  piece(g, 'c8bb', () => [[-26, -150], [26, -150], [26, -110], [-26, -110]], SPY.ink, { gap: SPY.paper });
  g.restore();
  const wv = (y0, amp, len) => () => { const p = [[-60, 1200]]; for (let i = 0; i <= 80; i++) { const x = -60 + i * 28; p.push([x, y0 + Math.sin(x / len) * amp]); } p.push([2100, 1200]); return p; };
  g.save(); g.translate(Math.sin(t * 1.4) * 14, 0); piece(g, 'c8w1', wv(800, 14, 60), SPY.paper, { gap: SPY.ink }); g.restore();
  g.save(); g.translate(-Math.sin(t * 1.1) * 18, 0); piece(g, 'c8w2', wv(870, 16, 80), SPY.mus, { gap: SPY.ink }); g.restore();
  g.restore();
  cutWord(g, 'ACT 08', 140, 300, 56, T.t0 + .05, t, SPY.mus, SPY.ink);
  cutWord(g, 'STOP THROWING', 130, 500, 160, T.t0 + .2, t, SPY.paper, SPY.ink);
  cutWord(g, 'ROCKETS AWAY', 130, 680, 160, T.t0 + .55, t, SPY.red, SPY.ink);
  spyPaper(g);
}

// ---------------------------------------------------------------- 47: one trip, then into the sea (SPY)
const waveP = (amp, len, y0) => () => { const p = [[-400, 1300]]; for (let i = 0; i <= 200; i++) { const x = -400 + i * 24; p.push([x, y0 + Math.sin(x / len) * amp]); } p.push([4400, 1300]); return p; };
function truck(g, x, y, r, key, opt = {}) {
  g.save(); g.translate(x, y); g.rotate(r);
  if (opt.fire > 0) {
    const k = Math.floor(twos(opt.t) * 12) % 3, f = opt.fire;
    g.save(); g.translate(-160, -110); g.scale(f, f);
    piece(g, 'tfo' + k, () => [[0, -60], [-150 - k * 30, -80 + k * 10], [-110, -30], [-260 - k * 20, 0], [-110, 30], [-170 - k * 25, 75], [0, 60]], SPY.red, { gap: SPY.ink });
    piece(g, 'tfi' + k, () => [[0, -34], [-90 - k * 15, -40], [-70, -10], [-150 - k * 10, 6], [-70, 20], [-95, 44], [0, 34]], SPY.mus, { gap: SPY.red });
    g.restore();
  }
  piece(g, 'tc' + key, () => [[-162, -40], [-162, -205], [50, -205], [50, -40]], SPY.mus, { gap: SPY.ink });
  piece(g, 'tk' + key, () => [[50, -40], [50, -150], [112, -150], [156, -98], [162, -40]], SPY.red, { gap: SPY.ink });
  piece(g, 'tw' + key, () => [[64, -138], [108, -138], [138, -102], [64, -102]], SPY.paper, { gap: SPY.ink });
  piece(g, 'th' + key, () => [[-168, -48], [168, -48], [168, -28], [-168, -28]], SPY.ink, { gap: SPY.paper });
  g.save(); g.font = "44px Impact, sans-serif"; g.fillStyle = SPY.ink; g.textAlign = 'center'; g.fillText('DELIVERY', -56, -108); g.fillRect(-120, -94, 128, 5); g.restore();
  for (const wx of [-100, 98]) {
    piece(g, 'twh' + key + wx, circ(wx, -28, 30, 28), SPY.ink, { gap: SPY.paper });
    g.save(); g.translate(wx, -28); g.rotate(x / 30); g.fillStyle = SPY.paper; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.fillStyle = SPY.ink; g.fillRect(-2, -11, 4, 9); g.restore();
  }
  g.restore();
}
function splash(g, x, y, tt, key, sc = 1) {
  if (tt < 0 || tt > 3) return;
  g.save(); g.translate(x, y); g.scale(sc, sc);
  for (let i = 0; i < 3; i++) { const r = (tt - i * .35) * 260; if (r > 0) { g.strokeStyle = rgba(SPY.paper, .8 * (1 - seg(tt, .4 + i * .35, 3))); g.lineWidth = 4; g.beginPath(); g.ellipse(0, 12, r, r * .1, 0, 0, TAU); g.stroke(); } }
  if (tt > 1.5) { g.restore(); return; }
  const col = Math.sin(Math.PI * clamp(tt / 1.0)); if (col > 0) { g.save(); g.scale(1, col); piece(g, key + 'col', () => [[-60, 0], [-40, -150], [-20, -110], [0, -230], [20, -120], [44, -170], [62, 0]], SPY.ink, { gap: SPY.paper }); g.restore(); }
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 9 - .5) * 2.2, v = 520 + rnd(i + 3) * 360, px = Math.cos(a) * v * tt, py = Math.sin(a) * v * tt + 900 * tt * tt;
    if (py > 30) continue;
    g.save(); g.translate(px, py); const s = 1 - tt * .45; g.scale(s, s); piece(g, key + 'd' + (i % 4), circ(0, 0, 14 + (i % 4) * 5, 14), SPY.ink, { gap: SPY.paper }); g.restore();
  }
  g.restore();
}
function s47(t) {
  const g = fg; SC(g); g.fillStyle = SPY.paper; g.fillRect(0, 0, W, H);
  const pv = eio(seg(t, T.imagine - .35, T.imagine + 1.05)), pan = pv * 2000;
  const push = 1 + .03 * seg(t, T.card, T.imagine) + pv * .12 + .04 * seg(t, T.imagine + 1.05, T.b48);
  let shake = 0; for (const s of [T.ocean, T.sea]) { const d = t - s; if (d >= 0 && d < .4) shake = Math.max(shake, (1 - d / .4) ** 2 * 12); }
  const k = Math.floor(t * 24);
  g.save(); g.translate(W / 2 + (rnd(k) - .5) * shake, H / 2 + (rnd(k + 5) - .5) * shake); g.translate(0, pv * 160); g.scale(push, push); g.translate(-W / 2 - pan, -H / 2 - pv * 160);
  piece(g, 's47sun', circ(1820, 330, 230, 100), SPY.mus, { gap: null });
  piece(g, 's47sun2', circ(3560, 300, 170, 90), SPY.red, { gap: null });
  piece(g, 's47land', () => [[-300, 1300], [-300, 820], [520, 820], [600, 860], [640, 1300]], SPY.redD, { gap: SPY.ink });
  piece(g, 's47pad', () => [[300, 822], [500, 822], [490, 800], [310, 800]], SPY.ink, { gap: SPY.paper });
  piece(g, 's47land2', () => [[2120, 1300], [2160, 780], [2600, 760], [2600, 1300]], SPY.redD, { gap: SPY.ink });
  // the dial: how long a booster works
  const dx = 1560, dy = 260, burn = seg(t, T.launch, T.fall);
  piece(g, 's47dial', circ(dx, dy, 120, 60), SPY.paper, { gap: SPY.ink });
  g.save(); g.strokeStyle = SPY.ink; g.lineWidth = 8; g.beginPath(); g.arc(dx, dy, 120, 0, TAU); g.stroke();
  if (burn > 0) { g.fillStyle = SPY.red; g.beginPath(); g.moveTo(dx, dy); g.arc(dx, dy, 98, -Math.PI / 2, -Math.PI / 2 + burn * TAU * .82); g.closePath(); g.fill(); }
  g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(dx + Math.cos(a) * 104, dy + Math.sin(a) * 104); g.lineTo(dx + Math.cos(a) * 116, dy + Math.sin(a) * 116); g.stroke(); }
  const ha = -Math.PI / 2 + burn * TAU * .82; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + Math.cos(ha) * 92, dy + Math.sin(ha) * 92); g.stroke();
  g.fillStyle = SPY.ink; g.beginPath(); g.arc(dx, dy, 14, 0, TAU); g.fill(); g.restore();
  cutWord(g, 'A FEW MINUTES', 1365, 460, 64, T.minutes - .1, t, SPY.ink, SPY.paper);
  // the rocket rises along an arc; on "fall" the booster drops away into the sea
  const rp = (tt) => { const u = seg(tt, T.launch, T.fall); return { x: 400 + u * u * 520, y: 800 - Math.pow(u, 1.5) * 500, r: u * u * .55 }; };
  for (let i = 0; i < 20; i++) { const tk = T.launch + .1 + i * .27; if (tk > Math.min(t, T.fall)) break; const p = rp(tk), age = t - tk; const s = Math.min(1.6, .4 + age * .55);
    g.save(); g.translate(p.x + (rnd(i + 30) - .5) * 40 * s + age * 26, p.y + 30 + age * 14 + (rnd(i + 31) - .5) * 20); g.scale(s * (.7 + rnd(i + 32) * .6), s * (.7 + rnd(i + 32) * .6)); piece(g, 'puff' + (i % 4), circ(0, 0, 30 + (i % 3) * 6, 22), SPY.paper, { gap: SPY.ink }); g.restore(); }
  const sep = rp(T.fall), Dd = T.ocean - T.fall;
  const rocketBody = (key) => { piece(g, key, () => [[-24, 0], [24, 0], [24, -250], [-24, -250]], SPY.ink, { gap: SPY.paper }); piece(g, key + 'f', () => [[-24, 0], [-46, 22], [-24, -60]], SPY.ink, { gap: SPY.paper }); piece(g, key + 'g', () => [[24, 0], [46, 22], [24, -60]], SPY.ink, { gap: SPY.paper }); };
  const upper = () => piece(g, 's47up', () => [[-24, -250], [24, -250], [24, -320], [0, -375], [-24, -320]], SPY.red, { gap: SPY.ink });
  const fl = (s) => { const kk = Math.floor(twos(t) * 12) % 3; g.save(); g.scale(s, s); piece(g, 's47fl' + kk, () => [[-18, 0], [18, 0], [8, 60 + kk * 14], [0, 110 + kk * 16], [-8, 60 + kk * 10]], SPY.mus, { gap: SPY.red }); g.restore(); };
  if (t < T.fall) { const p = rp(t); g.save(); g.translate(p.x, p.y); g.rotate(p.r); if (t > T.launch - .1) fl(lerp(.6, 1.2, seg(t, T.launch - .1, T.launch + .4))); rocketBody('s47b'); upper(); g.restore(); }
  else {
    const dt = t - T.fall;
    if (dt < 1.6) { g.save(); g.translate(sep.x + dt * 420, sep.y - dt * 620 - dt * dt * 300); g.rotate(sep.r); g.translate(0, 250); g.save(); g.translate(0, -250); fl(.8); g.restore(); upper(); g.restore(); }
    const kq = (860 - sep.y + 250 * Dd) / (Dd * Dd), by = sep.y - 250 * dt + kq * dt * dt + (t > T.ocean ? (t - T.ocean) * 500 : 0);
    if (by < 1300) { g.save(); g.translate(lerp(sep.x, 1250, Math.min(1, dt / Dd)) + Math.max(0, dt - Dd) * 60, by); g.rotate(sep.r + dt * 2.6); rocketBody('s47b'); g.restore(); }
  }
  // the pier and the trucks
  piece(g, 's47pier', () => { const p = [[2500, 740], [3200, 740], [3200, 766]]; for (let x = 3160; x >= 2520; x -= 110) { p.push([x + 14, 766], [x + 14, 1150], [x - 6, 1150], [x - 6, 766]); } p.push([2500, 766]); return p; }, SPY.redD, { gap: SPY.ink });
  let x1 = 1500, y1 = 740, r1 = 0; const Dt = T.sea - .32 - T.drive;
  if (t < T.drive) x1 = lerp(1300, 2650, eo(seg(t, T.truck - .35, T.truck + .7)));
  else { const u = (t - T.drive) / Dt; if (u <= 1) x1 = 2650 + u * u * 550; else { const dt = t - T.drive - Dt; x1 = 3200 + 1100 / Dt * dt; y1 = 740 + 900 * dt * dt; r1 = Math.min(1.1, dt * 2.6); } }
  if (y1 < 1400 && t > T.truck - .4) truck(g, x1, y1, r1, 'a');
  if (t > T.just - .25) {
    const x2 = lerp(1300, 2600, eo(seg(t, T.just - .25, T.just + .55))) + Math.max(0, t - T.fire - .3) ** 2 * 900;
    const fire = back(seg(t, T.fire - .05, T.fire + .2)), sh = fire > 0 ? (rnd(Math.floor(t * 12)) - .5) * 6 : 0;
    truck(g, x2, 740 + sh, 0, 'b', { fire, t });
  }
  // sea in front
  g.save(); g.translate(Math.sin(t * .9) * 24, 0); piece(g, 's47sea1', waveP(10, 70, 838), SPY.ink, { gap: SPY.paper }); g.restore();
  g.save(); g.translate(-Math.sin(t * .7) * 30, 0); piece(g, 's47sea2', waveP(14, 110, 905), '#2a2320', { gap: SPY.paper }); g.restore();
  splash(g, 1262, 850, t - T.ocean, 'spa', .9);
  splash(g, 3200 + 1100 / Dt * .32, 845, t - T.sea, 'spb', 1.3);
  // the one-trip tag
  if (t > T.one - .05 && t < T.drive + .3) { const u = back(seg(t, T.one - .05, T.one + .25)) * (1 - seg(t, T.drive, T.drive + .25)); if (u > 0) { g.save(); g.translate(2630, 470); g.scale(u, u); g.rotate(-.05);
    piece(g, 's47tag', () => [[-130, -50], [130, -50], [130, 50], [-130, 50]], SPY.paper, { gap: SPY.ink }); g.strokeStyle = SPY.ink; g.lineWidth = 4; g.strokeRect(-122, -42, 244, 84);
    g.font = '64px Impact, sans-serif'; g.fillStyle = SPY.red; g.textAlign = 'center'; g.fillText('ONE TRIP', 0, 24); g.restore(); } }
  g.restore();
  cutWord(g, 'THE OLD MODEL', 140, 240, 120, T.old - .15, t, SPY.ink, SPY.paper);
  cutWord(g, '+ MORE FIRE', 140, 380, 120, T.fire, t, SPY.red, SPY.paper);
  spyPaper(g);
}

// ---------------------------------------------------------------- 48: the conveyor of new boosters (SPY)
// booster parts, local coords with the bottom at y = 0: [key, y top, y bottom, label, word time, target x]
const PARTS = [['tanks', -420, -130, 'TANKS', 'tanks', 330], ['engines', -70, 26, 'ENGINES', 'engines', 760], ['plumb', -130, -70, 'PLUMBING', 'plumbing', 1170], ['avi', -480, -420, 'AVIONICS', 'avionics', 1590]];
function boosterPart(g, key) {
  if (key === 'tanks') { piece(g, 'bp_t', () => [[-45, -420], [45, -420], [45, -130], [-45, -130]], SPY.paper, { gap: SPY.ink }); g.fillStyle = SPY.ink; g.fillRect(-45, -285, 90, 5); }
  if (key === 'engines') { piece(g, 'bp_e', () => [[-47, -70], [47, -70], [47, -30], [-47, -30]], SPY.red, { gap: SPY.ink }); for (const ex of [-28, 0, 28]) piece(g, 'bp_b' + ex, () => [[ex - 9, -30], [ex + 9, -30], [ex + 14, 0], [ex - 14, 0]], SPY.mus, { gap: SPY.ink }); }
  if (key === 'plumb') { piece(g, 'bp_p', () => [[-45, -130], [45, -130], [45, -70], [-45, -70]], SPY.paper, { gap: SPY.ink }); g.save(); g.strokeStyle = SPY.ink; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-26, -130); g.lineTo(-26, -112); g.lineTo(18, -98); g.lineTo(-18, -84); g.lineTo(-18, -70); g.moveTo(26, -130); g.lineTo(26, -70); g.stroke(); g.fillStyle = SPY.red; g.beginPath(); g.arc(26, -100, 8, 0, TAU); g.fill(); g.restore(); }
  if (key === 'avi') { piece(g, 'bp_a', () => [[-45, -480], [45, -480], [45, -420], [-45, -420]], SPY.red, { gap: SPY.ink }); g.fillStyle = SPY.mus; for (let i = 0; i < 3; i++) g.fillRect(-28 + i * 22, -458, 12, 12); g.fillStyle = SPY.ink; g.fillRect(16, -462, 22, 22); }
}
function s48(t) {
  const g = fg; SC(g); g.fillStyle = SPY.ink; g.fillRect(0, 0, W, H);
  const v = 150, ts = T.another - .25, dd = .8;
  const off = (tt) => { if (tt < ts - dd) return v * (tt - T.b48); const u = seg(tt, ts - dd, ts); return v * (ts - dd - T.b48) + v * dd * (u - u * u / 2); };
  const o = off(ts + 1) - off(t), oo = off(t);
  const z = 1 + .08 * eio(seg(t, T.b48, T.set)) + .06 * eio(seg(t, T.set, T.b49));
  g.save(); g.translate(W / 2, 560); g.scale(z, z); g.translate(-W / 2, -560);
  // backdrop: a big mustard disc and a factory gantry
  piece(g, 's48sun', circ(960, 470, 360, 110), SPY.redD, { gap: SPY.ink });
  const beltY = 800;
  for (let i = -6; i <= 6; i++) { if (i === 0) continue; const x = 960 + i * 300 + o; if (x < -200 || x > 2120) continue; g.save(); g.translate(x, beltY); for (const p of PARTS) boosterPart(g, p[0]); g.restore(); }
  piece(g, 's48belt', () => [[-200, beltY], [2120, beltY], [2120, beltY + 34], [-200, beltY + 34]], SPY.red, { gap: SPY.ink });
  g.save(); g.fillStyle = SPY.ink; for (let i = 0; i < 40; i++) { const x = ((i * 60 - oo) % 2400 + 2400) % 2400 - 240; g.fillRect(x, beltY + 8, 6, 18); }
  for (let i = 0; i < 26; i++) { const x = i * 90 - 120; g.fillStyle = SPY.mus; g.beginPath(); g.arc(x, beltY + 58, 18, 0, TAU); g.fill(); g.save(); g.translate(x, beltY + 58); g.rotate(-oo / 18); g.fillStyle = SPY.ink; g.fillRect(-3, -18, 6, 16); g.restore(); }
  g.restore();
  // dim the rest of the line while the new booster comes apart
  const dim = seg(t, T.set - .3, T.set + .3);
  if (dim > 0) { g.save(); g.fillStyle = rgba(SPY.ink, .9 * dim); g.fillRect(-400, -400, W + 800, H + 800); g.restore(); }
  // the new booster drops into the empty slot, then splits into its labelled parts on each word
  const du = seg(t, T.another - .35, T.another);
  if (du > 0) {
    const yb = beltY - 1500 * (1 - du) ** 2 - (du >= 1 ? Math.abs(Math.sin((t - T.another) * 14)) * 24 * Math.exp(-(t - T.another) * 6) : 0);
    for (const [key, y0, y1, lab, word, tx] of PARTS) {
      const tw = w(48, word), u = eio(seg(t, tw - .3, tw + .3)), cyl = (y0 + y1) / 2;
      const px = lerp(960, tx, u), py = lerp(yb, 520 - cyl, u), ps = lerp(1, 1.35, u);
      g.save(); g.translate(px, py); g.translate(0, cyl); g.scale(ps, ps); g.rotate(Math.sin(u * Math.PI) * .12); g.translate(0, -cyl); boosterPart(g, key); g.restore();
      const lu = back(seg(t, tw, tw + .25)); if (lu > 0) { g.save(); g.translate(tx, 800); g.scale(lu, lu); g.font = '58px Impact, sans-serif'; const tww = g.measureText(lab).width;
        piece(g, 's48tag' + key, () => [[-tww / 2 - 26, -48], [tww / 2 + 26, -48], [tww / 2 + 26, 26], [-tww / 2 - 26, 26]], SPY.mus, { gap: SPY.ink });
        g.fillStyle = SPY.ink; g.textAlign = 'center'; g.fillText(lab, 0, 10); g.restore();
        g.save(); g.strokeStyle = SPY.mus; g.lineWidth = 4; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(tx, 520 + (y1 - y0) * .68 + 14); g.lineTo(tx, 746); g.stroke(); g.restore(); }
    }
  }
  g.restore();
  cutWord(g, 'NEXT LAUNCH: A NEW BOOSTER', 120, 170, 84, T.another - .5, t, SPY.paper, SPY.ink);
  spyPaper(g);
}

// ---------------------------------------------------------------- 49: the reuse loop (BLU)
function icon(g, name, x, y, p, lw) {
  if (name === 'down' || name === 'up') { const s = name === 'down' ? 1 : -1; B.draw(g, [[x, y - 36 * s], [x, y + 30 * s]], p, { w: lw }); B.draw(g, [[x - 22, y + 8 * s], [x, y + 32 * s], [x + 22, y + 8 * s]], clamp(p * 2 - 1), { w: lw }); }
  if (name === 'mag') { B.draw(g, B.circPts(x - 8, y - 8, 26, 40), p, { w: lw }); B.draw(g, [[x + 11, y + 11], [x + 34, y + 34]], clamp(p * 2 - 1), { w: lw * 1.6 }); }
  if (name === 'gear') { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = (Math.floor(i / 3) % 2) ? 34 : 26; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } B.draw(g, pts, p, { w: lw }); B.draw(g, B.circPts(x, y, 10, 24), clamp(p * 2 - 1), { w: lw }); }
}
function s49(t) {
  const g = fg; const cx0 = 1440, cy0 = 830, R = 300, NR = 90;
  const z = lerp(.86, .96, eio(seg(t, T.b49, T.b50)));
  const { lw } = B.sheet(g, cx0 + 20 * Math.sin(t * .3), cy0 + 10, z);
  // drafting order: centre lines, the booster in the middle, the nodes, the arrows
  const c0 = T.b49 + .1;
  B.draw(g, [[cx0 - R - 160, cy0], [cx0 + R + 160, cy0]], seg(t, c0, c0 + .6), { w: lw(1.4), dash: [26, 10, 4, 10], col: B.BLUE.faint });
  B.draw(g, [[cx0, cy0 - R - 160], [cx0, cy0 + R + 160]], seg(t, c0 + .1, c0 + .7), { w: lw(1.4), dash: [26, 10, 4, 10], col: B.BLUE.faint });
  B.draw(g, B.circPts(cx0, cy0, R, 120), seg(t, c0 + .2, c0 + .9), { w: lw(1.2), dash: [8, 12], col: B.BLUE.faint });
  const bo = seg(t, c0 + .3, c0 + 1.3);
  B.draw(g, [[cx0 - 20, cy0 + 90], [cx0 - 20, cy0 - 120], [cx0 + 20, cy0 - 120], [cx0 + 20, cy0 + 90], [cx0 - 20, cy0 + 90]], bo, { w: lw(2.6) });
  B.draw(g, [[cx0 - 20, cy0 - 94], [cx0 + 20, cy0 - 94]], clamp(bo * 2 - 1), { w: lw(2) });
  B.draw(g, [[cx0 - 20, cy0 + 76], [cx0 - 52, cy0 + 112]], clamp(bo * 2 - 1), { w: lw(2) }); B.draw(g, [[cx0 + 20, cy0 + 76], [cx0 + 52, cy0 + 112]], clamp(bo * 2 - 1), { w: lw(2) });
  B.hatch(g, [[cx0 - 20, cy0 - 120], [cx0 + 20, cy0 - 120], [cx0 + 20, cy0 - 94], [cx0 - 20, cy0 - 94]], seg(t, c0 + 1, c0 + 1.6), 8);
  B.note(g, 'first stage', cx0, cy0 + 150, c0 + 1.1, t, 30, { align: 'center' });
  B.note(g, 'THE REUSE LOOP', cx0 - 900, cy0 - 400, c0, t, 70, { font: B.TECH, cps: 30 });
  B.note(g, 'simplified', cx0 - 894, cy0 - 340, c0 + .5, t, 40);
  const N = [['RECOVER', -Math.PI / 2, T.recover, 'down'], ['INSPECT', 0, T.inspect, 'mag'], ['REFURBISH', Math.PI / 2, T.refurbish, 'gear'], ['LAUNCH', Math.PI, T.launch2, 'up']];
  N.forEach(([lab, a, tw, ic], i) => {
    const x = cx0 + Math.cos(a) * R, y = cy0 + Math.sin(a) * R, p = seg(t, tw - .2, tw + .3);
    if (p > 0) B.paper(g, B.circPts(x, y, NR - 4, 48), Math.min(1, p * 2));
    B.draw(g, B.circPts(x, y, NR, 72), p, { w: lw(3.4) });
    icon(g, ic, x, y, seg(t, tw, tw + .45), lw(3));
    const lx = x + (i === 1 ? NR + 30 : i === 3 ? -NR - 30 : 0), ly = y + (i === 0 ? -NR - 34 : i === 2 ? NR + 66 : 16);
    B.note(g, lab, lx, ly, tw, t, 54, { font: B.TECH, align: i === 1 ? 'left' : i === 3 ? 'right' : 'center', cps: 26 });
    // the arrow from this node to the next
    const a0 = a + .36, a1 = a + Math.PI / 2 - .36, ta = i < 3 ? N[i + 1][2] : T.again;
    const ap = i < 3 ? seg(t, ta - .5, ta - .05) : seg(t, T.again - .35, T.again + .25);
    const pts = []; for (let k = 0; k <= 30; k++) { const aa = lerp(a0, a1, k / 30); pts.push([cx0 + Math.cos(aa) * R, cy0 + Math.sin(aa) * R]); }
    B.draw(g, pts, ap, { w: lw(3.4) });
    if (ap >= 1) { const ex = cx0 + Math.cos(a1) * R, ey = cy0 + Math.sin(a1) * R, ang = a1 + Math.PI / 2; g.save(); g.translate(ex, ey); g.rotate(ang); g.fillStyle = B.BLUE.line; g.beginPath(); g.moveTo(8, 0); g.lineTo(-22, -13); g.lineTo(-22, 13); g.closePath(); g.fill(); g.restore(); }
  });
  // once closed, a marker runs the loop
  if (t > T.again + .2) { const a = -Math.PI / 2 + .36 + (t - T.again - .2) * 2.1, x = cx0 + Math.cos(a) * R, y = cy0 + Math.sin(a) * R;
    const gr = g.createRadialGradient(x, y, 0, x, y, 40); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 40, 0, TAU); g.fill(); }
  B.note(g, 'and again', cx0 + R + 60, cy0 - R + 30, T.again, t, 46);
}

// ---------------------------------------------------------------- 50: Grasshopper over a Texas field (CEL)
function ghAlt(t) {
  if (t < T.gh2) { if (t < T.take) return 0; if (t < T.control) return 250 * eio(seg(t, T.take, T.control)); if (t < T.descent) return 250 + Math.sin((t - T.control) * 4) * 8; return 250 * (1 - eio(seg(t, T.descent, T.land))); }
  if (t < T.gh3) { const h1 = Math.sin(Math.PI * seg(t, T.hops - .2, T.hops + .75)) * 46, h2 = Math.sin(Math.PI * seg(t, T.polite - .1, T.polite + .65)) * 30; return h1 + h2; }
  return 40 + 150 * eio(seg(t, T.gh3, T.b51 + 2)) + Math.sin(t * 3) * 3;
}
function ghBurn(t) {
  if (t < T.gh2) return seg(t, T.take - .45, T.take - .2) * (1 - seg(t, T.land + .1, T.land + .4));
  if (t < T.gh3) return seg(t, T.hops - .5, T.hops - .25) * (1 - seg(t, T.polite + .65, T.polite + .9));
  return 1;
}
function s50(t) {
  clearGL(); const k = twos(t), GX = 960, GY = 900, s = 1.3;
  const alt = ghAlt(t), burn = ghBurn(t), oy = GY - alt;
  let cx, cy, z;
  if (t < T.gh2) { const u = eio(seg(t, T.b50, T.gh2)); cx = 960; cy = lerp(600, 560, u) - alt * .35; z = lerp(.9, 1.0, u); }
  else if (t < T.gh3) { const u = seg(t, T.gh2, T.gh3); cx = 1000 - u * 30; cy = 640 - alt * .4; z = lerp(1.45, 1.55, u); }
  else { const u = eio(seg(t, T.gh3, T.b51)); const dxp = GX + 56 * s, dyp = oy - 112 * s; cx = dxp - lerp(60, 30, u); cy = dyp + 10; z = lerp(3.1, 4.1, u); }
  const shake = burn * (t > T.gh3 ? 2.5 : 1.2), sx = (rnd(k * 7) - .5) * shake, sy = (rnd(k * 11) - .5) * shake;
  skyTo(TEXAS, HP, H / 2 + (700 - cy) * z, Math.min(1.5, .9 + z * .12), (cx - 960) * .06);
  camOn(cx, cy, z, sx, sy);
  LWK.k = 1 / Math.sqrt(Math.max(1, z * .6));
  // the pad and the shadow
  cel(sg, path(Array.from({ length: 24 }, (_, i) => [GX + Math.cos(i / 24 * TAU) * 330, GY + 8 + Math.sin(i / 24 * TAU) * 34])), { f: '#bdb7a4', s: '#97907a', so: [0, -8], l: '#6e6852', lw: 2 });
  airbrush(sg, GX, GY + 6, 200 * (1 - alt / 600), 22, '#3a3628', .5 * (1 - alt / 500), .8);
  // exhaust and dust
  const ex = GX, ey = oy - 22 * s;
  if (burn > 0) {
    const len = Math.min(260, (GY - ey) / s + 40);
    plume(gg, ex, ey, s, len, t, burn, 1.1); plume(sg, ex, ey, s, len * .85, t, burn * .9, 1);
    const near = clamp(1 - alt / 340) * burn;
    for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, drift = ((t * .6 + rnd(i)) % 1); airbrush(sg, GX + side * (60 + drift * 420), GY - 10 - drift * 80, 80 + drift * 120, 36 + drift * 50, '#e2d4ac', .7 * near * (1 - drift * .6), .8); }
    airbrush(gg, GX, GY - 10, 220, 50, '#ffb060', .35 * near, 1);
  }
  drawGH(sg, GX, oy, s, t, { dummy: true, sway: burn });
  gg.save(); gg.translate(GX, oy); gg.scale(s, s); gg.fillStyle = '#000'; gg.fillRect(-42, -410, 84, 350); gg.restore();
  camOff(); LWK.k = 1;
  if (t < T.gh3) osd(sg, 'TEST SITE · TEXAS', 120, 1000, 40);
  post.render(sc, gg.canvas, Math.floor(t * 24), null, { bloom: .6, sat: 1.0 });
}

// ---------------------------------------------------------------- 51: the attempts, then CRS-7 (DOS)
function miniF9(g, x, y, h, col, opt = {}) {
  // a flat ink booster icon, bottom centre at (x, y), height h
  const wd = h * .12; g.save(); g.translate(x, y); g.rotate(opt.rot || 0); g.fillStyle = col;
  if (opt.broken) { g.save(); g.translate(-wd * .4, 0); g.rotate(-.25); g.fillRect(-wd / 2, -h * .45, wd, h * .45); g.restore(); g.save(); g.translate(wd * 1.4, -h * .55); g.rotate(.5); g.fillRect(-wd / 2, -h * .45, wd, h * .45); g.restore(); }
  else { g.fillRect(-wd / 2, -h, wd, h); g.fillStyle = INK.paper; g.fillRect(-wd / 2 + 3, -h * .9, wd - 6, h * .05); g.fillStyle = col;
    if (opt.legs) { g.lineWidth = wd * .25; g.strokeStyle = col; g.beginPath(); g.moveTo(-wd / 2, -h * .05); g.lineTo(-wd * 1.8, h * .04); g.moveTo(wd / 2, -h * .05); g.lineTo(wd * 1.8, h * .04); g.stroke(); }
    if (opt.stack) { g.beginPath(); g.moveTo(-wd * .7, -h); g.lineTo(-wd * .7, -h * 1.12); g.quadraticCurveTo(0, -h * 1.32, wd * .7, -h * 1.12); g.lineTo(wd * .7, -h); g.fill(); } }
  g.restore();
}
function dotWipe(g, u) {
  if (u <= 0) return; SC(g); g.fillStyle = '#1b1714'; g.beginPath(); const st = 80;
  for (let i = 0; i <= W / st + 1; i++) for (let j = 0; j <= H / st + 1; j++) { const d = clamp(u * 1.6 - (i + j) / ((W + H) / st) * .6); if (d <= 0) continue; const x = i * st, y = j * st; g.moveTo(x + d * st * .75, y); g.arc(x, y, d * st * .75, 0, TAU); }
  g.fill();
}
function s51(t) {
  const g = fg; SC(g); g.drawImage(pp, 0, 0);
  let shake = 0; for (const s of [T.missed, T.missed + .3, T.broke, T.apart, T.nofin, T.lost, T.sfail]) { const d = t - s; if (d >= 0 && d < .45) shake = Math.max(shake, (1 - d / .45) ** 2 * 14); }
  const k = Math.floor(t * 30);
  const late = t >= T.wipe51 + .42;
  const push = late ? 1 + .04 * seg(t, T.wipe51, T.b52) : 1 + .04 * seg(t, T.b51, T.wipe51);
  g.translate(W / 2 + (rnd(k) - .5) * shake, H / 2 + (rnd(k + 9) - .5) * shake); g.scale(push, push); g.translate(-W / 2, -H / 2);
  if (!late) {
    hud(g, 'RECOVERY ATTEMPTS', 'FALCON 9 · EARLY TRIES');
    headline(g, 'DIFFICULT.', 120, 250, 110, w(51, 'difficult') - .1, t);
    const cards = [['MISSED', T.missed, 'miss'], ['MISSED', T.missed + .3, 'miss2'], ['BROKE UP', T.broke, 'broke'], ['BROKE UP', T.apart, 'broke'], ['NO LANDING', T.nofin, 'tip']];
    cards.forEach(([lab, ts, kind], i) => {
      const x = 230 + i * 365, y = 640, u = back(seg(t, T.b51 + .1 + i * .16, T.b51 + .5 + i * .16)); if (u <= 0) return;
      const rot = (rnd(i + 70) - .5) * .06, M = g.getTransform();
      g.save(); g.translate(x, y); g.scale(u, u); g.rotate(rot);
      g.fillStyle = 'rgba(31,42,72,.25)'; g.fillRect(-150 + 8, -200 + 10, 300, 400);
      g.fillStyle = '#f7f0dc'; g.fillRect(-150, -200, 300, 400); g.strokeStyle = INK.ink; g.lineWidth = 5; g.strokeRect(-150, -200, 300, 400);
      g.font = "800 28px Consolas, monospace"; g.fillStyle = INK.ink; g.textAlign = 'center'; g.fillText(`ATTEMPT 0${i + 1}`, 0, -152);
      g.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      halftone(g, (c) => { c.setTransform(M); c.translate(x, y); c.scale(u, u); c.rotate(rot); c.rect(-140, 70, 280, 120); c.setTransform(1, 0, 0, 1, 0, 0); }, (px, py) => .25 + .25 * clamp((py - y * .9) / 300), INK.over, 13);
      g.restore(); g.save(); g.translate(x, y); g.scale(u, u); g.rotate(rot);
      g.fillStyle = INK.ink; g.beginPath(); g.ellipse(0, 110, 90, 16, 0, 0, TAU); g.fill(); g.fillStyle = '#f7f0dc'; g.beginPath(); g.ellipse(0, 110, 70, 10, 0, 0, TAU); g.fill();
      if (kind === 'miss') miniF9(g, 120, 140, 220, INK.ink, { rot: .1 });
      if (kind === 'miss2') miniF9(g, -112, 150, 220, INK.ink, { rot: -.15 });
      if (kind === 'broke') miniF9(g, 0, 120, 220, INK.ink, { broken: true });
      if (kind === 'tip') miniF9(g, 20, 112, 220, INK.ink, { rot: 1.25, legs: true });
      g.restore();
      stamp(g, lab, x, y + 10, lab.length > 8 ? 34 : 44, ts, t, INK.red, -.22 + i * .09);
    });
  } else {
    hud(g, 'JUNE 2015 · CRS-7', 'CARGO FLIGHT TO THE SPACE STATION');
    // the CRS-7 card
    const u = back(seg(t, T.wipe51 + .45, T.wipe51 + .85));
    g.save(); g.translate(500, 590); g.scale(u, u); g.rotate(-.03);
    g.fillStyle = 'rgba(31,42,72,.25)'; g.fillRect(-300 + 12, -380 + 14, 600, 760); g.fillStyle = '#f7f0dc'; g.fillRect(-300, -380, 600, 760); g.strokeStyle = INK.ink; g.lineWidth = 7; g.strokeRect(-300, -380, 600, 760);
    g.restore();
    halftone(g, (c) => { c.save(); c.translate(500, 590); c.scale(u, u); c.rotate(-.03); c.rect(-280, 60, 560, 300); c.restore(); }, (px, py) => clamp((py - 590) / 450 + .15), INK.over, 16);
    g.save(); g.translate(500, 590); g.scale(u, u); g.rotate(-.03); miniF9(g, 0, 300 - eo(seg(t, T.wipe51 + .6, T.lost)) * 60, 380, INK.ink, { stack: true }); g.restore();
    headline(g, 'CRS-7', 260, 300, 120, T.wipe51 + .6, t);
    headline(g, 'JUNE 2015', 1010, 300, 110, T.june, t, INK.ink, INK.pink);
    stamp(g, 'LOST ON ASCENT', 500, 600, 64, T.lost, t, INK.red, -.16);
    // the cause, as a simplified section: a helium bottle held inside the oxygen tank by struts
    const ap = seg(t, T.after - .9, T.after - .3), bx = 1420, by = 650;
    if (ap > 0) {
      g.save(); g.globalAlpha = ap;
      halftone(g, (c) => { c.rect(1140, 380, 560, 540); }, (px, py) => .28 + .2 * Math.sin(py / 60), INK.over, 18);
      g.fillStyle = INK.ink; g.fillRect(1130, 370, 14, 560); g.fillRect(1696, 370, 14, 560);
      g.font = "800 26px Consolas, monospace"; g.fillText('UPPER STAGE · OXYGEN TANK', 1140, 360);
      g.restore();
      const snap = seg(t, T.sfail, T.sfail + .25), rise = eo(seg(t, T.sfail, T.sfail + .9)) * 90;
      g.save(); g.translate(bx, by - rise); g.rotate(snap * .14);
      g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-70, -160, 140, 320, 70); g.fill(); g.fillStyle = '#c8ccd6'; g.beginPath(); g.roundRect(-56, -146, 112, 292, 56); g.fill();
      g.fillStyle = '#e8edf4'; g.fillRect(-30, -120, 18, 220); g.restore();
      // struts: the upper-left one is the one that fails
      const strutCol = t > T.strut - .05 ? INK.pink : INK.ink, pulse = t > T.strut && t < T.sfail ? 1 + .15 * Math.sin((t - T.strut) * 14) : 1;
      g.save(); g.lineCap = 'round';
      for (const [x0, y0, x1, y1, isIt] of [[1144, 520, bx - 70, by - 110, 1], [1696, 520, bx + 70, by - 110, 0], [1144, 800, bx - 70, by + 110, 0], [1696, 800, bx + 70, by + 110, 0]]) {
        g.strokeStyle = isIt ? strutCol : INK.ink; g.lineWidth = (isIt ? 20 : 16) * (isIt ? pulse : 1);
        if (isIt && snap > 0) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx - 10, my - 4); g.stroke(); g.beginPath(); g.moveTo(mx + 16, my - 10 - rise * .7); g.lineTo(x1, y1 - rise); g.stroke(); }
        else { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1 - (isIt || y0 < 600 ? rise : rise * .4)); g.stroke(); }
      }
      g.restore();
      const lab = (txt, x, y, tx, ty, t0, col) => { const u2 = back(seg(t, t0, t0 + .25)); if (u2 <= 0) return; g.save(); g.strokeStyle = INK.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.translate(x, y); g.scale(u2, u2); g.font = "900 40px 'Arial Black', sans-serif"; const tw = g.measureText(txt).width; g.fillStyle = col; g.beginPath(); g.roundRect(-tw / 2 - 20, -36, tw + 40, 56, 28); g.fill(); g.fillStyle = INK.paper; g.textAlign = 'center'; g.fillText(txt, 0, 8); g.restore(); };
      lab('STRUT', 1260, 450, 1230, 560, T.strut, INK.pink);
      lab('HELIUM', 1590, 470, bx + 30, by - 150 - rise, T.helium, INK.ink);
      g.save(); g.font = "800 24px Consolas, monospace"; g.fillStyle = rgba(INK.ink, .7); g.fillText('SIMPLIFIED RECONSTRUCTION', 1140, 960); g.restore();
      stamp(g, 'STRUT FAILURE', 1420, 830, 64, T.sfail, t, INK.red, .12);
    }
  }
  SC(g);
  if (t > T.wipe51 && t < T.wipe51 + .84) { const u = t < T.wipe51 + .42 ? seg(t, T.wipe51, T.wipe51 + .42) : 1 - seg(t, T.wipe51 + .42, T.wipe51 + .84); dotWipe(g, u); }
  flatGrain(g, t);
}

// ---------------------------------------------------------------- 52: Cape Canaveral, Dec 21 2015, night (CEL set piece)
const PADX = 960, PADY = 880, FS = .92, FOOT = -14 - Math.cos(LEGA) * LEG, YTD = PADY - FOOT * FS;
function pad(t, lit) {
  cel(sg, path(Array.from({ length: 32 }, (_, i) => [PADX + Math.cos(i / 32 * TAU) * 360, PADY + 6 + Math.sin(i / 32 * TAU) * 46])), { f: '#262a3a', s: '#1a1c28', so: [0, -10], l: '#0c0d16', lw: 2 });
  sg.save(); sg.strokeStyle = '#6a7090'; sg.lineWidth = 5; sg.beginPath(); sg.ellipse(PADX, PADY + 6, 230, 29, 0, 0, TAU); sg.stroke(); sg.lineWidth = 8; sg.beginPath(); sg.moveTo(PADX - 60, PADY + 6); sg.lineTo(PADX + 60, PADY + 6); sg.moveTo(PADX, PADY - 2); sg.lineTo(PADX, PADY + 14); sg.stroke(); sg.restore();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = PADX + Math.cos(a) * 372, y = PADY + 6 + Math.sin(a) * 48, on = (Math.floor(twos(t) * 2 + i) % 4) !== 0;
    sg.fillStyle = '#ffe0a0'; sg.fillRect(x - 3, y - 3, 6, 6); if (on) airbrush(gg, x, y, 14, 10, '#ffc870', .9, .6); }
  if (lit > 0) { airbrush(sg, PADX, PADY + 6, 420, 70, '#ff9a50', .45 * lit, .9); airbrush(gg, PADX, PADY, 360, 60, '#ffa050', .55 * lit, 1); }
}
function s52(t) {
  clearGL(); const k = twos(t); let over = { bloom: 1.0, halo: .3 };
  if (t < T.b52b) {
    // the long-exposure streak of the returning booster, high over the coast
    const z = lerp(1, 1.05, seg(t, T.b52, T.b52b));
    skyTo(NIGHT, HP, 760, z, 0);
    const bz = (u) => { const a = 1 - u; return [a * a * 1750 + 2 * a * u * 1260 + u * u * 985, a * a * -80 + 2 * a * u * 160 + u * u * 700]; };
    const head = eio(seg(t, T.b52 + .15, T.b52b + .2));
    gg.save(); gg.lineCap = 'round';
    for (let i = 0; i < 24; i++) { const u0 = head - .32 + i * .32 / 24, u1 = u0 + .32 / 24; if (u1 < 0) continue; const [x0, y0] = bz(Math.max(0, u0)), [x1, y1] = bz(u1); gg.strokeStyle = rgba('#ffc890', (i / 24) ** 2); gg.lineWidth = 3 + i * .25; gg.beginPath(); gg.moveTo(x0, y0); gg.lineTo(x1, y1); gg.stroke(); }
    gg.restore();
    const [hx, hy] = bz(head); airbrush(gg, hx, hy, 40, 40, '#ffffff', .95, .7); airbrush(gg, hx, hy, 120, 120, '#ffb070', .4, 1); sg.fillStyle = '#fff'; sg.beginPath(); sg.arc(hx, hy, 5, 0, TAU); sg.fill();
    for (let i = 0; i < 8; i++) airbrush(gg, 985 + (i - 3.5) * 14, 768, 6, 6, '#ffd890', .9, .5);
    over.halo = .4;
  } else if (t < T.b52c) {
    // the descent on its flame: legs out on "stage", touchdown on "land", then the dust ring
    const u = seg(t, T.b52b, T.land52), cy = lerp(380, 520, eio(u)), z = 1.0;
    const tt = t - T.land52, shake = tt > 0 && tt < .6 ? (1 - tt / .6) ** 2 * 14 : 0;
    skyTo(NIGHT, HP, H / 2 + (700 - cy) * z, 1.05, 0);
    camOn(960, cy, z, (rnd(k * 3) - .5) * shake, (rnd(k * 5) - .5) * shake);
    const y0 = tt < 0 ? lerp(-520, YTD, eo(u)) : YTD + (tt < .25 ? Math.sin(tt / .25 * Math.PI) * 6 : 0);
    const burn = tt < .05 ? 1 : 1 - seg(t, T.land52 + .05, T.land52 + .3);
    const exitY = y0 + 22 * FS, len = Math.min(lerp(420, 220, u), (PADY - exitY) / FS + 30);
    pad(t, burn * clamp((exitY - 300) / 500));
    // smoke and dust lit by the flame as it nears the pad
    const near = clamp((exitY - 420) / 420) * burn;
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, d = (t * .8 + rnd(i + 20)) % 1; airbrush(sg, PADX + side * (40 + d * 380), PADY - 20 - d * 90 - rnd(i) * 30, 80 + d * 120, 40 + d * 50, '#c09090', .45 * near * (1 - d * .5), .8); }
    plume(gg, PADX, exitY, FS, len, t, burn, 1.15); plume(sg, PADX, exitY, FS, len * .85, t, burn * .9, 1);
    if (near > 0) airbrush(gg, PADX, PADY - 6, 200, 40, '#fff0c0', .8 * near, .9);
    const legs = eio(seg(twos(t), T.stage - .1, T.stage + .55));
    drawF9(sg, F9N, PADX, y0, FS, { legs, fins: 1, glow: burn * clamp((exitY - 200) / 600) + .3 * burn });
    stampF9(gg, PADX, y0, FS, false);
    // the dust ring: a hard ring line, then billows rolling outward
    if (tt > 0) {
      const r = 80 + 760 * eo(tt / 2.2), a = 1 - seg(tt, .6, 2.2);
      sg.save(); sg.strokeStyle = rgba('#e8d8e8', .8 * (1 - seg(tt, 0, .5))); sg.lineWidth = 10; sg.beginPath(); sg.ellipse(PADX, PADY + 4, r * .8, r * .12, 0, 0, TAU); sg.stroke(); sg.restore();
      for (let i = 0; i < 26; i++) { const ang = i / 26 * TAU + rnd(i) * .2, rr = r * (.75 + rnd(i + 3) * .3); const x = PADX + Math.cos(ang) * rr, y = PADY - 10 + Math.sin(ang) * rr * .13 - rnd(i + 5) * 30 * eo(tt);
        airbrush(sg, x, y, 60 + rr * .12, 30 + rr * .05, Math.sin(ang) > 0 ? '#a890a0' : '#7a6a84', .55 * a, .8); }
    }
    camOff();
    if (t > T.land52 && t < T.land52 + 2 / 12) { over.expo = 1.5; }
  } else {
    // the aftermath: it stands where it landed, steam drifting, a slow push
    const u = seg(t, T.b52c, T.b53), z = lerp(1.12, 1.26, eio(u)), cy = 590;
    skyTo(NIGHT, HP, H / 2 + (700 - cy) * z, 1.1, -u * 30);
    camOn(980, cy, z);
    const glow = 1 - seg(t, T.land52, T.land52 + 4);
    pad(t, .35 * glow);
    for (let i = 0; i < 16; i++) { const d = ((t - T.land52) * .07 + rnd(i + 40)) % 1, side = i % 2 ? 1 : -1; airbrush(sg, PADX + side * (60 + d * 520) + d * 120, PADY - 30 - d * 160 - rnd(i) * 40, 110 + d * 160, 50 + d * 60, i % 3 ? '#6a6a88' : '#8a7c98', .38 * (1 - d), .85); }
    drawF9(sg, F9N, PADX, YTD, FS, { legs: 1, fins: 1, glow: .25 + .5 * glow, soot: .45 });
    stampF9(gg, PADX, YTD, FS, false);
    // warm light band across the booster on "came back"
    if (t > T.came - .2) { const b = seg(t, T.came - .2, T.came + 2.4); if (b < 1) airbrush(gg, PADX - 140 + b * 280, 560, 50, 340, '#ffe0b0', .25 * Math.sin(b * Math.PI), 1); }
    camOff();
  }
  if (t > T.december - .1) osd(sg, 'DEC.21 2015', 1440, 1000);
  if (t > T.cape - .1) osd(sg, 'CAPE CANAVERAL FL', 120, 1000, 40);
  if (t > T.b52b && t < T.b52c) osd(sg, '● REC', 120, 110, 44, '#ff6a5a');
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

// ---------------------------------------------------------------- 53: March 2017, the same booster flies again (CEL), then two SPY cards
const DHP = H * 1.6 * .743;
function tower(g, x, base, top) {
  cel(g, [[x - 40, base, 1], [x + 40, base, 1], [x + 40, top, 1], [x - 40, top, 1]], { f: '#2c2438', s: '#1a1424', so: [-10, 0], l: '#120c1a', lw: 2.5 });
  g.strokeStyle = '#3e3450'; g.lineWidth = 6; for (let yy = base; yy > top; yy -= 90) { g.beginPath(); g.moveTo(x - 34, yy); g.lineTo(x + 34, yy - 90); g.moveTo(x + 34, yy); g.lineTo(x - 34, yy - 90); g.stroke(); }
  cel(g, [[x + 40, top + 160, 1], [x + 130, top + 160, 1], [x + 130, top + 182, 1], [x + 40, top + 182, 1]], { f: '#3a3048', l: '#120c1a', lw: 2 });
}
function s53(t) {
  clearGL(); const k = twos(t); let over = {};
  const RX = 1000, GY = 900;
  if (t < T.b53b) {
    // close: the soot-streaked booster on the pad, a slow tilt up from the engines to the interstage
    const u = eio(seg(t, T.b53, T.b53b)), z = 1.6, cy = lerp(760, 330, u);
    skyTo(DUSK, DHP, H / 2 + (720 - cy) * z, 1.25, -u * 40);
    camOn(RX - 80, cy, z);
    LWK.k = .75;
    tower(sg, RX - 260, GY + 40, -150);
    cel(sg, [[RX - 140, GY + 40, 1], [RX + 140, GY + 40, 1], [RX + 110, GY - 20, 1], [RX - 110, GY - 20, 1]], { f: '#2a2234', s: '#181220', so: [-10, 0], l: '#0e0a14', lw: 2 });
    for (let i = 0; i < 8; i++) { const d = ((t - T.b53) * .3 + rnd(i + 90)) % 1; airbrush(sg, RX + 40 + d * 260, (i < 4 ? -470 : GY - 60) - d * 40, 30 + d * 70, 18 + d * 30, '#f4e8f0', .55 * (1 - d), .85); }
    drawF9(sg, F9D, RX, GY - 20, 1.0, { stack: true, soot: 1 });
    stampF9(gg, RX, GY - 20, 1.0, true);
    LWK.k = 1;
    camOff();
  } else {
    // wide: lift-off, the rocket climbs out of frame
    const ig = T.launched, dt = Math.max(0, t - ig - .3), rise = 150 * dt * dt + 30 * dt;
    const z = .78, cy = 520 - Math.max(0, rise - 220) * .8;
    skyTo(DUSK, DHP, H / 2 + (720 - cy) * z + 60, 1.0, 0);
    const shake = t > ig ? 6 * (1 - seg(t, ig, ig + 2.5)) : 0;
    camOn(960, cy, z, (rnd(k * 3) - .5) * shake, (rnd(k * 7) - .5) * shake);
    const y0 = GY - 20 - rise, burn = seg(t, ig - .15, ig + .1);
    tower(sg, RX - 300, GY + 40, -150);
    cel(sg, [[RX - 160, GY + 60, 1], [RX + 160, GY + 60, 1], [RX + 120, GY - 20, 1], [RX - 120, GY - 20, 1]], { f: '#2a2234', s: '#181220', so: [-10, 0], l: '#0e0a14', lw: 2 });
    plume(gg, RX, y0 + 22, 1, 520 + rise * .3, t, burn, 2.0); plume(sg, RX, y0 + 22, 1, 440 + rise * .3, t, burn * .9, 1.8);
    // the exhaust cloud rolling out from the pad
    if (t > ig - .1) { const age = t - ig + .1; for (let i = 0; i < 30; i++) { const side = i % 2 ? 1 : -1, d = eo(clamp(age / 2.5)) * (.25 + rnd(i + 7) * .75); airbrush(sg, RX + side * (60 + d * 1000), GY - 10 - rnd(i + 8) * 220 * d, 110 + d * 240, 80 + d * 120, i % 3 ? '#d8b4bc' : '#f4d6d0', .8, .7); }
      airbrush(gg, RX, GY - 10, 500, 120, '#ffb070', .5 * burn, 1); }
    drawF9(sg, F9D, RX, y0, 1.0, { stack: true, soot: 1, glow: burn * .8 });
    stampF9(gg, RX, y0, 1.0, true);
    camOff();
    if (t > ig && t < ig + 2 / 24) over.expo = 1.6;
  }
  if (t > T.march - .1) osd(sg, 'MAR.30 2017', 1440, 1000);
  if (t > T.previously - .1) osd(sg, 'PREVIOUSLY FLOWN BOOSTER', 120, 1000, 40);
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}
function sCards(t) {
  const g = fg; SC(g);
  const second = t >= T.card2, ground = second ? SPY.ink : SPY.red;
  g.fillStyle = ground; g.fillRect(0, 0, W, H);
  const p0 = second ? T.card2 : T.cards, push = 1 + .04 * seg(t, p0, second ? T.t1 : T.card2);
  g.save(); g.translate(1450, 560); g.scale(push, push); g.translate(-1450, -560);
  const boost = (key, col, gap, legs) => {
    piece(g, key + 'b', () => [[-34, 0], [34, 0], [34, -440], [-34, -440]], col, { gap });
    piece(g, key + 'i', () => [[-34, -440], [34, -440], [34, -380], [-34, -380]], second ? SPY.red : SPY.ink, { gap });
    if (legs) for (const sx of [-1, 1]) piece(g, key + 'l' + sx, () => [[sx * 30, -20], [sx * 34, -40], [sx * 130, 40], [sx * 116, 46]], SPY.ink, { gap });
  };
  if (!second) {
    const u = seg(t, T.cards, T.cards + .35), y = lerp(-200, 820, eo(u)) + (u >= 1 ? -Math.abs(Math.sin((t - T.cards - .35) * 12)) * 16 * Math.exp(-(t - T.cards - .35) * 5) : 0);
    piece(g, 'cg1', () => [[1150, 860], [1760, 860], [1760, 900], [1150, 900]], SPY.ink, { gap: SPY.red });
    g.save(); g.translate(1450, y - 40); boost('cb1', SPY.paper, SPY.ink, true); g.restore();
    cutWord(g, 'ONE LANDING', 1290, 220, 52, T.cards + .2, t, SPY.mus, SPY.red);
    g.restore();
    cutWord(g, 'LANDING ONCE', 120, 470, 170, T.landing, t, SPY.paper, SPY.red);
    cutWord(g, 'IS A STUNT.', 120, 680, 170, T.stunt, t, SPY.mus, SPY.red);
  } else {
    // the booster inside a turning loop arrow
    const rot = (t - T.card2) * .8;
    g.save(); g.translate(1450, 560); g.rotate(rot);
    piece(g, 'cl2', () => { const p = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * .82; p.push([Math.cos(a) * 330, Math.sin(a) * 330]); } for (let i = 40; i >= 0; i--) { const a = i / 40 * TAU * .82; p.push([Math.cos(a) * 280, Math.sin(a) * 280]); } return p; }, SPY.mus, { gap: SPY.ink });
    piece(g, 'cl2h', () => { const a = TAU * .82; return [[Math.cos(a) * 250, Math.sin(a) * 250], [Math.cos(a) * 360, Math.sin(a) * 360], [Math.cos(a + .32) * 305, Math.sin(a + .32) * 305]]; }, SPY.mus, { gap: SPY.ink });
    g.restore();
    const lift = Math.sin((t - T.card2) * 2.2) * 10;
    g.save(); g.translate(1450, 780 + lift); boost('cb2', SPY.paper, SPY.ink, false); g.restore();
    g.restore();
    cutWord(g, 'FLYING AGAIN', 120, 430, 170, T.flying, t, SPY.paper, SPY.ink);
    cutWord(g, 'IS A BUSINESS', 120, 640, 150, T.business - .35, t, SPY.mus, SPY.ink);
    cutWord(g, 'MODEL.', 120, 830, 150, T.business + .25, t, SPY.red, SPY.ink);
  }
  spyPaper(g);
}

// ---------------------------------------------------------------- the act
export const act = {
  name: 'Stop Throwing the Rocket Away', t0: ls(47) - 0.6, t1: ls(54) - 0.6,
  render(t) {
    if (t < T.card) { sCard(t); return 'flat'; }
    if (t < T.b48) { s47(t); return 'flat'; }
    if (t < T.b49) { s48(t); return 'flat'; }
    if (t < T.b50) { s49(t); return 'flat'; }
    if (t < T.b51) { s50(t); return 'gl'; }
    if (t < T.b52) { s51(t); return 'flat'; }
    if (t < T.b53) { s52(t); return 'gl'; }
    if (t < T.cards) { s53(t); return 'gl'; }
    sCards(t); return 'flat';
  },
};

const EV8 = [
  [T.t0, 'title'], [T.t0, 'music:spy'], [T.card, 'stab'], [T.launch, 'ignite'], [T.ocean, 'slap'], [T.imagine - .35, 'wipe'], [T.one - .05, 'pop'],
  [T.sea, 'boom'], [T.old - .15, 'slap'], [T.fire, 'ignite'], [T.fire, 'stab'],
  [T.b48, 'page'], [T.another, 'slap'], [T.tanks, 'pop'], [T.engines, 'pop'], [T.plumbing, 'pop'], [T.avionics, 'pop'],
  [T.b49, 'music:blueprint'], [T.b49 + .1, 'draw'], [T.recover - .2, 'draw'], [T.inspect - .2, 'draw'], [T.refurbish - .2, 'draw'], [T.launch2 - .2, 'draw'], [T.again, 'tick'],
  [T.b50, 'music:wonder'], [T.take - .45, 'ignite'], [T.land, 'land'], [T.land + .3, 'roar_end'], [T.hops - .5, 'ignite'], [T.polite + .8, 'roar_end'], [T.gh3, 'ignite'],
  [T.b51, 'music:tension'], [T.f51, 'page'], [T.missed, 'stamp'], [T.missed + .3, 'stamp'], [T.broke, 'stamp'], [T.apart, 'stamp'], [T.nofin, 'stamp'],
  [T.wipe51, 'wipe'], [T.june, 'pop'], [T.lost, 'stamp'], [T.strut, 'pop'], [T.helium, 'pop'], [T.sfail, 'stamp'],
  [T.b52 - .3, 'rise'], [T.b52, 'music:triumph'], [T.b52b, 'ignite'], [T.land52, 'land'], [T.land52 + .3, 'roar_end'], [T.came, 'silence'],
  [T.b53, 'music:triumph'], [T.launched, 'ignite'], [T.launched, 'flash'],
  [T.cards, 'roar_end'], [T.cards, 'music:spy'], [T.cards, 'slap'], [T.card2, 'stab'], [T.business + .25, 'slap'],
];
for (const [tt, type] of EV8) cue(tt, type);
for (const [k, v] of Object.entries(T)) cue(v, 'cue8:' + k);
