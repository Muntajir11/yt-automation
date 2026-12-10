import { existsSync } from "node:fs"
import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"

export interface CachedModel3D {
  /** Short slug key used in `<StudioModel3D modelKey="..." />` (e.g. "ship", "bridge"). */
  key: string
  query: string
  title: string
  source: "polypizza" | "sketchfab"
  attribution: string
  /** Absolute path to the cached `.glb` binary on local disk. */
  localPath: string
  sizeBytes: number
}

export interface IconifySvgEntry {
  body: string
  width: number
  height: number
}

export interface CachedPhoto {
  /** Slug used in `<PhotoPlate photoKey="..." />`. */
  key: string
  query: string
  title: string
  /** Human-readable credit line, e.g. "Jane Doe / Wikimedia Commons, CC BY-SA 4.0". */
  credit: string
  sourceUrl: string
  ext: "jpg" | "png"
  /** Absolute path to the cached image on local disk. */
  localPath: string
  width: number
  height: number
}

export interface EpisodeReadyAssets {
  models: CachedModel3D[]
  icons: Record<string, IconifySvgEntry>
  photos?: CachedPhoto[]
}

interface PolyPizzaSearchResponse {
  total?: number
  results?: {
    ID?: string
    Title?: string
    Attribution?: string
    Download?: string
    "Tri Count"?: number
  }[]
}

interface SketchfabSearchResponse {
  results?: {
    uid?: string
    name?: string
    faceCount?: number
    user?: { displayName?: string; username?: string }
  }[]
}

interface SketchfabDownloadResponse {
  glb?: {
    url?: string
    size?: number
  }
}

function slugKey(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28) || "model"
  )
}

function getCacheRoot(): string {
  return resolve((process.env.ASSET_CACHE_DIR ?? "").trim() || "./data/asset-cache")
}

/**
 * Search and download a ready-made `.glb` 3D model from Poly Pizza (CC0 low-poly, fast & clean)
 * or Sketchfab v3 Download API (`downloadable=true`, direct `.glb` format, `< 18 MB`).
 * Results are cached permanently under `./data/asset-cache/3d/` so repeated queries cost 0 API calls.
 */
