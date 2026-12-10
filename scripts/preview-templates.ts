// Dev tool: renders one still of every template scene (real Chromium) into ./data/preview-templates/ so you can eyeball the look.
// Usage: node --import tsx scripts/preview-templates.ts [sceneKind]   (e.g. 3d-map to render only map scenes)
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { buildAssetCatalogModuleTs, fetchCommonsPhoto, photoKeyFor } from "../src/modules/assets/index.js"
import { buildTemplateSceneCode } from "../src/modules/animate/templates.js"
import { renderScenePreviewStills } from "../src/modules/video/remotion.js"
import type { AlignedBeat } from "../src/modules/animate/index.js"

const out = "./data/preview-templates"
const photo = await fetchCommonsPhoto("Hoover Dam aerial")
console.log("photo:", photo ? `${photo.title} | ${photo.credit}` : "NONE")
const assets = { models: [], icons: {}, photos: photo ? [photo] : [] }
const catalog = buildAssetCatalogModuleTs(assets)
const photoPaths = photo ? { [photo.key]: photo.localPath } : {}
const b = (o: Partial<AlignedBeat>): AlignedBeat => ({ id: 1, heading: "Why it matters", narration: "x", visualCue: "v", startSec: 0, endSec: 7, ...o })
const only = process.argv[2]
const allBeats: AlignedBeat[] = [
  b({ sceneKind: "photo", act: "COLD OPEN", heading: "Hoover Dam, 1936", photoQuery: "Hoover Dam aerial" }),
  b({ sceneKind: "stat", act: "PART 1", stat: { value: "$375M", label: "What the delay cost the company" } }),
  b({ sceneKind: "compare", heading: "Output compared", bars: [{ label: "Hoover Dam", value: 2080, displayValue: "2,080 MW" }, { label: "Itaipu", value: 14000, displayValue: "14,000 MW", highlight: true }, { label: "Grand Coulee", value: 6809, displayValue: "6,809 MW" }] }),
  b({ sceneKind: "timeline", heading: "Five years", timeline: [{ time: "1931", label: "Work starts" }, { time: "1933", label: "Diversion" }, { time: "1935", label: "Last pour" }, { time: "1936", label: "Power on" }] }),
  b({ sceneKind: "quote", quote: { text: "We built it in five years and never looked back.", attribution: "Frank Crowe, engineer" } }),
  b({ sceneKind: "d3-telemetry", heading: "Lake Mead level", chart: { title: "Lake Mead level", unit: " ft", threshold: 1050, thresholdLabel: "CRITICAL", data: [{ label: "2000", value: 1200 }, { label: "2005", value: 1130 }, { label: "2010", value: 1090 }, { label: "2015", value: 1075 }, { label: "2022", value: 1040 }] } }),
  b({ sceneKind: "3d-map", act: "PART 1", heading: "Hoover Dam", mapCoords: { from: [-114.7377, 36.0161], fromLabel: "Hoover Dam" } }),
  b({ sceneKind: "chapter-card", act: "PART 2", heading: "THE HIDDEN COST" }),
  b({ sceneKind: "headline", act: "PART 3", heading: "What happens next" }),
]
const beats = only ? allBeats.filter((x) => x.sceneKind === only) : allBeats
const work = await mkdtemp(join(tmpdir(), "yf-preview-"))
const t0 = Date.now()
for (let i = 0; i < beats.length; i++) {
  const code = buildTemplateSceneCode(beats[i]!, { index: i, total: beats.length, photoKeys: new Set(photo ? [photo.key] : []), modelKeys: new Set(), iconKeys: new Set() })
  try {
    const r = await renderScenePreviewStills({ workDir: work, episodeId: 7, sceneIndex: i, code, durationInFrames: 210, extraFiles: { "asset-catalog.ts": catalog }, photoPaths, outDir: join(out, `s${i + 1}`) })
    console.log(i + 1, beats[i]!.sceneKind, r.latePath, Math.round(r.latePng.length / 1024) + "KB", Math.round((Date.now() - t0) / 1000) + "s")
  } catch (e) {
    console.log(i + 1, beats[i]!.sceneKind, "FAILED", String(e).slice(0, 300))
  }
}
