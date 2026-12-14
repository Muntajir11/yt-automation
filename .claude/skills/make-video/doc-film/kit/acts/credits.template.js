// TEMPLATE: the credits after the end card (save as acts/actNN.js, the last act). Fill FILM_TITLE and CREDITS.
// Still pages that fade into each other (scrolling text judders at 24 fps), over the film's
// own dusk sky (dimmed) with the tower holding Starship in cut-paper silhouette on the right. Text stays readable:
// nothing bright sits behind it, gold role titles and cream lines on ink at about 80 % opacity.
import { W, H, DUR, VOICE_END, CREDITS_SEC, clamp, seg, lerp, eio, rnd, fg, cue } from '../core.js';
import { canvas } from '../engine/cel.js';
import { DUSK, blitPlate } from '../st_cel.js';
import { SPY, piece, circ, curioLogo, CURIO } from '../st_spy.js';

const T0 = VOICE_END, T1 = DUR;
const FILM_TITLE = ['THE $1.6 BILLION', 'COMEBACK'];   // the episode's story title, two lines
const BRAND = 'CURIOSAURUS', TAGLINE = 'Curious about everything';
const COL = 140, COLW = 900;
const GOLD = '#e8b23a', CREAM = '#f1e6c8', SOFT = 'rgba(241,230,200,.82)';
const HEAD = "Impact, 'Arial Black', sans-serif", BODY = "Bahnschrift, 'Segoe UI', sans-serif";

// [role, first line (the credited name or fact, set large), ...the joke lines]
const CREDITS = [
  ['Written, Directed & Rewritten by', 'Muntajir', 'Human creativity. Artificial deadlines.'],
  ['Head of Quality Control', 'Muntajir', 'The AI said it was perfect. He disagreed.'],
  ['Research Department', '15 sources · 5 facts corrected', 'Fixed before the internet could fix them for us.'],
  ['The B-Nut', 'Itself', 'Blamed for everything. Finally gets a starring credit.'],
  ['Cowboy Dummy', 'Unpaid. Uninsured.', 'Still the bravest passenger on the programme.'],
  ['Special Thanks', 'To everyone who stuck around until the very end.', 'You have passed the Turing test.'],
];

// static pages, no scrolling (scrolling text judders at 24 fps): a title page, four pages of two credits, the logo
const PAGES = [['title'], [0, 1], [2, 3], [4], [5], ['logo']];
const PAGE = (CREDITS_SEC - 1.2) / PAGES.length, FADE = .45;
const F = { role: `36px ${HEAD}`, name: `68px ${HEAD}`, joke: `36px ${BODY}` };

// the background, painted once: the dusk sky dimmed, a faint horizon glow
const [bg, bgg] = canvas(W, H);
blitPlate(bgg, DUSK, 'c', 0, 0, 1.0);
bgg.fillStyle = 'rgba(14,10,26,.58)'; bgg.fillRect(0, 0, W, H);
const col = bgg.createLinearGradient(0, 0, 1350, 0); col.addColorStop(0, 'rgba(12,10,16,.86)'); col.addColorStop(.72, 'rgba(12,10,16,.80)'); col.addColorStop(1, 'rgba(12,10,16,0)');
bgg.fillStyle = col; bgg.fillRect(0, 0, 1350, H);

