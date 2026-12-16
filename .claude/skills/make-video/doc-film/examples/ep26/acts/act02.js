// Act 2 · Buying a Rocket (lines 13-18): SPY chapter card, dossier pages (Mars greenhouse, postage, passport,
// the economics rocket, magical metal vs ordinary plates), then cut paper (scissors cut a rocket; 2002; Falcon 1).
import { W, H, ls, w, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, cue } from '../core.js';
import { rgba, TAU } from '../engine/cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc, cut } = S;

const T0 = ls(13) - 0.6, T1 = ls(19) - 0.6;
const T = {
  dos1: w(13, 'elon') - 0.6, send: w(13, 'send'), green: w(13, 'greenhouse'), city: w(13, 'city'), crew: w(13, 'crew'), plant: w(13, 'plant'),
  garden: w(13, 'gardening'), deliv: w(13, 'delivery') - 0.15, astro: w(13, 'astronomical'),
  mars: w(14, 'mars'), locker: w(14, 'locker'),
  pass: ls(15) - 0.25, russia: w(15, 'russia'), icbm: w(15, 'intercontinental'), missiles: w(15, 'missiles'), deal: w(15, 'deal'), shop: w(15, 'shopping'), tote: w(15, 'tote'),
  econ: ls(16) - 0.3, econw: w(16, 'economics'), launch: w(16, 'launch'), vehicles: w(16, 'vehicles'), raw: w(16, 'raw'), small: w(16, 'small'), price: w(16, 'price'),
  manu: w(16, 'manufacturing'), eng: w(16, 'engineering'), ops: w(16, 'operations'), ind: w(16, 'industry'), rest: w(16, 'rest'),
  other: w(16, 'in'), why: w(16, 'expensive'), magic: w(16, 'magical'), metal: w(16, 'metal'), exp2: w(16, 'expensive', 2), making: w(16, 'making'),
  all: w(16, 'all'), behave: w(16, 'behave'), rocket: w(16, 'rocket', 2),
  cut17: ls(17) - 0.25, instead: w(17, 'instead'), build: w(17, 'build'), one: w(17, 'one'), modest: w(17, 'modest'),
  l18: w(18, 'spacex') - 0.25, founded: w(18, 'founded'), y2002: w(18, '2002'), falcon: w(18, 'falcon'), f1: w(18, '1'),
};

