import { W, H, L, ls, le, w, DUR, clamp, seg, lerp, eio, eo, back, twos, rnd, glc, flat, fg, post, sc, sg, gg, cue } from '../core.js';
import { cel, path, poly, canvas, airbrush, vgrad, mix, rgba, hash, TAU } from '../engine/cel.js';
import * as C from '../st_cel.js';
import * as D from '../st_dossier.js';
import * as S from '../st_spy.js';
const { SPACE, EARTH, DUSK, REENTRY, SHIP, drawShip, stampShip, flame, drawTower, speedLines, blitPlate, osd } = C;
const { INK, pp, halftone, headline, stamp, hud, drawNut } = D;
const { SPY, piece, circ, hexP, cutWord, spc } = S;
export const T = {
  a2: ls(2) - 0.1, a3: ls(3) - 0.1, a4: ls(4) - 0.15, a5: ls(5) - 0.1,
  flip: w(5, 'flips'), fire: w(5, 'engines'), drops: w(5, 'drops'), gap: w(5, 'gap'),
  catch: w(6, 'catches'), first: w(8, 'first'),
  rew: w(9, 'twenty') - 0.25, B: w(9, 'twenty') + 1.15, noorbit: w(9, 'orbit'),
  b2: ls(10) - 0.15, leak: w(10, 'leak'), culprit: w(10, 'culprit'), nut: w(10, 'nut'),
  b3: ls(11) - 0.15, s1: w(11, 'failure'), s2: w(11, 'fail'), s3: w(11, 'after'), fourth: w(11, 'fourth'), gameover: w(11, 'game'),
  C: ls(12) - 0.35, tiny: w(12, 'tiny'), bigger: w(12, 'bigger'), machines: w(12, 'machines'), home: w(12, 'home'),
  title: le(12) + 0.25,
};
function sceneA(t) {
  sg.setTransform(1, 0, 0, 1, 0, 0); gg.setTransform(1, 0, 0, 1, 0, 0);
  sg.fillStyle = '#000'; sg.fillRect(0, 0, W, H); gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H);
  const k = twos(t);
  let over = {};
  if (t < T.a3) {
    // A1-A2: space, then the side track along the Earth's limb
    const u = seg(t, 0, T.a3);
    blitPlate(sg, SPACE, 'c', -40 + t * 6, 0, 1.0 + 0.04 * u); blitPlate(gg, SPACE, 'e', -40 + t * 6, 0, 1.0 + 0.04 * u);
    const earth = eio(seg(t, T.a2 - 0.6, T.a2 + 2.4));
    if (earth > 0) { const oy = lerp(700, 40, earth) + (t > T.a2 ? Math.sin(t * .4) * 10 : 0); blitPlate(sg, EARTH, 'c', t * 22, oy, 1.05); blitPlate(gg, EARTH, 'e', t * 22, oy, 1.05); }
    // the sun breaking over the limb: a backlit flare
    const sx = 1500 - t * 3, sy = 210;
    airbrush(gg, sx, sy, 160, 160, '#ffffff', .95, .7); airbrush(gg, sx, sy, 520, 40, '#ffd8a0', .5, 1);
    for (let i = 1; i < 4; i++) airbrush(gg, sx + (W / 2 - sx) * i * .55, sy + (H / 2 - sy) * i * .55, 24 + i * 10, 24 + i * 10, ['#7ad8ff', '#ff9ad8', '#ffe08a'][i - 1], .4, .5);
    // the ship: held cel, tiny wobble on twos; light bands sweep across it
    const z = lerp(0.62, 0.78, eio(seg(t, 0, T.a3)));
    const sxp = lerp(760, 900, eio(seg(t, 0, T.a3))), syp = 520 + Math.sin(k * 1.3) * 4;
    drawShip(sg, SHIP.day, sxp, syp, -1.36, z); stampShip(gg, sxp, syp, -1.36, z);
    const band = (t * 0.45) % 1;
    sg.save(); sg.globalCompositeOperation = 'source-atop'; sg.globalAlpha = 0; sg.restore();
    airbrush(gg, sxp - 300 + band * 600, syp, 60, 40, '#ffffff', .25, .9);
    over.power = clamp(t / 0.9); if (t < 0.9) over.track = 0.3 * (1 - t / 0.9);
  } else if (t < T.a4) {
    // A3: falling back: the belly glows, speed lines stream past, the cel shudders on twos
    const u = seg(t, T.a3, T.a4);
    blitPlate(sg, REENTRY, 'c', 0, -u * 80, 1.05 + u * .05);
    const shake = 6 + 10 * u, dx = (rnd(k * 31) - .5) * shake, dy = (rnd(k * 17) - .5) * shake;
    const x = 960 + dx, y = 500 + dy, z = lerp(1.05, 1.25, u), rot = -1.1;
    // plasma sheet on the windward side (emissive), drawn under the stamp so it rims the silhouette
    for (let i = 0; i < 14; i++) { const v = i / 13 - .5; const px = x + Math.cos(rot + Math.PI / 2) * v * 520 * z - Math.sin(rot + Math.PI / 2) * 0, py = y + Math.sin(rot + Math.PI / 2) * v * 520 * z;
      airbrush(gg, px - 90 * z, py + 70 * z, 120 * z, 70 * z, i % 2 ? '#ff6ab0' : '#ffb070', .55 + .4 * u, .9); }
    speedLines(gg, x, y, t, .5 + .5 * u, '#ffc0e0', 90, 320);
    speedLines(sg, x, y, t, .35, '#ffe0f0', 60, 320);
    drawShip(sg, SHIP.hot, x, y, rot, z); stampShip(gg, x, y, rot, z);
    // the windward edge burns: a hard-edged hot rim cel
    sg.save(); sg.translate(x, y); sg.rotate(rot); sg.scale(z, z); sg.fillStyle = rgba('#ffd0a0', .85); sg.fillRect(-66, -230, 10, 470); sg.restore();
    over.bloom = 1.1; over.halo = .35;
  } else {
    // A4-A8: the launch site at dusk. Crane down from the sky to the tower; the ship falls in, flips, fires,
    // drops and is caught; then the held peak.
    const crane = eio(seg(t, T.a4, T.a4 + 3.2));
    const camY = lerp(-520, 0, crane);
    const push = eio(seg(t, T.a5, T.catch)) * .22 + eio(seg(t, T.catch + 0.5, T.rew)) * .12;
    const zc = 1.0 + push;
    const vy = camY * 0.5;
    blitPlate(sg, DUSK, 'c', 0, vy * .4 - 60, 1.0 + push * .3); blitPlate(gg, DUSK, 'e', 0, vy * .4 - 60, 1.0 + push * .3);
    sg.save(); gg.save();
    const shake = t > T.catch && t < T.catch + 0.9 ? (1 - seg(t, T.catch, T.catch + 0.9)) * 16 : 0;
    const sx = (rnd(k * 5) - .5) * shake, sy = (rnd(k * 9) - .5) * shake;
    for (const g of [sg, gg]) { g.translate(W / 2 + sx, H / 2 + sy); g.scale(zc, zc); g.translate(-W / 2, -H / 2 - camY - push * 380); }
    const lit = t > w(4, 'arms') - 0.2 && t < w(4, 'forklift') + 2.2;
    const armClose = clamp(back(seg(t, T.catch - 0.18, T.catch + 0.25), 1.4), 0, 1.04);
    const tw = drawTower(sg, gg, 620, 1080 + 250, 0.78, armClose, lit, t, 'far');
    // the ship's path: high and belly-first, flip upright, burn, drop into the arms
    const enter = eio(seg(t, T.a5, T.flip + 0.2));
    const flipU = eio(seg(twos(t), T.flip, T.flip + 0.9));
    const fall = eio(seg(t, T.drops - 0.1, T.catch));
    const hover = t > T.drops && t < T.catch ? Math.sin(t * 9) * 3 : 0;
    const shipX = lerp(1060, tw.armX + 95, eio(seg(t, T.flip, T.catch)));
    const yHigh = lerp(-900, -120, enter), yArm = tw.armY + 0.62 * 82;
    const shipY = (t < T.a5 ? -2000 : lerp(yHigh, yArm, fall)) + hover + (t > T.catch + .1 ? Math.exp(-(t - T.catch - .1) * 5) * Math.sin((t - T.catch) * 18) * 8 : 0);
    const rot = lerp(-1.45, 0, flipU), zs = 0.62;
    const burn = seg(t, T.fire - .05, T.fire + .25) * (1 - seg(t, T.catch + 0.05, T.catch + 0.4));
    flame(gg, shipX, shipY, rot, zs, 260 + 120 * fall, t, burn);
    flame(sg, shipX, shipY, rot, zs, 200 + 80 * fall, t, burn * .8);
    // smoke billows lit by the flame as it nears the ground
    if (burn > 0) for (let i = 0; i < 8; i++) airbrush(sg, shipX + (rnd(i) - .5) * 300, shipY + 330 * zs + 120 + rnd(i + 3) * 60, 120, 60, '#d8a0a0', .25 * burn, .7);
    drawShip(sg, SHIP.dusk, shipX, shipY, rot, zs); stampShip(gg, shipX, shipY, rot, zs);
    drawTower(sg, gg, 620, 1080 + 250, 0.78, armClose, lit, t, 'near');
    if (t > T.drops && t < T.catch) speedLines(sg, shipX, shipY, t, .22 * seg(t, T.drops, T.drops + .3), '#ffe8d0', 40, 360);
    sg.restore(); gg.restore();
    // the held peak: a slow light band across the still
    if (t > T.catch + 0.4) { const b = ((t - T.catch) * 0.18) % 1; airbrush(gg, -200 + b * (W + 400), H * .45, 120, 700, '#ffd8b0', .18, 1); }
    // impact frame: 2 drawings of an inverted silhouette over radial lines, exactly on "catches"
    if (t >= T.catch && t < T.catch + 2 / 12) {
      sg.save(); sg.globalCompositeOperation = 'difference'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, W, H); sg.restore();
      speedLines(sg, W * .55, H * .5, T.catch, 1, '#000', 120, 120);
    }
    // camcorder date stamp: the record
    if (t > T.first - 0.2 && t < T.rew) { osd(sg, 'NOV.14 2026', 1440, 1000); osd(sg, 'STARBASE TX', 120, 1000, 40); }
  }
  // the rewind into 2006: tracking noise, rolling picture, REW on screen
  if (t > T.rew) {
    const u = seg(t, T.rew, T.B);
    over.track = 0.35 + 1.2 * u; over.sat = 1.05 - .6 * u; over.fade = .2 * u;
    osd(sg, '◀◀ REW', 120, 110, 56);
    const roll = (u * u * 3.2) % 1; sg.drawImage(sc, 0, -roll * H); sg.drawImage(sc, 0, H - roll * H);
  }
  post.render(sc, gg.canvas, Math.floor(t * 24), null, over);
}

