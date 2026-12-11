import { LIBRARY_CSS, LIBRARY_HTML, LIBRARY_JS } from "./ui-library.js"

/**
 * Simple, zero-dependency monitoring UI served at GET / (behind Basic Auth).
 * Plain developer-tool layout: no frameworks, no build step, no visual clutter.
 */
export const DASHBOARD_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>YouTube Factory</title>
<style>
  :root {
    --bg: #f7f7f5;
    --panel: #ffffff;
    --border: #dfdfd9;
    --text: #18181b;
    --muted: #64646c;
    --accent: #1d4ed8;
    --ok: #15803d;
    --warn: #b45309;
    --err: #b91c1c;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --sans: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px/1.45 var(--sans); background: var(--bg); color: var(--text); }
  header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
    padding: 12px 18px; background: var(--panel); border-bottom: 1px solid var(--border);
  }
  header h1 { margin: 0; font-size: 16px; font-weight: 600; }
  .meta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; font-size: 13px; color: var(--muted); }
  .mono { font-family: var(--mono); }
  .layout { display: grid; grid-template-columns: 340px 1fr; min-height: calc(100vh - 53px); }
  @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  aside { border-right: 1px solid var(--border); background: var(--panel); display: flex; flex-direction: column; }
  main { padding: 18px; overflow: auto; }
  .box { padding: 12px 14px; border-bottom: 1px solid var(--border); }
  .box h2, main h2 { margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); }
  label { display: block; font-size: 12px; color: var(--muted); margin: 6px 0 3px; }
  select, input, textarea {
    width: 100%; font: 13px var(--mono); padding: 6px 8px; border: 1px solid var(--border);
    border-radius: 4px; background: #fff; color: var(--text);
  }
  textarea { min-height: 54px; resize: vertical; }
  button {
    font: 13px var(--sans); padding: 6px 10px; border: 1px solid var(--border);
    border-radius: 4px; background: #fff; color: var(--text); cursor: pointer;
  }
  button:hover { background: #f0f0ec; }
  button.primary { background: var(--text); color: #fff; border-color: var(--text); }
  button.primary:hover { background: #333; }
  button.danger { color: var(--err); border-color: #f1c6c6; }
  button.sm { font-size: 12px; padding: 3px 7px; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .ep-list { overflow: auto; flex: 1; }
  .ep-item {
    padding: 10px 14px; border-bottom: 1px solid var(--border); cursor: pointer;
    display: flex; flex-direction: column; gap: 3px;
  }
  .ep-item:hover { background: #fafaf8; }
  .ep-item.active { background: #eef2ff; }
  .ep-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .badge {
    display: inline-block; font: 11px/1 var(--mono); padding: 3px 6px; border-radius: 3px;
    border: 1px solid var(--border); text-transform: uppercase;
  }
  .badge.running { color: var(--accent); border-color: #bfdbfe; background: #eff6ff; }
  .badge.waiting { color: var(--warn); border-color: #fde68a; background: #fffbeb; }
  .badge.done, .badge.succeeded { color: var(--ok); border-color: #bbf7d0; background: #f0fdf4; }
  .badge.failed { color: var(--err); border-color: #fecaca; background: #fef2f2; }
  .badge.cancelled, .badge.queued, .badge.pending { color: var(--muted); background: #f4f4f2; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 5px; padding: 14px; margin-bottom: 14px; }
  .err-banner {
    background: #fef2f2; border: 1px solid #fecaca; color: var(--err);
    padding: 9px 11px; border-radius: 4px; margin: 10px 0; font-family: var(--mono); font-size: 12px; white-space: pre-wrap;
  }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); }
  pre.log {
    margin: 6px 0 0; padding: 8px; background: #141416; color: #e4e4e7; border-radius: 4px;
    font: 12px/1.4 var(--mono); overflow: auto; max-height: 260px; white-space: pre-wrap;
  }
  details summary { cursor: pointer; font-size: 12px; color: var(--muted); }
  .preview { margin-top: 8px; }
  .preview img, .preview video { max-width: 100%; max-height: 360px; border: 1px solid var(--border); border-radius: 4px; }
  .preview audio { width: 100%; }
  .empty { color: var(--muted); padding: 24px 0; }
  .muted { color: var(--muted); font-size: 12px; }
${LIBRARY_CSS}
</style>
</head>
<body class="lx-body">
${LIBRARY_HTML}
<section id="view-runs" hidden>
<header>
  <h1>YouTube Factory</h1>
  <div class="meta">
    <span id="health" class="mono">loading...</span>
    <label style="display:inline-flex;align-items:center;gap:5px;margin:0;cursor:pointer">
      <input id="autoRefresh" type="checkbox" checked style="width:auto"> Auto-refresh (3s)
    </label>
    <button id="refreshBtn" class="sm">Refresh</button>
    <button id="settingsToggle" class="sm">Settings</button>
  </div>
</header>

<div class="layout">
  <aside>
    <div class="box">
      <h2>New Episode</h2>
      <form id="createForm">
        <label for="pipelineSel">Pipeline</label>
        <select id="pipelineSel"></select>
        <label for="durationSel">Target Video Length</label>
        <select id="durationSel">
          <option value="165" selected>2–3 min Starter (~165s, ~18 scenes)</option>
          <option value="330">5–6 min Standard (~330s, ~36 scenes)</option>
          <option value="540">8–10 min Deep Dive (~540s, ~56 scenes)</option>
        </select>
        <label for="paramsInput">Params (JSON)</label>
        <textarea id="paramsInput" placeholder='{"topic": "optional custom topic"}'>{}</textarea>
        <div class="row" style="margin-top:8px">
          <button type="submit" class="primary">Start Episode</button>
          <span id="createMsg" class="muted"></span>
        </div>
      </form>
    </div>
    <div class="box" style="border-bottom:none;padding-bottom:6px">
      <h2>Episodes</h2>
    </div>
    <div id="epList" class="ep-list"></div>
  </aside>

  <main>
    <div id="settingsPanel" class="card" style="display:none">
      <h2>Workspace Settings & Providers</h2>
      <div id="catalogInfo" class="muted mono" style="margin-bottom:10px"></div>
      <div id="settingsList" style="margin-bottom:10px"></div>
      <form id="settingForm" class="row">
        <input id="setKey" placeholder="providers.search" style="flex:1;min-width:160px">
        <input id="setVal" placeholder='["wikipedia"]' style="flex:2;min-width:200px">
        <button type="submit">Save</button>
      </form>
      <div id="settingMsg" class="muted" style="margin-top:6px"></div>
    </div>

    <div id="detail"><p class="empty">Select an episode on the left or start a new one.</p></div>
  </main>
</div>

</section>
<script>
const $ = (id) => document.getElementById(id);
let selectedId = null;
let catalog = null;

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "content-type": "application/json", ...(opts.headers || {}) },
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error((data && data.error) || ("HTTP " + res.status));
  return data;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}

function fmtDur(a, b) {
  if (!a) return "-";
  const ms = (b ? new Date(b) : new Date()) - new Date(a);
  if (ms < 1000) return ms + "ms";
  return (ms / 1000).toFixed(1) + "s";
}

function fmtTime(t) {
  if (!t) return "-";
  return new Date(t).toLocaleString();
}

async function loadHeaderAndCatalog() {
  const [ready, cat] = await Promise.all([api("/api/ready"), api("/api/catalog")]);
  catalog = cat;
  const q = ready.queue || { queued: 0, running: 0 };
  const missing = (ready.missingEnv || []).length;
  $("health").textContent =
    "ws=" + ready.workspace +
    " | db=" + ready.checks.database +
    " | storage=" + ready.checks.storage +
    " | queue=" + q.queued + " queued, " + q.running + " running" +
    (missing ? " | missing env: " + missing : "");

  const sel = $("pipelineSel");
  const prev = sel.value;
  sel.innerHTML = cat.pipelines.map((p) => '<option value="' + esc(p.name) + '">' + esc(p.name) + "</option>").join("");
  if (prev && cat.pipelines.some((p) => p.name === prev)) sel.value = prev;
  else if (cat.pipelines.some((p) => p.name === "episode")) sel.value = "episode";
  else if (cat.pipelines.some((p) => p.name === "local-studio")) sel.value = "local-studio";

  $("catalogInfo").textContent =
    "Providers: " + cat.providers.map((p) => p.capability + "=[" + p.providers.join(",") + "]").join("  |  ") +
    (missing ? "\\nMissing env keys: " + ready.missingEnv.join(", ") : "");
}

async function loadEpisodes() {
  const { episodes } = await api("/api/episodes?limit=50");
  const list = $("epList");
  if (!episodes.length) {
    list.innerHTML = '<div class="box muted">No episodes yet.</div>';
    return;
  }
  if (!selectedId) selectedId = episodes[0].id;
  list.innerHTML = episodes.map((e) => {
    const active = e.id === selectedId ? " active" : "";
    return '<div class="ep-item' + active + '" data-id="' + e.id + '">' +
      '<div class="ep-top"><strong class="mono">#' + e.id + ' ' + esc(e.pipeline) + '</strong>' +
      '<span class="badge ' + esc(e.status) + '">' + esc(e.status) + '</span></div>' +
      '<div class="muted mono">stage: ' + esc(e.currentStage || "-") + '</div>' +
      '<div class="muted">' + esc(fmtTime(e.updatedAt)) + '</div>' +
      '</div>';
  }).join("");
  list.querySelectorAll(".ep-item").forEach((el) => {
    el.onclick = () => { selectedId = Number(el.dataset.id); loadEpisodes(); loadDetail(true); };
  });
}

let lastDetailSig = "";
async function loadDetail(force) {
  if (!selectedId) return;
  const d = await api("/api/episodes/" + selectedId);
  const e = d.episode;
  // Auto-refresh only redraws when something actually changed, and keeps open logs, previews and players as they were.
  const sig = selectedId + "|" + JSON.stringify([e.status, e.currentStage, e.error, d.runs.map((r) => [r.id, r.status, (r.log || "").length, (r.error || "").length]), d.artifacts.map((a) => a.id)]);
  if (!force && sig === lastDetailSig) return;
  lastDetailSig = sig;
  const openKeys = new Set([...document.querySelectorAll("#detail details[open]")].map((x) => x.dataset.key));
  const oldPreview = $("previewBox");
  const keepPreview = oldPreview && oldPreview.innerHTML ? oldPreview : null;
  const oldOutput = $("outputCard");
  const keepOutput = oldOutput && oldOutput.dataset.sig === outputSig(d) ? oldOutput : null;

  const actions = [];
  if (e.status === "waiting") actions.push('<button class="primary" id="approveBtn">Approve Gate (' + esc(e.currentStage) + ')</button>');
  if (e.status === "running" || e.status === "waiting") actions.push('<button class="danger" id="cancelBtn">Cancel</button>');

  const stepRows = e.steps.map((s) => {
    const isGate = "gate" in s;
    const name = isGate ? s.gate : s.stage;
    const tries = d.runs.filter((r) => r.stage === name);
    const last = tries[tries.length - 1];
    const status = last ? last.status : (e.currentStage === name && e.status === "waiting" ? "waiting" : "pending");
    const logHtml = tries.length
      ? '<details data-key="' + esc(name) + '"><summary>Runs (' + tries.length + ')</summary>' + tries.map((r) =>
          '<div class="muted mono" style="margin-top:6px">run #' + r.id + ' attempt ' + r.attempt + '/' + r.maxAttempts +
          ' [' + esc(r.status) + '] ' + fmtDur(r.startedAt, r.finishedAt) +
          (r.provider ? ' via ' + esc(r.provider) : '') + '</div>' +
          (r.error ? '<div class="err-banner">' + esc(r.error) + '</div>' : '') +
          (r.log ? '<pre class="log">' + esc(r.log) + '</pre>' : '')
        ).join("") + '</details>'
      : '<span class="muted">-</span>';

    return '<tr>' +
      '<td class="mono"><strong>' + esc(name) + '</strong>' + (isGate ? ' <span class="muted">(gate)</span>' : '') + '</td>' +
      '<td><span class="badge ' + esc(status) + '">' + esc(status) + '</span></td>' +
      '<td class="mono">' + (last ? esc(last.provider || last.worker || "-") : "-") + '</td>' +
      '<td class="mono">' + (last ? fmtDur(last.startedAt, last.finishedAt) : "-") + '</td>' +
      '<td>' + logHtml + '</td>' +
      '<td><button class="sm rerunBtn" data-stage="' + esc(name) + '">Rerun from here</button></td>' +
      '</tr>';
  }).join("");

  const artRows = d.artifacts.length
    ? d.artifacts.map((a) =>
        '<tr>' +
        '<td class="mono">#' + a.id + '</td>' +
        '<td class="mono">' + esc(a.stage) + '/' + esc(a.name) + '</td>' +
        '<td class="mono">' + esc(a.contentType) + '</td>' +
        '<td class="mono">' + a.bytes + ' B</td>' +
        '<td class="row">' +
          '<button class="sm previewBtn" data-id="' + a.id + '" data-type="' + esc(a.contentType) + '">Preview</button>' +
          '<a href="/api/artifacts/' + a.id + '" target="_blank" class="mono" style="font-size:12px">Download</a>' +
        '</td></tr>'
      ).join("")
    : '<tr><td colspan="5" class="muted">No files yet.</td></tr>';

  // Render Vision-QA 3D/MapLibre Scene Preview Gallery if preview stills exist
  const previewArts = d.artifacts.filter((a) => /^preview-scene-\d+\.png$/.test(a.name));
  const qaGalleryHtml = previewArts.length
    ? '<div class="card"><h2>Vision-QA 3D & Map Scene Previews (' + previewArts.length + ')</h2>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' +
      previewArts.map((a) =>
        '<div style="border:1px solid var(--border);border-radius:4px;padding:6px;background:#fafaf8">' +
        '<a href="/api/artifacts/' + a.id + '" target="_blank"><img src="/api/artifacts/' + a.id + '" style="width:100%;display:block;border-radius:3px"></a>' +
        '<div class="mono muted" style="margin-top:4px">' + esc(a.name) + '</div></div>'
      ).join("") + '</div></div>'
    : '';

  $("detail").innerHTML =
    '<div class="card">' +
      '<div class="row" style="justify-content:space-between">' +
        '<div><strong class="mono" style="font-size:16px">Episode #' + e.id + '</strong> ' +
        '<span class="badge ' + esc(e.status) + '">' + esc(e.status) + '</span> ' +
        '<span class="muted mono">pipeline=' + esc(e.pipeline) + ' at=' + esc(e.currentStage || "-") + '</span></div>' +
        '<div class="row">' + actions.join("") + '</div>' +
      '</div>' +
      (e.error ? '<div class="err-banner">' + esc(e.error) + '</div>' : '') +
      '<div class="muted mono" style="margin-top:6px">params: ' + esc(JSON.stringify(e.params)) + '</div>' +
    '</div>' +
    '<div id="outputCard"></div>' +
    '<div class="card">' +
      '<h2>Pipeline Stages</h2>' +
      '<table><thead><tr><th>Step</th><th>Status</th><th>Provider</th><th>Duration</th><th>Logs & Errors</th><th>Action</th></tr></thead>' +
      '<tbody>' + stepRows + '</tbody></table>' +
    '</div>' +
    qaGalleryHtml +
    '<div id="cinemaBoard"></div>' +
    '<div class="card">' +
      '<h2>Artifacts</h2>' +
      '<table><thead><tr><th>ID</th><th>File</th><th>Type</th><th>Size</th><th>Inspect</th></tr></thead>' +
      '<tbody>' + artRows + '</tbody></table>' +
      '<div id="previewBox" class="preview"></div>' +
    '</div>';

  document.querySelectorAll("#detail details").forEach((x) => { if (openKeys.has(x.dataset.key)) x.open = true; });
  if (keepPreview) $("previewBox").replaceWith(keepPreview);
  if (keepOutput) $("outputCard").replaceWith(keepOutput);
  else renderOutputCard(e.id, d);

  const approveBtn = $("approveBtn");
  if (approveBtn) approveBtn.onclick = async () => {
    await api("/api/episodes/" + e.id + "/approve", { method: "POST", body: JSON.stringify({ note: "approved in web UI" }) });
    lastDetailSig = "";
    await refreshAll();
  };
  const cancelBtn = $("cancelBtn");
  if (cancelBtn) cancelBtn.onclick = async () => {
    await api("/api/episodes/" + e.id + "/cancel", { method: "POST", body: "{}" });
    lastDetailSig = "";
    await refreshAll();
  };
  document.querySelectorAll(".rerunBtn").forEach((btn) => {
    btn.onclick = async () => {
      await api("/api/episodes/" + e.id + "/rerun", { method: "POST", body: JSON.stringify({ stage: btn.dataset.stage }) });
      lastDetailSig = "";
      await refreshAll();
    };
  });
  document.querySelectorAll(".previewBtn").forEach((btn) => {
    btn.onclick = async () => {
      const box = $("previewBox");
      const id = btn.dataset.id;
      const type = btn.dataset.type || "";
      const url = "/api/artifacts/" + id;
      if (type.startsWith("image/")) box.innerHTML = '<img src="' + url + '">';
      else if (type.startsWith("audio/")) box.innerHTML = '<audio controls src="' + url + '"></audio>';
      else if (type.startsWith("video/")) box.innerHTML = '<video controls src="' + url + '"></video>';
      else if (type.startsWith("text/") || type.includes("json") || type.includes("subrip")) {
        const txt = await (await fetch(url)).text();
        box.innerHTML = '<pre class="log">' + esc(txt) + '</pre>';
      } else {
        box.innerHTML = '<p class="muted">Binary file — use Download.</p>';
      }
    };
  });

  // Render Local Studio Scene Brief (1-click Copy Master Prompt for Cursor / Grok / Gemini)
  const briefArt = [...d.artifacts].reverse().find((a) => a.name === "scene-brief.json");
  if (briefArt) {
    renderSceneBriefBoard(briefArt);
  }

  // Studio mode: pick a topic from the 5 ideas, or hand the script to Claude Code.
  const ideasArt = [...d.artifacts].reverse().find((a) => a.name === "topic-ideas.json");
  if (ideasArt && e.status === "waiting" && e.currentStage === "topic.pick") {
    renderIdeasBoard(e.id, ideasArt);
  }
  const briefArt2 = [...d.artifacts].reverse().find((a) => a.name === "script-brief.json");
  if (briefArt2 && e.status === "waiting" && e.currentStage === "script.write") {
    renderScriptHandoff(e.id, briefArt2);
  }

  // Image prompt sheet for the illustrated pipeline (copy prompts into the Gemini app / Flow, save as beat-NN.png)
  const beatsArt = [...d.artifacts].reverse().find((a) => a.name === "beats.json");
  if (beatsArt && e.currentStage === "images.drop") {
    renderImageDropBoard(beatsArt);
  }

  // Render Director's Prompt Sheet for cinema episodes (1-click Copy for Nano Banana 3 + Veo 3.1)
  const conceptArt = [...d.artifacts].reverse().find((a) => a.name === "concept.json");
  const shotlistArt = [...d.artifacts].reverse().find((a) => a.name === "shotlist.json");
  if (conceptArt || shotlistArt) {
    renderCinemaBoard(e.id, conceptArt, shotlistArt);
  }
}

function latestArt(d, name) {
  return [...d.artifacts].reverse().find((a) => a.name === name);
}
function outputSig(d) {
  return ["video.mp4", "short.mp4", "thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg", "youtube.json"].map((n) => (latestArt(d, n) || {}).id || 0).join(",");
}

/** Finished output: watch the video and Short, compare thumbnails, copy the YouTube fields, upload. */
async function renderOutputCard(epId, d) {
  const host = $("outputCard");
  if (!host) return;
  const video = latestArt(d, "video.mp4");
  const short = latestArt(d, "short.mp4");
  const thumbs = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"].map((n) => latestArt(d, n)).filter(Boolean);
  const metaArt = latestArt(d, "youtube.json");
  host.dataset.sig = outputSig(d);
  if (!video && !short && !thumbs.length) { host.innerHTML = ""; return; }
  host.className = "card";
  host.innerHTML =
    '<h2>Output</h2>' +
    '<div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;align-items:start">' +
      (video ? '<div><div class="muted mono">video.mp4</div><video controls preload="metadata" src="/api/artifacts/' + video.id + '" style="width:100%;border-radius:6px;background:#000"></video></div>' : '<div></div>') +
      (short ? '<div><div class="muted mono">short.mp4</div><video controls preload="metadata" src="/api/artifacts/' + short.id + '" style="width:100%;max-height:520px;border-radius:6px;background:#000"></video></div>' : '<div></div>') +
    '</div>' +
    (thumbs.length ? '<div class="muted mono" style="margin-top:12px">thumbnails (upload the first; use all three in YouTube Test & Compare)</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">' +
      thumbs.map((a) => '<a href="/api/artifacts/' + a.id + '" target="_blank"><img src="/api/artifacts/' + a.id + '" style="width:100%;border-radius:6px;border:1px solid var(--border)"></a>').join("") + '</div>' : '') +
    '<div id="metaBox" style="margin-top:12px"></div>' +
    '<div id="uploadPanel" style="margin-top:12px"></div>';
  if (metaArt) {
    const m = await fetch("/api/artifacts/" + metaArt.id).then((r) => r.json());
    const field = (label, text, id) =>
      '<div style="margin-top:8px"><div class="row" style="justify-content:space-between"><strong>' + esc(label) + '</strong>' +
      '<button class="sm copyField" data-id="' + id + '">Copy</button></div><pre class="log" id="' + id + '" style="white-space:pre-wrap">' + esc(text) + '</pre></div>';
    $("metaBox").innerHTML =
      field("Title options", (m.titles || []).join("\\n"), "f-titles") +
      field("Description", m.description || "", "f-desc") +
      field("Tags", (m.tags || []).join(", "), "f-tags") +
      field("Pinned comment", m.pinnedComment || "", "f-pin") +
      field("Short title", (m.short || {}).title || "", "f-stitle") +
      field("Short description", (m.short || {}).description || "", "f-sdesc");
    document.querySelectorAll(".copyField").forEach((b) => {
      b.onclick = async () => { await navigator.clipboard.writeText($(b.dataset.id).textContent); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1200); };
    });
  }
  if (latestArt(d, "export.json") && metaArt) refreshUploadPanel(epId);
  else if (latestArt(d, "export.json")) $("uploadPanel").innerHTML = '<p class="muted">This episode was made before the YouTube fields step existed, so it cannot be uploaded from here. Episodes made with the current pipelines can.</p>';
}

let uploadTimer = null;
async function refreshUploadPanel(epId) {
  const host = $("uploadPanel");
  if (!host) return;
  const [yt, up] = await Promise.all([api("/api/youtube/status"), api("/api/episodes/" + epId + "/upload")]);
  const link = (label, rec) => rec && rec.url ? '<a href="' + esc(rec.url) + '" target="_blank">' + label + '</a>' : '';
  let html = '<div class="card" style="margin:0;background:#fafaf8"><h3 style="margin:0 0 8px">Upload to YouTube (private)</h3>';
  if (!yt.configured) {
    html += '<p class="muted">Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env first.</p>';
  } else if (!yt.connected) {
    html += '<p>Connect your channel once. Google will ask you to approve upload access.</p><a class="primary" href="/api/youtube/connect" target="_blank"><button class="primary">Connect YouTube</button></a>' +
      '<p class="muted mono" style="margin-top:6px">Redirect URI in use: ' + esc(yt.redirectUri) + '</p>';
  } else if (up.status === "running") {
    const p = up.progress || { percent: 0, message: "" };
    html += '<div style="height:14px;background:#eee;border-radius:7px;overflow:hidden"><div style="height:100%;width:' + p.percent + '%;background:#e4572e"></div></div>' +
      '<div class="mono" style="margin-top:6px">' + p.percent + '% · ' + esc(p.message) + '</div>';
  } else {
    const rec = up.record || {};
    if (rec.video) {
      html += '<p>Uploaded as <strong>private</strong>: ' + link("main video", rec.video) + (rec.short ? ' · ' + link("Short", rec.short) : '') + '</p>';
      if (rec.thumbnail && rec.thumbnail.error) html += '<div class="err-banner">Thumbnail: ' + esc(rec.thumbnail.error) + '</div>';
      if (rec.captions && rec.captions.error) html += '<div class="err-banner">Captions: ' + esc(rec.captions.error) + '</div>';
      html += '<p class="muted">Still to do in YouTube Studio: watch it, add thumbnails b and c to Test & Compare, link the Short to the video, post and pin the comment, then publish.</p>';
    }
    if (up.status === "error") html += '<div class="err-banner">' + esc(up.error || "upload failed") + '</div>';
    if (!rec.video || !rec.short || up.status === "error" || up.status === "partial") {
      html += '<button class="primary" id="uploadBtn">' + (rec.video ? "Finish upload" : "Upload now") + '</button> <span class="muted">Uploads stay private until you publish them.</span>';
    }
  }
  html += '</div>';
  host.innerHTML = html;
  const btn = $("uploadBtn");
  if (btn) btn.onclick = async () => {
    btn.disabled = true;
    btn.textContent = "Starting...";
    try { await api("/api/episodes/" + epId + "/upload", { method: "POST", body: "{}" }); } catch (err) { alert(err.message); }
    refreshUploadPanel(epId);
  };
  clearTimeout(uploadTimer);
  if (up.status === "running") uploadTimer = setTimeout(() => { if (selectedId === epId) refreshUploadPanel(epId); }, 1500);
}

async function renderIdeasBoard(epId, ideasArt) {
  const host = $("cinemaBoard");
  if (!host) return;
  const doc = await fetch("/api/artifacts/" + ideasArt.id).then((r) => r.json());
  const cards = (doc.ideas || []).map((t, i) =>
    '<div class="card" style="margin-bottom:10px">' +
      '<div class="row" style="justify-content:space-between;align-items:flex-start;gap:12px">' +
        '<div><h3 style="margin:0 0 6px">' + (i + 1) + '. ' + esc(t.title) + '</h3>' +
        '<div><strong>Hook:</strong> ' + esc(t.hook || "") + '</div>' +
        '<div class="muted" style="margin-top:4px">' + esc(t.pitch || t.angle || "") + '</div>' +
        '<div class="muted mono" style="margin-top:4px">' + esc(t.structure) + ' · ' + esc(String(t.targetDurationSec)) + 's</div></div>' +
        '<button class="primary pickBtn" data-i="' + i + '">Pick</button>' +
      '</div>' +
    '</div>'
  ).join("");
  host.innerHTML =
    '<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px">' +
      '<h2 style="margin:0">Choose a story (round ' + esc(String(doc.round || 1)) + ')</h2>' +
      '<button id="moreIdeasBtn">5 more ideas</button>' +
    '</div>' + cards + '</div>';
  document.querySelectorAll(".pickBtn").forEach((btn) => {
    btn.onclick = async () => {
      btn.textContent = "Picked";
      await api("/api/episodes/" + epId + "/pick-topic", { method: "POST", body: JSON.stringify({ index: Number(btn.dataset.i) }) });
      loadDetail(epId);
    };
  });
  const more = $("moreIdeasBtn");
  if (more) more.onclick = async () => {
    more.textContent = "Thinking...";
    await api("/api/episodes/" + epId + "/rerun", { method: "POST", body: JSON.stringify({ stage: "topic-ideas" }) });
    loadDetail(epId);
  };
}

async function renderScriptHandoff(epId, briefArt) {
  const host = $("cinemaBoard");
  if (!host) return;
  const doc = await fetch("/api/artifacts/" + briefArt.id).then((r) => r.json());
  host.innerHTML =
    '<div class="card">' +
      '<h2 style="margin:0 0 8px">Write the script with Claude</h2>' +
      '<p>Open Claude Code in this project folder and run:</p>' +
      '<pre class="log" style="font-size:16px">' + esc(doc.command) + '</pre>' +
      '<p class="muted">Claude reads <strong>' + esc(doc.dir) + '\\BRIEF.md</strong>, writes and checks the script, and saves <strong>script.json</strong> in the same folder.</p>' +
      '<div class="row" style="gap:8px"><button id="copyCmdBtn">Copy command</button>' +
      '<button class="primary" id="scriptDoneBtn">Script saved, continue</button></div>' +
    '</div>';
  $("copyCmdBtn").onclick = async () => { await navigator.clipboard.writeText(doc.command); $("copyCmdBtn").textContent = "Copied!"; };
  $("scriptDoneBtn").onclick = async () => {
    await api("/api/episodes/" + epId + "/approve", { method: "POST", body: JSON.stringify({ note: "script written in Claude Code" }) });
    loadDetail(epId);
  };
}

async function renderImageDropBoard(beatsArt) {
  const host = $("cinemaBoard");
  if (!host) return;
  const doc = await fetch("/api/artifacts/" + beatsArt.id).then((r) => r.json());
  const prompts = doc.imagePrompts || [];
  const rows = prompts.map((p, i) =>
    '<tr>' +
    '<td class="mono"><strong>' + esc(p.file) + '</strong></td>' +
    '<td style="font-size:12px">' + esc(p.scene) + '</td>' +
    '<td><button class="sm copyPromptBtn" data-i="' + i + '">Copy prompt</button></td>' +
    '</tr>'
  ).join("");
  host.innerHTML =
    '<div class="card">' +
      '<div class="row" style="justify-content:space-between;margin-bottom:8px">' +
        '<div><h2 style="margin:0">Illustrations (' + prompts.length + ')</h2>' +
        '<div class="muted mono">Generate each picture (16:9), save it as the file name shown into <strong>' + esc(doc.imagesDir || "images/episode-N") + '</strong>, then click Approve Gate. Missing pictures become text cards.</div></div>' +
        '<button class="primary" id="copyAllPromptsBtn">Copy all prompts</button>' +
      '</div>' +
      '<table><thead><tr><th>Save as</th><th>Scene</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '</div>';
  const copy = async (text, btn, label) => {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = label;
    setTimeout(() => { btn.textContent = old; }, 1200);
  };
  const all = $("copyAllPromptsBtn");
  if (all) all.onclick = () => copy(prompts.map((p) => p.file + "\\n" + p.prompt).join("\\n\\n"), all, "Copied!");
  document.querySelectorAll(".copyPromptBtn").forEach((btn) => {
    btn.onclick = () => copy(prompts[Number(btn.dataset.i)].prompt, btn, "Copied!");
  });
}

async function renderSceneBriefBoard(briefArt) {
  const host = $("cinemaBoard");
  if (!host) return;
  const brief = await fetch("/api/artifacts/" + briefArt.id).then((r) => r.json());
  const rows = (brief.beats || []).map((b) =>
    '<tr>' +
    '<td class="mono"><strong>' + esc(b.file) + '</strong><div class="muted">' + b.startSec + 's → ' + b.endSec + 's (' + b.durationInFrames + 'f)</div></td>' +
    '<td class="mono">' + esc(b.heading) + '</td>' +
    '<td style="font-size:12px">' + esc(b.narration) + '<div class="muted" style="margin-top:3px">Visual: ' + esc(b.visualCue) + '</div></td>' +
    '</tr>'
  ).join("");

  host.innerHTML =
    '<div class="card">' +
      '<div class="row" style="justify-content:space-between;margin-bottom:8px">' +
        '<div><h2 style="margin:0">Local Studio — Custom Scene Brief</h2>' +
        '<div class="muted mono">Drop <strong>Scene01.tsx .. Scene' + String((brief.beats || []).length).padStart(2, "0") + '.tsx</strong> (+ any <strong>components/*.tsx</strong>) into <strong>' + esc(brief.scenesDir) + '</strong>, then click Approve Gate.</div></div>' +
        '<button class="primary" id="copyMasterPromptBtn">Copy Master Prompt (Cursor / Grok / Gemini)</button>' +
      '</div>' +
      '<table><thead><tr><th>File & Timing</th><th>Beat</th><th>Spoken Narration & Visual Cue</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '</div>';

  const btn = $("copyMasterPromptBtn");
  if (btn) {
    btn.onclick = async () => {
      await navigator.clipboard.writeText(brief.masterPrompt || "");
      btn.textContent = "Copied Master Prompt!";
      setTimeout(() => { btn.textContent = "Copy Master Prompt (Cursor / Grok / Gemini)"; }, 1500);
    };
  }
}

async function renderCinemaBoard(epId, conceptArt, shotlistArt) {
  const host = $("cinemaBoard");
  if (!host) return;
  const [concept, shotlist] = await Promise.all([
    conceptArt ? fetch("/api/artifacts/" + conceptArt.id).then((r) => r.json()) : null,
    shotlistArt ? fetch("/api/artifacts/" + shotlistArt.id).then((r) => r.json()) : null,
  ]);
  const prompts = [];
  const addPromptBtn = (label, text) => {
    const idx = prompts.push(text) - 1;
    return '<button class="sm copyPromptBtn" data-pidx="' + idx + '">' + esc(label) + '</button>';
  };

  let html = '<div class="card"><h2>Director&apos;s Prompt Sheet (Google Flow: Nano Banana 3 + Veo 3.1)</h2>';
  html += '<p class="muted mono">Drop generated clips as <strong>shot-01.mp4</strong> .. <strong>shot-12.mp4</strong> (+ optional <strong>poster.jpg</strong>) into <strong>clips/episode-' + epId + '/</strong>, then click Approve.</p>';

  if (concept) {
    html += '<div style="margin-bottom:12px"><strong>' + esc(concept.title) + '</strong> — ' + esc(concept.logline) +
      '<div class="muted" style="margin-top:4px"><strong>Twist:</strong> ' + esc(concept.twist) + '</div>' +
      '<div class="muted mono" style="margin-top:4px">Visual Bible: ' + esc(concept.visualBible.palette) + ' | ' + esc(concept.visualBible.cameraStyle) + '</div></div>';
    html += '<table><thead><tr><th>Character (Nano Banana 3)</th><th>Prompt</th><th>Copy</th></tr></thead><tbody>' +
      (concept.characters || []).map((c) =>
        '<tr><td class="mono"><strong>' + esc(c.name) + '</strong><div class="muted">' + esc(c.role) + '</div></td>' +
        '<td style="font-size:12px">' + esc(c.nanoBananaPrompt) + '</td>' +
        '<td>' + addPromptBtn("Copy Character", c.nanoBananaPrompt) + '</td></tr>'
      ).join("") + '</tbody></table>';
  }

  if (shotlist) {
    html += '<div class="row" style="margin:12px 0"><strong>Poster (16:9 Nano Banana 3):</strong> ' +
      addPromptBtn("Copy Poster Prompt", shotlist.posterPrompt) + '</div>';
    html += '<table><thead><tr><th>Shot</th><th>Act / Chars</th><th>Nano Banana 3 Keyframe</th><th>Veo 3.1 Motion + SFX</th></tr></thead><tbody>' +
      (shotlist.shots || []).map((s) =>
        '<tr>' +
        '<td class="mono"><strong>shot-' + String(s.id).padStart(2, "0") + '.mp4</strong><div class="muted">' + s.durationSec + 's</div></td>' +
        '<td class="mono">' + esc(s.act) + '<div class="muted">' + esc((s.attachCharacters || []).join(", ") || "none") + '</div></td>' +
        '<td style="font-size:12px">' + addPromptBtn("Copy Keyframe", s.keyframePrompt) + '<div style="margin-top:4px">' + esc(s.keyframePrompt) + '</div></td>' +
        '<td style="font-size:12px">' + addPromptBtn("Copy Veo Motion", s.motionPrompt) + '<div style="margin-top:4px">' + esc(s.motionPrompt) + '</div></td>' +
        '</tr>'
      ).join("") + '</tbody></table>';
  }

  html += '</div>';
  host.innerHTML = html;
  host.querySelectorAll(".copyPromptBtn").forEach((btn) => {
    btn.onclick = async () => {
      const txt = prompts[Number(btn.dataset.pidx)] || "";
      await navigator.clipboard.writeText(txt);
      const old = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = old; }, 1200);
    };
  });
}

async function loadSettings() {
  const { settings } = await api("/api/settings");
  const keys = Object.keys(settings);
  $("settingsList").innerHTML = keys.length
    ? '<table><tbody>' + keys.map((k) =>
        '<tr><td class="mono">' + esc(k) + '</td><td class="mono">' + esc(JSON.stringify(settings[k])) + '</td>' +
        '<td><button class="sm delSet" data-key="' + esc(k) + '">Delete</button></td></tr>'
      ).join("") + '</tbody></table>'
    : '<p class="muted">No workspace overrides (using module defaults).</p>';
  document.querySelectorAll(".delSet").forEach((b) => {
    b.onclick = async () => { await api("/api/settings/" + encodeURIComponent(b.dataset.key), { method: "DELETE" }); await loadSettings(); };
  });
}

$("createForm").onsubmit = async (ev) => {
  ev.preventDefault();
  $("createMsg").textContent = "";
  try {
    const params = JSON.parse($("paramsInput").value || "{}");
    if (params.targetDurationSec === undefined && $("durationSel")) {
      params.targetDurationSec = Number($("durationSel").value) || 165;
    }
    const { episode } = await api("/api/episodes", {
      method: "POST",
      body: JSON.stringify({ pipeline: $("pipelineSel").value, params }),
    });
    selectedId = episode.id;
    $("createMsg").textContent = "Started #" + episode.id;
    await refreshAll();
  } catch (err) {
    $("createMsg").textContent = err.message;
  }
};

$("settingForm").onsubmit = async (ev) => {
  ev.preventDefault();
  $("settingMsg").textContent = "";
  try {
    const key = $("setKey").value.trim();
    const value = JSON.parse($("setVal").value);
    await api("/api/settings/" + encodeURIComponent(key), { method: "PUT", body: JSON.stringify({ value }) });
    $("settingMsg").textContent = "Saved " + key;
    await loadSettings();
  } catch (err) {
    $("settingMsg").textContent = err.message;
  }
};

$("settingsToggle").onclick = () => {
  const p = $("settingsPanel");
  const show = p.style.display === "none";
  p.style.display = show ? "block" : "none";
  if (show) loadSettings();
};

$("refreshBtn").onclick = () => refreshAll();

async function refreshAll() {
  try {
    await loadHeaderAndCatalog();
    await loadEpisodes();
    await loadDetail();
  } catch (err) {
    $("health").textContent = "error: " + err.message;
  }
}

// The pipeline Runs view only refreshes while it is the visible tab.
window.__runsRefresh = refreshAll;
setInterval(() => { if (window.__dashView === "runs" && $("autoRefresh").checked) refreshAll(); }, 3000);
</script>
<script>${LIBRARY_JS}</script>
</body>
</html>
`
