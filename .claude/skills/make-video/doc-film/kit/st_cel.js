import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from './core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from './engine/cel.js';
export function plate(fn) { const [c, g] = canvas(W * 1.6, H * 1.6); const [e, eg] = canvas(W * 1.6, H * 1.6); fn(g, eg, c.width, c.height); return { c, e }; }
export const SPACE = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, ph, [[0, '#07061a'], [.55, '#1a1240'], [1, '#341a5a']]);
  for (let i = 0; i < 9; i++) airbrush(g, rnd(i) * pw, rnd(i + 30) * ph, 380 + rnd(i + 9) * 420, 160 + rnd(i + 4) * 200, ['#5a2a8a', '#2a3a9a', '#8a2a6a'][i % 3], .28, .9);
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  for (let i = 0; i < 520; i++) { const x = rnd(i + 99) * pw, y = rnd(i + 199) * ph, r = rnd(i + 7) < .93 ? 1.1 : 2.4, c = rnd(i + 3) < .7 ? '#ffffff' : '#ffd9f0';
    g.fillStyle = c; g.fillRect(x, y, r, r); if (r > 2) { e.fillStyle = c; e.fillRect(x - 1, y - 1, r + 2, r + 2); } }
});
export const EARTH = plate((g, e, pw, ph) => {
  g.clearRect(0, 0, pw, ph); e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  const cx = pw * .5, cy = ph * 2.25, R = ph * 1.75;
  const gr = g.createRadialGradient(cx, cy - R * .4, R * .2, cx, cy, R);
  gr.addColorStop(0, '#0f3a7a'); gr.addColorStop(.8, '#1f6ac0'); gr.addColorStop(.97, '#58b4ef'); gr.addColorStop(1, '#a8e8ff');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
  for (let i = 0; i < 70; i++) { const a = -Math.PI / 2 + (rnd(i) - .5) * 1.25, r = R - 30 - rnd(i + 5) * 520; airbrush(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 120 + rnd(i + 2) * 260, 26 + rnd(i + 8) * 40, '#eaf6ff', .55 + rnd(i) * .3, .6); }
  // night side city lights near the terminator
  for (let i = 0; i < 220; i++) { const a = -Math.PI / 2 + .22 + rnd(i + 40) * .35, r = R - 20 - rnd(i + 41) * 600; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; e.fillStyle = '#ffc860'; e.fillRect(x, y, 2, 2); g.fillStyle = '#ffd27a'; g.fillRect(x, y, 2, 2); }
  g.restore();
  // the atmosphere: a backlit rim
  e.save(); e.lineWidth = 22; e.strokeStyle = '#4fb8ff'; e.filter = 'blur(10px)'; e.beginPath(); e.arc(cx, cy, R + 6, 0, TAU); e.stroke(); e.restore();
  g.save(); g.lineWidth = 6; g.strokeStyle = '#bff0ff'; g.beginPath(); g.arc(cx, cy, R + 2, 0, TAU); g.stroke(); g.restore();
});
export const DUSK = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, ph, [[0, '#1a1446'], [.32, '#4a2a78'], [.55, '#b8487a'], [.7, '#ff8a4a'], [.74, '#ffd27a'], [.745, '#3a2a40'], [1, '#1e1626']]);
  for (let i = 0; i < 12; i++) airbrush(g, rnd(i + 50) * pw, ph * (.18 + rnd(i + 51) * .4), 300 + rnd(i) * 360, 40 + rnd(i + 2) * 50, i % 2 ? '#ff9a7a' : '#c86aa0', .35, .8);
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
  const hy = ph * .743;
  const eg = e.createLinearGradient(0, hy - 120, 0, hy + 10); eg.addColorStop(0, 'rgba(255,140,60,0)'); eg.addColorStop(1, 'rgba(255,170,80,.55)');
  e.fillStyle = eg; e.fillRect(0, hy - 120, pw, 130);
  for (let i = 0; i < 140; i++) { const x = rnd(i + 300) * pw, y = hy + 6 + rnd(i + 301) * 30; const c = rnd(i) < .5 ? '#ffd080' : '#ff6a5a'; g.fillStyle = c; g.fillRect(x, y, 3, 2); e.fillStyle = c; e.fillRect(x - 1, y - 1, 5, 4); }
  // wet flats reflect the horizon glow
  g.fillStyle = 'rgba(255,150,90,.18)'; for (let i = 0; i < 40; i++) g.fillRect(rnd(i + 70) * pw, hy + 40 + rnd(i + 71) * (ph - hy - 60), 80 + rnd(i) * 240, 3);
});
export const REENTRY = plate((g, e, pw, ph) => {
  vgrad(g, 0, 0, pw, ph, [[0, '#120626'], [.5, '#3a0e4a'], [1, '#8a2a5a']]);
  for (let i = 0; i < 10; i++) airbrush(g, rnd(i + 80) * pw, rnd(i + 81) * ph, 400, 120, '#ff5aa0', .18, .9);
  e.fillStyle = '#000'; e.fillRect(0, 0, pw, ph);
});

