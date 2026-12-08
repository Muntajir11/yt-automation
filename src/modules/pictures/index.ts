import { packBundle, type BundleEntry } from "../../kernel/bundle.js"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { StoryboardDoc } from "../storyboard/index.js"

export interface ImageRequest {
  prompt: string
  width: number
  height: number
  stockQuery?: string
  signal?: AbortSignal
}

export interface ImageResult {
  data: Buffer
  contentType: string
  credit?: string
}

export interface ImageProvider {
  generate(req: ImageRequest): Promise<ImageResult>
}

/**
 * Free custom AI image provider via Pollinations.ai (no API key, no credit card, no watermark).
 * Generates visuals directly from storyboard prompts.
 */
export function createPollinationsProvider(opts: { fetchImpl?: typeof fetch } = {}): ImageProvider {
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async generate(req: ImageRequest): Promise<ImageResult> {
      const prompt = req.prompt.trim().slice(0, 400)
      if (!prompt) throw new StageError("image prompt is empty", false)
      // Deterministic positive integer seed from prompt so retries stay coherent.
      let hash = 0
      for (let i = 0; i < prompt.length; i++) hash = (hash * 31 + prompt.charCodeAt(i)) | 0
      const seed = Math.abs(hash) % 1_000_000

      const url = new URL(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`)
      url.searchParams.set("width", String(req.width))
      url.searchParams.set("height", String(req.height))
      url.searchParams.set("nologo", "true")
      url.searchParams.set("seed", String(seed))

      const res = await fetchImpl(url, { signal: req.signal })
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500
        throw new StageError(`Pollinations HTTP ${res.status}`, retryable)
      }
      const data = Buffer.from(await res.arrayBuffer())
      if (data.length < 1000) throw new StageError("Pollinations returned an empty or tiny image", true)
      return {
        data,
        contentType: res.headers.get("content-type") ?? "image/jpeg",
      }
    },
  }
}

interface WikimediaResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string
        imageinfo?: {
          url?: string
          thumburl?: string
          mime?: string
          descriptionurl?: string
          extmetadata?: { Artist?: { value?: string }; LicenseShortName?: { value?: string } }
        }[]
      }
    >
  }
}

const DEFAULT_UA = "YouTubeFactory/1.0 (https://github.com/Muntajir11/yt-automation)"

/**
 * Free real-photo provider using Wikimedia Commons (no API key required).
 * Great for documentary/history/science topics and avoids generic AI-slop visuals.
 */
export function createWikimediaProvider(opts: { fetchImpl?: typeof fetch; userAgent?: () => string } = {}): ImageProvider {
  const fetchImpl = opts.fetchImpl ?? fetch
  const getUa = opts.userAgent ?? (() => (process.env.WIKIMEDIA_USER_AGENT ?? "").trim() || DEFAULT_UA)

  async function searchCommons(query: string, width: number, signal?: AbortSignal) {
    const url = new URL("https://commons.wikimedia.org/w/api.php")
    url.searchParams.set("action", "query")
    url.searchParams.set("generator", "search")
    url.searchParams.set("gsrnamespace", "6") // File: namespace
    url.searchParams.set("gsrsearch", query)
    url.searchParams.set("gsrlimit", "8")
    url.searchParams.set("prop", "imageinfo")
    url.searchParams.set("iiprop", "url|mime|extmetadata")
    url.searchParams.set("iiurlwidth", String(Math.max(width, 1280)))
    url.searchParams.set("format", "json")

    const res = await fetchImpl(url, { headers: { "user-agent": getUa(), accept: "application/json" }, signal })
    if (!res.ok) {
      throw new StageError(`Wikimedia Commons HTTP ${res.status}`, res.status === 429 || res.status >= 500)
    }
    const body = (await res.json()) as WikimediaResponse
    const pages = Object.values(body.query?.pages ?? {})
    for (const p of pages) {
      const info = p.imageinfo?.[0]
      if (!info) continue
      const mime = (info.mime ?? "").toLowerCase()
      if (mime !== "image/jpeg" && mime !== "image/png") continue
      const downloadUrl = info.thumburl || info.url
      if (!downloadUrl) continue
      const license = info.extmetadata?.LicenseShortName?.value ?? "Wikimedia Commons"
      const credit = `${p.title ?? "Image"} (${license}) — ${info.descriptionurl ?? downloadUrl}`
      return { downloadUrl, mime, credit }
    }
    return null
  }

  return {
    async generate(req: ImageRequest): Promise<ImageResult> {
      const primary = (req.stockQuery || req.prompt.slice(0, 60)).trim()
      const fallback = primary.split(/\s+/).slice(0, 2).join(" ")

      const hit =
        (await searchCommons(primary, req.width, req.signal)) ??
        (fallback && fallback !== primary ? await searchCommons(fallback, req.width, req.signal) : null)

      if (!hit) throw new StageError(`Wikimedia Commons found no JPEG/PNG for "${primary}"`, true)

      const imgRes = await fetchImpl(hit.downloadUrl, { headers: { "user-agent": getUa() }, signal: req.signal })
      if (!imgRes.ok) throw new StageError(`Wikimedia image download HTTP ${imgRes.status}`, true)

      return {
        data: Buffer.from(await imgRes.arrayBuffer()),
        contentType: imgRes.headers.get("content-type") ?? hit.mime,
        credit: hit.credit,
      }
    },
  }
}

interface RunPodResponse {
  status?: string
  output?: { image?: string; image_url?: string; images?: string[] } | string
  error?: string
}

/**
 * FLUX image generation on RunPod Serverless (/runsync).
 */
export function createRunPodImageProvider(
  opts: { apiKey?: () => string; endpointId?: () => string; fetchImpl?: typeof fetch } = {},
): ImageProvider {
  const getKey = opts.apiKey ?? (() => (process.env.RUNPOD_API_KEY ?? "").trim())
  const getEndpoint = opts.endpointId ?? (() => (process.env.RUNPOD_IMAGE_ENDPOINT_ID ?? "").trim())
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async generate(req: ImageRequest): Promise<ImageResult> {
      const apiKey = getKey()
      const endpointId = getEndpoint()
      if (!apiKey || !endpointId) {
        throw new StageError("RUNPOD_API_KEY and RUNPOD_IMAGE_ENDPOINT_ID are required for RunPod image generation", false)
      }

      const res = await fetchImpl(`https://api.runpod.ai/v2/${endpointId}/runsync`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ input: { prompt: req.prompt, width: req.width, height: req.height } }),
        signal: req.signal,
      })

      if (!res.ok) {
        const msg = (await res.text()).slice(0, 200) || res.statusText
        throw new StageError(`RunPod HTTP ${res.status}: ${msg}`, res.status === 429 || res.status >= 500)
      }

      const body = (await res.json()) as RunPodResponse
      if (body.error) throw new StageError(`RunPod error: ${body.error}`, true)

      const out = body.output
      const raw =
        typeof out === "string"
          ? out
          : out?.image ?? out?.image_url ?? (Array.isArray(out?.images) ? out.images[0] : undefined)

      if (!raw) throw new StageError("RunPod returned no image data", true)

      if (raw.startsWith("http://") || raw.startsWith("https://")) {
        const imgRes = await fetchImpl(raw, { signal: req.signal })
        if (!imgRes.ok) throw new StageError(`RunPod image download HTTP ${imgRes.status}`, true)
        return {
          data: Buffer.from(await imgRes.arrayBuffer()),
          contentType: imgRes.headers.get("content-type") ?? "image/png",
        }
      }

      const b64 = raw.replace(/^data:image\/\w+;base64,/, "")
      return { data: Buffer.from(b64, "base64"), contentType: "image/png" }
    },
  }
}

