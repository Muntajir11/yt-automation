// The full film: each act is a module with { name, t0, t1, render(t) -> 'gl' | 'flat' }. Acts run in order on one
// clock (the voice), so render(t) picks the act whose span holds t. Pure: every frame is a function of t.
import { DUR, glc, flat, fg, sg, EV } from './core.js';
// a broken act shows a red error card over its own span instead of taking the whole film down
const loaded = await Promise.all(__ACTS__.map((m) => import(m).then((x) => x.act, (e) => ({ err: m + ': ' + e.message }))));
const errs = loaded.filter((a) => a.err); window.ACT_ERRORS = errs.map((a) => a.err);
const ACTS = loaded.filter((a) => a && !a.err).sort((a, b) => a.t0 - b.t0);
function errorCard(t) { const g = flat.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#400'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = '#fff'; g.font = '32px Consolas'; (window.ACT_ERRORS.length ? window.ACT_ERRORS : ['no act covers t=' + t.toFixed(2)]).forEach((e, i) => g.fillText(e.slice(0, 110), 40, 80 + i * 44)); return 'flat'; }
window.DUR = DUR;
window.ACTS = ACTS.map((a) => ({ name: a.name, t0: a.t0, t1: a.t1 }));
window.render = (t) => {
  const a = ACTS.find((x) => t >= x.t0 && t < x.t1) || (t >= DUR - 1e-6 && ACTS.find((x) => x.t1 >= DUR));
  fg.reset(); sg.reset();   // no canvas state (textAlign, transform, alpha...) may leak from the last frame or act
  const where = a ? a.render(t) : errorCard(t);
  glc.style.visibility = where === 'gl' ? 'visible' : 'hidden';
  flat.style.visibility = where === 'gl' ? 'hidden' : 'visible';
};
window.EV = EV;
document.fonts.ready.then(() => { window.render(0); window.READY = true; });