function sceneB(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(pp, 0, 0);
  // camera shake from the last stamp
  let shake = 0; for (const s of [T.noorbit, T.nut, T.s1, T.s2, T.s3, T.gameover]) { const d = t - s; if (d >= 0 && d < .5) shake = Math.max(shake, (1 - d / .5) ** 2 * 18); }
  const push = 1 + .03 * seg(t, T.b3, T.C);
  g.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * shake, H / 2 + (rnd(Math.floor(t * 30) + 9) - .5) * shake); g.scale(push, push); g.translate(-W / 2, -H / 2);
  if (t < T.b2) {
    hud(g, 'CASE FILE  2006-03-24', 'FALCON 1 · FLIGHT 1');
    // a giant halftone 2006 bleeding off the right edge
    halftone(g, (c) => { c.font = "900 620px 'Arial Black', sans-serif"; c.save(); c.translate(980, 900); c.rect(0, -620, 1300, 700); c.restore(); }, (x, y) => clamp((x - 900) / 900) * .9, INK.over, 24, .26);
    g.save(); g.font = "900 300px 'Arial Black', sans-serif"; g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(INK.hi, .9); g.fillText('2006', 1000 + (1 - eo(seg(t, T.B, T.B + .5))) * 300, 1010); g.restore();
    headline(g, 'TWENTY', 120, 420, 170, T.B + .05, t); headline(g, 'YEARS EARLIER', 120, 600, 120, T.B + .35, t);
    stamp(g, 'NO ORBIT', 560, 820, 96, T.noorbit, t);
  } else if (t < T.b3) {
    hud(g, 'EXHIBIT A', 'MOST LIKELY CAUSE');
    // the mugshot: height chart, the nut, a name plate
    g.save(); g.strokeStyle = rgba(INK.ink, .5); g.lineWidth = 3; g.font = "800 22px Consolas, monospace"; g.fillStyle = rgba(INK.ink, .6);
    for (let i = 0; i <= 14; i++) { const y = 140 + i * 56; g.beginPath(); g.moveTo(420, y); g.lineTo(i % 2 ? 1460 : 1500, y); g.stroke(); if (!(i % 2)) g.fillText(`${(14 - i) * 5} mm`, 1520, y + 8); }
    g.restore();
    const pop = back(seg(t, T.b2 + .1, T.b2 + .5));
    drawNut(g, 940, 520, .95 * pop, t);
    g.save(); g.fillStyle = INK.ink; g.beginPath(); g.roundRect(640, 820, 600, 110, 14); g.fill(); g.font = "900 54px 'Arial Black', sans-serif"; g.fillStyle = INK.paper; g.textAlign = 'center'; g.fillText('ALUMINIUM B-NUT', 940, 895); g.restore();
    if (t > T.leak - .1) { const u = back(seg(t, T.leak - .1, T.leak + .25)); g.save(); g.translate(270, 330); g.scale(u, u); g.fillStyle = INK.pink; g.beginPath(); g.roundRect(-170, -60, 340, 120, 60); g.fill(); g.fillStyle = INK.paper; g.font = "900 60px 'Arial Black', sans-serif"; g.textAlign = 'center'; g.fillText('FUEL LEAK', 0, 22); g.restore(); }
    // the flash of the camera on "culprit"
    if (t > T.culprit && t < T.culprit + .35) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,255,255,${.5 * (1 - seg(t, T.culprit, T.culprit + .35))})`; g.fillRect(0, 0, W, H); g.restore(); }
    stamp(g, 'PRIME SUSPECT', 1360, 300, 70, T.nut, t, INK.red, .16);
  } else {
    hud(g, 'THREE FLIGHTS', 'FALCON 1 · 2006 – 2008');
    const cols = [[330, 'FLIGHT 1', T.s1], [800, 'FLIGHT 2', T.s2], [1270, 'FLIGHT 3', T.s3]];
    cols.forEach(([x, lab, ts], i) => {
      const u = back(seg(t, T.b3 + .1 + i * .18, T.b3 + .5 + i * .18)); if (u <= 0) return;
      g.save(); g.translate(x, 560); g.scale(u, u);
      g.font = "900 440px 'Arial Black', sans-serif"; g.textAlign = 'center';
      g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.over; g.fillText(String(i + 1), 12, 150 + 12); g.fillStyle = INK.hi; g.fillText(String(i + 1), 0, 150);
      g.globalCompositeOperation = 'source-over'; g.font = "800 40px Consolas, monospace"; g.fillStyle = INK.ink; g.fillText(lab, 0, 260); g.restore();
      stamp(g, 'FAILED', x, 520, 80, ts, t, INK.red, -0.18 + i * .1);
    });
    if (t > T.fourth - .1) {
      const u = back(seg(t, T.fourth - .1, T.fourth + .35));
      g.save(); g.translate(1700, 560); g.scale(u, u); g.font = "900 440px 'Arial Black', sans-serif"; g.textAlign = 'center';
      g.fillStyle = INK.pink; g.fillText('4', 0, 150); g.font = "800 40px Consolas, monospace"; g.fillStyle = INK.ink; g.fillText('FLIGHT 4', 0, 260); g.restore();
      stamp(g, 'LAST CHANCE', 1660, 330, 58, T.gameover, t, INK.ink, .12);
    }
  }
  // the dot wipe out to the title (ink dots grow to full cover, diagonal delay)
  if (t > T.C - .44) {
    const u = seg(t, T.C - .44, T.C); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1714'; g.beginPath();
    const st = 80; for (let i = 0; i <= W / st + 1; i++) for (let j = 0; j <= H / st + 1; j++) { const d = clamp(u * 1.6 - (i + j) / ((W + H) / st) * .6); if (d <= 0) continue; const x = i * st, y = j * st; g.moveTo(x + d * st * .75, y); g.arc(x, y, d * st * .75, 0, TAU); }
    g.fill();
  }
  // paper grain on top, reseeded every 2 frames
  g.setTransform(1, 0, 0, 1, 0, 0); const f = Math.floor(t * 12);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 5 ? 'rgba(239,230,207,.7)' : 'rgba(31,42,72,.5)'; g.fillRect(rnd(i + f * 7) * W, rnd(i * 2 + f * 3) * H, 2, 2); }
}

function sceneC(t) {
  const g = fg; g.setTransform(1, 0, 0, 1, 0, 0);
  const titleOn = t > T.title;
  const ground = titleOn ? SPY.ink : SPY.red;
  g.fillStyle = ground; g.fillRect(0, 0, W, H);
  // the nut, a tiny black hex on red, its hole becomes the giant sun (graphic match cut on the circle)
  const grow = eio(seg(t, T.bigger - .1, T.bigger + .9));
  const cx = 960, cy = 540;
  if (!titleOn) {
    const nutIn = back(seg(twos(t), T.tiny - .05, T.tiny + .2));
    if (grow < 1) { g.save(); g.globalAlpha = 1 - grow; g.translate(cx, cy); g.scale(nutIn * 0.6, nutIn * 0.6); g.translate(-cx, -cy); piece(g, 'nut', hexP(cx, cy, 120), SPY.ink); piece(g, 'hole', circ(cx, cy, 44), SPY.red, { gap: SPY.ink }); g.restore(); }
    const R = lerp(44 * 0.6, 330, grow);
    if (grow > 0) { g.save(); g.translate(cx, cy); g.scale(R / 330, R / 330); g.translate(-cx, -cy); piece(g, 'sun', circ(cx, cy, 330, 120), SPY.mus); g.restore(); }
    // the ship's silhouette descends in front of the sun; the tower's arms rise and close on "home"
    const down = eio(seg(t, T.machines - .2, T.home + .1));
    if (down > 0) {
      const sy = lerp(-420, 470, down);
      g.save(); g.translate(cx + 40, sy); piece(g, 'ship', () => [[-34, -240], [-20, -300], [0, -330], [20, -300], [34, -240], [34, 200], [70, 240], [70, 270], [-70, 270], [-70, 240], [-34, 200]], SPY.ink, { gap: SPY.red }); g.restore();
      const tw = eio(seg(twos(t), T.machines, T.machines + .6));
      g.save(); g.translate(0, (1 - tw) * 700);
      piece(g, 'tower', () => [[760, 1080], [760, 140], [830, 140], [830, 1080]], SPY.ink, { gap: SPY.red });
      const close = eio(seg(twos(t), T.home - .1, T.home + .2));
      for (const sx of [-1, 1]) piece(g, 'arm' + sx + Math.round(close * 4), () => { const y = 640, x0 = 830, x1 = 1000 + 90 * (1 - close), dy = sx * (60 * (1 - close) + 26); return [[x0, y - 14], [x1, y - 14 + dy], [x1, y + 14 + dy], [x0, y + 14]]; }, SPY.ink, { gap: SPY.red });
      g.restore();
    }
  } else {
    // the title: built from the pieces on the brass chord, held
    const u = eio(seg(t, T.title, T.title + .5));
    g.save(); g.translate(1600, 560); const s = lerp(1.6, 0.72, u); g.scale(s, s); g.translate(-1600, -560); piece(g, 'sunT', circ(1600, 560, 330, 120), SPY.red, { gap: SPY.ink }); g.restore();
    g.save(); g.translate(1610, 650); g.scale(.62, .62); piece(g, 'shipT', () => [[-34, -240], [-20, -300], [0, -330], [20, -300], [34, -240], [34, 200], [70, 240], [70, 270], [-70, 270], [-70, 240], [-34, 200]], SPY.ink, { gap: SPY.red }); g.restore();
    S.curioLogo(g, 172, 232, 40, T.title, t);
    cutWord(g, 'CURIOSAURUS', 232, 258, 48, T.title + .05, t, SPY.mus, SPY.ink);
    cutWord(g, 'THE $1.6 BILLION', 130, 500, 150, T.title + .25, t, SPY.paper, SPY.ink);
    cutWord(g, 'COMEBACK', 130, 730, 230, T.title + .75, t, SPY.red, SPY.ink);
    { const a = seg(t, T.title + 1.0, T.title + 1.4); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = SPY.paper; g.font = "40px Impact, sans-serif"; g.fillText("From Falcon 1's failures to Starship's historic catch.", 136, 830 + (1 - a) * 10); g.restore(); } }
  }
  g.globalCompositeOperation = 'multiply'; g.drawImage(spc, 0, 0); g.globalCompositeOperation = 'source-over';
  if (t > DUR - .5) { g.fillStyle = `rgba(0,0,0,${seg(t, DUR - .5, DUR - .04)})`; g.fillRect(0, 0, W, H); }
}

// Act 1 hands over to Act 2 after its title hold
export const act = {
  name: 'The Catch', t0: 0, t1: L.length > 12 ? ls(13) - 0.6 : DUR,
  render(t) { if (t < T.B) { sceneA(t); return 'gl'; } if (t < T.C) { sceneB(t); return 'flat'; } sceneC(t); return 'flat'; },
};

const EV1 = [
  { t: 0.1, type: 'poweron' }, { t: T.a3, type: 'reentry' }, { t: w(4, 'arms') - .2, type: 'hydraulic' }, { t: w(4, 'forklift') + .3, type: 'joke' },
  { t: T.flip, type: 'flip' }, { t: T.fire, type: 'ignite' }, { t: T.drops, type: 'drop' }, { t: T.catch, type: 'catch' }, { t: T.first, type: 'record' },
  { t: T.rew, type: 'rewind' }, { t: T.B, type: 'tapestop' }, { t: T.noorbit, type: 'stamp' }, { t: T.b2, type: 'page' }, { t: T.leak - .1, type: 'pop' },
  { t: T.culprit, type: 'flash' }, { t: T.nut, type: 'stamp' }, { t: T.b3, type: 'page' }, { t: T.s1, type: 'stamp' }, { t: T.s2, type: 'stamp' }, { t: T.s3, type: 'stamp' },
  { t: T.fourth - .1, type: 'pop' }, { t: T.gameover, type: 'stamp' }, { t: T.C - .44, type: 'wipe' }, { t: T.tiny, type: 'slap' }, { t: T.bigger, type: 'grow' },
  { t: T.machines, type: 'stab' }, { t: T.home, type: 'stab' }, { t: T.title, type: 'title' },
];
for (const e of EV1) cue(e.t, e.type);
for (const [k, v] of Object.entries(T)) cue(v, 'cue1:' + k);