export async function fetchReadyModel3D(
  query: string,
  opts: {
    polyPizzaKey?: string
    sketchfabToken?: string
    cacheDir?: string
    fetchImpl?: typeof fetch
    signal?: AbortSignal
  } = {},
): Promise<CachedModel3D | null> {
  const cleanQuery = query.trim().replace(/\s+/g, " ")
  if (!cleanQuery) return null

  const key = slugKey(cleanQuery)
  const cacheDir = opts.cacheDir ?? join(getCacheRoot(), "3d")
  await mkdir(cacheDir, { recursive: true })
  const glbPath = join(cacheDir, `${key}.glb`)
  const metaPath = join(cacheDir, `${key}.json`)

  if (existsSync(glbPath) && existsSync(metaPath)) {
    try {
      const meta = JSON.parse(await readFile(metaPath, "utf8")) as Omit<CachedModel3D, "localPath" | "sizeBytes">
      const st = await stat(glbPath)
      if (st.size > 200) {
        return { ...meta, localPath: glbPath, sizeBytes: st.size }
      }
    } catch {
      // re-fetch if corrupted
    }
  }

  const fetchImpl = opts.fetchImpl ?? fetch
  const polyKey = (opts.polyPizzaKey ?? process.env.POLY_PIZZA_API_KEY ?? "").trim()
  const sketchToken = (opts.sketchfabToken ?? process.env.SKETCHFAB_API_TOKEN ?? "").trim()
  const timeoutSig = AbortSignal.timeout(25_000)
  const sig = opts.signal ? AbortSignal.any([opts.signal, timeoutSig]) : timeoutSig

  // 1. Try Poly Pizza first (curated clean WebGL topologies, lightweight CC0 .glb files)
  if (polyKey) {
    try {
      const res = await fetchImpl(`https://api.poly.pizza/v1.1/search/${encodeURIComponent(cleanQuery)}`, {
        headers: { "x-auth-token": polyKey, accept: "application/json" },
        signal: sig,
      })
      if (res.ok) {
        const data = (await res.json()) as PolyPizzaSearchResponse
        const hit = (data.results ?? []).find((r) => typeof r.Download === "string" && r.Download.endsWith(".glb"))
        if (hit?.Download) {
          const dl = await fetchImpl(hit.Download, { signal: sig })
          if (dl.ok) {
            const buf = Buffer.from(await dl.arrayBuffer())
            if (buf.length > 200 && buf.length <= 20_000_000) {
              await writeFile(glbPath, buf)
              const meta = {
                key,
                query: cleanQuery,
                title: hit.Title ?? cleanQuery,
                source: "polypizza" as const,
                attribution: hit.Attribution ?? `${hit.Title ?? cleanQuery} (Poly Pizza)`,
              }
              await writeFile(metaPath, JSON.stringify(meta, null, 2), "utf8")
              return { ...meta, localPath: glbPath, sizeBytes: buf.length }
            }
          }
        }
      }
    } catch {
      // fall through to Sketchfab
    }
  }

  // 2. Try Sketchfab v3 Search + direct GLB Download API
  if (sketchToken) {
    try {
      const searchUrl = new URL("https://api.sketchfab.com/v3/search")
      searchUrl.searchParams.set("type", "models")
      searchUrl.searchParams.set("q", cleanQuery)
      searchUrl.searchParams.set("downloadable", "true")
      searchUrl.searchParams.set("archives_flavours", "false")
      searchUrl.searchParams.set("max_face_count", "85000")
      searchUrl.searchParams.set("count", "6")

      const sRes = await fetchImpl(searchUrl, {
        headers: { Authorization: `Token ${sketchToken}`, accept: "application/json" },
        signal: sig,
      })
      if (sRes.ok) {
        const sData = (await sRes.json()) as SketchfabSearchResponse
        for (const item of (sData.results ?? []).slice(0, 3)) {
          if (!item.uid) continue
          const dRes = await fetchImpl(`https://api.sketchfab.com/v3/models/${encodeURIComponent(item.uid)}/download`, {
            headers: { Authorization: `Token ${sketchToken}`, accept: "application/json" },
            signal: sig,
          })
          if (!dRes.ok) continue
          const dData = (await dRes.json()) as SketchfabDownloadResponse
          const glbUrl = dData.glb?.url
          const glbSize = dData.glb?.size ?? 0
          if (!glbUrl || (glbSize > 0 && glbSize > 22_000_000)) continue

          const binRes = await fetchImpl(glbUrl, { signal: sig })
          if (!binRes.ok) continue
          const buf = Buffer.from(await binRes.arrayBuffer())
          if (buf.length > 200 && buf.length <= 22_000_000) {
            await writeFile(glbPath, buf)
            const creator = item.user?.displayName || item.user?.username || "Sketchfab Creator"
            const meta = {
              key,
              query: cleanQuery,
              title: item.name ?? cleanQuery,
              source: "sketchfab" as const,
              attribution: `"${item.name ?? cleanQuery}" by ${creator} (Sketchfab CC)`,
            }
            await writeFile(metaPath, JSON.stringify(meta, null, 2), "utf8")
            return { ...meta, localPath: glbPath, sizeBytes: buf.length }
          }
        }
      }
    } catch {
      // graceful degrade if offline or rate-limited
    }
  }

  return null
}

/**
 * Fetch crisp ready-made open-source SVG icons/logos from Iconify's 275,000+ catalog
 * (`lucide:cpu`, `mdi:bridge`, `carbon:satellite`, `simple-icons:linux`, `tabler:radar`, etc.).
 * Cached locally on disk so renders run 100% deterministically offline.
 */
