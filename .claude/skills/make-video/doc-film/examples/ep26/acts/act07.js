// Act 7 · The Phone Call and the Next Rocket (lines 44-46): SPY chapter card and ringing phone, the contract
// dossier ($1.6 billion odometer, cargo to the station), the deadline calendar, three cut-paper cards, Falcon 9.
import { W, H, ls, w, clamp, seg, lerp, eio, eo, back, twos, rnd, fg, cue } from '../core.js';
import { rgba, TAU } from '../engine/cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
const { INK, pp, halftone, headline, stamp, hud } = D;
const { SPY, piece, circ, cutWord, spc } = S;

const T0 = ls(44) - 0.6, T1 = ls(47) - 0.6;
const T = {
  phone: T0 + 1.6, y2008: w(44, '2008'), nasa: w(44, 'nasa'), awarded: w(44, 'awarded'), comm: w(44, 'commercial'), resup: w(44, 'resupply'), serv: w(44, 'services'),
  contract: w(44, 'contract'), approx: w(44, 'approximately'), billion: w(44, 'billion'), cargo: w(44, 'cargo'), delivery: w(44, 'delivery'), intl: w(44, 'international'), station: w(44, 'station'),
  sudden: w(44, 'suddenly'), fought: w(44, 'fought'), orbit: w(44, 'orbit'), very: w(44, 'very'), serious: w(44, 'serious'), deadline: w(44, 'deadline'),
  l45: ls(45) - 0.25, customer: w(45, 'customer'), mission: w(45, 'mission'), reason: w(45, 'reason'), build: w(45, 'build'), next: w(45, 'next'),
  l46: ls(46) - 0.2, falcon: w(46, 'falcon'), bigger: w(46, 'bigger'), it2: w(46, 'it'), first: w(46, 'first'), stage: w(46, 'stage'), come: w(46, 'come'), again: w(46, 'again'),
};

