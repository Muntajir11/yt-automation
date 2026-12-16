// Acts 2-3: frames() that keep every visible text/card inside title-safe (x 96-1824, y 54-1026) during each punch.
// For each framing it seeks the timeline, measures the visible text in the act's scenes at rest, then moves the punch
// origin as little as possible (and lowers the zoom only if moving is not enough). Call it after all other tweens.
window.__fitFrames = window.__fitFrames || function (list, until, sceneSel) {
  const X0 = 96, Y0 = 54, X1 = 1824, Y1 = 1026;
  const els = [...document.querySelectorAll(sceneSel)].flatMap(sc => [...sc.querySelectorAll('*')])
    .filter(el => el.tagName.toLowerCase() === 'text' || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const lay = ['#midL', '#midP', '#world'].map(s => document.querySelector(s));
  const up = []; for (let n = lay[0].parentElement; n && n !== document.body; n = n.parentElement) up.push(n);   // the runtime keeps clips hidden at init
  const measure = t => {
    tl.seek(t, false); const keep = lay.map(e => e.style.transform); lay.forEach(e => { e.style.transform = 'none'; });
    const keepUp = up.map(e => e.style.cssText); up.forEach(e => { e.style.visibility = 'visible'; e.style.opacity = '1'; e.style.display = 'block'; });
    const R = document.querySelector('#root').getBoundingClientRect(); let u = null;
    for (const el of els) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      // clipped to safe: a thing sliding in from off-screen must not force a zoom-out
      const b = [Math.max(X0, r.left - R.left), Math.max(Y0, r.top - R.top), Math.min(X1, r.right - R.left), Math.min(Y1, r.bottom - R.top)];
      if (b[2] <= b[0] || b[3] <= b[1]) continue;
      u = u ? [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])] : b;
    }
    lay.forEach((e, i) => { e.style.transform = keep[i]; }); up.forEach((e, i) => { e.style.cssText = keepUp[i]; }); return u;
  };
  const span = (lo, hi, s, a0, a1) => [(a1 * s - hi) / (s - 1), (a0 * s - lo) / (s - 1)];   // origins that keep [a0,a1] inside [lo,hi] at scale s
  list.forEach((f, i) => {
    let [t0, s0, s1, ox = '50% 50%', rot = 0] = f; const t1 = i + 1 < list.length ? list[i + 1][0] : until;
    let u = null;
    for (let t = t0 + .1; t < t1 - .03; t += .45) { const m = measure(t); if (m) u = u ? [Math.min(u[0], m[0]), Math.min(u[1], m[1]), Math.max(u[2], m[2]), Math.max(u[3], m[3])] : m; }
    const m = measure(t1 - .04); if (m) u = u ? [Math.min(u[0], m[0]), Math.min(u[1], m[1]), Math.max(u[2], m[2]), Math.max(u[3], m[3])] : m;
    const cap = s1 > 1.2 && s1 < 1.7 ? .2 / (Math.max(s0, s1) - 1) : 1;   // punches top out at 1.2; the camera rush (>1.7) keeps its move
    if (cap < 1) { s0 = 1 + (s0 - 1) * cap; s1 = 1 + (s1 - 1) * cap; }
    const o = ox.split(' ').map((v, k) => parseFloat(v) / 100 * (k ? 1080 : 1920));
    const smax = Math.max(s0, s1); let s = smax, ox2 = o[0], oy2 = o[1], rot2 = rot;
    if (u && smax > 1.001) {
      const mg = 14 + Math.abs(rot) * 18;   // the Dutch tilt and the handheld float
      for (; s > 1.001; s -= .01) {
        const [xl, xh] = span(X0 + mg, X1 - mg, s, u[0], u[2]), [yl, yh] = span(Y0 + mg, Y1 - mg, s, u[1], u[3]);
        if (xl <= xh && yl <= yh) { ox2 = Math.min(xh, Math.max(xl, o[0])); oy2 = Math.min(yh, Math.max(yl, o[1])); break; }
      }
      if (s <= 1.001) { s = 1; rot2 = 0; }   // no room to punch: hold the frame level too
    }
    const k = smax > 1.001 ? (s - 1) / (smax - 1) : 1;
    frame(t0, t1 - t0, 1 + (s0 - 1) * k, 1 + (s1 - 1) * k, `${ox2.toFixed(0)}px ${oy2.toFixed(0)}px`, rot2);
  });
  tl.seek(0, false);
};