// palette for the cels: one colour model per light set; the ship's accent is the engine's gold
export const SHIP = {
  day: { f: '#cdd6e0', s: '#7e8ea6', h: '#f6faff', l: '#38465f', tile: '#2a2f42', tileS: '#191c28' },
  dusk: { f: '#c9b8c8', s: '#6e5878', h: '#ffd8c0', l: '#3a2a4a', tile: '#2a2236', tileS: '#170f20' },
  hot: { f: '#e0b8c8', s: '#8a4a6a', h: '#ffe6d8', l: '#4a1a3a', tile: '#3a1a2a', tileS: '#22101a' },
};

// the ship as a cel: nose up, length Lh, width Wd, centred at 0,0. Heat shield on the -x side.
export function drawShip(g, m, x, y, rot, scale, opt = {}) {
  const Lh = 520, Wd = 120;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  const top = -Lh / 2, bot = Lh / 2;
  // aft flaps behind
  const flap = (sx, y0, y1, wd, c) => cel(g, [[sx * Wd / 2, y0, 1], [sx * (Wd / 2 + wd), y0 + 30, 1], [sx * (Wd / 2 + wd), y1, 1], [sx * Wd / 2, y1, 1]], { f: c.f, s: c.s, so: [sx * 8, 6], l: c.l, lw: 3 });
  flap(-1, bot - 150, bot - 10, 70, m); flap(1, bot - 150, bot - 10, 70, m);
  flap(-1, top + 120, top + 210, 44, m); flap(1, top + 120, top + 210, 44, m);
  // body with ogive nose
  const body = [[-Wd / 2, bot, 1], [-Wd / 2, top + 150], [-Wd * .42, top + 70], [-Wd * .2, top + 18], [0, top], [Wd * .2, top + 18], [Wd * .42, top + 70], [Wd / 2, top + 150], [Wd / 2, bot, 1]];
  const P = cel(g, body, { f: m.f, s: m.s, so: [-26, 0], h: m.h, ho: [14, 0], l: m.l, lw: 3.4 });
  // heat-shield tiles on the windward half (dark, hard-edged)
  g.save(); g.clip(P);
  cel(g, [[-Wd / 2 - 4, bot + 4, 1], [-Wd / 2 - 4, top - 4, 1], [-Wd * .02, top - 4, 1], [-Wd * .02, bot + 4, 1]], { f: m.tile, s: m.tileS, so: [-14, 0] });
  g.strokeStyle = rgba(m.l, .35); g.lineWidth = 1.6;
  for (let yy = top + 40; yy < bot; yy += 26) { g.beginPath(); g.moveTo(-Wd / 2, yy); g.lineTo(0, yy); g.stroke(); }
  for (let yy = top + 40; yy < bot; yy += 26) for (let xx = -Wd / 2 + ((yy / 26) % 2) * 13; xx < 0; xx += 26) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 26); g.stroke(); }
  // weld rings on the steel half
  g.strokeStyle = rgba(m.l, .5); for (let yy = top + 160; yy < bot; yy += 44) { g.beginPath(); g.moveTo(0, yy); g.lineTo(Wd / 2, yy); g.stroke(); }
  g.restore();
  g.strokeStyle = m.l; g.lineWidth = 3.4; g.stroke(P);
  // engine bells
  for (const ex of [-34, 0, 34]) cel(g, [[ex - 16, bot, 1], [ex + 16, bot, 1], [ex + 22, bot + 30, 1], [ex - 22, bot + 30, 1]], { f: '#4a4f62', s: '#2a2d3a', so: [-6, 0], l: m.l, lw: 2.6 });
  // the catch pins near the top
  for (const sx of [-1, 1]) cel(g, [[sx * Wd / 2, top + 170, 1], [sx * (Wd / 2 + 18), top + 172, 1], [sx * (Wd / 2 + 18), top + 186, 1], [sx * Wd / 2, top + 188, 1]], { f: '#ffb03a', s: '#c0701a', l: '#6a3a10', lw: 2 });
  g.restore();
  return { Lh, Wd, bot };
}
// the same silhouette, stamped black into the emissive layer so glow never bleeds through it
export function stampShip(g, x, y, rot, scale) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.fillStyle = '#000';
  g.fillRect(-60 - 70, -260, 260, 520 + 34); g.restore();
}
export function flame(g, x, y, rot, scale, len, t, a = 1) {
  if (a <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha = a;
  const k = twos(t);
  for (const ex of [-34, 0, 34]) {
    const L1 = len * (0.9 + 0.12 * Math.sin(k * 40 + ex));
    const gr = g.createLinearGradient(0, 290, 0, 290 + L1);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, '#ffe08a'); gr.addColorStop(.6, '#ff8a3a'); gr.addColorStop(1, 'rgba(255,60,80,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(ex - 18, 290); g.quadraticCurveTo(ex - 26, 290 + L1 * .5, ex, 290 + L1); g.quadraticCurveTo(ex + 26, 290 + L1 * .5, ex + 18, 290); g.fill();
    // shock diamonds as hard-edged cel shapes
    g.fillStyle = '#fff6d0'; for (let d = 0; d < 3; d++) { const yy = 312 + d * 34; g.beginPath(); g.moveTo(ex, yy - 10); g.lineTo(ex + 7, yy); g.lineTo(ex, yy + 10); g.lineTo(ex - 7, yy); g.fill(); }
  }
  g.restore();
}
// the launch tower and its arms, as cels on the dusk plate
export function drawTower(g, e, x, base, scale, armClose, lit, t, which = 'all') {
  g.save(); g.translate(x, base); g.scale(scale, scale);
  const TW = 150, TH = 1500;
  if (which === 'near') { g.restore(); g.save(); g.translate(x, base); g.scale(scale, scale); }
  if (which !== 'near') {
  // lattice: two legs and cross bracing, coloured outline
  const leg = (lx) => cel(g, [[lx, 0, 1], [lx + 26, 0, 1], [lx + 26, -TH, 1], [lx, -TH, 1]], { f: '#4a4a6a', s: '#2c2a44', so: [-8, 0], l: '#1c1a30', lw: 3 });
  leg(-TW / 2); leg(TW / 2 - 26);
  g.strokeStyle = '#3a3858'; g.lineWidth = 7;
  for (let yy = 0; yy > -TH; yy -= 110) { g.beginPath(); g.moveTo(-TW / 2 + 13, yy); g.lineTo(TW / 2 - 13, yy - 110); g.moveTo(TW / 2 - 13, yy); g.lineTo(-TW / 2 + 13, yy - 110); g.stroke(); }
  // crane cap and warning lights (backlit, blinking)
  cel(g, [[-TW / 2 - 30, -TH, 1], [TW / 2 + 30, -TH, 1], [TW / 2 + 30, -TH - 40, 1], [-TW / 2 - 30, -TH - 40, 1]], { f: '#5a5a7a', s: '#33324c', so: [-6, 4], l: '#1c1a30', lw: 3 });
  const blink = Math.floor(twos(t) * 1.5) % 2;
  if (e) { e.save(); e.translate(x, base); e.scale(scale, scale); e.fillStyle = blink ? '#ff3a3a' : '#5a0a0a'; e.beginPath(); e.arc(0, -TH - 52, 12, 0, TAU); e.fill(); e.restore(); }
  g.fillStyle = blink ? '#ff6a5a' : '#7a2a2a'; g.beginPath(); g.arc(0, -TH - 52, 9, 0, TAU); g.fill();
  }
  // the carriage and two arms ("chopsticks"); armClose 0 = wide open, 1 = shut around the ship
  const cy = -880;
  if (which !== 'near') cel(g, [[TW / 2 - 6, cy - 50, 1], [TW / 2 + 70, cy - 50, 1], [TW / 2 + 70, cy + 40, 1], [TW / 2 - 6, cy + 40, 1]], { f: '#6a6a8a', s: '#3e3c5a', so: [-8, 0], l: '#1c1a30', lw: 3 });
  const armCol = lit ? { f: '#ffb24a', s: '#d0701c', h: '#ffe2a0', l: '#6a300a' } : { f: '#7a7a9a', s: '#48466a', h: '#a8a8c8', l: '#1c1a30' };
  const open = lerp(1, 0.12, armClose);   // the arms swing in plan; seen side-on they foreshorten
  for (const sx of which === 'far' ? [-1] : which === 'near' ? [1] : [-1, 1]) {
    const reach = 560 * (0.35 + 0.65 * Math.cos(open * 0.9)) , y0 = cy - 30 + sx * 22 * open;
    cel(g, [[TW / 2 + 60, y0 - 16, 1], [TW / 2 + 60 + reach, y0 - 10 - sx * 40 * open, 1], [TW / 2 + 60 + reach, y0 + 16 - sx * 40 * open, 1], [TW / 2 + 60, y0 + 22, 1]], { f: armCol.f, s: armCol.s, so: [0, 8], h: armCol.h, ho: [0, -5], l: armCol.l, lw: 3 });
    // truss holes
    g.fillStyle = armCol.s; for (let k = 1; k < 8; k++) { const xx = TW / 2 + 60 + reach * k / 8; g.fillRect(xx - 5, y0 - 4 - sx * 40 * open * k / 8, 10, 12); }
    if (lit && e) { e.save(); e.translate(x, base); e.scale(scale, scale); e.strokeStyle = 'rgba(255,170,60,.8)'; e.lineWidth = 10; e.beginPath(); e.moveTo(TW / 2 + 60, y0 + 3); e.lineTo(TW / 2 + 60 + reach, y0 + 3 - sx * 40 * open); e.stroke(); e.restore(); }
  }
  g.restore();
  return { armY: base + scale * (cy - 30), armX: x + scale * (TW / 2 + 60) };
}
// speed lines, radial or diagonal, stepped on twos
export function speedLines(g, cx, cy, t, a, col = '#ffffff', n = 70, inner = 260) {
  if (a <= 0) return; const k = twos(t); g.save(); g.globalAlpha = a; g.fillStyle = col;
  for (let i = 0; i < n; i++) { const ang = rnd(i + k * 13) * TAU, r0 = inner + rnd(i + k * 7) * 300, r1 = r0 + 400 + rnd(i) * 600, wd = 2 + rnd(i + 3) * 6;
    g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang + wd / r1) * r1, cy + Math.sin(ang + wd / r1) * r1); g.lineTo(cx + Math.cos(ang - wd / r1) * r1, cy + Math.sin(ang - wd / r1) * r1); g.fill(); }
  g.restore();
}
export function blitPlate(g, P, which, ox, oy, z) { g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2 - ox, -H / 2 - oy); g.drawImage(which === 'e' ? P.e : P.c, -W * .3, -H * .3); g.restore(); }
export function osd(g, txt, x, y, size = 46, col = '#f6f2c8') {
  g.save(); g.font = `bold ${size}px Consolas, 'Courier New', monospace`; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(txt, x + 3, y + 3); g.fillStyle = col; g.fillText(txt, x, y); g.restore();
}