// ---------- shared helpers (local to this act) ----------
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
  popAt(g, 470, 540, u, () => { g.rotate(-.05); piece(g, 'a7_chapdisc', circ(0, 0, 290, 90), SPY.red, { gap: SPY.ink }); });
  g.font = '560px Impact'; const nw = g.measureText(num).width;
  cutWord(g, num, 470 - nw / 2, 745, 560, ts + .1, t, SPY.mus, SPY.ink);
  cutWord(g, label, 860, 330, 46, ts + .3, t, SPY.mus, SPY.ink);
  lines.forEach((s, i) => { const sz = fit(g, s, 900, 170); cutWord(g, s, 850, 530 + i * 190, sz, ts + .4 + i * .2, t, SPY.paper, SPY.ink); });
}
function grain(g, t) { g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12); for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); } }
function spyFinish(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over'; }
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const at = (pts, x, y, s = 1) => () => pts.map(([a, b]) => [x + a * s, y + b * s]);
function penLoop(g, x, y, rx, ry, p) { if (p <= 0) return; g.save(); g.strokeStyle = INK.red; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60 * p; i++) { const a = -2.2 + i / 60 * TAU * 1.08, wob = 1 + .04 * Math.sin(i * .7); const px = x + Math.cos(a) * rx * wob, py = y + Math.sin(a) * ry * wob; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }

// ---------- the phone rings (SPY) ----------
const HANDSET = [[-250, -150], [250, -150], [272, -108], [160, -86], [124, -118], [-124, -118], [-160, -86], [-272, -108]];
function sPhone(g, t, ox) {
  spyBase(g, ox, SPY.mus, [lerp(900, 940, seg(t, T.phone, T.nasa)), 560, lerp(1.0, 1.06, eo(seg(t, T.phone, T.nasa)))]);
  const u = back(seg(twos(t), T.phone, T.phone + .3));
  popAt(g, 620, 640, u, () => {
    piece(g, 'a7_phbody', () => [[-230, 170], [230, 170], [172, -60], [-172, -60]], SPY.ink, { gap: SPY.mus });
    piece(g, 'a7_dial', circ(0, 60, 104, 60), SPY.red, { gap: SPY.ink });
    for (let i = 0; i < 10; i++) { const a = -1.9 + i * .5; g.fillStyle = SPY.mus; g.beginPath(); g.arc(Math.cos(a) * 72, 60 + Math.sin(a) * 72, 15, 0, TAU); g.fill(); }
    g.fillStyle = SPY.paper; g.beginPath(); g.arc(0, 60, 30, 0, TAU); g.fill();
    const k = twos(t), ring = Math.abs(Math.sin(k * 26)), dy = -ring * 44, rot = Math.sin(k * 26) * .07;
    g.save(); g.translate(0, dy - 10); g.rotate(rot); piece(g, 'a7_hand', () => HANDSET, SPY.ink, { gap: SPY.mus }); g.restore();
    // ring marks, alternating sides on twos
    g.strokeStyle = SPY.red; g.lineWidth = 14; g.lineCap = 'round';
    const side = Math.floor(k * 12) % 2 ? 1 : -1;
    for (let j = 0; j < 3; j++) { const a = -.5 + j * .5; g.beginPath(); g.moveTo(side * (300 + Math.cos(a) * 10), -120 + Math.sin(a) * 90); g.lineTo(side * (370 + Math.cos(a) * 30), -120 + Math.sin(a) * 140); g.stroke(); }
  });
  cutWord(g, 'DEC 23', 1060, 560, 170, T.phone + .05, t, SPY.ink, SPY.mus);
  cutWord(g, '2008', 1060, 810, 250, Math.max(T.phone + .25, T.y2008 - .1), t, SPY.red, SPY.mus);
}

// ---------- the contract (DOS) ----------
function odoDigit(g, x, y, size, val) {
  // a rolling odometer column: val is continuous, the integer part is the digit shown
  const d = Math.floor(val) % 10, f = val - Math.floor(val);
  g.save(); g.beginPath(); g.rect(x - 10, y - size * .78, size * .72, size * .86); g.clip();
  for (const [dd, oy] of [[d, -f * size], [(d + 1) % 10, (1 - f) * size]]) { g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.over; g.fillText(String(dd), x + 10, y + oy + 10); g.globalCompositeOperation = 'source-over'; g.fillStyle = INK.hi; g.fillText(String(dd), x, y + oy); }
  g.restore();
}
function crate(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  g.fillStyle = '#d9b47a'; g.fillRect(-70, -70, 140, 140); g.strokeStyle = INK.ink; g.lineWidth = 8; g.strokeRect(-70, -70, 140, 140);
  g.lineWidth = 6; g.beginPath(); g.moveTo(-70, -70); g.lineTo(70, 70); g.moveTo(-70, -24); g.lineTo(70, -24); g.moveTo(-70, 24); g.lineTo(70, 24); g.stroke();
  g.restore();
}
function station(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK.ink; g.lineJoin = 'round';
  g.lineWidth = 8; g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.stroke();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillStyle = INK.over; g.fillRect(sx * 120 - 50, sy > 0 ? 12 : -102, 100, 90); g.lineWidth = 5; g.strokeRect(sx * 120 - 50, sy > 0 ? 12 : -102, 100, 90);
    g.strokeStyle = rgba('#ffffff', .6); g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(sx * 120 - 50 + k * 25, sy > 0 ? 12 : -102); g.lineTo(sx * 120 - 50 + k * 25, sy > 0 ? 102 : -12); g.stroke(); } g.strokeStyle = INK.ink; }
  g.fillStyle = '#c9d2e0'; g.beginPath(); g.roundRect(-50, -30, 100, 60, 14); g.fill(); g.lineWidth = 7; g.stroke();
  g.restore();
}
function sContract(g, t, ox) {
  const cam = camAt(t, [[T.nasa, 600, 560, 1.1], [T.contract + .3, 620, 560, 1.12], [T.approx + .1, 1300, 470, 1.1], [T.billion + .4, 1320, 490, 1.14], [T.cargo, 1250, 620, 1.0], [T.sudden + .5, 1280, 640, 1.04]]);
  dos(g, t, ox, cam, [T.contract, T.billion]);
  // the contract document
  g.save(); g.translate(560, 570); g.rotate(-.025); g.shadowColor = 'rgba(40,25,10,.3)'; g.shadowBlur = 26; g.shadowOffsetY = 12;
  g.fillStyle = '#f8f2e2'; g.fillRect(-330, -410, 660, 820); g.shadowColor = 'transparent'; g.strokeStyle = INK.ink; g.lineWidth = 6; g.strokeRect(-330, -410, 660, 820);
  g.fillStyle = INK.ink; g.font = "800 28px Consolas, monospace"; g.fillText('CONTRACT', -290, -340); g.textAlign = 'right'; g.fillText('DEC.23 2008', 290, -340); g.textAlign = 'left';
  g.fillRect(-290, -322, 580, 5);
  headline(g, 'COMMERCIAL', -290, -230, 62, T.comm - .1, t);
  headline(g, 'RESUPPLY', -290, -150, 62, T.resup - .1, t);
  headline(g, 'SERVICES', -290, -70, 62, T.serv - .1, t);
  // body text lines type on
  for (let i = 0; i < 6; i++) { const p = eo(seg(t, T.nasa + .2 + i * .18, T.nasa + .6 + i * .18)), wl = i === 5 ? 300 : 560 - (i % 3) * 40; g.fillStyle = rgba(INK.ink, .22); g.fillRect(-290, -10 + i * 40, wl * p, 14); }
  // the signature, drawn on from "awarded"
  g.fillStyle = INK.ink; g.fillRect(-290, 330, 330, 3); g.font = "800 22px Consolas, monospace"; g.fillText('SIGNED', -290, 362);
  const sp = seg(t, T.awarded, T.awarded + 1.0);
  if (sp > 0) { g.strokeStyle = INK.over; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 80 * sp; i++) { const u = i / 80, x = -280 + u * 300, y = 300 + Math.sin(u * 23) * 22 * (1 - u * .5) + Math.sin(u * 7) * 10; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  stamp(g, 'AWARDED', 150, 290, 66, T.contract, t, INK.red, -.12);
  g.restore();
  // the odometer: rolls up to 1.6 on "billion"
  if (t > T.approx - .1) {
    const a = eo(seg(t, T.approx - .1, T.approx + .3));
    g.save(); g.globalAlpha = a; g.fillStyle = INK.ink; g.font = "800 34px Consolas, monospace"; g.fillText('APPROXIMATELY', 1090, 300); g.restore();
    const V = 16 * eio(seg(t, T.approx, T.billion + .1)), sz = 250;
    g.save(); g.font = `900 ${sz}px 'Arial Black', sans-serif`; const dw = g.measureText('0').width, sw = g.measureText('$').width, pw = g.measureText('.').width;
    let x = 1080; g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.over; g.fillText('$', x + 10, 560); g.globalCompositeOperation = 'source-over'; g.fillStyle = INK.hi; g.fillText('$', x, 560); x += sw;
    const tens = V % 10, onesRoll = tens > 9 ? tens - 9 : 0;
    odoDigit(g, x, 560, sz, Math.floor(V / 10) + onesRoll); x += dw;
    g.fillStyle = INK.ink; g.fillText('.', x, 560); x += pw;
    odoDigit(g, x, 560, sz, V % 10 + (V >= 16 ? 0 : 0));
    g.restore();
    headline(g, 'BILLION', 1084, 700, 110, T.billion - .05, t);
  }
  // cargo: a crate, a dashed arc to the station
  const cu = back(seg(t, T.cargo - .1, T.cargo + .25)); if (cu > 0) crate(g, 1150, 870, cu);
  const su = back(seg(t, T.intl - .1, T.intl + .3)); if (su > 0) station(g, 1700, 790, su * .9);
  const ap = eo(seg(t, T.delivery, T.station + .1));
  if (ap > 0) { g.save(); g.strokeStyle = INK.ink; g.lineWidth = 6; g.setLineDash([16, 12]); g.lineDashOffset = -t * 40; g.beginPath();
    for (let i = 0; i <= 50 * ap; i++) { const u = i / 50, x = lerp(1230, 1560, u), y = 820 - Math.sin(u * Math.PI) * 170 + u * 0; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
  hudAt(g, ox, 'DEC.23 2008', 'NASA · CARGO CONTRACT');
}

// ---------- the deadline (DOS) ----------
const NFLIP = 16;
const dayOf = (k) => { const d = 23 + k; return d <= 31 ? ['DEC', '2008', d] : ['JAN', '2009', d - 31]; };
function calPage(g, k) {
  const [mo, yr, d] = k >= NFLIP ? ['DELIVERY', '', 'DUE'] : dayOf(k);   // no real date: the last page just says DUE
  g.fillStyle = '#fbf6ea'; g.fillRect(-320, -300, 640, 680); g.strokeStyle = INK.ink; g.lineWidth = 6; g.strokeRect(-320, -300, 640, 680);
  g.fillStyle = INK.red; g.fillRect(-320, -300, 640, 130); g.fillStyle = INK.paper; g.font = "900 84px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText(mo, yr ? -70 : 0, -205); g.font = "800 40px Consolas, monospace"; g.fillText(yr, 190, -215);
  g.fillStyle = INK.ink; g.font = `900 ${k >= NFLIP ? 230 : 330}px 'Arial Black', sans-serif`; g.fillText(String(d), 0, k >= NFLIP ? 200 : 230); g.textAlign = 'left';
}
function sCal(g, t, ox) {
  const cam = camAt(t, [[T.sudden, 960, 560, 1.0], [T.fought, 960, 560, 1.04], [T.serious, 960, 590, 1.12], [T.l45 + .4, 960, 610, 1.16]]);
  dos(g, t, ox, cam, [T.deadline]);
  // the backing board and rings
  g.fillStyle = INK.ink; g.beginPath(); g.roundRect(610, 170, 700, 800, 20); g.fill();
  const f = NFLIP * eio(seg(t, T.fought, T.very)), k = Math.min(NFLIP, Math.floor(f)), p = f - k;
  g.save(); g.translate(960, 560); calPage(g, Math.min(NFLIP, k + 1)); g.restore();
  if (k < NFLIP) { g.save(); g.translate(960, 560 - 300); g.rotate(-p * .5); g.translate(0, -p * 420); g.globalAlpha = 1 - p * p; g.translate(0, 300); calPage(g, k); g.restore(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = '#c9d2e0'; g.strokeStyle = INK.ink; g.lineWidth = 5; g.beginPath(); g.roundRect(690 + i * 105, 225, 26, 70, 13); g.fill(); g.stroke(); }
  // "fought to prove it could reach orbit": a small ORBIT tick card
  popAt(g, 330, 420, back(seg(t, T.orbit - .1, T.orbit + .25)), () => {
    g.fillStyle = INK.ink; g.beginPath(); g.roundRect(-150, -56, 300, 112, 20); g.fill(); g.fillStyle = INK.paper; g.font = "900 50px 'Arial Black', sans-serif"; g.fillText('ORBIT', -128, 18);
    const tp = eo(seg(t, T.orbit + .15, T.orbit + .5)); g.strokeStyle = '#5ad07a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 0); if (tp > 0) g.lineTo(80 + 18 * Math.min(1, tp * 2), 20 * Math.min(1, tp * 2)); if (tp > .5) g.lineTo(98 + 36 * (tp - .5) * 2, 20 - 60 * (tp - .5) * 2); g.stroke(); });
  penLoop(g, 960, 680, 240, 125, seg(t, T.serious - .1, T.deadline - .1));
  stamp(g, 'DEADLINE', 960, 885, 96, T.deadline, t, INK.red, -.1);
  hudAt(g, ox, 'SUDDENLY', 'A VERY SERIOUS DELIVERY');
}

// ---------- customer, mission, reason (SPY) ----------
const RKT = [[0, -150], [26, -110], [34, -70], [34, 70], [70, 130], [70, 150], [-70, 150], [-70, 130], [-34, 70], [-34, -70], [-26, -110]];
function sCards(g, t, ox) {
  const cam = camAt(t, [[T.l45, 960, 540, 1.0], [T.reason + .3, 960, 530, 1.03], [T.next, 990, 530, 1.04], [T.l46 + .2, 1300, 500, 1.14]]);
  spyBase(g, ox, SPY.red, cam);
  // empty slots wait for the cards; the line's lead-in lands first
  g.save(); g.strokeStyle = rgba(SPY.ink, .45); g.lineWidth = 5; g.setLineDash([18, 14]); g.lineDashOffset = -t * 20;
  for (const x of [400, 960, 1520]) { const a = eo(seg(t, T.l45 + .1, T.l45 + .6)); g.strokeRect(x - 210, 230 + (1 - a) * 40, 420, 580); } g.restore();
  cutWord(g, 'IT GAVE THE COMPANY', 190, 170, 64, T.l45 + .15, t, SPY.paper, SPY.ink);
  const C = [[400, T.customer, 'CUSTOMER', SPY.paper, -.05], [960, T.mission, 'MISSION', SPY.paper, .03], [1520, T.reason, 'REASON', SPY.mus, -.03]];
  C.forEach(([x, ts, lab, col, rot], i) => {
    const u = back(seg(twos(t), ts - .2, ts + .1), 1.4); if (u <= 0) return;
    g.save(); g.translate(x, 520 - (1 - u) * 900); g.rotate(rot * u + (1 - u) * .4);
    piece(g, 'a7_card' + i, () => [[-210, -290], [210, -290], [210, 290], [-210, 290]], col, { gap: SPY.ink });
    if (i === 0) { piece(g, 'a7_crate', () => [[-90, -170], [90, -170], [90, 10], [-90, 10]], SPY.redD, { gap: SPY.ink }); g.strokeStyle = SPY.ink; g.lineWidth = 10; g.beginPath(); g.moveTo(-90, -170); g.lineTo(90, 10); g.moveTo(-90, -110); g.lineTo(90, -110); g.moveTo(-90, -50); g.lineTo(90, -50); g.stroke(); }
    if (i === 1) { g.save(); g.translate(0, -80); g.rotate(Math.sin(t * .8) * .06); piece(g, 'a7_stbar', () => [[-170, -8], [170, -8], [170, 8], [-170, 8]], SPY.ink, { gap: null });
      for (const sx of [-1, 1]) piece(g, 'a7_stp' + sx, () => [[sx * 100 - 45, -70], [sx * 100 + 45, -70], [sx * 100 + 45, 70], [sx * 100 - 45, 70]], SPY.red, { gap: SPY.ink });
      piece(g, 'a7_stc', () => [[-40, -34], [40, -34], [40, 34], [-40, 34]], SPY.ink, { gap: SPY.paper }); g.restore(); }
    if (i === 2) { const lift = eio(seg(t, T.build, T.next + .6)); g.save(); g.translate(0, -80 - lift * 40 + Math.sin(t * 2) * 4 * lift); g.scale(.8, .8); piece(g, 'a7_rkt', () => RKT, SPY.red, { gap: SPY.ink }); g.restore(); }
    g.font = '80px Impact'; const lw = g.measureText(lab).width; cutWord(g, lab, -lw / 2, 200, 80, ts, t, SPY.ink, col);
    g.restore();
  });
}

// ---------- Falcon 1 and Falcon 9; the stage that comes back (SPY) ----------
function falcon1(g, key, cx, base, h, body) {
  const wd = h * .052;
  piece(g, key, () => [[cx, base - h], [cx + wd * .7, base - h * .9], [cx + wd, base - h * .8], [cx + wd, base - h * .06], [cx + wd * 1.3, base], [cx - wd * 1.3, base], [cx - wd, base - h * .06], [cx - wd, base - h * .8], [cx - wd * .7, base - h * .9]], body, { gap: SPY.ink });
  piece(g, key + 'b', () => [[cx - wd, base - h * .64], [cx + wd, base - h * .64], [cx + wd, base - h * .58], [cx - wd, base - h * .58]], SPY.red, { gap: SPY.ink });
}
const F9X = 1060, F9B = 900, F9H = 760, F9W = 36, F9I = F9B - F9H * .72;   // interstage height
function falcon9(g, t) {
  piece(g, 'a7_f9', () => [[F9X, F9B - F9H], [F9X + F9W * .75, F9B - F9H * .96], [F9X + F9W, F9B - F9H * .9], [F9X + F9W, F9B - 30], [F9X + F9W * 1.35, F9B], [F9X - F9W * 1.35, F9B], [F9X - F9W, F9B - 30], [F9X - F9W, F9B - F9H * .9], [F9X - F9W * .75, F9B - F9H * .96]], SPY.paper, { gap: SPY.ink });
  const hl = eo(seg(t, T.first - .1, T.stage + .2));   // the first stage lights up mustard
  if (hl > 0) { g.save(); g.globalAlpha = hl; piece(g, 'a7_f9s1', () => [[F9X - F9W, F9I], [F9X + F9W, F9I], [F9X + F9W, F9B - 30], [F9X + F9W * 1.35, F9B], [F9X - F9W * 1.35, F9B], [F9X - F9W, F9B - 30]], SPY.mus, { gap: SPY.ink }); g.restore(); }
  piece(g, 'a7_f9i', () => [[F9X - F9W, F9I - 26], [F9X + F9W, F9I - 26], [F9X + F9W, F9I], [F9X - F9W, F9I]], SPY.ink, { gap: SPY.paper });
  for (const sx of [-1, 1]) piece(g, 'a7_f9leg' + sx, () => [[F9X + sx * F9W, F9B - 150], [F9X + sx * (F9W + 14), F9B - 40], [F9X + sx * F9W, F9B - 30]], SPY.ink, { gap: SPY.paper });
  for (const sx of [-1, 1]) piece(g, 'a7_f9gf' + sx, () => [[F9X + sx * F9W, F9I + 12], [F9X + sx * (F9W + 18), F9I + 12], [F9X + sx * (F9W + 18), F9I + 34], [F9X + sx * F9W, F9I + 34]], SPY.ink, { gap: SPY.paper });
}
const ARC = [[F9X + 50, F9I - 10], [1520, 110], [1720, 620], [1340, 880]];
const bez = (u) => { const m = 1 - u; return [0, 1].map((k) => m * m * m * ARC[0][k] + 3 * m * m * u * ARC[1][k] + 3 * m * u * u * ARC[2][k] + u * u * u * ARC[3][k]); };
function sFalcon9(g, t, ox) {
  const cam = camAt(t, [[T.l46, 880, 600, 1.1], [T.falcon - .2, 900, 590, 1.07], [T.falcon + .8, 1000, 520, 1.0], [T.bigger, 1040, 450, 1.06], [T.it2, 1040, 470, 1.05], [T.stage, 1060, 600, 1.02], [T.come, 1150, 540, 1.0], [T1, 1170, 545, 1.03]]);
  spyBase(g, ox, SPY.ink, cam);
  g.save(); g.translate(1180, lerp(620, 470, eo(seg(t, T.l46, T.falcon + 1)))); piece(g, 'a7_sun', circ(0, 0, 340, 110), SPY.redD, { gap: SPY.ink }); g.restore();
  piece(g, 'a7_pad', () => [[540, 900], [1580, 900], [1580, 940], [540, 940]], SPY.mus, { gap: SPY.ink });
  popAt(g, 760, 900, back(seg(twos(t), T.l46, T.l46 + .3)), () => { g.translate(-760, -900); falcon1(g, 'a7_f1', 760, 900, 330, SPY.paper); });
  cutWord(g, 'FALCON 1', 430, 700, 56, T.l46 + .15, t, SPY.paper, SPY.ink);
  const fu = back(seg(twos(t), T.falcon - .2, T.falcon + .45), 1.2);
  if (fu > 0) { g.save(); g.beginPath(); g.rect(0, -400, W, 1300); g.clip(); g.translate(0, (1 - fu) * 900); falcon9(g, t); g.restore(); }
  cutWord(g, 'FALCON 9', 1150, 600, 84, T.falcon + .3, t, SPY.paper, SPY.ink);
  // "not simply a bigger rocket": a height bracket that comes and goes
  const bp = eo(seg(t, T.bigger - .1, T.bigger + .4)) * (1 - seg(t, T.it2, T.it2 + .5));
  if (bp > 0) { g.save(); g.globalAlpha = bp; g.strokeStyle = SPY.mus; g.lineWidth = 8; g.lineCap = 'round'; const y0 = 570, y1 = F9B - F9H; g.beginPath(); g.moveTo(900, y0); g.lineTo(900, lerp(y0, y1, bp)); g.moveTo(880, y0); g.lineTo(920, y0); if (bp > .95) { g.moveTo(880, y1); g.lineTo(920, y1); } g.stroke(); g.restore(); }
  // the arrow: from the top of the first stage, up and around, back down to the pad
  const ap = eio(seg(t, T.come - .1, T.again));
  if (ap > 0) {
    g.save(); g.strokeStyle = SPY.mus; g.lineWidth = 12; g.lineCap = 'round'; g.setLineDash([26, 20]); g.lineDashOffset = -t * 50; g.beginPath();
    const n = Math.max(1, Math.floor(80 * ap)); for (let i = 0; i <= n; i++) { const [x, y] = bez(i / 80); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
    const [hx, hy] = bez(n / 80), [px, py] = bez(Math.max(0, n / 80 - .02)), ang = Math.atan2(hy - py, hx - px), hs = back(seg(t, T.again - .1, T.again + .2));
    if (hs > 0) { g.translate(hx, hy); g.rotate(ang); g.scale(hs, hs); g.fillStyle = SPY.mus; g.strokeStyle = SPY.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(26, 0); g.lineTo(-20, -24); g.lineTo(-20, 24); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }
}

// ---------- the act ----------
const SC = [
  [T0, (g, t) => chapter(g, t, T0, T.phone, '7', 'ACT 7', ["NASA'S $1.6", 'BILLION BET']), 'spy', 'cut'],
  [T.phone, sPhone, 'spy', 'cut'], [T.nasa, sContract, 'dos', 'cut'], [T.sudden, sCal, 'dos', 'slide'],
  [T.l45, sCards, 'spy', 'cut'], [T.l46, sFalcon9, 'spy', 'cut'],
];
export const act = {
  name: 'The Phone Call and the Next Rocket', t0: T0, t1: T1,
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

const EV7 = [
  [T0 + .05, 'slap'], [T0 + .3, 'stab'], [T0 + .05, 'music:spy'], [T.phone, 'slap'],
  [T.nasa, 'page'], [T.nasa, 'music:triumph'], [T.awarded, 'draw'], [T.comm - .1, 'pop'], [T.contract, 'stamp'], [T.approx, 'rise'], [T.billion, 'stamp'],
  [T.cargo - .1, 'pop'], [T.intl - .1, 'pop'],
  [T.sudden, 'page'], [T.sudden, 'music:tension'], [T.fought, 'page'], [T.orbit - .1, 'pop'], [T.serious - .1, 'draw'], [T.deadline, 'stamp'],
  [T.l45, 'slap'], [T.l45, 'music:spy'], [T.customer - .2, 'slap'], [T.mission - .2, 'slap'], [T.reason - .2, 'slap'],
  [T.l46, 'stab'], [T.falcon - .2, 'slap'], [T.first - .1, 'pop'], [T.come - .1, 'draw'], [T.again, 'pop'],
];
for (const [t, type] of EV7) cue(t, type);
