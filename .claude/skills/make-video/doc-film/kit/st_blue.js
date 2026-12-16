// Blueprint style (Lemo-Opuscar "Blueprint"): white technical line work on Prussian-blue cyanotype paper, drawn on in
// drafting order with a glowing nib, hand-lettered notes, dimension lines and numbered balloons. Blue and white only;
// one red stamp at most per act. 2D line drawing, never 3D shading. Draw into fg (the flat canvas).
import { W, H, clamp, seg, lerp, eo, rnd } from './core.js';
import { canvas } from './engine/cel.js';

export const BLUE = { deep: '#18336b', mid: '#2a58a6', line: '#e7f0f9', faint: 'rgba(231,240,249,.35)', table: '#0d1116', red: '#d8402c' };
export const HAND = "'Ink Free', 'Segoe Print', 'Comic Sans MS', cursive";
export const TECH = "Bahnschrift, 'Segoe UI', sans-serif";

// the sheet, built once at 1.5x so the camera can push in without blur
const SW = W * 1.5, SH = H * 1.5;
const [sheetC, s] = canvas(SW, SH);
(function () {
  const g0 = s.createLinearGradient(0, 0, SW, SH); g0.addColorStop(0, BLUE.deep); g0.addColorStop(.5, BLUE.mid); g0.addColorStop(1, '#22488e');
  s.fillStyle = g0; s.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 90; i++) { const x = rnd(i) * SW, y = rnd(i + 1) * SH, r = 80 + rnd(i + 2) * 320; const gr = s.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rnd(i + 3) < .5 ? '10,30,80' : '70,120,200'},${.08 + rnd(i + 4) * .1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = gr; s.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 4000; i++) { s.fillStyle = `rgba(230,240,255,${.03 + rnd(i + 9) * .05})`; s.fillRect(rnd(i + 10) * SW, rnd(i + 11) * SH, 1 + rnd(i + 12) * 2, 1); }
  // fold creases
  s.fillStyle = 'rgba(220,235,255,.10)'; s.fillRect(SW / 2 - 2, 0, 3, SH); s.fillRect(0, SH / 2 - 2, SW, 3);
  s.fillStyle = 'rgba(5,15,40,.18)'; s.fillRect(SW / 2 + 1, 0, 3, SH); s.fillRect(0, SH / 2 + 1, SW, 3);
  // border and title block frame
  s.strokeStyle = 'rgba(231,240,249,.8)'; s.lineWidth = 4; s.strokeRect(60, 60, SW - 120, SH - 120); s.lineWidth = 1.5; s.strokeRect(76, 76, SW - 152, SH - 152);
})();

/** the camera over the sheet: (cx, cy) in sheet units at frame centre, zoom z. Returns a function to restore. */
export function sheet(g, cx = SW / 2, cy = SH / 2, z = 1 / 1.5) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = BLUE.table; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy);
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 12; g.drawImage(sheetC, 0, 0); g.restore();
  return { z, lw: (u) => u / Math.pow(z, 0.35) };   // line width grows slower than zoom (style rule: width x zoom^0.65 on screen)
}
export const SHEET = { W: SW, H: SH };