interface PexelsSearchResponse {
  photos?: {
    photographer?: string
    url?: string
    src?: { large2x?: string; landscape?: string; portrait?: string; original?: string }
  }[]
}

/**
 * Pexels stock photo provider (note: Pexels expects `Authorization: <key>` with NO Bearer prefix).
 */
export function createPexelsProvider(opts: { apiKey?: () => string; fetchImpl?: typeof fetch } = {}): ImageProvider {
  const getKey = opts.apiKey ?? (() => (process.env.PEXELS_API_KEY ?? "").trim())
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async generate(req: ImageRequest): Promise<ImageResult> {
      const apiKey = getKey()
      if (!apiKey) throw new StageError("PEXELS_API_KEY is not set", false)

      const orientation = req.height > req.width ? "portrait" : "landscape"
      const query = req.stockQuery || req.prompt.slice(0, 60)
      const url = new URL("https://api.pexels.com/v1/search")
      url.searchParams.set("query", query)
      url.searchParams.set("orientation", orientation)
      url.searchParams.set("per_page", "3")

      const res = await fetchImpl(url, { headers: { authorization: apiKey }, signal: req.signal })
      if (!res.ok) {
        throw new StageError(`Pexels HTTP ${res.status}`, res.status === 429 || res.status >= 500)
      }
      const body = (await res.json()) as PexelsSearchResponse
      const photo = body.photos?.[0]
      const imgUrl = orientation === "portrait" ? photo?.src?.portrait ?? photo?.src?.large2x : photo?.src?.landscape ?? photo?.src?.large2x
      if (!photo || !imgUrl) throw new StageError(`Pexels returned no photos for "${query}"`, true)

      const imgRes = await fetchImpl(imgUrl, { signal: req.signal })
      if (!imgRes.ok) throw new StageError(`Pexels download HTTP ${imgRes.status}`, true)

      return {
        data: Buffer.from(await imgRes.arrayBuffer()),
        contentType: imgRes.headers.get("content-type") ?? "image/jpeg",
        credit: photo.photographer ? `Photo by ${photo.photographer} on Pexels (${photo.url ?? ""})` : undefined,
      }
    },
  }
}