function scene(g, t) {
  const u = t - T0;
  g.drawImage(bg, 0, 0);
  // stars, slowly twinkling, only over the sky on the right
  for (let i = 0; i < 90; i++) { const x = 1200 + rnd(i) * 720, yy = rnd(i + 7) * 620, a = .25 + .35 * (.5 + .5 * Math.sin(u * (.6 + rnd(i + 3)) + i)); g.fillStyle = `rgba(255,244,220,${a})`; g.fillRect(x, yy, 2, 2); }
  // the sun, low and dim, sinking a little through the roll
  const sy = 700;
  g.save(); g.translate(0, sy); g.globalAlpha = .55; piece(g, 'cr_sun2', circ(1560, 0, 230, 110), SPY.red, { gap: SPY.redD }); g.restore();
  // ground, tower and the caught ship, cut paper in ink, drifting very slightly
  const dx = 0;
  g.save(); g.translate(dx, 0);
  piece(g, 'cr_ground', () => [[-40, 940], [400, 932], [900, 945], [1300, 930], [1700, 938], [2000, 932], [2000, 1100], [-40, 1100]], SPY.ink, { gap: SPY.ink });
  piece(g, 'cr_tower', () => [[1660, 940], [1660, 250], [1715, 250], [1715, 940]], SPY.ink, {});
  for (let k = 0; k < 9; k++) piece(g, 'cr_rung' + k, () => [[1668, 290 + k * 68], [1707, 290 + k * 68], [1707, 300 + k * 68], [1668, 300 + k * 68]], SPY.redD, {});
  piece(g, 'cr_arm1', () => [[1660, 520], [1450, 505], [1450, 528], [1660, 540]], SPY.ink, {});
  piece(g, 'cr_arm2', () => [[1660, 560], [1450, 572], [1450, 595], [1660, 580]], SPY.ink, {});
  piece(g, 'cr_ship', () => [[1505, 330], [1520, 290], [1535, 330], [1540, 690], [1575, 735], [1575, 760], [1465, 760], [1465, 735], [1500, 690]], SPY.ink, {});
  g.restore();
  // a faint warm band along the horizon, kept low and away from the text column
  const hz = g.createRadialGradient(1600, 935, 0, 1600, 935, 420); hz.addColorStop(0, 'rgba(255,170,80,.26)'); hz.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = hz; g.fillRect(1170, 510, 860, 430);
}

function page(g, p) {
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if (p[0] === 'title') {
    g.font = `110px ${HEAD}`; g.fillStyle = CREAM; g.fillText(FILM_TITLE[0], COL, 470); g.fillText(FILM_TITLE[1], COL, 590);
    g.font = `44px ${BODY}`; g.fillStyle = GOLD; g.fillText('A Curiosaurus Film', COL, 670); return;
  }
  if (p[0] === 'logo') {
    curioLogo(g, COL + 90, 520, 95, -1, 0);
    g.font = `110px ${HEAD}`; g.fillStyle = CREAM; g.fillText(BRAND, COL + 220, 560);
    g.font = `44px ${BODY}`; g.fillStyle = GOLD; g.fillText(TAGLINE, COL + 226, 630); return;
  }
  p.forEach((k, i) => {
    const [role, name, joke] = CREDITS[k], y = (p.length === 1 ? 470 : 330) + i * 330;
    g.font = F.role; g.fillStyle = GOLD; g.fillText(role.toUpperCase(), COL, y);
    g.font = name.length > 22 ? `52px ${HEAD}` : F.name; g.fillStyle = CREAM; g.fillText(name, COL, y + 80);
    g.font = F.joke; g.fillStyle = SOFT; g.fillText(joke, COL, y + 135);
  });
}

function roll(g, t) {
  const u = Math.max(0, t - T0 - .6), n = Math.min(PAGES.length - 1, Math.floor(u / PAGE)), k = u - n * PAGE;
  const last = n === PAGES.length - 1;
  const a = Math.min(clamp(k / FADE), last ? 1 : clamp((PAGE - k) / FADE));
  g.globalAlpha = a; page(g, PAGES[n]); g.globalAlpha = 1;
}

cue(T0 + .05, 'music:credits');

export const act = {
  name: 'Credits', t0: T0, t1: T1 + 1,
  render(t) {
    const g = fg; g.setTransform(1, 0, 0, 1, 0, 0);
    scene(g, t); roll(g, t);
    const fin = seg(t, T0, T0 + .8); if (fin < 1) { g.fillStyle = `rgba(0,0,0,${1 - fin})`; g.fillRect(0, 0, W, H); }
    const fout = seg(t, DUR - .8, DUR - 1 / 24); if (fout > 0) { g.fillStyle = `rgba(0,0,0,${fout})`; g.fillRect(0, 0, W, H); }
    return 'flat';
  },
};