// ---------- shared helpers (local to this act) ----------
/** camera keys [[t, x, y, z], ...]: eased moves between keys, world point (x, y) at screen centre */
const camAt = (t, K) => { if (t <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const a = K[i - 1], b = K[i], u = eio(seg(t, a[0], b[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; } return K[K.length - 1].slice(1); };
function dos(g, t, ox, cam, shakes) {
  g.setTransform(1, 0, 0, 1, ox, 0); g.drawImage(pp, 0, 0);
  let sh = 0; for (const s of shakes) { const d = t - s; if (d >= 0 && d < .45) sh = Math.max(sh, (1 - d / .45) ** 2 * 16); }
  const f = Math.floor(t * 30);
  g.translate(W / 2 + (rnd(f) - .5) * sh, H / 2 + (rnd(f + 9) - .5) * sh); g.scale(cam[2], cam[2]); g.translate(-cam[0], -cam[1]);
}
const hudAt = (g, ox, l, r) => { g.save(); g.setTransform(1, 0, 0, 1, ox, 0); hud(g, l, r); g.restore(); };
function spyBase(g, ox, col, cam) { g.setTransform(1, 0, 0, 1, ox, 0); g.fillStyle = col; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(cam[2], cam[2]); g.translate(-cam[0], -cam[1]); }
const fit = (g, s, maxW, size) => { g.font = `${size}px Impact`; return Math.min(size, Math.floor(size * maxW / g.measureText(s).width)); };
const popAt = (g, x, y, u, fn) => { if (u <= 0) return; g.save(); g.translate(x, y); g.scale(u, u); fn(); g.restore(); };
function chapter(g, t, ts, te, num, label, lines) {
  spyBase(g, 0, SPY.ink, [W / 2, H / 2, 1 + .05 * eo(seg(t, ts, te))]);
  const u = back(seg(twos(t), ts, ts + .3));
  popAt(g, 470, 540, u, () => { g.rotate(-.05); piece(g, 'a2_chapdisc', circ(0, 0, 290, 90), SPY.red, { gap: SPY.ink }); });
  g.font = '560px Impact'; const nw = g.measureText(num).width;
  cutWord(g, num, 470 - nw / 2, 745, 560, ts + .1, t, SPY.mus, SPY.ink);
  cutWord(g, label, 860, 330, 46, ts + .3, t, SPY.mus, SPY.ink);
  lines.forEach((s, i) => { const sz = fit(g, s, 980, 170); cutWord(g, s, 850, 530 + i * 190, sz, ts + .4 + i * .2, t, SPY.paper, SPY.ink); });
}
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function spyFinish(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over'; }
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
function struck(g, text, x, y, size, t0, t) {
  const u = back(seg(t, t0, t0 + .3)); if (u <= 0) return;
  g.save(); g.font = `900 ${size}px 'Arial Black', sans-serif`; const tw = g.measureText(text).width;
  g.translate(x + tw / 2, y); g.scale(u, u); g.translate(-tw / 2, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.over; g.fillText(text, 7, 7); g.globalCompositeOperation = 'source-over'; g.fillStyle = INK.ink; g.fillText(text, 0, 0);
  const s = eo(seg(t, t0 + .3, t0 + .55)); if (s > 0) { g.strokeStyle = INK.red; g.lineWidth = size * .13; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, -size * .3); g.lineTo(-14 + (tw + 28) * s, -size * .3 + 8 * s); g.stroke(); }
  g.restore();
}
/** red pen loop drawn on around (x, y) */
function penLoop(g, x, y, rx, ry, p) { if (p <= 0) return; g.save(); g.strokeStyle = INK.red; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60 * p; i++) { const a = -2.2 + i / 60 * TAU * 1.08, wob = 1 + .04 * Math.sin(i * .7); const px = x + Math.cos(a) * rx * wob, py = y + Math.sin(a) * ry * wob; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }

// ---------- scene 1: the Mars greenhouse, then the postage label (lines 13-14) ----------
function mars(g, t, cx, cy, r) {
  g.fillStyle = INK.red; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
  for (let i = 0; i < 11; i++) { const px = cx - r - 60 + ((rnd(i) * 2 * r + t * 9) % (2 * r + 120)), py = cy - r * .85 + rnd(i + 20) * r * 1.7, cr = 16 + rnd(i + 40) * 38;
    g.fillStyle = 'rgba(110,20,10,.3)'; g.beginPath(); g.ellipse(px, py, cr, cr * .62, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,190,150,.25)'; g.beginPath(); g.ellipse(px - cr * .15, py - cr * .12, cr * .7, cr * .4, 0, 0, TAU); g.fill(); }
  g.restore();
  halftone(g, (c) => c.arc(cx, cy, r, 0, TAU), (x, y) => clamp(((x - cx) + (y - cy)) / (1.5 * r) + .12), INK.ink, 18, .5);
  g.lineWidth = 10; g.strokeStyle = INK.ink; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
}
function greenhouse(g, t, x, y, s, plant) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.strokeStyle = INK.ink;
  if (plant > 0) { const sw = Math.sin(twos(t) * 3) * .06, hgt = 92 * plant; g.save(); g.translate(0, -34); g.rotate(sw);
    g.strokeStyle = '#2f7d3a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, -hgt * .5, 0, -hgt); g.stroke();
    g.fillStyle = '#3fa04c'; for (const [k, sx] of [[.45, -1], [.7, 1], [.95, -1]]) { if (plant < k) continue; g.save(); g.translate(0, -hgt * k); g.rotate(sx * .7); g.beginPath(); g.ellipse(sx * 22, 0, 24, 11, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK.ink; g.stroke(); g.restore(); }
    g.restore(); }
  g.fillStyle = 'rgba(170,215,235,.55)'; poly(g, [[-100, -34], [-100, -118], [0, -186], [100, -118], [100, -34]]); g.fill();
  g.lineWidth = 8; g.stroke(); g.lineWidth = 5;
  for (const mx of [-50, 0, 50]) { g.beginPath(); g.moveTo(mx, -34); g.lineTo(mx, mx === 0 ? -186 : -118 - (50 - Math.abs(mx)) * .68 - 0); g.stroke(); }
  g.beginPath(); g.moveTo(-100, -118); g.lineTo(100, -118); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.beginPath(); g.moveTo(-78, -50); g.lineTo(-40, -108); g.stroke();
  g.fillStyle = '#8a6a4a'; g.fillRect(-112, -36, 224, 36); g.strokeStyle = INK.ink; g.lineWidth = 8; g.strokeRect(-112, -36, 224, 36);
  g.restore();
}
function label(g, t) {
  // the shipping label, label-local coords: 800 x 600 centred on the origin
  g.fillStyle = '#f6ecd4'; g.beginPath(); g.roundRect(-400, -300, 800, 600, 18); g.fill();
  g.save(); g.shadowColor = 'transparent'; g.lineWidth = 8; g.strokeStyle = INK.ink; g.stroke(); g.restore();
  g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-400, -300, 800, 86, [18, 18, 0, 0]); g.fill();
  g.fillStyle = INK.paper; g.font = "800 34px Consolas, monospace"; g.fillText('PRIORITY · INTERPLANETARY', -370, -244);
  g.fillStyle = rgba(INK.ink, .7); g.font = "800 28px Consolas, monospace"; g.fillText('FROM', -370, -168); g.fillText('TO', -370, -78); g.fillText('CONTENTS: 1 GREENHOUSE', -370, 2);
  g.fillStyle = INK.ink; g.font = "900 54px 'Arial Black', sans-serif"; g.fillText('EARTH', -270, -160); g.fillText('MARS', -270, -70);
  for (let i = 0; i < 26; i++) { const bw = 2 + Math.floor(rnd(i + 3) * 3) * 3; g.fillRect(150 + i * 8.6, -190, bw, 150); }
  g.lineWidth = 4; g.strokeStyle = rgba(INK.ink, .5); g.setLineDash([14, 10]); g.beginPath(); g.moveTo(-370, 36); g.lineTo(370, 36); g.stroke(); g.setLineDash([]);
  g.fillStyle = rgba(INK.ink, .7); g.font = "800 30px Consolas, monospace"; g.fillText('POSTAGE DUE', -370, 88);
  // the ticker: $1 followed by zeros that never stop coming
  g.save(); g.beginPath(); g.rect(-372, 104, 744, 116); g.clip();
  g.fillStyle = rgba(INK.hi, .55); g.fillRect(-372, 104, 744, 116);
  const sc = Math.max(0, t - T.astro - .4) * 150;
  g.font = "900 92px 'Arial Black', sans-serif"; g.fillStyle = INK.ink; g.fillText('$1' + ',000'.repeat(40), -350 - sc, 198);
  g.restore(); g.lineWidth = 5; g.strokeStyle = INK.ink; g.strokeRect(-372, 104, 744, 116);
}
function sMars(g, t, ox) {
  const cam = camAt(t, [[T.dos1, 960, 560, 1.0], [T.green, 920, 560, 1.03], [T.plant, 960, 545, 1.05], [T.garden + .4, 830, 530, 1.1], [T.deliv, 830, 540, 1.1],
    [T.deliv + 1.0, 1180, 580, 1.08], [ls(14), 1220, 580, 1.12], [T.locker, 1280, 560, 1.27], [T.pass + .5, 1290, 560, 1.29]]);
  dos(g, t, ox, cam, [T.plant, T.astro, T.locker]);
  const mIn = back(seg(t, T.send - .3, T.send + .2));
  popAt(g, 620, 640, mIn, () => { g.translate(-620, -640); mars(g, t, 620, 640, 300); });
  const gh = back(seg(t, T.green - .1, T.green + .3));
  greenhouse(g, t, 620, 352, gh, eo(seg(t, T.plant - .1, T.plant + .8)) * (1 + .03 * Math.sin(t * 2)));
  struck(g, 'NOT A CITY', 1080, 380, 80, T.city - .1, t);
  struck(g, 'NOT A CREW', 1080, 540, 80, T.crew - .1, t);
  stamp(g, 'A PLANT', 1350, 740, 100, T.plant, t, INK.red, -.1);
  if (t > T.deliv) {
    const u = back(seg(t, T.deliv, T.deliv + .5), 1.3);
    g.save(); g.translate(1310 + (1 - u) * 1300, 580); g.rotate(-.04 + (1 - u) * .2);
    g.shadowColor = 'rgba(40,25,10,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 12; label(g, t); g.shadowColor = 'transparent';
    penLoop(g, -195, -88, 120, 50, seg(t, T.mars - .05, T.mars + .45));
    stamp(g, 'ASTRONOMICAL', 0, 268, 66, T.astro, t, INK.red, -.06);
    stamp(g, 'RETURN TO SENDER', 60, 30, 64, T.locker, t, INK.red, -.1);
    g.restore();
  }
  hudAt(g, ox, 'FILE 2001', 'THE MARS GREENHOUSE');
}

// ---------- scene 2: the passport (line 15) ----------
function missile(g, x, base) {
  const pts = [[x, base - 720], [x + 26, base - 660], [x + 40, base - 590], [x + 40, base - 110], [x + 80, base - 30], [x + 80, base], [x + 40, base - 20], [x + 30, base + 10], [x - 30, base + 10], [x - 40, base - 20], [x - 80, base], [x - 80, base - 30], [x - 40, base - 110], [x - 40, base - 590], [x - 26, base - 660]];
  g.fillStyle = '#c9d2e0'; poly(g, pts); g.fill();
  halftone(g, (c) => pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)), (px) => clamp((px - x + 50) / 110), INK.over, 13, .5);
  g.lineWidth = 8; g.strokeStyle = INK.ink; g.lineJoin = 'round'; poly(g, pts); g.stroke();
  g.lineWidth = 5; for (const yy of [base - 590, base - 380]) { g.beginPath(); g.moveTo(x - 40, yy); g.lineTo(x + 40, yy); g.stroke(); }
}
function tag(g, x, y, ang, l1, l2) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 60); g.stroke();
  g.fillStyle = '#f3dc9a'; poly(g, [[-28, 60], [28, 60], [80, 100], [80, 250], [-80, 250], [-80, 100]]); g.fill(); g.lineWidth = 6; g.stroke();
  g.fillStyle = INK.paper; g.beginPath(); g.arc(0, 86, 10, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = INK.ink; g.textAlign = 'center'; g.font = "900 30px 'Arial Black', sans-serif"; g.fillText(l1, 0, 160); g.font = "900 46px 'Arial Black', sans-serif"; g.fillText(l2, 0, 220);
  g.restore();
}
function tote(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK.ink; g.lineJoin = 'round';
  g.lineWidth = 7; g.beginPath(); g.moveTo(-34, -50); g.bezierCurveTo(-34, -110, 34, -110, 34, -50); g.stroke();
  g.fillStyle = '#efe2c2'; poly(g, [[-62, -50], [62, -50], [56, 60], [-56, 60]]); g.fill(); g.lineWidth = 7; g.stroke();
  g.restore();
  halftone(g, (c) => { c.moveTo(x - 62 * s, y - 50 * s); c.lineTo(x + 62 * s, y - 50 * s); c.lineTo(x + 56 * s, y + 60 * s); c.lineTo(x - 56 * s, y + 60 * s); }, (px, py) => clamp((py - y) / (120 * s) + .2) * .5, INK.over, 10, .5);
}
function sPass(g, t, ox) {
  const cam = camAt(t, [[T.pass, 960, 560, 1.0], [T.icbm, 920, 560, 1.04], [T.missiles + .2, 1090, 540, 1.06], [T.deal, 1040, 560, 1.04], [T.shop, 1070, 580, 1.07], [T.tote + .4, 1240, 690, 1.15], [T.econ + .5, 1250, 700, 1.16]]);
  dos(g, t, ox, cam, [T.russia, T.deal]);
  // the open passport
  g.save(); g.shadowColor = 'rgba(40,25,10,.3)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = INK.ink; g.beginPath(); g.roundRect(120, 160, 1200, 800, 26); g.fill(); g.restore();
  for (const [x0, side] of [[146, -1], [724, 1]]) {
    g.fillStyle = '#f1ead9'; g.fillRect(x0, 184, 570, 752);
    g.save(); g.beginPath(); g.rect(x0, 184, 570, 752); g.clip(); g.strokeStyle = rgba(INK.over, .18); g.lineWidth = 2;
    for (let k = 0; k < 24; k++) { g.beginPath(); for (let x = x0; x <= x0 + 570; x += 10) { const y = 210 + k * 31 + Math.sin(x * .025 + k * .8) * 9; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    const sp = g.createLinearGradient(side < 0 ? x0 + 570 : x0, 0, side < 0 ? x0 + 470 : x0 + 100, 0); sp.addColorStop(0, 'rgba(60,40,20,.25)'); sp.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = sp; g.fillRect(x0, 184, 570, 752);
    g.restore();
  }
  g.fillStyle = rgba(INK.ink, .75); g.font = "800 28px Consolas, monospace"; g.fillText('VISAS · ENTRIES', 186, 236); g.fillText('3', 1270, 908);
  // earlier faint stamps on the left page
  g.save(); g.globalAlpha = .28; g.strokeStyle = INK.over; g.lineWidth = 6; g.beginPath(); g.arc(320, 420, 90, 0, TAU); g.stroke(); g.beginPath(); g.arc(320, 420, 72, 0, TAU); g.stroke();
  g.fillStyle = INK.over; g.font = "900 30px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('DEPARTED', 320, 432);
  g.strokeStyle = INK.pink; g.strokeRect(430, 600, 220, 120); g.fillStyle = INK.pink; g.fillText('ARRIVED', 540, 672); g.restore();
  stamp(g, 'MOSCOW', 1010, 400, 92, T.russia, t, INK.over, -.12);
  if (t > T.russia + .25) { const u = eo(seg(t, T.russia + .25, T.russia + .7)); g.save(); g.globalAlpha = .9 * u; g.fillStyle = INK.over; g.font = "800 30px Consolas, monospace"; g.textAlign = 'center'; g.fillText('ENTRY · BUSINESS TRIP', 1010, 500); g.restore(); }
  // the missile rises in on its word; the price tag swings
  const mu = back(seg(t, T.icbm - .1, T.icbm + .5), 1.4);
  if (mu > 0) {
    g.save(); g.translate(0, (1 - mu) * 900); missile(g, 1600, 900);
    if (t > T.missiles - .1) { const d = t - T.missiles + .1, ang = .6 * Math.exp(-d * 2.4) * Math.cos(d * 6) + .05 * Math.sin(t * 1.4); tag(g, 1640, 450, ang * (d < .2 ? 1 : 1), 'REFURBISHED', '$$$'); }
    g.restore();
  }
  stamp(g, 'NO DEAL', 1000, 640, 140, T.deal, t, INK.red, -.12);
  const tu = back(seg(t, T.tote - .05, T.tote + .3));
  if (tu > 0) tote(g, 1440, 860, tu);
  hudAt(g, ox, 'FILE 2001', 'SHOPPING TRIP · RUSSIA');
}

// ---------- scene 3: the economics rocket (line 16, first half) ----------
const RX = 1000, RT = 130, RB = 960, RH = RB - RT;
function rocketPath(c) {
  c.moveTo(RX, RT); c.bezierCurveTo(RX + 60, RT + 50, RX + 110, RT + 130, RX + 110, 330); c.lineTo(RX + 110, 760); c.lineTo(RX + 220, 900); c.lineTo(RX + 220, RB);
  c.lineTo(RX + 110, 920); c.lineTo(RX + 110, RB); c.lineTo(RX - 110, RB); c.lineTo(RX - 110, 920); c.lineTo(RX - 220, RB); c.lineTo(RX - 220, 900); c.lineTo(RX - 110, 760);
  c.lineTo(RX - 110, 330); c.bezierCurveTo(RX - 110, RT + 130, RX - 60, RT + 50, RX, RT); c.closePath();
}
const LAYERS = [['RAW MATERIALS', 0, .05, INK.ink, 'raw'], ['MANUFACTURING', .05, .35, INK.over, 'manu'], ['ENGINEERING', .35, .6, INK.hi, 'eng'], ['OPERATIONS', .6, .8, INK.pink, 'ops'], ['INDUSTRY', .8, 1, '#5aa0a8', 'ind']];
function sEcon(g, t, ox) {
  const cam = camAt(t, [[T.econ, 1000, 540, 1.0], [T.vehicles, 1060, 520, 1.03], [T.raw - .2, 1010, 790, 1.22], [T.manu, 1000, 770, 1.2], [T.eng, 1000, 700, 1.14], [T.ops, 1000, 610, 1.08], [T.ind + .4, 1010, 530, 1.02], [T.other, 1050, 540, 1.0]]);
  dos(g, t, ox, cam, []);
  headline(g, 'ECONOMICS', 1290, 250, 74, T.econw - .1, t);
  if (t > T.launch) { g.save(); g.globalAlpha = eo(seg(t, T.launch, T.launch + .4)); g.fillStyle = INK.ink; g.font = "800 34px Consolas, monospace"; g.fillText('OF LAUNCH VEHICLES', 1296, 306); g.restore(); }
  // the layers fill the rocket from the base up, each on its word
  g.save(); g.beginPath(); rocketPath(g); g.clip();
  for (const [, f0, f1, col, k] of LAYERS) { const ts = T[k], lv = eo(seg(t, ts - .05, ts + .7)); if (lv <= 0) continue;
    const yb = RB - f0 * RH, yt = yb - (f1 - f0) * RH * lv; g.fillStyle = col; g.fillRect(RX - 240, yt, 480, yb - yt + 1);
    halftone(g, (c) => c.rect(RX - 240, yt, 480, yb - yt), (x) => clamp((x - RX + 60) / 260) * .55, INK.ink, 14, .5);
    g.strokeStyle = INK.paper; g.lineWidth = 6; g.beginPath(); g.moveTo(RX - 240, yt); g.lineTo(RX + 240, yt); g.stroke(); }
  g.restore();
  // the outline, drawn on top to bottom on "vehicles"
  const dp = eo(seg(t, T.vehicles - .2, T.vehicles + .8));
  if (dp > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, RT - 10 + (RH + 30) * dp); g.clip(); g.beginPath(); rocketPath(g); g.lineWidth = 9; g.strokeStyle = INK.ink; g.lineJoin = 'round';
    g.setLineDash(t > T.raw ? [] : [22, 14]); g.stroke(); g.restore(); }
  // the labels, right-aligned on the left, with leaders to the layer
  g.font = "900 40px 'Arial Black', sans-serif"; g.textAlign = 'right';
  for (const [name, f0, f1, col, k] of LAYERS) { const ts = T[k], u = back(seg(t, ts - .05, ts + .3)); if (u <= 0) continue;
    const ym = RB - (f0 + f1) / 2 * RH, ex = f1 > .05 ? RX - 110 : RX - 200;
    g.save(); g.translate(700, ym); g.scale(u, u);
    g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(16, -14); g.lineTo(ex - 700 + 20, -14); g.stroke(); g.fillStyle = INK.ink; g.beginPath(); g.arc(ex - 700 + 20, -14, 8, 0, TAU); g.fill();
    g.fillStyle = INK.ink; g.fillText(name, 0, 0); g.fillStyle = col === INK.ink ? INK.red : col; g.fillRect(-g.measureText(name).width, 10, g.measureText(name).width * eo(seg(t, ts + .2, ts + .6)), 6);
    g.restore(); }
  g.textAlign = 'left';
  // bracket: FINAL PRICE over the whole height; SMALL PART on the sliver
  const bp = eo(seg(t, T.price - .2, T.price + .5));
  if (bp > 0) { g.strokeStyle = INK.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(1240, 545 - 415 * bp); g.lineTo(1260, 545 - 415 * bp); g.moveTo(1260, 545 - 415 * bp); g.lineTo(1260, 545 + 415 * bp); g.lineTo(1240, 545 + 415 * bp); g.stroke();
    popAt(g, 1290, 540, back(seg(t, T.price, T.price + .3)), () => { g.fillStyle = INK.ink; g.beginPath(); g.roundRect(0, -50, 400, 88, 44); g.fill(); g.fillStyle = INK.hi; g.font = "900 46px 'Arial Black', sans-serif"; g.fillText('FINAL PRICE', 26, 12); }); }
  popAt(g, 1270, 945, back(seg(t, T.small - .05, T.small + .3)), () => { g.fillStyle = INK.red; g.beginPath(); g.moveTo(-10, -8); g.lineTo(14, -22); g.lineTo(14, 6); g.fill(); g.font = "900 36px 'Arial Black', sans-serif"; g.fillText('SMALL PART', 26, 4); });
  hudAt(g, ox, 'FLIGHT HOME', 'WHERE THE PRICE COMES FROM');
}

// ---------- scene 4: magical metal vs ordinary metal (line 16, second half) ----------
function ingot(g, t, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.strokeStyle = INK.ink; g.lineWidth = 8;
  g.fillStyle = '#ffe58a'; poly(g, [[-150, -70], [150, -70], [210, 0], [-210, 0]]); g.fill(); g.stroke();
  g.fillStyle = '#e6a923'; poly(g, [[-210, 0], [210, 0], [210, 90], [-210, 90]]); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; poly(g, [[-120, -60], [-60, -60], [-120, -6], [-170, -6]]); g.fill();
  g.restore();
}
function sparkle(g, x, y, r) { if (r <= 1) return; g.save(); g.translate(x, y); g.fillStyle = INK.hi; g.strokeStyle = INK.ink; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .28 : r; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
const PX = 1320;
const PLATES = [   // [shape around (0,0), target x, target y]
  [[[0, -150], [100, 10], [-100, 10]], PX, 320],
  [[[-100, -70], [100, -70], [100, 70], [-100, 70]], PX, 405], [[[-100, -70], [100, -70], [100, 70], [-100, 70]], PX, 548],
  [[[-100, -70], [100, -70], [100, 70], [-100, 70]], PX, 691], [[[-100, -60], [100, -60], [100, 60], [-100, 60]], PX, 824],
  [[[0, -110], [100, 60], [100, 110], [0, 70]], PX + 100, 800], [[[0, -110], [-100, 60], [-100, 110], [0, 70]], PX - 100, 800],
  [[[-70, -26], [70, -26], [96, 26], [-96, 26]], PX, 912],
];
function plate(g, pts, x, y, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#c3ccd8'; poly(g, pts); g.fill();
  g.strokeStyle = INK.ink; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = rgba(INK.ink, .7); for (const [a, b] of pts) { g.beginPath(); g.arc(a * .78, b * .78, 5, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-40, -8, 50, 6);
  g.restore();
}
function sIngot(g, t, ox) {
  const cam = camAt(t, [[T.other, 960, 540, 1.0], [T.magic, 820, 580, 1.1], [T.exp2, 830, 580, 1.11], [T.all, 1150, 560, 1.0], [T.cut17, 1220, 560, 1.06]]);
  dos(g, t, ox, cam, [T.metal]);
  g.save(); g.globalAlpha = 1 - seg(t, T.exp2 + .3, T.exp2 + .9); headline(g, 'WHY SO EXPENSIVE?', 120, 260, 88, T.why - .1, t); g.restore();
  // the magical ingot: pops in, sparkles, gets the NOPE, then is shoved into the corner
  const iu = back(seg(t, T.magic - .1, T.magic + .3)), away = eio(seg(t, T.exp2, T.exp2 + .7));
  if (iu > 0) {
    g.save(); g.translate(lerp(620, 430, away), lerp(600, 860, away)); g.scale(lerp(1, .42, away), lerp(1, .42, away)); g.translate(-620, -600);
    ingot(g, t, 620, 600, iu * (1 + .02 * Math.sin(t * 3)));
    const fade = 1 - seg(t, T.metal, T.metal + .4);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * .4, ph = (t * 1.3 + rnd(i) * 3) % 1; sparkle(g, 620 + Math.cos(a) * (260 + 30 * rnd(i + 5)), 600 + Math.sin(a) * (150 + 20 * rnd(i + 9)) - 10, fade * iu * 34 * Math.sin(ph * Math.PI)); }
    stamp(g, 'NOPE', 620, 620, 130, T.metal, t, INK.red, -.14);
    g.restore();
  }
  // ordinary plates: the outline draws on, plates appear scattered, then snap into place one by one
  const op = eo(seg(t, T.exp2 + .4, T.making + .3));
  if (op > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, 160 + 820 * op); g.clip(); g.strokeStyle = rgba(INK.ink, .55); g.lineWidth = 5; g.setLineDash([16, 12]); g.lineDashOffset = -t * 30;
    for (const [pts, x, y] of PLATES) { g.save(); g.translate(x, y); poly(g, pts); g.stroke(); g.restore(); } g.restore(); }
  PLATES.forEach(([pts, x, y], i) => {
    const ap = back(seg(t, T.making - .1 + i * .06, T.making + .2 + i * .06)); if (ap <= 0) return;
    const sx = 1000 + rnd(i * 3 + 1) * 760, sy = 330 + rnd(i * 3 + 2) * 560, sr = (rnd(i + 7) - .5) * 1.4;
    const ts = T.behave - .25 + i * .11, m = back(seg(t, ts, ts + .3), 1.6);
    const sx2 = Math.min(sx, 1820), px = lerp(sx2, x, m), py = lerp(sy, y, m) + (m < 1 ? Math.sin(t * 2 + i) * 6 : 0);
    g.save(); g.translate(px, py); g.scale(ap, ap); g.translate(-px, -py); plate(g, pts, px, py, lerp(sr, 0, m)); g.restore();
  });
  // the snap: a ring flashes out from the finished rocket on "rocket"
  if (t > T.rocket && t < T.rocket + .6) { const u = seg(t, T.rocket, T.rocket + .6); g.save(); g.strokeStyle = rgba(INK.hi, 1 - u); g.lineWidth = 14 * (1 - u) + 2; g.beginPath(); g.ellipse(PX, 620, 260 + 200 * u, 420 + 200 * u, 0, 0, TAU); g.stroke(); g.restore(); }
  if (t > T.rocket + .1) { g.save(); g.globalAlpha = eo(seg(t, T.rocket + .1, T.rocket + .5)); g.fillStyle = INK.ink; g.font = "800 32px Consolas, monospace"; g.fillText('ORDINARY METAL', 1560, 540); g.fillText('MADE INTO A ROCKET', 1560, 584); g.fillStyle = INK.red; g.fillRect(1560, 604, 330 * eo(seg(t, T.rocket + .2, T.rocket + .7)), 6); g.restore(); }
  hudAt(g, ox, 'IN OTHER WORDS', 'THE EXPENSIVE PART');
}

// ---------- scene 5: scissors cut a rocket out of red paper (line 17) ----------
const RK = [[960, 170], [1000, 220], [1030, 280], [1045, 340], [1045, 720], [1170, 870], [1170, 920], [1045, 880], [1012, 880], [1022, 932], [898, 932], [908, 880], [875, 880], [750, 920], [750, 870], [875, 720], [875, 340], [890, 280], [920, 220]];
const RKL = (() => { const c = [0]; for (let i = 1; i <= RK.length; i++) { const a = RK[i - 1], b = RK[i % RK.length]; c.push(c[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return c; })();
function along(p) { const s = p * RKL[RK.length]; let i = 1; while (i < RKL.length - 1 && RKL[i] < s) i++; const a = RK[i - 1], b = RK[i % RK.length], u = (s - RKL[i - 1]) / (RKL[i] - RKL[i - 1]); return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), i }; }
const SHEET = cut([[300, 110], [1620, 110], [1620, 990], [300, 990]], 77);
function scissors(g, x, y, ang, open) {
  g.save(); g.translate(x, y); g.rotate(ang); g.lineJoin = 'round';
  for (const sgn of [-1, 1]) { g.save(); g.rotate(sgn * open);
    g.fillStyle = '#d9dde4'; g.strokeStyle = SPY.ink; g.lineWidth = 5; poly(g, [[0, -9 * sgn], [-150, -2 * sgn], [-150, 4 * sgn], [0, 12 * sgn]]); g.fill(); g.stroke();
    g.lineWidth = 16; g.strokeStyle = SPY.ink; g.beginPath(); g.ellipse(70, sgn * 34, 44, 28, sgn * .3, 0, TAU); g.stroke();
    g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, sgn * 22); g.stroke(); g.restore(); }
  g.fillStyle = SPY.mus; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  g.restore();
}
function sScissors(g, t, ox) {
  const lift = back(seg(t, T.build, T.build + .45), 1.6), slideR = eio(seg(t, T.build + .2, T.build + 1.0));
  const cam = camAt(t, [[T.cut17, 960, 540, 1.0], [T.build, 980, 550, 1.06], [T.modest, 1020, 540, 1.04], [T.l18 + .5, 1060, 540, 1.1]]);
  spyBase(g, ox, SPY.mus, cam);
  // the sheet: whole until the lift, then with a rocket-shaped hole, then it drops away
  const drop = eio(seg(t, T.build + .25, T.build + 1.1));
  if (drop < 1) { g.save(); g.translate(0, drop * 1200); g.rotate(-.02 + drop * .15);
    g.beginPath(); SHEET.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    if (t > T.build) { RK.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
    g.shadowColor = 'rgba(20,12,6,.35)'; g.shadowBlur = 8; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.fillStyle = SPY.red; g.fill('evenodd'); g.restore(); }
  // the cut so far, and the dashed guide ahead of it
  const p = eio(seg(t, T.instead, T.build));
  if (t < T.build + .05) {
    g.save(); g.strokeStyle = rgba(SPY.ink, .55); g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); RK.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.setLineDash([]);
    if (p > 0) { const q = along(p); g.strokeStyle = SPY.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(RK[0][0], RK[0][1]); for (let i = 1; i < q.i; i++) g.lineTo(RK[i][0], RK[i][1]); g.lineTo(q.x, q.y); g.stroke(); }
    g.restore();
  }
  // the rocket piece lifts off the sheet and slides right
  if (t > T.build) { g.save(); const cx = 960 + slideR * 280, cy = 550 - (lift - 1) * 0 - 10 * lift + Math.sin(t * 1.6) * 6 * slideR; g.translate(cx, cy); g.rotate(.04 * slideR + Math.sin(t * 1.1) * .01); g.scale(1 + .06 * lift, 1 + .06 * lift); g.translate(-960, -550);
    piece(g, 'a2_rk', () => RK, SPY.red, { gap: SPY.ink }); g.restore(); }
  // the scissors travel the outline, blades snipping on twos, then leave
  const ent = eo(seg(t, T.cut17, T.instead)), leave = eio(seg(t, T.build, T.build + .6));
  if (leave < 1) { const q = along(Math.min(p, .9999)); const x = lerp(1500, q.x, ent) + leave * 900, y = lerp(-80, q.y, ent) - leave * 300;
    const open = t < T.build ? .08 + .16 * Math.abs(Math.sin(twos(t) * 9)) : .2; scissors(g, x, y, ent < 1 ? lerp(2.3, q.ang + Math.PI, ent) : q.ang + Math.PI, open); }
  cutWord(g, 'BUILD ONE.', 120, 600, 150, T.one, t, SPY.ink, SPY.mus);
}

// ---------- scene 6: 2002, Falcon 1 (line 18) ----------
function falcon1(g, key, cx, base, h, body) {
  const wd = h * .052;
  piece(g, key, () => [[cx, base - h], [cx + wd * .7, base - h * .9], [cx + wd, base - h * .8], [cx + wd, base - h * .06], [cx + wd * 1.3, base], [cx - wd * 1.3, base], [cx - wd, base - h * .06], [cx - wd, base - h * .8], [cx - wd * .7, base - h * .9]], body, { gap: SPY.ink });
  piece(g, key + 'b', () => [[cx - wd, base - h * .64], [cx + wd, base - h * .64], [cx + wd, base - h * .58], [cx - wd, base - h * .58]], SPY.red, { gap: SPY.ink });
}
function s2002(g, t, ox) {
  const cam = camAt(t, [[T.l18, 960, 540, 1.0], [T.y2002 + .3, 930, 560, 1.03], [T.falcon, 980, 560, 1.03], [T1, 1010, 560, 1.06]]);
  spyBase(g, ox, SPY.ink, cam);
  const su = eo(seg(t, T.l18, T.l18 + 1.2)); g.save(); g.translate(1420, lerp(760, 560, su)); piece(g, 'a2_sun', circ(0, 0, 330, 110), SPY.redD, { gap: SPY.ink }); g.restore();
  popAt(g, 1420, 980, back(seg(twos(t), T.l18, T.l18 + .3)), () => piece(g, 'a2_pad', () => [[-150, -20], [150, -20], [150, 20], [-150, 20]], SPY.mus, { gap: SPY.ink }));
  cutWord(g, 'SPACEX · FOUNDED', 170, 420, 70, T.l18 + .05, t, SPY.mus, SPY.ink);
  cutWord(g, '2002', 160, 800, 380, T.y2002 - .05, t, SPY.red, SPY.ink);
  const fu = back(seg(twos(t), T.falcon - .15, T.falcon + .45), 1.3);
  if (fu > 0) { g.save(); g.translate(0, (1 - fu) * 900 - Math.sin(t * 1.3) * 4); falcon1(g, 'a2_f1', 1420, 958, 700, SPY.paper); g.restore(); }
  cutWord(g, 'FALCON 1', 1540, 600, 84, T.f1 - .1, t, SPY.paper, SPY.ink);
}

// ---------- the act ----------
const SC = [
  [T0, (g, t) => chapter(g, t, T0, T.dos1, '2', 'ACT 2', ["MUSK'S MARS", 'GAMBLE']), 'spy', 'cut'],
  [T.dos1, sMars, 'dos', 'cut'], [T.pass, sPass, 'dos', 'slide'], [T.econ, sEcon, 'dos', 'slide'], [T.other, sIngot, 'dos', 'cut'],
  [T.cut17, sScissors, 'spy', 'cut'], [T.l18, s2002, 'spy', 'cut'],
];
export const act = {
  name: 'Buying a Rocket', t0: T0, t1: T1,
  render(t) {
    const g = fg; let i = SC.findLastIndex((s) => t >= s[0]); if (i < 0) i = 0;
    const [ts, fn, kind, tr] = SC[i], u = seg(t, ts, ts + .4);
    if (tr === 'slide' && u < 1) {
      SC[i - 1][1](g, t, 0); const ox = (1 - eo(u)) * W; fn(g, t, ox);
      g.setTransform(1, 0, 0, 1, 0, 0); const sh = g.createLinearGradient(ox - 50, 0, ox, 0); sh.addColorStop(0, 'rgba(30,20,10,0)'); sh.addColorStop(1, 'rgba(30,20,10,.35)'); g.fillStyle = sh; g.fillRect(ox - 50, 0, 50, H);
    } else fn(g, t, 0);
    if (kind === 'spy') spyFinish(g); else grain(g, t);
    return 'flat';
  },
};

const EV2 = [
  [T0 + .05, 'slap'], [T0 + .3, 'stab'], [T0 + .05, 'music:spy'],
  [T.dos1, 'page'], [T.dos1, 'music:sneak'], [T.send - .3, 'pop'], [T.green - .1, 'pop'], [T.city - .1, 'pop'], [T.crew - .1, 'pop'], [T.plant, 'stamp'],
  [T.deliv, 'page'], [T.astro, 'stamp'], [T.locker, 'stamp'],
  [T.pass, 'page'], [T.russia, 'stamp'], [T.icbm - .1, 'pop'], [T.missiles - .1, 'pop'], [T.deal, 'stamp'], [T.tote - .05, 'pop'],
  [T.econ, 'page'], [T.econw - .1, 'pop'], [T.vehicles - .2, 'draw'], ...['raw', 'manu', 'eng', 'ops', 'ind'].map((k) => [T[k] - .05, 'pop']), [T.price, 'pop'], [T.small - .05, 'pop'],
  [T.other, 'page'], [T.why - .1, 'pop'], [T.magic - .1, 'pop'], [T.metal, 'stamp'], [T.all - .1, 'pop'], [T.behave - .25, 'pop'], [T.rocket, 'pop'],
  [T.cut17, 'slap'], [T.cut17, 'music:spy'], [T.build, 'slap'], [T.one, 'pop'],
  [T.l18, 'slap'], [T.y2002 - .05, 'stab'], [T.falcon - .15, 'slap'],
];
for (const [t, type] of EV2) cue(t, type);
