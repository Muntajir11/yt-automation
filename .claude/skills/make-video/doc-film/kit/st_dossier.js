import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from './core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from './engine/cel.js';
export const INK = { paper: '#efe6cf', ink: '#1f2a48', over: '#3a6fd8', hi: '#ffcf3a', pink: '#ff5a8a', red: '#e0382c' };
export const [pp, pg] = canvas(W, H);   // the paper, built once
(function () {
  pg.fillStyle = INK.paper; pg.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { pg.fillStyle = `rgba(120,90,40,${0.02 + rnd(i) * .04})`; pg.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 1 + rnd(i + 3) * 3, 1 + rnd(i + 4) * 3); }
  for (let i = 0; i < 30; i++) airbrush(pg, rnd(i + 5) * W, rnd(i + 6) * H, 300, 200, '#d8c8a0', .12, .9);
  const v = pg.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1200); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,10,.28)'); pg.fillStyle = v; pg.fillRect(0, 0, W, H);
  pg.fillStyle = 'rgba(80,60,20,.06)'; pg.fillRect(W / 2 - 1, 0, 2, H);   // the fold
})();
export function halftone(g, clipFn, density, col, step = 22, ang = 0.26) {
  g.save(); g.beginPath(); clipFn(g); g.clip(); g.fillStyle = col; g.beginPath();
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = -60; i < 120; i++) for (let j = -60; j < 80; j++) { const x = i * step * ca - j * step * sa, y = i * step * sa + j * step * ca; if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    const d = density(x, y); if (d <= 0.02) continue; const r = Math.min(.72, d) * step * .7; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill(); g.restore();
}
export function headline(g, text, x, y, size, t0, t, col = INK.ink, shadow = INK.over) {
  g.save(); g.font = `900 ${size}px 'Arial Black', 'Segoe UI Black', sans-serif`; g.textBaseline = 'alphabetic';
  let cx = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], wch = g.measureText(ch).width, u = seg(t, t0 + i * .05, t0 + i * .05 + .32);
    if (u > 0) { const dy = (1 - back(u)) * -70, sq = 1 + (1 - u) * .3;
      g.save(); g.translate(cx + wch / 2, y + dy); g.scale(1 / sq, sq);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = shadow; g.fillText(ch, -wch / 2 + 8, 8); g.globalCompositeOperation = 'source-over';
      g.fillStyle = col; g.fillText(ch, -wch / 2, 0); g.restore(); }
    cx += wch;
  }
  g.restore();
}
export function stamp(g, text, x, y, size, t0, t, col = INK.red, rot = -0.14) {
  const u = seg(t, t0, t0 + 0.09); if (u <= 0) return 0;
  const s = lerp(2.6, 1, u * u) * (1 + Math.exp(-(t - t0 - .09) * 14) * Math.sin(Math.max(0, t - t0 - .09) * 40) * .04 * (u >= 1));
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = .93;
  g.font = `900 ${size}px 'Arial Black', sans-serif`; const tw = g.measureText(text).width;
  g.strokeStyle = col; g.lineWidth = size * .09; g.beginPath(); g.roundRect(-tw / 2 - size * .4, -size * .95, tw + size * .8, size * 1.35, size * .2); g.stroke();
  g.lineWidth = size * .035; g.beginPath(); g.roundRect(-tw / 2 - size * .28, -size * .83, tw + size * .56, size * 1.11, size * .14); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.fillText(text, 0, size * .1);
  // ink grain eats the stamp
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(0,0,0,${.3 + rnd(i) * .5})`; g.fillRect((rnd(i + t0) - .5) * (tw + size), (rnd(i * 3 + t0) - .5) * size * 1.3, 3, 3); }
  g.restore();
  return t - t0;   // seconds since the slam, for shake
}
export function hud(g, left, right) {
  g.save(); g.font = "800 26px Consolas, monospace"; g.fillStyle = INK.ink; g.beginPath(); g.roundRect(70, 56, g.measureText(left).width + 40, 46, 23); g.fill();
  g.fillStyle = INK.paper; g.fillText(left, 90, 88);
  g.fillStyle = INK.ink; g.textAlign = 'right'; g.fillText(right, W - 80, 88); g.restore();
}
export function drawNut(g, x, y, s, t) {
  // a chunky ink-outlined hex nut: flat fill, lighter face, halftone shading, a fuel-line stub through it
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = INK.ink; g.fillRect(-520, -48, 1040, 96);                                   // the fuel line
  g.fillStyle = '#c8ccd6'; g.fillRect(-520, -38, 1040, 76);
  const hex = []; for (let i = 0; i < 6; i++) hex.push([Math.cos(i * Math.PI / 3) * 200, Math.sin(i * Math.PI / 3) * 200]);
  g.beginPath(); hex.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath();
  g.fillStyle = '#b7c3d6'; g.fill(); g.lineWidth = 16; g.strokeStyle = INK.ink; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = '#dfe7f2'; g.beginPath(); g.moveTo(hex[4][0], hex[4][1]); g.lineTo(hex[5][0], hex[5][1]); g.lineTo(0, 0); g.closePath(); g.fill();
  g.restore();
  halftone(g, (c) => { c.save(); c.translate(x, y); c.scale(s, s); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? c.lineTo(Math.cos(a) * 200, Math.sin(a) * 200) : c.moveTo(Math.cos(a) * 200, Math.sin(a) * 200); } c.closePath(); c.restore(); },
    (px, py) => clamp(((px - x) + (py - y)) / (400 * s) + .2), INK.over, 16, .5);
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 16; g.strokeStyle = INK.ink; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? g.lineTo(Math.cos(a) * 200, Math.sin(a) * 200) : g.moveTo(Math.cos(a) * 200, Math.sin(a) * 200); } g.closePath(); g.stroke();
  g.fillStyle = '#7f8aa0'; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.fill(); g.stroke();
  g.restore();
}
