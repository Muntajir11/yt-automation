/**
 * The Library / Publish / Connections part of the dashboard (vanilla HTML, CSS and JS, no CDN).
 * Written with String.raw so the page script can use normal escapes; it must not contain backticks or "${".
 * Everything lives under .lx so the older Runs view's global styles do not leak in.
 */

export const LIBRARY_CSS = String.raw`
:root {
  --lx-bg: #f6f3ec; --lx-surface: #ffffff; --lx-sunken: #efebe2; --lx-line: #e3ddd0; --lx-line-strong: #cfc7b6;
  --lx-ink: #1f2933; --lx-soft: #5b6470; --lx-faint: #8a919a;
  --lx-accent: #e4572e; --lx-accent-ink: #ffffff; --lx-accent-soft: #fde7df;
  --lx-ok: #15803d; --lx-ok-soft: #e3f4e8; --lx-warn: #a16207; --lx-warn-soft: #fdf3d7; --lx-err: #b42318; --lx-err-soft: #fde8e6;
  --lx-run: #1d4ed8; --lx-run-soft: #e4ecfd;
  --lx-yt: #e11d2a; --lx-ig: #c2307a; --lx-fb: #1f63d6;
  --lx-radius: 12px; --lx-shadow: 0 1px 2px rgba(31,41,51,.06), 0 4px 16px rgba(31,41,51,.05);
  --lx-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --lx-bg: #15171a; --lx-surface: #1d2024; --lx-sunken: #24282d; --lx-line: #2f343a; --lx-line-strong: #3d434a;
    --lx-ink: #eceae4; --lx-soft: #a7adb4; --lx-faint: #7d848c;
    --lx-accent: #f26b43; --lx-accent-soft: #3a2219; --lx-ok: #4ade80; --lx-ok-soft: #16301f; --lx-warn: #facc15; --lx-warn-soft: #332b10;
    --lx-err: #f87171; --lx-err-soft: #3b1a1a; --lx-run: #93b4ff; --lx-run-soft: #1b2640;
  }
}
body.lx-body { background: var(--lx-bg); color: var(--lx-ink); font-family: var(--lx-sans); }
.lx, .lx * { box-sizing: border-box; }
.lx { font: 14px/1.5 var(--lx-sans); color: var(--lx-ink); }
.lx [hidden] { display: none !important; }
.lx a { color: inherit; }
.lx :focus-visible { outline: 2px solid var(--lx-accent); outline-offset: 2px; }
.lx button, .lx .btn {
  font: 500 13px/1 var(--lx-sans); padding: 9px 14px; border-radius: 9px; border: 1px solid var(--lx-line-strong);
  background: var(--lx-surface); color: var(--lx-ink); cursor: pointer; display: inline-flex; align-items: center; gap: 7px;
  text-decoration: none; transition: background .15s, border-color .15s, transform .05s; white-space: nowrap;
}
.lx button:hover, .lx .btn:hover { background: var(--lx-sunken); }
.lx button:active { transform: translateY(1px); }
.lx button:disabled { opacity: .5; cursor: not-allowed; transform: none; }
.lx button.primary, .lx .btn.primary { background: var(--lx-ink); color: var(--lx-surface); border-color: var(--lx-ink); }
.lx button.primary:hover { filter: brightness(1.15); background: var(--lx-ink); }
.lx button.accent { background: var(--lx-accent); color: var(--lx-accent-ink); border-color: var(--lx-accent); }
.lx button.accent:hover { filter: brightness(1.06); background: var(--lx-accent); }
.lx button.ghost { background: transparent; border-color: transparent; color: var(--lx-soft); }
.lx button.ghost:hover { background: var(--lx-sunken); color: var(--lx-ink); }
.lx button.sm { padding: 6px 10px; font-size: 12px; border-radius: 8px; }
.lx label { display: block; margin: 0; color: var(--lx-ink); font-size: 13px; }
.lx input[type=text], .lx input[type=number], .lx textarea {
  width: 100%; font: 14px/1.5 var(--lx-sans); padding: 9px 11px; border-radius: 9px; border: 1px solid var(--lx-line-strong);
  background: var(--lx-surface); color: var(--lx-ink); transition: border-color .15s, box-shadow .15s;
}
.lx textarea { resize: vertical; min-height: 90px; }
.lx input:focus, .lx textarea:focus { outline: none; border-color: var(--lx-accent); box-shadow: 0 0 0 3px var(--lx-accent-soft); }
.lx input[type=checkbox], .lx input[type=radio] { width: 16px; height: 16px; accent-color: var(--lx-accent); padding: 0; flex: none; }

/* top bar */
.lx-top { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 22px; padding: 12px 24px;
  background: color-mix(in srgb, var(--lx-bg) 88%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--lx-line); }
.lx-brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; letter-spacing: -.01em; }
.lx-mark { width: 30px; height: 30px; border-radius: 50%; background: var(--lx-accent); color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 17px; box-shadow: inset 0 0 0 3px rgba(255,255,255,.35); }
.lx-nav { display: flex; gap: 4px; background: var(--lx-sunken); padding: 4px; border-radius: 11px; }
.lx-nav a { padding: 7px 14px; border-radius: 8px; text-decoration: none; color: var(--lx-soft); font-weight: 500; font-size: 13px; }
.lx-nav a[aria-current=page] { background: var(--lx-surface); color: var(--lx-ink); box-shadow: var(--lx-shadow); }
.lx-pills { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
.lx-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--lx-soft); padding: 5px 10px; border: 1px solid var(--lx-line); border-radius: 999px; background: var(--lx-surface); text-decoration: none; }
.lx-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--lx-faint); }
.lx-dot.on { background: var(--lx-ok); box-shadow: 0 0 0 3px var(--lx-ok-soft); }
.lx-dot.half { background: var(--lx-warn); }
@media (max-width: 760px) { .lx-top { flex-wrap: wrap; gap: 10px; padding: 10px 14px; } .lx-pills { margin-left: 0; } }

.lx-page { max-width: 1320px; margin: 0 auto; padding: 26px 24px 80px; }
.lx-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.lx-head h1 { font-size: 26px; line-height: 1.15; letter-spacing: -.02em; margin: 0; }
.lx-sub { color: var(--lx-soft); margin: 4px 0 0; font-size: 14px; }
.lx-seg { display: inline-flex; gap: 2px; background: var(--lx-sunken); padding: 3px; border-radius: 10px; }
.lx-seg button { border: none; background: transparent; padding: 7px 12px; color: var(--lx-soft); }
.lx-seg button[aria-pressed=true] { background: var(--lx-surface); color: var(--lx-ink); box-shadow: var(--lx-shadow); }

/* library grid */
.lx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 18px; }
.lx-card { background: var(--lx-surface); border: 1px solid var(--lx-line); border-radius: var(--lx-radius); overflow: hidden; box-shadow: var(--lx-shadow);
  display: flex; flex-direction: column; text-decoration: none; color: inherit; transition: transform .15s, box-shadow .15s, border-color .15s; }
.lx-card:hover { transform: translateY(-2px); border-color: var(--lx-line-strong); box-shadow: 0 2px 4px rgba(31,41,51,.06), 0 12px 28px rgba(31,41,51,.09); }
.lx-thumb { aspect-ratio: 16/9; background: var(--lx-sunken) center/cover no-repeat; position: relative; display: grid; place-items: center; color: var(--lx-faint); font-size: 12px; }
.lx-epno { position: absolute; left: 10px; top: 10px; background: rgba(20,20,22,.78); color: #fff; font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 6px; letter-spacing: .02em; }
.lx-card-body { padding: 13px 14px 14px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.lx-card-title { font-weight: 600; font-size: 15px; line-height: 1.35; margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lx-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; }
.lx-chip { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 500; padding: 4px 8px 4px 6px; border-radius: 999px; border: 1px solid var(--lx-line); color: var(--lx-soft); background: var(--lx-surface); }
.lx-chip svg { width: 13px; height: 13px; flex: none; }
.lx-chip.posted { background: var(--lx-ok-soft); border-color: transparent; color: var(--lx-ok); }
.lx-chip.failed, .lx-chip.interrupted { background: var(--lx-err-soft); border-color: transparent; color: var(--lx-err); }
.lx-chip.running, .lx-chip.processing { background: var(--lx-run-soft); border-color: transparent; color: var(--lx-run); }
.lx-chip.unavailable { border-style: dashed; color: var(--lx-faint); }
.lx-empty { text-align: center; padding: 70px 20px; color: var(--lx-soft); border: 1px dashed var(--lx-line-strong); border-radius: var(--lx-radius); }

/* detail */
.lx-back { display: inline-flex; align-items: center; gap: 6px; color: var(--lx-soft); text-decoration: none; font-size: 13px; margin-bottom: 12px; }
.lx-back:hover { color: var(--lx-ink); }
.lx-detail { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 24px; align-items: start; }
@media (max-width: 1100px) { .lx-detail { grid-template-columns: 1fr; } }
.lx-stage { position: sticky; top: 78px; display: flex; flex-direction: column; gap: 12px; }
@media (max-width: 1100px) { .lx-stage { position: static; } }
.lx-player { background: #0e0f11; border-radius: var(--lx-radius); overflow: hidden; display: grid; place-items: center; }
.lx-player video { width: 100%; display: block; max-height: 70vh; background: #0e0f11; }
.lx-player.vertical video { width: auto; height: min(70vh, 640px); max-width: 100%; }
.lx-thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.lx-thumbs figure { margin: 0; }
.lx-thumbs img { width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: 8px; border: 1px solid var(--lx-line); display: block; }
.lx-thumbs figcaption { font-size: 11px; color: var(--lx-faint); margin-top: 3px; }
.lx-panel { background: var(--lx-surface); border: 1px solid var(--lx-line); border-radius: var(--lx-radius); box-shadow: var(--lx-shadow); }
.lx-tabs { display: flex; gap: 2px; padding: 6px; border-bottom: 1px solid var(--lx-line); overflow-x: auto; }
.lx-tab { border: none !important; background: transparent !important; padding: 9px 12px !important; border-radius: 8px !important; color: var(--lx-soft) !important; font-weight: 500; }
.lx-tab[aria-selected=true] { background: var(--lx-sunken) !important; color: var(--lx-ink) !important; }
.lx-tab .lx-dot { width: 7px; height: 7px; }
.lx-tabpanel { padding: 20px; display: flex; flex-direction: column; gap: 18px; }
.lx-section { display: flex; flex-direction: column; gap: 12px; }
.lx-section + .lx-section { border-top: 1px solid var(--lx-line); padding-top: 18px; }
.lx-section h3 { margin: 0; font-size: 15px; display: flex; align-items: center; gap: 8px; }
.lx-field { display: flex; flex-direction: column; gap: 6px; }
.lx-field-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.lx-field-top label { font-weight: 600; font-size: 13px; }
.lx-counter { font-size: 12px; color: var(--lx-faint); font-variant-numeric: tabular-nums; }
.lx-counter.near { color: var(--lx-warn); } .lx-counter.over { color: var(--lx-err); font-weight: 600; }
.lx-fieldbar { display: flex; gap: 6px; align-items: center; min-height: 18px; flex-wrap: wrap; }
.lx-edited { font-size: 11px; color: var(--lx-accent); font-weight: 600; }
.lx-issue { font-size: 12px; padding: 6px 9px; border-radius: 7px; }
.lx-issue.warn { background: var(--lx-warn-soft); color: var(--lx-warn); }
.lx-issue.fail { background: var(--lx-err-soft); color: var(--lx-err); }
.lx-banner { border-radius: 10px; padding: 11px 13px; font-size: 13px; display: flex; gap: 10px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
.lx-banner.posted { background: var(--lx-ok-soft); color: var(--lx-ok); }
.lx-banner.failed, .lx-banner.interrupted { background: var(--lx-err-soft); color: var(--lx-err); }
.lx-banner.running, .lx-banner.processing { background: var(--lx-run-soft); color: var(--lx-run); }
.lx-banner.info { background: var(--lx-sunken); color: var(--lx-soft); }
.lx-banner a { font-weight: 600; }
.lx-progress { height: 6px; background: var(--lx-surface); border-radius: 999px; overflow: hidden; width: 100%; margin-top: 8px; }
.lx-progress > i { display: block; height: 100%; background: currentColor; border-radius: 999px; transition: width .4s ease; }
.lx-checks { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 6px; }
.lx-check { font-size: 12px; padding: 7px 9px; border-radius: 8px; background: var(--lx-sunken); display: flex; gap: 7px; align-items: flex-start; }
.lx-check b { font-weight: 600; display: block; }
.lx-check .sym { font-weight: 700; width: 14px; flex: none; }
.lx-check.pass .sym { color: var(--lx-ok); } .lx-check.warn .sym { color: var(--lx-warn); } .lx-check.fail .sym { color: var(--lx-err); }
.lx-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.lx-hint { font-size: 12px; color: var(--lx-soft); }
.lx-pickthumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.lx-pickthumbs label { position: relative; cursor: pointer; }
.lx-pickthumbs input { position: absolute; opacity: 0; }
.lx-pickthumbs img { width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: 8px; border: 2px solid transparent; display: block; }
.lx-pickthumbs input:checked + img { border-color: var(--lx-accent); }
.lx-pickthumbs input:focus-visible + img { outline: 2px solid var(--lx-accent); outline-offset: 2px; }
.lx-opt { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.lx-saved { font-size: 12px; color: var(--lx-faint); }
.lx-tag { font-size: 11px; font-weight: 600; padding: 3px 7px; border-radius: 6px; background: var(--lx-sunken); color: var(--lx-soft); }
.lx-tag.ok { background: var(--lx-ok-soft); color: var(--lx-ok); } .lx-tag.bad { background: var(--lx-err-soft); color: var(--lx-err); }

/* connections */
.lx-conn { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; }
.lx-conn .lx-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.lx-conn h2 { margin: 0; font-size: 17px; display: flex; align-items: center; gap: 9px; }
.lx-conn ol { margin: 0; padding-left: 20px; color: var(--lx-soft); display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.lx-code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; background: var(--lx-sunken); padding: 3px 6px; border-radius: 6px; word-break: break-all; }
.lx-kv { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; font-size: 13px; }
.lx-kv dt { color: var(--lx-soft); } .lx-kv dd { margin: 0; font-weight: 500; }

/* dialog */
.lx-dialog { border: none; border-radius: 16px; padding: 0; width: min(760px, 94vw); background: var(--lx-surface); color: var(--lx-ink); box-shadow: 0 24px 80px rgba(0,0,0,.35); }
.lx-dialog::backdrop { background: rgba(15,17,20,.55); backdrop-filter: blur(3px); }
.lx-dialog-body { display: grid; grid-template-columns: 220px 1fr; gap: 20px; padding: 22px; }
@media (max-width: 640px) { .lx-dialog-body { grid-template-columns: 1fr; } }
.lx-dialog h2 { margin: 0 0 4px; font-size: 18px; }
.lx-dialog video { width: 100%; border-radius: 10px; background: #000; max-height: 390px; }
.lx-dialog pre { white-space: pre-wrap; font: 13px/1.5 var(--lx-sans); background: var(--lx-sunken); padding: 12px; border-radius: 10px; max-height: 240px; overflow: auto; margin: 0; }
.lx-dialog-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 22px; border-top: 1px solid var(--lx-line); flex-wrap: wrap; }
.lx-toast { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); background: var(--lx-ink); color: var(--lx-surface); padding: 10px 16px; border-radius: 10px; font-size: 13px; z-index: 50; box-shadow: var(--lx-shadow); max-width: 90vw; }
@media (prefers-reduced-motion: reduce) { .lx *, .lx-card { transition: none !important; } }
`

