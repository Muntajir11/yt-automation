// Shared timing, maths and canvases for the whole film. Lines are numbered across the whole script (Act 1 = 1-12).
import { VOICE } from './voice.js';
import { canvas, hash } from './engine/cel.js';
import { makePost } from './engine/post.js';
export const W = 1920, H = 1080;
export const L = VOICE.lines;
export const ls = (n) => L[n - 1].startSec, le = (n) => L[n - 1].endSec;
const norm = (q) => q.text.toLowerCase().replace(/[^a-z0-9]/g, '');
/** start of word m in line n (exact match first, else prefix); k = which occurrence, 1-based */
export const w = (n, m, k = 1) => { const ws = L[n - 1].words; let hits = ws.filter((q) => norm(q) === m); if (!hits.length) hits = ws.filter((q) => norm(q).startsWith(m)); const x = hits[k - 1]; if (!x) throw new Error(`line ${n}: no "${m}" #${k}`); return x.startSec; };
export const VOICE_END = Math.ceil(VOICE.durationSec * 24) / 24;   // the narration's end: Act 11's end card
export const CREDITS_SEC = 26;                                       // the credit roll after it
export const DUR = VOICE_END + CREDITS_SEC;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, x) => a + (b - a) * x;
export const eio = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eo = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const back = (x, s = 2.2) => { x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s); };
export const twos = (t) => Math.floor(t * 12) / 12;   // cels move on twos (12 fps); camera and light stay on ones
export const rnd = (i) => hash(i * 1.37 + 0.11);
export const glc = document.getElementById('gl'), flat = document.getElementById('flat');
export const fg = flat.getContext('2d');
export const post = makePost(glc);
export const [sc, sg] = canvas(W, H);   // cel colour picture (goes through the tape/CRT post pass)
export const [gw, gg] = canvas(W, H);   // cel emitters only (backlit light)
/** sound and cue events for the mixer */
export const EV = [];
export const cue = (t, type, extra = {}) => { EV.push({ t, type, ...extra }); return t; };