export async function fetchIconifyIcons(
  iconSpecs: string[],
  opts: { cacheDir?: string; fetchImpl?: typeof fetch; signal?: AbortSignal } = {},
): Promise<Record<string, IconifySvgEntry>> {
  const cacheDir = opts.cacheDir ?? join(getCacheRoot(), "iconify")
  await mkdir(cacheDir, { recursive: true })
  const fetchImpl = opts.fetchImpl ?? fetch

  const result: Record<string, IconifySvgEntry> = {}
  const missingByPrefix = new Map<string, string[]>()

  for (const spec of iconSpecs) {
    const clean = spec.trim().toLowerCase()
    const [prefix, name] = clean.split(":")
    if (!prefix || !name || !/^[a-z0-9-]+$/.test(prefix) || !/^[a-z0-9-]+$/.test(name)) continue
    const cachedFile = join(cacheDir, `${prefix}__${name}.json`)
    if (existsSync(cachedFile)) {
      try {
        result[`${prefix}:${name}`] = JSON.parse(await readFile(cachedFile, "utf8")) as IconifySvgEntry
        continue
      } catch {
        // re-fetch
      }
    }
    const arr = missingByPrefix.get(prefix) ?? []
    if (!arr.includes(name)) arr.push(name)
    missingByPrefix.set(prefix, arr)
  }

  if (missingByPrefix.size === 0) return result

  const timeoutSig = AbortSignal.timeout(12_000)
  const sig = opts.signal ? AbortSignal.any([opts.signal, timeoutSig]) : timeoutSig

  for (const [prefix, names] of missingByPrefix.entries()) {
    try {
      const url = `https://api.iconify.design/${encodeURIComponent(prefix)}.json?icons=${encodeURIComponent(names.join(","))}`
      const res = await fetchImpl(url, { signal: sig })
      if (!res.ok) continue
      const data = (await res.json()) as {
        width?: number
        height?: number
        icons?: Record<string, { body?: string; width?: number; height?: number }>
      }
      const defaultW = data.width ?? 24
      const defaultH = data.height ?? 24
      for (const [iconName, iconData] of Object.entries(data.icons ?? {})) {
        if (!iconData?.body) continue
        const entry: IconifySvgEntry = {
          body: iconData.body,
          width: iconData.width ?? defaultW,
          height: iconData.height ?? defaultH,
        }
        result[`${prefix}:${iconName}`] = entry
        await writeFile(join(cacheDir, `${prefix}__${iconName}.json`), JSON.stringify(entry), "utf8").catch(() => {})
      }
    } catch {
      // ignore offline
    }
  }

  return result
}

/** Default baseline technical icons always pre-cached for documentary HUDs & schematics. */
export const BASELINE_DOCUMENTARY_ICONS = [
  "mdi:bridge",
  "mdi:ferry",
  "mdi:airplane",
  "mdi:submarine",
  "mdi:satellite-variant",
  "mdi:server-network",
  "mdi:chip",
  "mdi:radar",
  "mdi:alert-octagon",
  "mdi:shield-check",
  "mdi:gauge-full",
  "mdi:transmission-tower",
  "mdi:factory",
  "mdi:earth",
  "mdi:map-marker-radius",
  "mdi:waveform",
  "carbon:network-4",
  "carbon:meter-alt",
  "lucide:cpu",
  "lucide:radio",
  "lucide:compass",
  "lucide:layers",
] as const

/**
 * Generate a self-contained TypeScript catalog module (`asset-catalog.ts`) packed into Remotion's
 * `extraFiles` so scenes can render pre-fetched Iconify vectors synchronously and reference cached `.glb` keys.
 */
export function buildAssetCatalogModuleTs(assets: EpisodeReadyAssets): string {
  const photoMap: Record<string, { file: string; title: string; credit: string; width: number; height: number }> = {}
  for (const ph of assets.photos ?? []) {
    photoMap[ph.key] = { file: `assets-photos/${ph.key}.${ph.ext}`, title: ph.title, credit: ph.credit, width: ph.width, height: ph.height }
  }
  const modelMap: Record<string, { file: string; title: string; source: string; attribution: string }> = {}
  for (const m of assets.models) {
    modelMap[m.key] = {
      file: `assets-3d/${m.key}.glb`,
      title: m.title,
      source: m.source,
      attribution: m.attribution,
    }
  }
  return [
    "// Auto-generated per-episode ready-made asset catalog (Iconify 275k SVGs + Sketchfab/PolyPizza 3D GLBs)",
    `export const READY_3D_MODELS: Record<string, { file: string; title: string; source: string; attribution: string }> = ${JSON.stringify(modelMap, null, 2)};`,
    `export const READY_ICONIFY_SVGS: Record<string, { body: string; width: number; height: number }> = ${JSON.stringify(assets.icons, null, 2)};`,
    `export const READY_PHOTOS: Record<string, { file: string; title: string; credit: string; width: number; height: number }> = ${JSON.stringify(photoMap, null, 2)};`,
  ].join("\n")
}


// ---------- Real photos (Wikimedia Commons) ----------

const COMMONS_UA = "yt-automation/0.1 (educational explainer videos; contact via repository)"

