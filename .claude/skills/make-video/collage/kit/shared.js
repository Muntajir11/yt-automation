// Shared helpers for every act (the pilot-v4 camera, captions, puppets and transitions). All times are film seconds.
const F = 1 / 24;
const tl = gsap.timeline({ paused: true });
let seed = 2727; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);   // seeded, never Math.random
const on = (s, t) => tl.set(s, { autoAlpha: 1 }, t), off = (s, t) => tl.set(s, { autoAlpha: 0 }, t);
// a scene (layer 1) and its environment plate (layer 0) are on screen over [a, b)
const shot = (scene, plate, a, b) => { on(scene, a); off(scene, b); if (plate) { on(plate, a); off(plate, b); } };
const flash = (t, a = .8) => { tl.set('#flash', { autoAlpha: a }, t); tl.set('#flash', { autoAlpha: 0 }, t + 2 * F); };
const shake = (t, a = 12) => { [[a, -a * .6], [-a * .7, a * .5], [a * .4, -a * .3], [0, 0]].forEach(([x, y], i) => tl.set('#world', { x, y }, t + i * F)); };
// punch captions: 2-4 words, back.out(1.7), gone cleanly at t1 (no ghosts)
const cap = (id, t0, t1, mid = false) => { tl.fromTo(id, { autoAlpha: 0, scale: mid ? 1.5 : 1.35 }, { autoAlpha: 1, scale: 1, duration: 5 * F, ease: 'back.out(1.7)', immediateRender: false }, t0); off(id, t1); };
// something slams into frame with a snappy arc; hide it first with hidden(id)
const hidden = (...ids) => tl.set(ids.join(','), { autoAlpha: 0 }, 0);
const pop = (id, t, from = {}) => tl.fromTo(id, { autoAlpha: 0, scale: 1.6, rotation: -8, ...from }, { autoAlpha: 1, scale: 1, rotation: 0, x: 0, y: 0, duration: 7 * F, ease: 'back.out(2)', immediateRender: false }, t);
const slideIn = (id, t, dx = 0, dy = 0, dur = .24) => tl.fromTo(id, { x: dx, y: dy }, { x: 0, y: 0, duration: dur, ease: 'back.out(1.5)', immediateRender: false }, t);
// puppet life: a hinged head-tilt bob (+-3-4 deg) while a person is on screen; turn = a quick look left/right
const bob = (id, t0, t1, deg = 3.5, per = .42) => { const n = Math.max(1, Math.floor((t1 - t0) / per)); for (let i = 0; i < n; i++) tl.to(id, { rotation: i % 2 ? -deg : deg, duration: per, ease: 'sine.inOut' }, t0 + i * per); tl.to(id, { rotation: 0, duration: .2 }, t0 + n * per); };
const turn = (id, t, dir = 1, deg = 7) => tl.to(id, { rotation: deg * dir, x: 24 * dir, duration: .12, ease: 'power3.out' }, t);
const jitter = (id, t0, frames = 20, ax = 8, ay = 6) => { for (let i = 0; i < frames; i++) tl.set(id, { x: (rnd() - .5) * 2 * ax, y: (rnd() - .5) * 2 * ay }, t0 + i * F); tl.set(id, { x: 0, y: 0 }, t0 + frames * F); };
// framing: a continuous drift inside every shot; punches tilt for a Dutch angle; layer 0 moves 0.4x, the foreground 1.4x.
// Call frame() back to back so every moment of the film is covered by exactly one framing (no overlaps).
const frame = (t, dur, s0, s1, ox = '50% 50%', rot = 0) => {
  tl.fromTo('#midL', { scale: s0, rotation: rot, transformOrigin: ox }, { scale: s1, rotation: rot, duration: dur, ease: 'none', immediateRender: false }, t);
  tl.fromTo('#bgL', { scale: 1 + (s0 - 1) * .4, rotation: rot * .4 }, { scale: 1 + (s1 - 1) * .4, rotation: rot * .4, duration: dur, ease: 'none', immediateRender: false }, t);
  tl.fromTo('#fgL', { scale: 1 + (s0 - 1) * 1.4 }, { scale: 1 + (s1 - 1) * 1.4, duration: dur, ease: 'none', immediateRender: false }, t); };
// frames(list): [[time, s0, s1, origin, rot], ...] back to back, each lasting until the next one, the last until `until`
const frames = (list, until) => list.forEach((f, i) => frame(f[0], (i + 1 < list.length ? list[i + 1][0] : until) - f[0], f[1], f[2], f[3] || '50% 50%', f[4] || 0));
const whip = (t, dir = 1) => { tl.fromTo('#world', { x: 0 }, { x: -380 * dir, duration: 3 * F, ease: 'power2.in', immediateRender: false }, t - 3 * F);
  tl.fromTo('#world', { x: 380 * dir }, { x: 0, duration: 4 * F, ease: 'power2.out', immediateRender: false }, t);
  tl.set('#streak', { autoAlpha: 1 }, t - 3 * F); tl.set('#streak', { autoAlpha: 0 }, t + 4 * F); };