export interface PicturesManifest {
  scenes: { sceneId: number; file: string; contentType: string; credit?: string }[]
  shortFile: string
  credits: string[]
}

export const picturesModule: FactoryModule = {
  name: "pictures",
  providers: [
    { capability: "image", name: "pollinations", impl: createPollinationsProvider() },
    { capability: "image", name: "wikimedia", impl: createWikimediaProvider() },
    { capability: "image", name: "runpod", impl: createRunPodImageProvider() },
    { capability: "image", name: "pexels", impl: createPexelsProvider() },
  ],
  providerOrder: { image: ["pollinations", "wikimedia", "runpod", "pexels"] },
  stages: [
    {
      name: "pictures",
      description: "Fetches or generates images for every storyboard scene + the Short, packed into pictures.bin.",
      needs: ["storyboard.json"],
      produces: ["pictures.json", "pictures.bin"],
      defaults: { maxAttempts: 3, timeoutMs: 300_000 },
      async run(ctx) {
        const sb = await ctx.readJson<StoryboardDoc>("storyboard.json")
        const entries: BundleEntry[] = []
        const scenes: PicturesManifest["scenes"] = []
        const credits: string[] = []

        for (const s of sb.scenes) {
          const img = await ctx.call<ImageProvider, ImageResult>("image", (p) =>
            p.generate({ prompt: s.prompt, stockQuery: s.stockQuery, width: 1280, height: 720, signal: ctx.signal }),
          )
          const ext = img.contentType.includes("jpeg") || img.contentType.includes("jpg") ? "jpg" : "png"
          const file = `scene-${String(s.id).padStart(2, "0")}.${ext}`
          entries.push({ name: file, data: img.data })
          scenes.push({ sceneId: s.id, file, contentType: img.contentType, credit: img.credit })
          if (img.credit) credits.push(img.credit)
        }

        const shortImg = await ctx.call<ImageProvider, ImageResult>("image", (p) =>
          p.generate({
            prompt: sb.shortScene.prompt,
            stockQuery: sb.shortScene.stockQuery,
            width: 720,
            height: 1280,
            signal: ctx.signal,
          }),
        )
        const shortExt = shortImg.contentType.includes("jpeg") || shortImg.contentType.includes("jpg") ? "jpg" : "png"
        const shortFile = `short-01.${shortExt}`
        entries.push({ name: shortFile, data: shortImg.data })
        if (shortImg.credit) credits.push(shortImg.credit)

        const manifest: PicturesManifest = { scenes, shortFile, credits }
        ctx.log(`packed ${entries.length} image(s)`)
        await ctx.write("pictures.bin", packBundle(entries), "application/octet-stream")
        await ctx.writeJson("pictures.json", manifest)
      },
    },
  ],
}
