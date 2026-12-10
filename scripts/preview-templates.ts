// Dev tool: renders one still of every template scene (real Chromium) into ./data/preview-templates/ so you can eyeball the look.
// Usage: node --import tsx scripts/preview-templates.ts [sceneKind|paper]   (e.g. 3d-map = only map scenes; paper = the notebook-card set)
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
import { fetchIconifyIcons } from "../src/modules/assets/index.js"
const icons = await fetchIconifyIcons(["lucide:hand", "lucide:lock", "lucide:arrow-up", "lucide:heart"]).catch(() => ({}))
const assets = { models: [], icons, photos: photo ? [photo] : [] }
const catalog = buildAssetCatalogModuleTs(assets)
const photoPaths = photo ? { [photo.key]: photo.localPath } : {}
const b = (o: Partial<AlignedBeat>): AlignedBeat => ({ id: 1, heading: "Why it matters", narration: "x", visualCue: "v", startSec: 0, endSec: 7, ...o })
const arg = process.argv[2]
const paperMode = arg === "paper"
const only = paperMode ? undefined : arg
const paperBeats: AlignedBeat[] = [
  b({ sceneKind: "statement", statement: { text: "Sit still for three hours and your legs start to fail.", emphasis: ["three", "hours", "fail"] } }),
  b({ sceneKind: "flow", flow: { title: "How a calf pumps blood", steps: [{ label: "Squeeze", icon: "lucide:hand" }, { label: "Valves shut", icon: "lucide:lock" }, { label: "Blood climbs", icon: "lucide:arrow-up" }, { label: "Heart", icon: "lucide:heart" }] } }),
  b({ sceneKind: "stat", stat: { value: "2.6%", label: "ankle swelling after three hours of sitting" } }),
  b({ sceneKind: "pie", pie: { title: "Where the water goes", slices: [{ label: "Farming", value: 70 }, { label: "Industry", value: 19 }, { label: "Homes", value: 11 }] } }),
  b({ sceneKind: "split", split: { left: { title: "Still leg", note: "artery barely widened", verdict: "no" }, right: { title: "Fidgeting leg", note: "artery stayed open", verdict: "yes" } } }),
  b({ sceneKind: "list", list: { title: "Three things to try", items: ["Stand every 30 minutes", "Rock your heels", "Walk to refill water"] } }),
  b({ sceneKind: "compare", heading: "Hours sitting vs ankle swelling", bars: [{ label: "Still", value: 2.6, displayValue: "+2.6%", highlight: true }, { label: "Fidgeting", value: 0.15, displayValue: "+0.15%" }] }),
  b({ sceneKind: "timeline", heading: "How it unfolded", timeline: [{ time: "1931", label: "Work starts" }, { time: "1935", label: "Last pour" }, { time: "1936", label: "Power on" }] }),
  b({ sceneKind: "quote", quote: { text: "The calf is a second heart.", attribution: "A physiologist" } }),
  b({ sceneKind: "map", map: { title: "Spice route", highlight: ["India", "Egypt", "Italy"], route: { from: [77.2, 28.6], to: [12.5, 41.9], label: "about 6,000 km" }, pins: [{ label: "Delhi", lon: 77.2, lat: 28.6 }, { label: "Rome", lon: 12.5, lat: 41.9 }] } }),
  b({ sceneKind: "cta", statement: { text: "Like and subscribe." } }),
]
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
const beats = paperMode ? paperBeats : only ? allBeats.filter((x) => x.sceneKind === only) : allBeats
const work = await mkdtemp(join(tmpdir(), "yf-preview-"))
const t0 = Date.now()
for (let i = 0; i < beats.length; i++) {
  const code = buildTemplateSceneCode(beats[i]!, { index: i, total: beats.length, photoKeys: new Set(photo ? [photo.key] : []), modelKeys: new Set(), iconKeys: new Set(Object.keys(icons)), look: paperMode ? "paper" : "dark" })
  try {
    const r = await renderScenePreviewStills({ workDir: work, episodeId: 7, sceneIndex: i, code, durationInFrames: 210, extraFiles: { "asset-catalog.ts": catalog }, photoPaths, outDir: join(out, `s${i + 1}`) })
    console.log(i + 1, beats[i]!.sceneKind, r.latePath, Math.round(r.latePng.length / 1024) + "KB", Math.round((Date.now() - t0) / 1000) + "s")
  } catch (e) {
    console.log(i + 1, beats[i]!.sceneKind, "FAILED", String(e).slice(0, 300))
  }
}