// a highlighter wipe over a .hl span, timed to the spoken words
const highlight = (id, t, dur = .8) => tl.to(id, { backgroundSize: '100% 72%', duration: dur, ease: 'power1.inOut' }, t);
// letters revealed one by one (spans with class .ch)
const typeOn = (sel, t, per = .08) => document.querySelectorAll(sel).forEach((el, i) => tl.set(el, { opacity: 1 }, t + i * per));
// the impact frame: everything behind goes dark, the headline owns the screen
const impact = (capId, t0, t1) => { on('#impact', t0 - .05); cap(capId, t0, t1, true); off('#impact', t1);
  tl.fromTo(capId, { scale: 1 }, { scale: 1.12, duration: t1 - (t0 + 5 * F), ease: 'none', immediateRender: false }, t0 + 5 * F);
  const n = Math.floor((t1 - t0 - .2) / .22); for (let i = 0; i < n; i++) tl.set('#impact', { opacity: i % 2 ? .78 : .9 }, t0 + .2 + i * .22); };
// VHS rewind through a list of [scene, plate] pairs between r0 and r1
const rewind = (r0, r1, pairs) => { on('#rew', r0); on('#osd', r0); on('#trk1', r0); on('#trk2', r0);
  pairs.forEach(([s, p], i) => { const a = r0 + i * (r1 - r0) / pairs.length, b = a + (r1 - r0) / pairs.length; on(s, a); off(s, b); if (p) { on(p, a); off(p, b); } });
  for (let i = 0; i < 12; i++) { const t = r0 + i * (r1 - r0) / 12; tl.set('#world', { x: (i % 2 ? -1 : 1) * (10 + i * 4), skewX: i % 2 ? 3 : -3 }, t);
    tl.set('#trk1', { y: (i * 137) % 500 - 200 }, t); tl.set('#trk2', { y: (i * 91) % 300 - 100 }, t); }
  tl.set('#world', { x: 0, skewX: 0 }, r1); off('#rew', r1); off('#osd', r1); off('#trk1', r1); off('#trk2', r1); };
// handheld float on every shot (foreground 1.4x, background 0.4x), drifting lights, film grain
for (let t = 0; t < END - .6; t += .55) { const x = (rnd() - .5) * 7, y = (rnd() - .5) * 6;
  tl.to('#midP', { x, y, duration: .55, ease: 'sine.inOut' }, t); tl.to('#bgP', { x: x * .4, y: y * .4, duration: .55, ease: 'sine.inOut' }, t);
  tl.to('#fgP', { x: x * 1.4, y: y * 1.4, duration: .55, ease: 'sine.inOut' }, t); }
tl.to('#fgL', { x: -400, duration: END, ease: 'none' }, 0);
tl.to('#grain', { x: 160, y: 120, duration: END, ease: `steps(${Math.round(END * 24)})` }, 0);
// DISNEY'S ACCOUNTANT: states from every act's hud(): face (0 calm, 1 sweating, 2 panicking, 3 critical, 4 flatlined),
// BPM (a number, or 'FLAT'), the status word, and an optional label shown under the pill for a few seconds
const bpmObj = { v: 72 };
function hudStates(list) {
  tl.set('.av', { autoAlpha: 0 }, 0);
  list.forEach((s, i) => {
    if (s.av !== undefined) [0, 1, 2, 3, 4].forEach(k => tl.set('#av' + k, { autoAlpha: k === s.av ? 1 : 0 }, s.t));
    if (s.st) tl.set('#st', { textContent: s.st }, s.t);
    if (s.bpm === 'FLAT') { tl.set('#ekg', { autoAlpha: 0 }, s.t); tl.set('#ekgflat', { autoAlpha: 1 }, s.t); tl.set('#bpm', { innerHTML: '---<small> FLAT</small>' }, s.t); }
    else if (typeof s.bpm === 'number') {
      if (i) tl.to(bpmObj, { v: s.bpm, duration: .4, ease: 'power2.out', onUpdate: () => { const e = document.querySelector('#bpm'); if (e.firstChild) e.firstChild.nodeValue = Math.round(bpmObj.v); } }, s.t);
      if (i) tl.fromTo('#hud', { rotation: -3 }, { rotation: 0, duration: .3, ease: 'elastic.out(1.2,.3)', immediateRender: false }, s.t);
    }
    if (s.label) { tl.set('#hudlab', { textContent: s.label }, s.t); tl.fromTo('#hudlab', { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: .2, immediateRender: false }, s.t); off('#hudlab', s.t + (s.labelFor || 3.2)); }
  });
  tl.set('#hudlab', { autoAlpha: 0 }, 0);
}
tl.to('#ekg', { x: -1800, duration: END, ease: 'none' }, 0);