const lenOf = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/** stroke a polyline drawn on to fraction p (0..1), with a glowing nib at the head while drawing */
export function draw(g, pts, p, { w = 3.2, dash = null, col = BLUE.line, closed = false } = {}) {
  if (p <= 0 || pts.length < 2) return;
  const P = closed ? [...pts, pts[0]] : pts, total = lenOf(P), stop = total * clamp(p);
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); let acc = 0, hx = P[0][0], hy = P[0][1];
  for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + d >= stop) { const u = (stop - acc) / (d || 1); hx = lerp(P[i - 1][0], P[i][0], u); hy = lerp(P[i - 1][1], P[i][1], u); g.lineTo(hx, hy); break; } acc += d; g.lineTo(P[i][0], P[i][1]); hx = P[i][0]; hy = P[i][1]; }
  g.stroke();
  if (p < 1) { const gr = g.createRadialGradient(hx, hy, 0, hx, hy, 18); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, 18, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
export const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
export const circPts = (cx, cy, r, n = 64, a0 = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + i / n * Math.PI * 2) * r, cy + Math.sin(a0 + i / n * Math.PI * 2) * r]);
/** fill a closed shape with paper blue (painter's order: fill, then outline) */
export function paper(g, pts, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = BLUE.mid; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.restore(); }
/** 45-degree hatching inside a closed shape, drawn on with p */
export function hatch(g, pts, p, gap = 12, w = 1.2) {
  if (p <= 0) return; g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.strokeStyle = BLUE.faint; g.lineWidth = w; const n = Math.ceil((x1 - x0 + y1 - y0) / gap); const m = Math.floor(n * clamp(p));
  g.beginPath(); for (let i = 0; i < m; i++) { const o = x0 - (y1 - y0) + i * gap; g.moveTo(o, y1); g.lineTo(o + (y1 - y0), y0); } g.stroke(); g.restore();
}
/** hand-lettered text written on left to right from t0 (about 22 characters a second) */
export function note(g, text, x, y, t0, t, size = 34, { col = BLUE.line, font = HAND, align = 'left', cps = 22 } = {}) {
  const n = Math.floor(clamp((t - t0) * cps / Math.max(1, text.length)) * text.length); if (n <= 0) return;
  g.save(); g.font = `${size}px ${font}`; g.fillStyle = col; g.textAlign = align; g.fillText(text.slice(0, n), x, y); g.restore();
}
/** a dimension line with arrowheads and a label, drawn on with p */
export function dim(g, a, b, label, p, size = 26) {
  if (p <= 0) return; draw(g, [a, b], p, { w: 1.6 });
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const head = (q, s) => { g.save(); g.translate(q[0], q[1]); g.rotate(ang + (s < 0 ? Math.PI : 0)); g.fillStyle = BLUE.line; g.beginPath(); g.moveTo(0, 0); g.lineTo(-16, -6); g.lineTo(-16, 6); g.fill(); g.restore(); };
  head(a, -1); if (p >= 1) head(b, 1);
  if (p >= 1 && label) { g.save(); g.font = `${size}px ${HAND}`; g.fillStyle = BLUE.line; g.textAlign = 'center'; g.fillText(label, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 12); g.restore(); }
}
/** a numbered balloon with a leader line to (tx, ty) */
export function balloon(g, x, y, tx, ty, n, p) {
  if (p <= 0) return; draw(g, [[tx, ty], [x, y]], clamp(p * 2), { w: 1.4 }); if (p < .5) return;
  draw(g, circPts(x, y, 26), clamp((p - .5) * 2), { w: 2 });
  if (p >= 1) { g.save(); g.font = `bold 28px ${TECH}`; g.fillStyle = BLUE.line; g.textAlign = 'center'; g.fillText(String(n), x, y + 10); g.restore(); }
}
/** the single red stamp of an act */
export function redStamp(g, text, x, y, size, t0, t, rot = -0.12) {
  const u = seg(t, t0, t0 + .09); if (u <= 0) return;
  const s2 = lerp(2.4, 1, u * u); g.save(); g.translate(x, y); g.rotate(rot); g.scale(s2, s2); g.globalAlpha = .9;
  g.font = `900 ${size}px 'Arial Black', sans-serif`; const tw = g.measureText(text).width; g.strokeStyle = BLUE.red; g.lineWidth = size * .08;
  g.strokeRect(-tw / 2 - size * .35, -size * .9, tw + size * .7, size * 1.25); g.fillStyle = BLUE.red; g.textAlign = 'center'; g.fillText(text, 0, size * .1); g.restore();
}
/** sheet header and title block, lettered on */
export function titleBlock(g, title, sub, t0, t) {
  note(g, title, 120, 150, t0, t, 56, { font: TECH, cps: 30 });
  note(g, sub, 122, 196, t0 + .5, t, 28, { cps: 30 });
  const x = SW - 640, y = SH - 220; draw(g, rectPts(x, y, 520, 120), seg(t, t0, t0 + .8), { w: 2 }); draw(g, [[x, y + 60], [x + 520, y + 60]], seg(t, t0 + .4, t0 + 1), { w: 1.4 });
  note(g, 'CURIOSAURUS · $1.6 BILLION COMEBACK', x + 20, y + 42, t0 + .6, t, 24, { font: TECH }); note(g, 'DRAWN 2026 · NOT TO SCALE', x + 20, y + 100, t0 + .9, t, 22, { font: TECH });
}