function stripHtml(v: string | undefined): string {
  return (v ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
}

interface CommonsPage {
  title?: string
  imageinfo?: {
    url?: string
    thumburl?: string
    thumbwidth?: number
    thumbheight?: number
    descriptionurl?: string
    mime?: string
    extmetadata?: Record<string, { value?: string } | undefined>
  }[]
}

/**
 * Find and cache one real, freely licensed landscape photo for `query` from Wikimedia Commons.
 * Real photographs are the strongest "this was made by a person" signal a faceless channel has, and Commons
 * licences require attribution, so the credit line is returned for on-screen and description use.
 * Cached forever under `./data/asset-cache/photos/`.
 */
export async function fetchCommonsPhoto(
  query: string,
  opts: { cacheDir?: string; fetchImpl?: typeof fetch; signal?: AbortSignal; userAgent?: string } = {},
): Promise<CachedPhoto | null> {
  const clean = query.trim().replace(/\s+/g, " ")
  if (!clean) return null
  const fetchImpl = opts.fetchImpl ?? fetch
  const ua = opts.userAgent ?? ((process.env.WIKIMEDIA_USER_AGENT ?? "").trim() || COMMONS_UA)
  const key = slugKey(clean)
  const cacheDir = opts.cacheDir ?? join(getCacheRoot(), "photos")
  await mkdir(cacheDir, { recursive: true })
  const metaPath = join(cacheDir, `${key}.json`)

  if (existsSync(metaPath)) {
    try {
      const meta = JSON.parse(await readFile(metaPath, "utf8")) as Omit<CachedPhoto, "localPath">
      const localPath = join(cacheDir, `${key}.${meta.ext}`)
      if (existsSync(localPath)) return { ...meta, localPath }
    } catch {
      // fall through and refetch
    }
  }

  const queries = [clean, clean.split(" ").slice(0, 3).join(" ")].filter((q, i, a) => q && a.indexOf(q) === i)
  for (const q of queries) {
    const url = new URL("https://commons.wikimedia.org/w/api.php")
    url.searchParams.set("action", "query")
    url.searchParams.set("generator", "search")
    url.searchParams.set("gsrnamespace", "6")
    url.searchParams.set("gsrsearch", `${q} filetype:bitmap`)
    url.searchParams.set("gsrlimit", "12")
    url.searchParams.set("prop", "imageinfo")
    url.searchParams.set("iiprop", "url|mime|size|extmetadata")
    url.searchParams.set("iiurlwidth", "1920")
    url.searchParams.set("format", "json")

    let res: Response
    try {
      res = await fetchImpl(url, { headers: { "user-agent": ua, accept: "application/json" }, signal: opts.signal })
    } catch {
      return null
    }
    if (!res.ok) continue
    const body = (await res.json()) as { query?: { pages?: Record<string, CommonsPage> } }
    const pages = Object.values(body.query?.pages ?? {})
    for (const p of pages) {
      const info = p.imageinfo?.[0]
      const mime = (info?.mime ?? "").toLowerCase()
      if (!info || (mime !== "image/jpeg" && mime !== "image/png")) continue
      const w = info.thumbwidth ?? 0
      const h = info.thumbheight ?? 0
      if (w < 1000 || h < 600 || w < h) continue // want a usable landscape frame
      const dl = info.thumburl || info.url
      if (!dl) continue
      const meta = info.extmetadata ?? {}
      const license = stripHtml(meta.LicenseShortName?.value) || "Wikimedia Commons"
      if (/fair use|non-?free/i.test(license)) continue
      const author = stripHtml(meta.Artist?.value).slice(0, 60)
      const credit = `${author ? `${author} / ` : ""}Wikimedia Commons, ${license}`
      const imgRes = await fetchImpl(dl, { headers: { "user-agent": ua }, signal: opts.signal }).catch(() => null)
      if (!imgRes?.ok) continue
      const data = Buffer.from(await imgRes.arrayBuffer())
      if (data.length < 30_000) continue
      const ext: "jpg" | "png" = mime === "image/png" ? "png" : "jpg"
      const localPath = join(cacheDir, `${key}.${ext}`)
      await writeFile(localPath, data)
      const photo: Omit<CachedPhoto, "localPath"> = {
        key,
        query: clean,
        title: stripHtml(p.title).replace(/^File:/, "").replace(/\.[a-z]+$/i, "").slice(0, 100),
        credit,
        sourceUrl: info.descriptionurl ?? dl,
        ext,
        width: w,
        height: h,
      }
      await writeFile(metaPath, JSON.stringify(photo, null, 2), "utf8")
      return { ...photo, localPath }
    }
  }
  return null
}

export { slugKey as photoKeyFor }
