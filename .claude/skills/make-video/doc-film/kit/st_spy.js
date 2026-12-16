import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from './core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from './engine/cel.js';
export const SPY = { ink: '#1b1714', paper: '#efe4c9', red: '#d23a22', mus: '#e2a52a', redD: '#a82c18' };
export const cut = (pts, seed, amp = 1.6) => { const o = []; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; const L1 = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(1, Math.round(L1 / 10)); const nx = -(b[1] - a[1]) / (L1 || 1), ny = (b[0] - a[0]) / (L1 || 1);
  for (let j = 0; j < k; j++) { const u = j / k, s = hash(seed * 13.1 + i * 3.7 + j * .9) - .5; o.push([a[0] + (b[0] - a[0]) * u + nx * s * amp * 2, a[1] + (b[1] - a[1]) * u + ny * s * amp * 2]); } } return o; };
export const cache = new Map();
export function piece(g, key, ptsFn, col, opt = {}) {
  let pts = cache.get(key); if (!pts) { pts = cut(ptsFn(), key.length * 7 + key.charCodeAt(0)); cache.set(key, pts); }
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  g.shadowColor = 'rgba(20,12,6,.32)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 4; g.fillStyle = col; g.fill('evenodd');
  g.shadowColor = 'transparent'; g.lineWidth = 3; g.strokeStyle = opt.gap || SPY.red; if (opt.gap !== null) g.stroke(); g.restore();
}
export const circ = (cx, cy, r, n = 72) => () => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
export const hexP = (cx, cy, r) => () => Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i * Math.PI / 3) * r, cy + Math.sin(i * Math.PI / 3) * r]);
export function cutWord(g, text, x, y, size, t0, t, col, ground) {
  // letters land one by one with a paper slap; each letter a cut piece with a gap outline and paper shadow
  g.save(); g.font = `${size}px Impact, 'Bahnschrift Condensed', sans-serif`; let cx = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], wch = g.measureText(ch).width, u = seg(twos(t), t0 + i * .04, t0 + i * .04 + .17);
    if (u > 0 && ch !== ' ') { const rot = (hash(i * 7.7 + size) - .5) * .03, dy = (hash(i * 3.1) - .5) * 4 + (1 - u) * -60;
      g.save(); g.translate(cx + wch / 2, y + dy); g.rotate(rot); g.globalAlpha = u > 0 ? 1 : 0;
      g.shadowColor = 'rgba(20,12,6,.35)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
      g.lineWidth = 6; g.strokeStyle = ground; g.strokeText(ch, -wch / 2, 0); g.fillStyle = col; g.fillText(ch, -wch / 2, 0); g.restore(); }
    cx += wch;
  }
  g.restore();
}
export const [spc, spg] = canvas(W, H);   // paper texture for the cut-paper sets
(function () { for (let i = 0; i < 3200; i++) { spg.fillStyle = `rgba(${rnd(i) < .5 ? '255,250,230' : '40,20,10'},${.03 + rnd(i + 1) * .05})`; spg.fillRect(rnd(i + 2) * W, rnd(i + 3) * H, 1 + rnd(i + 4) * 2, 1 + rnd(i + 5) * 6); } })();

// Curiosaurus logo: cream disc with an ink rim and offset shadow, a hand-drawn question mark, a yellow sparkle.
// Pops in from t0 with a little overshoot. (x, y) centre, r radius.
export const CURIO = { blue: '#4562ee', cream: '#f5f0e1', ink: '#1f2a36', yellow: '#e8b23a' };
export function curioLogo(g, x, y, r, t0, t) {
  const u = clamp((t - t0) / .35); if (u <= 0) return;
  const k = u < 1 ? 1 + Math.sin(u * Math.PI) * .18 - (1 - u) * .9 : 1;
  g.save(); g.translate(x, y); g.scale(r / 100 * Math.max(.01, k), r / 100 * Math.max(.01, k));
  g.fillStyle = CURIO.ink; g.beginPath(); g.arc(0, 9, 100, 0, Math.PI * 2); g.fill();
  g.fillStyle = CURIO.ink; g.beginPath(); g.arc(0, 0, 100, 0, Math.PI * 2); g.fill();
  g.fillStyle = CURIO.cream; g.beginPath(); g.arc(0, 0, 91, 0, Math.PI * 2); g.fill();
  g.strokeStyle = CURIO.ink; g.lineWidth = 19; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-30, -28); g.bezierCurveTo(-30, -62, 32, -66, 30, -30); g.bezierCurveTo(28, -6, 2, -2, 0, 22); g.stroke();
  g.fillStyle = CURIO.ink; g.beginPath(); g.ellipse(0, 52, 12, 11, 0, 0, Math.PI * 2); g.fill();
  const star = (cx, cy, s) => { g.beginPath(); g.moveTo(cx, cy - s); g.quadraticCurveTo(cx + s * .18, cy - s * .18, cx + s, cy); g.quadraticCurveTo(cx + s * .18, cy + s * .18, cx, cy + s); g.quadraticCurveTo(cx - s * .18, cy + s * .18, cx - s, cy); g.quadraticCurveTo(cx - s * .18, cy - s * .18, cx, cy - s); g.fill(); };
  g.fillStyle = CURIO.yellow; star(52, -50, 26 + Math.sin(t * 3) * 2); star(78, -78, 9); g.beginPath(); g.arc(36, -24, 7, 0, Math.PI * 2); g.fill();
  g.restore();
}