export const LIBRARY_HTML = String.raw`
<div class="lx" id="lx-shell">
  <div class="lx-top">
    <div class="lx-brand"><span class="lx-mark" aria-hidden="true">?</span> YouTube Factory</div>
    <nav class="lx-nav" aria-label="Sections">
      <a href="#/library" data-nav="library">Library</a>
      <a href="#/connections" data-nav="connections">Connections</a>
      <a href="#/runs" data-nav="runs">Pipeline runs</a>
    </nav>
    <div class="lx-pills" id="lx-pills" aria-live="polite"></div>
  </div>
  <section id="view-library" class="lx-page" aria-labelledby="lx-lib-title"></section>
  <section id="view-connections" class="lx-page" hidden></section>
  <dialog id="lx-confirm" class="lx-dialog" aria-labelledby="lx-confirm-title"></dialog>
  <dialog id="lx-photo" class="lx-dialog" aria-labelledby="lx-ph-title"></dialog>
  <div id="lx-toast" class="lx-toast" role="status" hidden></div>
</div>
`

export const LIBRARY_JS = String.raw`
(function () {
  "use strict";
  var ITEMS = ["youtube_video", "youtube_short", "instagram_reel", "facebook_reel", "facebook_video"];
  var LABEL = { youtube_video: "YouTube", youtube_short: "YT Short", instagram_reel: "IG Reel", facebook_reel: "FB Reel", facebook_video: "FB Video" };
  var LONG = { youtube_video: "YouTube video", youtube_short: "YouTube Short", instagram_reel: "Instagram Reel", facebook_reel: "Facebook Reel", facebook_video: "Facebook video" };
  var STATE_TEXT = { idle: "Not posted", running: "Posting", processing: "Processing", interrupted: "Interrupted", posted: "Posted", failed: "Failed", unavailable: "Not available" };
  var GLYPH = {
    yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="var(--lx-yt)"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="var(--lx-ig)" stroke-width="2.2"/><circle cx="12" cy="12" r="4" fill="none" stroke="var(--lx-ig)" stroke-width="2.2"/><circle cx="17.3" cy="6.7" r="1.3" fill="var(--lx-ig)"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--lx-fb)"/><path d="M13.2 19v-6h2l.3-2.4h-2.3V9.2c0-.7.2-1.2 1.2-1.2h1.2V5.9c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.7H9V13h1.8v6z" fill="#fff"/></svg>'
  };
  var GLYPH_OF = { youtube_video: "yt", youtube_short: "yt", instagram_reel: "ig", facebook_reel: "fb", facebook_video: "fb" };

  var S = { view: "", list: null, filter: "all", folder: "", detail: null, format: null, tab: "youtube", media: "video", saving: {}, timers: {}, poll: 0 };

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || "GET", headers: {} };
    if (opts.body !== undefined) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(opts.body); }
    return fetch(path, init).then(function (r) {
      return r.text().then(function (t) {
        var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) { j = { error: t }; }
        if (!r.ok) { var err = new Error(j.error || ("HTTP " + r.status)); err.status = r.status; throw err; }
        return j;
      });
    });
  }
  function toast(msg) {
    var t = $("lx-toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(S.timers.toast); S.timers.toast = setTimeout(function () { t.hidden = true; }, 4200);
  }
  function media(folder, name) { return "/api/library/" + encodeURIComponent(folder) + "/media/" + name; }
  function when(iso) { if (!iso) return ""; var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString(); }
  function itemMap(items) { var m = {}; (items || []).forEach(function (i) { m[i.item] = i; }); return m; }

  // ---------- routing ----------
  function route() {
    var h = location.hash || "#/library";
    var parts = h.replace(/^#\/?/, "").split("/");
    var view = parts[0] || "library";
    if (view !== "library" && view !== "connections" && view !== "runs") view = "library";
    S.view = view;
    window.__dashView = view;
    document.querySelectorAll("[data-nav]").forEach(function (a) { if (a.getAttribute("data-nav") === view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("view-library").hidden = view !== "library";
    $("view-connections").hidden = view !== "connections";
    var runs = $("view-runs"); if (runs) runs.hidden = view !== "runs";
    document.body.classList.toggle("lx-body", view !== "runs");
    if (view === "runs" && window.__runsRefresh) window.__runsRefresh();
    if (view === "library") {
      var folder = parts[1] ? decodeURIComponent(parts[1]) : "";
      if (folder) openDetail(folder); else { S.folder = ""; S.detail = null; loadList(); }
    }
    if (view === "connections") loadConnections();
  }

  // ---------- connection pills ----------
  function renderPills(c) {
    if (!c) return;
    var yt = c.youtube.connected ? "on" : "";
    var fb = c.meta.connected ? "on" : (c.meta.configured ? "half" : "");
    var ig = c.meta.instagramConnected ? "on" : "";
    $("lx-pills").innerHTML =
      '<a class="lx-pill" href="#/connections"><span class="lx-dot ' + yt + '"></span>YouTube</a>' +
      '<a class="lx-pill" href="#/connections"><span class="lx-dot ' + fb + '"></span>Facebook</a>' +
      '<a class="lx-pill" href="#/connections"><span class="lx-dot ' + ig + '"></span>Instagram</a>';
  }

  // ---------- library list ----------
  function loadList() {
    if (!S.list) $("view-library").innerHTML = '<div class="lx-empty">Loading your videos...</div>';
    api("/api/library").then(function (j) { S.list = j; renderPills(j.connections); if (S.view === "library" && !S.folder) renderList(); })
      .catch(function (e) { $("view-library").innerHTML = '<div class="lx-empty">Could not load the library: ' + esc(e.message) + "</div>"; });
  }
  function needsPosting(ep) { return ep.items.some(function (i) { return i.state === "idle"; }); }
  function hasProblem(ep) { return ep.items.some(function (i) { return i.state === "failed" || i.state === "interrupted"; }); }
  function chip(i, compact) {
    var txt = compact ? LABEL[i.item] : LONG[i.item] + ": " + STATE_TEXT[i.state];
    var tip = LONG[i.item] + ": " + STATE_TEXT[i.state] + (i.state === "running" && i.progress ? " " + i.progress.percent + "%" : "") + (i.error ? " (" + i.error + ")" : i.reason ? " (" + i.reason + ")" : "");
    var mark = i.state === "posted" ? " ✓" : i.state === "running" && i.progress ? " " + i.progress.percent + "%" : i.state === "failed" ? " !" : "";
    return '<span class="lx-chip ' + i.state + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + GLYPH[GLYPH_OF[i.item]] + esc(txt) + mark + "</span>";
  }
  function renderList() {
    var eps = S.list.episodes || [];
    var shown = eps.filter(function (e) {
      if (S.filter === "todo") return needsPosting(e);
      if (S.filter === "problems") return hasProblem(e);
      return true;
    });
    var posted = 0; eps.forEach(function (e) { e.items.forEach(function (i) { if (i.state === "posted") posted++; }); });
    var html = '<div class="lx-head"><div><h1 id="lx-lib-title">Library</h1><p class="lx-sub">' + eps.length + " videos · " + posted + ' posts live or uploaded</p></div>' +
      '<div class="lx-seg" role="group" aria-label="Filter">' +
      seg("all", "All") + seg("todo", "Needs posting") + seg("problems", "Problems") + '</div><button type="button" class="primary" id="lx-newphoto">' + GLYPH.fb.replace("<svg", '<svg width="16" height="16"') + "New Facebook post</button></div>";
    if (!shown.length) html += '<div class="lx-empty">' + (eps.length ? "Nothing here with this filter." : "No finished videos yet. Make one with /make-video; it appears here when its upload folder is ready.") + "</div>";
    else {
      html += '<div class="lx-grid">';
      shown.forEach(function (e) {
        var thumb = e.files.thumbnails.length ? "background-image:url('" + media(e.folder, e.files.thumbnails[0]) + "')" : "";
        html += '<a class="lx-card" href="#/library/' + encodeURIComponent(e.folder) + '">' +
          '<div class="lx-thumb" style="' + thumb + '">' + (thumb ? "" : "No thumbnail") + '<span class="lx-epno">EP ' + e.number + "</span></div>" +
          '<div class="lx-card-body"><p class="lx-card-title">' + esc(e.title) + "</p>" +
          '<div class="lx-chips">' + e.items.map(function (i) { return chip(i, true); }).join("") + "</div></div></a>";
      });
      html += "</div>";
    }
    $("view-library").innerHTML = html;
    document.querySelectorAll("[data-filter]").forEach(function (b) { b.onclick = function () { S.filter = b.getAttribute("data-filter"); renderList(); }; });
    $("lx-newphoto").onclick = openPhotoPost;
  }
  function seg(key, text) { return '<button type="button" data-filter="' + key + '" aria-pressed="' + (S.filter === key) + '">' + text + "</button>"; }

  // ---------- detail ----------
  var TABS = [
    { id: "youtube", label: "YouTube", glyph: "yt", items: ["youtube_video", "youtube_short"] },
    { id: "instagram_reel", label: "Instagram Reel", glyph: "ig", items: ["instagram_reel"] },
    { id: "facebook_reel", label: "Facebook Reel", glyph: "fb", items: ["facebook_reel"] },
    { id: "facebook_video", label: "Facebook video", glyph: "fb", items: ["facebook_video"] }
  ];
  var FIELDS = {
    youtube_video: [{ group: "youtube", k: "title", label: "Title", type: "text", max: 100 }, { group: "youtube", k: "description", label: "Description", type: "area", rows: 12, max: 5000 }, { group: "youtube", k: "tags", label: "Tags", type: "tags", max: 500, help: "Comma separated" }],
    youtube_short: [{ group: "youtube", k: "shortTitle", label: "Short title", type: "text", max: 100 }, { group: "youtube", k: "shortDescription", label: "Short description", type: "area", rows: 4, max: 5000 }],
    instagram_reel: [{ group: "instagram_reel", k: "caption", label: "Caption", type: "area", rows: 9, max: 2200, hashtags: true, help: "The first line shows before \"more\". Links are not clickable on Instagram." }],
    facebook_reel: [{ group: "facebook_reel", k: "description", label: "Description", type: "area", rows: 8, max: 2200 }],
    facebook_video: [{ group: "facebook_video", k: "title", label: "Title", type: "text", max: 255 }, { group: "facebook_video", k: "description", label: "Description", type: "area", rows: 12, max: 5000 }]
  };

  function openDetail(folder) {
    var same = S.folder === folder && S.detail;
    S.folder = folder;
    if (!same) { S.detail = null; S.format = null; S.media = "video"; $("view-library").innerHTML = '<div class="lx-empty">Loading...</div>'; }
    return api("/api/library/" + encodeURIComponent(folder)).then(function (d) {
      S.detail = d; renderPills(d.connections);
      if (S.view === "library" && S.folder === folder) { renderDetail(); schedulePoll(); }
      if (!S.format) api("/api/library/" + encodeURIComponent(folder) + "/format").then(function (f) { S.format = f; if (S.folder === folder) renderPanel(); }).catch(function () {});
    }).catch(function (e) {
      $("view-library").innerHTML = '<a class="lx-back" href="#/library">← Library</a><div class="lx-empty">' + esc(e.message) + "</div>";
    });
  }

  function renderDetail() {
    var d = S.detail, s = d.summary, f = s.files;
    var html = '<a class="lx-back" href="#/library">← Library</a>' +
      '<div class="lx-head"><div><p class="lx-sub" style="margin:0 0 4px">Episode ' + s.number + (s.qcPassed === true ? ' · <span class="lx-tag ok">QC passed</span>' : s.qcPassed === false ? ' · <span class="lx-tag bad">QC failed</span>' : "") + "</p>" +
      "<h1>" + esc(s.title) + '</h1></div><div class="lx-chips">' + s.items.map(function (i) { return chip(i, true); }).join("") + "</div></div>" +
      '<div class="lx-detail"><div class="lx-stage">' +
      '<div class="lx-seg" role="group" aria-label="Preview">' +
      (f.video ? '<button type="button" data-media="video" aria-pressed="' + (S.media === "video") + '">Video 16:9</button>' : "") +
      (f.short ? '<button type="button" data-media="short" aria-pressed="' + (S.media === "short") + '">Short 9:16</button>' : "") + "</div>" +
      '<div id="lx-player" class="lx-player"></div>' +
      (f.thumbnails.length ? '<div class="lx-thumbs">' + f.thumbnails.map(function (t, i) { return '<figure><a href="' + media(s.folder, t) + '" target="_blank" rel="noopener"><img src="' + media(s.folder, t) + '" alt="Thumbnail ' + "ABC"[i] + '"></a><figcaption>Thumbnail ' + "ABC"[i] + "</figcaption></figure>"; }).join("") + "</div>" : "") +
      '</div><div class="lx-panel"><div class="lx-tabs" role="tablist" aria-label="Platforms">' +
      TABS.map(function (t) {
        var st = tabState(t);
        return '<button type="button" role="tab" class="lx-tab" id="tab-' + t.id + '" aria-controls="lx-tabpanel" aria-selected="' + (S.tab === t.id) + '" tabindex="' + (S.tab === t.id ? 0 : -1) + '" data-tab="' + t.id + '">' + GLYPH[t.glyph].replace("<svg", '<svg width="15" height="15"') + esc(t.label) + (st ? ' <span class="lx-dot ' + st + '"></span>' : "") + "</button>";
      }).join("") + '</div><div class="lx-tabpanel" id="lx-tabpanel" role="tabpanel"></div></div></div>';
    $("view-library").innerHTML = html;
    if (S.media === "short" && !f.short) S.media = "video";
    if (S.media === "video" && !f.video && f.short) S.media = "short";
    renderPlayer();
    document.querySelectorAll("[data-media]").forEach(function (b) { b.onclick = function () { S.media = b.getAttribute("data-media"); document.querySelectorAll("[data-media]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); renderPlayer(); }; });
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
    tabs.forEach(function (b, idx) {
      b.onclick = function () { selectTab(b.getAttribute("data-tab")); };
      b.onkeydown = function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var n = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; selectTab(n.getAttribute("data-tab")); n.focus();
      };
    });
    renderPanel();
  }
  function tabState(t) {
    var m = itemMap(S.detail.summary.items), states = t.items.map(function (i) { return m[i] ? m[i].state : "idle"; });
    if (states.some(function (s) { return s === "failed" || s === "interrupted"; })) return "half";
    if (states.every(function (s) { return s === "posted"; })) return "on";
    return "";
  }
  function selectTab(id) {
    S.tab = id;
    document.querySelectorAll("[data-tab]").forEach(function (b) { var on = b.getAttribute("data-tab") === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    var want = id === "youtube" ? "video" : id === "facebook_video" ? "video" : "short";
    if (want !== S.media && S.detail.summary.files[want]) { S.media = want; document.querySelectorAll("[data-media]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-media") === want)); }); renderPlayer(); }
    renderPanel();
  }
  function renderPlayer() {
    var p = $("lx-player"); if (!p) return;
    var s = S.detail.summary, name = S.media === "short" ? "short.mp4" : "video.mp4";
    if (!s.files[S.media]) { p.innerHTML = '<div class="lx-empty" style="border:none;color:#aaa">No ' + name + "</div>"; return; }
    p.className = "lx-player" + (S.media === "short" ? " vertical" : "");
    p.innerHTML = '<video controls preload="metadata" playsinline src="' + media(s.folder, name) + '"' + (s.files.thumbnails[0] && S.media === "video" ? ' poster="' + media(s.folder, s.files.thumbnails[0]) + '"' : "") + "></video>";
  }

  function fieldValue(def) {
    var v = S.detail.fields[def.group][def.k];
    return def.type === "tags" ? (v || []).join(", ") : v == null ? "" : String(v);
  }
  function measure(def, value) { return def.type === "tags" ? value.split(",").map(function (x) { return x.trim(); }).filter(Boolean).join(",").length : value.length; }
  function issuesFor(item, k) { return (S.detail.issues[item] || []).filter(function (i) { return i.field === k; }); }
  function renderField(item, def) {
    var id = "f-" + def.group + "-" + def.k, v = fieldValue(def), n = measure(def, v);
    var edited = (S.detail.edited[def.group] || []).indexOf(def.k) >= 0;
    var input = def.type === "area"
      ? '<textarea id="' + id + '" rows="' + (def.rows || 5) + '" data-item="' + item + '" data-group="' + def.group + '" data-k="' + def.k + '" aria-describedby="' + id + '-iss">' + esc(v) + "</textarea>"
      : '<input type="text" id="' + id + '" value="' + esc(v) + '" data-item="' + item + '" data-group="' + def.group + '" data-k="' + def.k + '" data-type="' + def.type + '" aria-describedby="' + id + '-iss">';
    return '<div class="lx-field"><div class="lx-field-top"><label for="' + id + '">' + esc(def.label) + (def.help ? ' <span class="lx-hint" style="font-weight:400">· ' + esc(def.help) + "</span>" : "") + "</label>" +
      '<span class="lx-counter" id="' + id + '-count">' + counterText(def, v, n) + "</span></div>" + input +
      '<div class="lx-fieldbar"><span id="' + id + '-iss" aria-live="polite" style="display:contents">' + issuesHtml(issuesFor(item, def.k)) + "</span>" +
      (edited ? '<span class="lx-edited">Edited</span><button type="button" class="ghost sm" data-reset="' + def.group + "|" + def.k + '">Reset to suggested</button>' : "") +
      '<button type="button" class="ghost sm" data-copy="' + id + '">Copy</button></div></div>';
  }
  function counterText(def, v, n) {
    var t = n + " / " + def.max;
    if (def.hashtags) t = ((v.match(/#[^\s#]+/g) || []).length) + " hashtags · " + t;
    return t;
  }
  function issuesHtml(list) { return list.map(function (i) { return '<span class="lx-issue ' + i.level + '">' + esc(i.message) + "</span>"; }).join(""); }

  function banner(i, extraIdle) {
    if (!i) return "";
    if (i.state === "posted") return '<div class="lx-banner posted"><span>✓ ' + (i.item.indexOf("youtube") === 0 ? "Uploaded (private)" : "Posted") + (i.postedAt ? " · " + esc(when(i.postedAt)) : "") + '<br><small>Editing the text here no longer changes it; edit it on the platform.</small></span>' + (i.url ? '<a href="' + esc(i.url) + '" target="_blank" rel="noopener">Open ↗</a>' : "") + (i.item.indexOf("youtube") === 0 ? '<button type="button" class="ghost sm" data-reupload="' + i.item + '">Re-upload...</button>' : "") + "</div>";
    if (i.state === "running") return '<div class="lx-banner running" style="display:block"><span>' + esc((i.progress && i.progress.message) || "Working") + " · " + ((i.progress && i.progress.percent) || 0) + '%</span><div class="lx-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + ((i.progress && i.progress.percent) || 0) + '"><i style="width:' + ((i.progress && i.progress.percent) || 0) + '%"></i></div></div>';
    if (i.state === "processing") return '<div class="lx-banner processing"><span>' + esc(i.reason || "Processing") + "</span></div>";
    if (i.state === "interrupted") return '<div class="lx-banner interrupted"><span>' + esc(i.reason) + (i.error ? "<br><small>" + esc(i.error) + "</small>" : "") + "</span></div>";
    if (i.state === "failed") return '<div class="lx-banner failed"><span>Failed: ' + esc(i.error || "unknown error") + "</span></div>";
    if (i.state === "unavailable") return '<div class="lx-banner info"><span>' + esc(i.reason || "Not available for this episode") + "</span></div>";
    return extraIdle || "";
  }

  function blockReason(item) {
    var c = S.detail.connections, st = itemMap(S.detail.summary.items)[item];
    if (!st || st.state === "unavailable" || st.state === "posted" || st.state === "running") return "-";
    if (item.indexOf("youtube") === 0 && !c.youtube.connected) return 'YouTube is not connected. <a href="#/connections">Connect it</a>.';
    if (item === "instagram_reel" && !c.meta.instagramConnected) return 'Instagram is not connected. <a href="#/connections">Connect it</a>.';
    if (item.indexOf("facebook") === 0 && !c.meta.connected) return 'Facebook is not connected. <a href="#/connections">Connect it</a>.';
    if ((S.detail.issues[item] || []).some(function (i) { return i.level === "fail"; })) return "Fix the fields marked in red first.";
    var fmt = S.format && S.format[item];
    if (fmt && fmt.checks && fmt.checks.some(function (c2) { return c2.level === "fail" && !c2.fixable; })) return "This video cannot be posted here: see the format checks.";
    return "";
  }
  function actionButton(item) {
    var st = itemMap(S.detail.summary.items)[item], reason = blockReason(item);
    if (reason === "-") return "";
    var yt = item.indexOf("youtube") === 0;
    var verb = st.state === "interrupted" || st.state === "processing" ? (st.state === "processing" ? "Check again" : "Resume") : st.state === "failed" ? "Try again" : yt ? (item === "youtube_video" ? "Upload video (private)" : "Upload Short (private)") : "Post to " + (item === "instagram_reel" ? "Instagram" : "Facebook") + "...";
    return '<div class="lx-actions"><button type="button" class="' + (yt ? "primary" : "accent") + '" data-post="' + item + '"' + (reason ? " disabled" : "") + ">" + GLYPH[GLYPH_OF[item]].replace("<svg", '<svg width="16" height="16"') + esc(verb) + "</button>" +
      (reason ? '<span class="lx-hint">' + reason + "</span>" : '<span class="lx-hint">' + (yt ? "Uploads as private. You publish it in YouTube Studio." : "Posts publicly. You'll see the exact video and text before it goes out.") + "</span>") + "</div>";
  }
  function formatHtml(item) {
    var f = S.format && S.format[item];
    if (!f) return '<p class="lx-hint">Checking the video format...</p>';
    if (f.error) return '<div class="lx-banner failed"><span>' + esc(f.error) + "</span></div>";
    var fails = f.checks.filter(function (c) { return c.level === "fail"; });
    var head = fails.length ? (fails.every(function (c) { return c.fixable; }) ? "A converted copy that meets the specs will be made automatically before posting." : "Some problems cannot be fixed automatically.") : "Meets the platform's specs.";
    return '<details' + (fails.length ? " open" : "") + '><summary class="lx-hint" style="cursor:pointer">Format check (' + esc(f.file) + "): " + esc(head) + '</summary><div class="lx-checks" style="margin-top:8px">' +
      f.checks.map(function (c) { return '<div class="lx-check ' + c.level + '"><span class="sym">' + (c.level === "pass" ? "✓" : c.level === "warn" ? "!" : "✕") + "</span><span><b>" + esc(c.label) + "</b>" + esc(c.detail) + "</span></div>"; }).join("") + "</div></details>";
  }
  function thumbPicker(group, current) {
    var s = S.detail.summary;
    if (s.files.thumbnails.length < 2) return "";
    return '<div class="lx-field"><span style="font-weight:600;font-size:13px">Thumbnail</span><div class="lx-pickthumbs" role="radiogroup" aria-label="Thumbnail">' +
      s.files.thumbnails.map(function (t, i) { return '<label><input type="radio" name="th-' + group + '" value="' + t + '" data-thumb="' + group + '"' + (t === current ? " checked" : "") + '><img src="' + media(s.folder, t) + '" alt="Thumbnail ' + "ABC"[i] + '"></label>'; }).join("") + "</div></div>";
  }

  function renderPanel() {
    var panel = $("lx-tabpanel"); if (!panel || !S.detail) return;
    var m = itemMap(S.detail.summary.items), F = S.detail.fields, html = "";
    if (S.tab === "youtube") {
      html += '<div class="lx-section"><h3>' + GLYPH.yt.replace("<svg", '<svg width="18" height="18"') + "Long video</h3>" + banner(m.youtube_video) +
        FIELDS.youtube_video.map(function (d) { return renderField("youtube_video", d); }).join("") + thumbPicker("youtube", F.youtube.thumbnail) + actionButton("youtube_video") + "</div>";
      html += '<div class="lx-section"><h3>' + GLYPH.yt.replace("<svg", '<svg width="18" height="18"') + "Short</h3>" + banner(m.youtube_short) +
        FIELDS.youtube_short.map(function (d) { return renderField("youtube_short", d); }).join("") + actionButton("youtube_short") + "</div>";
    } else {
      var item = S.tab;
      html += '<div class="lx-section">' + banner(m[item]) + FIELDS[item].map(function (d) { return renderField(item, d); }).join("");
      if (item === "instagram_reel") {
        html += '<div class="lx-actions"><label class="lx-opt"><input type="checkbox" data-opt="shareToFeed"' + (F.instagram_reel.shareToFeed ? " checked" : "") + "> Also show on the profile grid</label>" +
          '<label class="lx-opt">Cover frame at <input type="number" min="0" max="600" step="0.5" style="width:84px" data-opt="coverAtSec" value="' + esc(F.instagram_reel.coverAtSec) + '"> seconds</label></div>';
      }
      if (item === "facebook_video") html += thumbPicker("facebook_video", F.facebook_video.thumbnail);
      html += formatHtml(item) + actionButton(item) + "</div>";
    }
    html += '<div class="lx-actions" style="justify-content:space-between"><span class="lx-saved" id="lx-saved" aria-live="polite"></span>' +
      ((S.detail.edited[S.tab === "youtube" ? "youtube" : S.tab] || []).length ? '<button type="button" class="ghost sm" data-resetall="' + (S.tab === "youtube" ? "youtube" : S.tab) + '">Reset all to suggested</button>' : "") + "</div>";
    panel.innerHTML = html;
    wirePanel();
  }

  function wirePanel() {
    var panel = $("lx-tabpanel");
    panel.querySelectorAll("[data-k]").forEach(function (el) {
      el.oninput = function () {
        var def = findDef(el.getAttribute("data-item"), el.getAttribute("data-k"));
        var c = $(el.id + "-count"), n = measure(def, el.value);
        c.textContent = counterText(def, el.value, n);
        c.className = "lx-counter" + (n > def.max ? " over" : n > def.max * 0.9 ? " near" : "");
        S.saving[el.id] = true; scheduleSave(el);
      };
      el.onblur = function () { if (S.saving[el.id]) { clearTimeout(S.timers[el.id]); save(el); } };
    });
    panel.querySelectorAll("[data-opt]").forEach(function (el) {
      el.onchange = function () {
        var k = el.getAttribute("data-opt"), v = el.type === "checkbox" ? el.checked : Number(el.value);
        var body = {}; body[k] = v; saveGroup("instagram_reel", body);
      };
    });
    panel.querySelectorAll("[data-thumb]").forEach(function (el) { el.onchange = function () { saveGroup(el.getAttribute("data-thumb"), { thumbnail: el.value }); }; });
    panel.querySelectorAll("[data-reset]").forEach(function (b) {
      b.onclick = function () { var p = b.getAttribute("data-reset").split("|"), body = {}; body[p[1]] = null; saveGroup(p[0], body, true); };
    });
    panel.querySelectorAll("[data-resetall]").forEach(function (b) {
      b.onclick = function () { if (!confirm("Reset every field on this tab to the suggested text?")) return; api("/api/library/" + encodeURIComponent(S.folder) + "/fields/" + b.getAttribute("data-resetall"), { method: "DELETE" }).then(function (d) { S.detail = d; renderPanel(); toast("Reset to the suggested text"); }).catch(function (e) { toast(e.message); }); };
    });
    panel.querySelectorAll("[data-copy]").forEach(function (b) {
      b.onclick = function () { var el = $(b.getAttribute("data-copy")); navigator.clipboard.writeText(el.value).then(function () { toast("Copied"); }, function () { el.select(); }); };
    });
    panel.querySelectorAll("[data-post]").forEach(function (b) { b.onclick = function () { startPost(b.getAttribute("data-post")); }; });
    panel.querySelectorAll("[data-reupload]").forEach(function (b) {
      b.onclick = function () {
        var item = b.getAttribute("data-reupload");
        // YouTube cannot replace a video's file: the new upload is a new private video, so the old one is deleted by hand first
        if (!confirm("Re-upload this " + LONG[item] + " as a new private video?\n\n1. First delete the old one in YouTube Studio (Open, then Delete forever), so the channel has no duplicate.\n2. Then press OK: the upload record is cleared and the upload button comes back.\n\nThe old record is kept in upload-history.json.")) return;
        api("/api/library/" + encodeURIComponent(S.folder) + "/reupload/" + item, { method: "POST", body: { confirm: true } }).then(function (d) { S.detail = d; renderPanel(); toast(LONG[item] + ": ready to upload again"); }).catch(function (e) { toast(e.message); });
      };
    });
  }
  function findDef(item, k) { return FIELDS[item].filter(function (d) { return d.k === k; })[0]; }
  function scheduleSave(el) { clearTimeout(S.timers[el.id]); S.timers[el.id] = setTimeout(function () { save(el); }, 800); var s = $("lx-saved"); if (s) s.textContent = "Editing..."; }
  function save(el) {
    var def = findDef(el.getAttribute("data-item"), el.getAttribute("data-k"));
    var v = def.type === "tags" ? el.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean) : el.value;
    var body = {}; body[def.k] = v;
    S.saving[el.id] = false;
    saveGroup(def.group, body);
  }
  function saveGroup(group, fields, rerender) {
    var s = $("lx-saved"); if (s) s.textContent = "Saving...";
    var folder = S.folder;
    return api("/api/library/" + encodeURIComponent(folder) + "/fields", { method: "PUT", body: { group: group, fields: fields } }).then(function (d) {
      if (S.folder !== folder) return;
      S.detail = d;
      if (rerender) renderPanel(); else refreshPanelBits();
      var s2 = $("lx-saved"); if (s2) s2.textContent = "Saved " + new Date().toLocaleTimeString();
    }).catch(function (e) { var s3 = $("lx-saved"); if (s3) s3.textContent = ""; toast("Not saved: " + e.message); });
  }
  /** Updates issues, edited markers and buttons without touching what the user is typing. */
  function refreshPanelBits() {
    var panel = $("lx-tabpanel"); if (!panel) return;
    var dirty = Object.keys(S.saving).some(function (k) { return S.saving[k]; });
    var active = document.activeElement && document.activeElement.id;
    if (!dirty) {
      var pos = active && $(active) && $(active).selectionStart;
      renderPanel();
      if (active && $(active)) { $(active).focus(); try { $(active).setSelectionRange(pos, pos); } catch (e) {} }
    }
  }

  // ---------- posting ----------
  function startPost(item) {
    if (item.indexOf("youtube") === 0) return post(item, {});
    var st = itemMap(S.detail.summary.items)[item];
    if (st && (st.state === "interrupted" || st.state === "processing")) return post(item, { confirm: true, fieldsHash: S.detail.hashes[item] });
    openConfirm(item);
  }
  function post(item, body) {
    var folder = S.folder;
    return api("/api/library/" + encodeURIComponent(folder) + "/post/" + item, { method: "POST", body: body }).then(function () {
      toast(LONG[item] + ": started");
      return openDetail(folder);
    }).catch(function (e) { toast(e.message); if (e.status === 409) openDetail(folder); });
  }
  function openConfirm(item) {
    var d = S.detail, F = d.fields, s = d.summary, c = d.connections.meta;
    var text = item === "instagram_reel" ? F.instagram_reel.caption : item === "facebook_reel" ? F.facebook_reel.description : F.facebook_video.title + "\n\n" + F.facebook_video.description;
    var file = item === "facebook_video" ? "video.mp4" : "short.mp4";
    var where = item === "instagram_reel" ? "Instagram @" + (c.igUsername || "your account") : "the Facebook Page " + (c.pageName || "");
    var dlg = $("lx-confirm");
    dlg.innerHTML = '<form method="dialog"><div class="lx-dialog-body"><video src="' + media(s.folder, file) + '" controls muted playsinline preload="metadata"></video><div style="display:flex;flex-direction:column;gap:12px;min-width:0">' +
      '<div><h2 id="lx-confirm-title">Post this ' + esc(LONG[item]) + " now?</h2><p class=\"lx-sub\" style=\"margin:0\">It goes public on <b>" + esc(where) + "</b> right away. It cannot be made private afterwards from here.</p></div>" +
      "<pre>" + esc(text) + '</pre><p class="lx-hint" style="margin:0">' + text.length + " characters" + (item === "instagram_reel" ? " · " + ((text.match(/#[^\s#]+/g) || []).length) + " hashtags · " + (F.instagram_reel.shareToFeed ? "shown on the grid" : "Reels tab only") : "") + "</p>" +
      '<label class="lx-opt"><input type="checkbox" id="lx-watched"> I watched this video and the text is right</label></div></div>' +
      '<div class="lx-dialog-foot"><span class="lx-hint">Posted from your own Meta app. Nothing else is shared.</span><div class="lx-actions"><button value="cancel" class="ghost" autofocus>Cancel</button><button type="button" class="accent" id="lx-go" disabled>Post now</button></div></div></form>';
    $("lx-watched").onchange = function () { $("lx-go").disabled = !this.checked; };
    $("lx-go").onclick = function () { dlg.close(); post(item, { confirm: true, fieldsHash: d.hashes[item] }); };
    dlg.showModal();
  }

  // ---------- Facebook picture post ----------
  function openPhotoPost() {
    var meta = (S.list && S.list.connections && S.list.connections.meta) || {};
    var dlg = $("lx-photo"), img = null;
    dlg.innerHTML = '<form method="dialog"><div class="lx-dialog-body">' +
      '<div style="display:flex;flex-direction:column;gap:10px"><label class="btn" for="lx-ph-file" style="justify-content:center">Choose picture</label>' +
      '<input type="file" id="lx-ph-file" accept="image/png,image/jpeg" style="position:absolute;opacity:0;width:1px;height:1px">' +
      '<div id="lx-ph-prev" class="lx-empty" style="padding:40px 10px;font-size:12px">PNG or JPEG, up to 10 MB. Square (1080×1080) or 4:5 looks best.</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div><h2 id="lx-ph-title">New Facebook post</h2><p class="lx-sub" style="margin:0">' +
      (meta.connected ? "Posts publicly to <b>" + esc(meta.pageName || "your Page") + "</b> right away." : 'Facebook is not connected. <a href="#/connections">Connect it first</a>.') + "</p></div>" +
      '<div class="lx-field"><div class="lx-field-top"><label for="lx-ph-text">Text</label><span class="lx-counter" id="lx-ph-count">0 / 5000</span></div><textarea id="lx-ph-text" rows="9" placeholder="What do you want to say?"></textarea></div>' +
      '<label class="lx-opt"><input type="checkbox" id="lx-ph-ok"> I checked the picture and the text. Post it publicly now.</label>' +
      '<div id="lx-ph-out" class="lx-hint" aria-live="polite"></div></div></div>' +
      '<div class="lx-dialog-foot"><span class="lx-hint" id="lx-ph-last"></span><div class="lx-actions"><button value="cancel" class="ghost">Close</button><button type="button" class="accent" id="lx-ph-go" disabled>Post now</button></div></div></form>';
    var go = $("lx-ph-go"), ok = $("lx-ph-ok"), text = $("lx-ph-text");
    function ready() { go.disabled = !(img && ok.checked && meta.connected && text.value.length <= 5000); }
    text.oninput = function () { var n = text.value.length, c = $("lx-ph-count"); c.textContent = n + " / 5000"; c.className = "lx-counter" + (n > 5000 ? " over" : n > 4500 ? " near" : ""); ready(); };
    ok.onchange = ready;
    $("lx-ph-file").onchange = function () {
      var f = this.files && this.files[0];
      img = null; ready();
      if (!f) return;
      if (!/^image\/(png|jpeg)$/.test(f.type)) { toast("Only PNG or JPEG pictures."); return; }
      if (f.size > 10 * 1024 * 1024) { toast("The picture is over 10 MB."); return; }
      var r = new FileReader();
      r.onload = function () {
        var url = String(r.result);
        img = url.slice(url.indexOf(",") + 1);
        $("lx-ph-prev").outerHTML = '<img id="lx-ph-prev" src="' + url + '" alt="The picture to post" style="width:100%;border-radius:10px;border:1px solid var(--lx-line)">';
        ready();
      };
      r.readAsDataURL(f);
    };
    go.onclick = function () {
      go.disabled = true; go.textContent = "Posting...";
      api("/api/meta/photo", { method: "POST", body: { image: img, message: text.value, confirm: true } }).then(function (j) {
        $("lx-ph-out").innerHTML = '<span class="lx-tag ok">Posted</span> <a href="' + esc(j.permalink) + '" target="_blank" rel="noopener">Open the post ↗</a>';
        go.textContent = "Posted"; ok.checked = false; img = null;
      }).catch(function (e) { $("lx-ph-out").textContent = e.message; go.textContent = "Post now"; ready(); });
    };
    api("/api/meta/photos").then(function (j) {
      var p = j.posts && j.posts[0];
      if (p) $("lx-ph-last").innerHTML = 'Last picture post: ' + esc(when(p.postedAt)) + ' · <a href="' + esc(p.permalink) + '" target="_blank" rel="noopener">open</a>';
    }).catch(function () {});
    dlg.showModal();
  }

  // ---------- polling ----------
  function schedulePoll() {
    clearTimeout(S.poll);
    if (!S.detail || S.view !== "library") return;
    var busy = S.detail.summary.items.some(function (i) { return i.state === "running"; });
    if (!busy) return;
    var folder = S.folder;
    S.poll = setTimeout(function () {
      api("/api/library/" + encodeURIComponent(folder) + "/status").then(function (j) {
        if (S.folder !== folder || !S.detail) return;
        var was = S.detail.summary.items.filter(function (i) { return i.state === "running"; }).length;
        S.detail.summary.items = j.items;
        var now = j.items.filter(function (i) { return i.state === "running"; }).length;
        if (now < was) { openDetail(folder); return; }
        updateBanners(); schedulePoll();
      }).catch(function () { schedulePoll(); });
    }, 1500);
  }
  function updateBanners() {
    // Re-render only when nobody is typing, otherwise update the progress bars in place.
    var dirty = Object.keys(S.saving).some(function (k) { return S.saving[k]; });
    if (!dirty && !(document.activeElement && document.activeElement.matches && document.activeElement.matches("input,textarea"))) { renderPanel(); return; }
    document.querySelectorAll(".lx-progress").forEach(function (bar) { bar.style.opacity = "0.8"; });
  }

  // ---------- connections ----------
  function loadConnections() {
    var v = $("view-connections");
    if (!v.innerHTML) v.innerHTML = '<div class="lx-empty">Loading...</div>';
    Promise.all([api("/api/youtube/status"), api("/api/meta/status")]).then(function (r) {
      renderPills({ youtube: r[0], meta: r[1] });
      renderConnections(r[0], r[1]);
    }).catch(function (e) { v.innerHTML = '<div class="lx-empty">' + esc(e.message) + "</div>"; });
  }
  function renderConnections(yt, meta) {
    var v = $("view-connections");
    var html = '<div class="lx-head"><div><h1>Connections</h1><p class="lx-sub">Sign in once; the dashboard keeps the tokens in your .env file and never shows them.</p></div></div><div class="lx-conn">';
    html += '<div class="lx-panel"><h2>' + GLYPH.yt.replace("<svg", '<svg width="22" height="22"') + "YouTube <span class=\"lx-tag " + (yt.connected ? "ok" : "") + '">' + (yt.connected ? "Connected" : yt.configured ? "Not connected" : "Not set up") + "</span></h2>";
    if (!yt.configured) html += "<ol><li>Add <span class=\"lx-code\">GOOGLE_CLIENT_ID</span>, <span class=\"lx-code\">GOOGLE_CLIENT_SECRET</span> and <span class=\"lx-code\">YOUTUBE_REDIRECT_URI</span> to .env.</li><li>Restart the dashboard, then press Connect YouTube.</li></ol>";
    html += '<dl class="lx-kv"><dt>Uploads</dt><dd>Always private</dd>' + (yt.redirectUri ? '<dt>Redirect</dt><dd><span class="lx-code">' + esc(yt.redirectUri) + "</span></dd>" : "") + "</dl>";
    html += '<div class="lx-actions">' + (yt.configured ? '<a class="btn ' + (yt.connected ? "" : "primary") + '" href="/api/youtube/connect">' + (yt.connected ? "Reconnect YouTube" : "Connect YouTube") + "</a>" : "") + "</div></div>";

    // Instagram: its own sign-in (a token from the Meta app), so it never needs linking to the Facebook Page.
    html += '<div class="lx-panel"><h2>' + GLYPH.ig.replace("<svg", '<svg width="22" height="22"') + 'Instagram <span class="lx-tag ' + (meta.instagramConnected ? "ok" : "") + '">' + (meta.instagramConnected ? "Connected" : "Not connected") + "</span></h2>";
    var igForm = '<div class="lx-field"><label for="lx-igtoken">Instagram token</label><input type="password" id="lx-igtoken" autocomplete="off" spellcheck="false" placeholder="Paste the token from Generate token"></div>' +
      '<div class="lx-actions"><button type="button" class="primary" id="lx-igsave">' + (meta.instagramConnected ? "Replace token" : "Connect Instagram") + '</button><span class="lx-hint">Saved to .env and never shown again.</span></div>';
    if (meta.instagramConnected) {
      html += '<dl class="lx-kv"><dt>Account</dt><dd>@' + esc(meta.igUsername) + "</dd><dt>Token renewed</dt><dd>" + esc(when(meta.igRenewedAt) || "unknown") + '</dd><dt>Posts</dt><dd>Public, after you confirm each one</dd></dl>' +
        '<p class="lx-hint" style="margin:0">The token lasts 60 days and renews itself each week you open the dashboard. If you don\'t open it for about two months, paste a new one.</p>' +
        '<div id="lx-igtestout" class="lx-hint"></div><div class="lx-actions"><button type="button" id="lx-igtest">Test connection</button><button type="button" class="ghost" id="lx-igreplace">Replace token</button><button type="button" class="ghost" id="lx-igdisc">Disconnect</button></div>' +
        '<div id="lx-igform" hidden style="display:flex;flex-direction:column;gap:10px">' + igForm + "</div>";
    } else {
      html += "<ol><li>In the Instagram app: Settings → <b>Account type and tools</b> → switch to a <b>Creator</b> or <b>Business</b> account. No Facebook Page needed.</li>" +
        "<li>At developers.facebook.com open your app (type <b>Business</b>), add the <b>Instagram</b> product and open <b>API setup with Instagram login</b>.</li>" +
        "<li>Under <b>Generate access tokens</b> press <b>Add account</b>, sign in to your channel's Instagram, then press <b>Generate token</b> and copy it.</li>" +
        "<li>Paste it below. Don't paste it anywhere else.</li></ol>" + igForm;
    }
    html += "</div>";

    // Facebook: Facebook Login for the Page.
    html += '<div class="lx-panel"><h2>' + GLYPH.fb.replace("<svg", '<svg width="22" height="22"') + 'Facebook Page <span class="lx-tag ' + (meta.connected ? "ok" : "") + '">' + (meta.connected ? "Connected" : meta.configured ? "Not connected" : "Not set up") + "</span></h2>";
    if (!meta.configured) {
      html += "<ol><li>In the same Meta app, add <b>Facebook Login for Business</b>.</li>" +
        '<li>Under Facebook Login → Settings, add this redirect URI: <span class="lx-code" id="lx-redir">' + esc(meta.redirectUri) + '</span> <button type="button" class="ghost sm" id="lx-copyredir">Copy</button></li>' +
        "<li>Copy the App ID and App secret (App settings → Basic) into .env as <span class=\"lx-code\">META_APP_ID</span> and <span class=\"lx-code\">META_APP_SECRET</span>.</li>" +
        "<li>Restart the dashboard (<span class=\"lx-code\">npm.cmd run dev</span>) and press Connect Facebook here.</li></ol>";
    } else if (meta.pending && meta.pending.length) {
      html += '<p class="lx-hint" style="margin:0">Your account manages several Pages. Pick the channel\'s Page:</p><div style="display:flex;flex-direction:column;gap:8px">' +
        meta.pending.map(function (p, i) { return '<label class="lx-opt"><input type="radio" name="lx-page" value="' + esc(p.id) + '"' + (i === 0 ? " checked" : "") + "> <b>" + esc(p.name) + "</b>" + (p.canPublish ? "" : ' <span class="lx-tag bad">no permission to post</span>') + "</label>"; }).join("") +
        '</div><div class="lx-actions"><button type="button" class="primary" id="lx-usepage">Use this Page</button></div>';
    } else if (meta.connected) {
      html += '<dl class="lx-kv"><dt>Page</dt><dd>' + esc(meta.pageName || meta.pageId) + '</dd><dt>Posts</dt><dd>Public, after you confirm each one</dd></dl><div id="lx-fbtestout" class="lx-hint"></div>' +
        '<div class="lx-actions"><button type="button" id="lx-fbtest">Test connection</button><a class="btn" href="/api/meta/connect">Reconnect</a><button type="button" class="ghost" id="lx-fbdisc">Disconnect</button></div>';
    } else {
      html += '<dl class="lx-kv"><dt>Redirect</dt><dd><span class="lx-code">' + esc(meta.redirectUri) + '</span></dd></dl><div class="lx-actions"><a class="btn primary" href="/api/meta/connect">Connect Facebook</a></div>' +
        '<p class="lx-hint" style="margin:0">Facebook asks which Page to allow: tick your channel\'s Page and allow every permission.</p>';
    }
    html += "</div></div>";
    html += '<p class="lx-hint">While your Meta app is in Development mode, check your first Instagram and Facebook posts from a logged-out browser: Meta may show them only to people with a role on the app until the app is Live.</p>';
    v.innerHTML = html;
    if ($("lx-copyredir")) $("lx-copyredir").onclick = function () { navigator.clipboard.writeText(meta.redirectUri).then(function () { toast("Copied"); }); };
    if ($("lx-usepage")) $("lx-usepage").onclick = function () {
      var r = document.querySelector("input[name=lx-page]:checked");
      api("/api/meta/select-page", { method: "POST", body: { pageId: r && r.value } }).then(function () { toast("Page connected"); loadConnections(); }).catch(function (e) { toast(e.message); });
    };
    if ($("lx-igreplace")) $("lx-igreplace").onclick = function () { $("lx-igform").hidden = false; $("lx-igtoken").focus(); };
    if ($("lx-igsave")) $("lx-igsave").onclick = function () {
      var input = $("lx-igtoken"), btn = $("lx-igsave"), token = input.value.trim();
      if (!token) { input.focus(); return; }
      btn.disabled = true; btn.textContent = "Checking...";
      api("/api/meta/instagram", { method: "POST", body: { token: token } }).then(function (s) {
        input.value = ""; toast("Instagram connected: @" + s.igUsername); loadConnections();
      }).catch(function (e) { btn.disabled = false; btn.textContent = "Connect Instagram"; toast(e.message); });
    };
    function wireTest(id, platform, outId) {
      if (!$(id)) return;
      $(id).onclick = function () {
        var o = $(outId); o.textContent = "Testing...";
        api("/api/meta/test", { method: "POST", body: { platform: platform } }).then(function (j) {
          if (j.error) { o.textContent = j.error; return; }
          if (!j.valid) { o.textContent = "The saved sign-in is not valid any more. " + (platform === "instagram" ? "Paste a new token." : "Press Reconnect."); return; }
          o.textContent = "Working." + (j.missingScopes.length ? " Missing permissions: " + j.missingScopes.join(", ") + " (reconnect and allow them)." : "") + (j.quota ? " Posts in the last 24 h: " + j.quota.used + " of " + j.quota.limit + "." : "");
        }).catch(function (e) { o.textContent = e.message; });
      };
    }
    wireTest("lx-igtest", "instagram", "lx-igtestout");
    wireTest("lx-fbtest", "facebook", "lx-fbtestout");
    function wireDisconnect(id, platform, label) {
      if (!$(id)) return;
      $(id).onclick = function () {
        if (!confirm("Disconnect " + label + "? Posting there stops until you connect again.")) return;
        api("/api/meta/disconnect", { method: "POST", body: { platform: platform } }).then(function () { toast(label + " disconnected"); loadConnections(); }).catch(function (e) { toast(e.message); });
      };
    }
    wireDisconnect("lx-igdisc", "instagram", "Instagram");
    wireDisconnect("lx-fbdisc", "facebook", "Facebook");
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("focus", function () { if (S.view === "library" && !S.folder) loadList(); });
  route();
})();
`
