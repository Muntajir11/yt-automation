import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, readdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { promisify } from "node:util"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { BeatsDoc, ImagePrompt } from "../director/index.js"

const run = promisify(execFile)

/**
 * Illustrations without clicking 20 times:
 *  1. images you already saved (beat-NN.png) are used as they are;
 *  2. sheets you generated (sheet-01.png = a 2x2 grid of four scenes) are cut into single pictures;
 *  3. anything still missing is generated through an API provider when one is configured
 *     (Gemini image API with billing, or Cloudflare Workers AI which has a free daily allowance);
 *  4. whatever is left renders as a text card.
 */

export interface IllustrationRequest {
  prompt: string
  /** Same seed + similar prompt = similar look. The stage varies it per beat. */
  seed?: number
  width?: number
  height?: number
  /** Earlier pictures from this episode; Gemini uses them to keep the characters consistent. */
  referenceImages?: { data: Buffer; mime: string }[]
  signal?: AbortSignal
}

export interface IllustrationResult {
  data: Buffer
  mime: string
}

export interface IllustrationProvider {
  /** Cheap check so an unconfigured provider is skipped without a network call. */
  available(): boolean
  /** How many reference pictures a request may carry (0 = text only). Used to keep characters consistent. */
  maxReferences?: number
  generate(req: IllustrationRequest): Promise<IllustrationResult>
}

// ---------------------------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------------------------

export const CLOUDFLARE_FLUX2 = "@cf/black-forest-labs/flux-2-klein-4b"
const CLOUDFLARE_FLUX1 = "@cf/black-forest-labs/flux-1-schnell"

/**
 * Cloudflare Workers AI. Default model FLUX.2 [klein] 4B: true 16:9 output (up to 1920 px), a seed, and up to four
 * reference pictures, which is what lets later pictures reuse the characters and art style of the first one.
 * Set CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell for the older text-only model.
 */
export function createCloudflareProvider(opts: { fetchImpl?: typeof fetch } = {}): IllustrationProvider {
  const fetchImpl = opts.fetchImpl ?? fetch
  // The *_IMAGE variables take priority so image generation can use a different Cloudflare account than storage/tunnel.
  const creds = () => ({
    account: (process.env.CLOUDFLARE_ACCOUNT_ID_IMAGE ?? "").trim() || (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim(),
    token: (process.env.CLOUDFLARE_API_TOKEN_IMAGE ?? "").trim() || (process.env.CLOUDFLARE_API_TOKEN ?? "").trim(),
  })
  const model = () => (process.env.CLOUDFLARE_IMAGE_MODEL ?? "").trim() || CLOUDFLARE_FLUX2
  return {
    available: () => Boolean(creds().account && creds().token),
    get maxReferences() {
      return model().includes("flux-2") ? 3 : 0
    },
    async generate(req) {
      const { account, token } = creds()
      if (!account || !token) throw new StageError("CLOUDFLARE_ACCOUNT_ID_IMAGE / CLOUDFLARE_API_TOKEN_IMAGE not set", false)
      const m = model()
      const width = Math.min(1920, Math.max(256, req.width ?? (Number(process.env.CLOUDFLARE_IMAGE_WIDTH) || 1280)))
      const height = Math.min(1920, Math.max(256, req.height ?? (Number(process.env.CLOUDFLARE_IMAGE_HEIGHT) || 720)))
      const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${m}`
      let init: RequestInit
      if (m.includes("flux-2")) {
        const form = new FormData()
        form.append("prompt", req.prompt.slice(0, 4000))
        form.append("width", String(width))
        form.append("height", String(height))
        if (req.seed !== undefined) form.append("seed", String(Math.abs(Math.round(req.seed))))
        ;(req.referenceImages ?? []).slice(0, 3).forEach((r, i) => {
          form.append(`input_image_${i}`, new Blob([new Uint8Array(r.data)], { type: r.mime }), `ref${i}.${r.mime.includes("png") ? "png" : "jpg"}`)
        })
        init = { method: "POST", headers: { authorization: `Bearer ${token}` }, body: form, signal: req.signal }
      } else {
        init = {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ prompt: req.prompt.slice(0, 2000), steps: 6, ...(req.seed !== undefined ? { seed: Math.abs(Math.round(req.seed)) } : {}) }),
          signal: req.signal,
        }
      }
      const res = await fetchImpl(url, init)
      if (!res.ok) {
        const body = (await res.text().catch(() => "")).slice(0, 240)
        // 4xx (quota, bad request) stops this provider for the run; 5xx can be retried.
        throw new StageError(`Cloudflare image HTTP ${res.status}: ${body}`, res.status >= 500)
      }
      const json = (await res.json()) as { result?: { image?: string }; image?: string; success?: boolean }
      const b64 = json.result?.image ?? json.image
      if (!b64) throw new StageError("Cloudflare returned no image", true)
      return { data: Buffer.from(b64, "base64"), mime: "image/jpeg" }
    },
  }
}

export function createGeminiImageProvider(opts: { fetchImpl?: typeof fetch } = {}): IllustrationProvider {
  const fetchImpl = opts.fetchImpl ?? fetch
  const key = () => (process.env.GEMINI_API_KEY ?? "").trim()
  return {
    maxReferences: 2,
    // Needs a billing-enabled key; the free tier has no image quota, which the stage detects on the first 429.
    available: () => Boolean(key()) && (process.env.GEMINI_IMAGE ?? "").trim().toLowerCase() !== "off",
    async generate(req) {
      if (!key()) throw new StageError("GEMINI_API_KEY not set", false)
      const model = (process.env.GEMINI_IMAGE_MODEL ?? "").trim() || "gemini-2.5-flash-image"
      const parts: unknown[] = [
        ...(req.referenceImages ?? []).slice(-2).map((r) => ({ inlineData: { mimeType: r.mime, data: r.data.toString("base64") } })),
        {
          text: req.referenceImages?.length
            ? `Keep the same characters, art style and colour palette as the attached pictures. ${req.prompt}`
            : req.prompt,
        },
      ]
      const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key()}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } } }),
        signal: req.signal,
      })
      if (!res.ok) {
        const body = (await res.text().catch(() => "")).slice(0, 200)
        throw new StageError(`Gemini image HTTP ${res.status}: ${body}`, res.status >= 500)
      }
      const json = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[] }
      for (const c of json.candidates ?? []) {
        for (const p of c.content?.parts ?? []) {
          if (p.inlineData?.data) return { data: Buffer.from(p.inlineData.data, "base64"), mime: p.inlineData.mimeType ?? "image/png" }
        }
      }
      throw new StageError("Gemini returned no image", true)
    },
  }
}

// ---------------------------------------------------------------------------------------------
// Sheets (2x2 grids) and folder scanning
// ---------------------------------------------------------------------------------------------

export const PANELS_PER_SHEET = 4

/** Which prompts belong on which sheet (2x2 grid, reading order). */
export function planSheets(prompts: ImagePrompt[], perSheet = PANELS_PER_SHEET): { sheet: number; file: string; panels: ImagePrompt[] }[] {
  const out: { sheet: number; file: string; panels: ImagePrompt[] }[] = []
  for (let i = 0; i < prompts.length; i += perSheet) {
    const n = i / perSheet + 1
    out.push({ sheet: n, file: `sheet-${String(n).padStart(2, "0")}.png`, panels: prompts.slice(i, i + perSheet) })
  }
  return out
}

/** ffmpeg filter that cuts panel `index` (0-3, reading order) out of a 2x2 sheet and scales it to 1920x1080. */
export function panelCropFilter(index: number, width: number, height: number): string {
  const col = index % 2
  const row = Math.floor(index / 2)
  const pw = Math.floor(width / 2)
  const ph = Math.floor(height / 2)
  const inset = Math.max(2, Math.round(Math.min(pw, ph) * 0.012))
  let cw = pw - inset * 2
  let ch = ph - inset * 2
  // Centre-crop to 16:9 if the panel is not already.
  if (cw / ch > 16 / 9) cw = Math.floor((ch * 16) / 9)
  else ch = Math.floor((cw * 9) / 16)
  const x = col * pw + Math.floor((pw - cw) / 2)
  const y = row * ph + Math.floor((ph - ch) / 2)
  return `crop=${cw}:${ch}:${x}:${y},scale=1920:1080:flags=lanczos`
}

async function probeSize(file: string): Promise<{ width: number; height: number } | null> {
  try {
    const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file])
    const [w, h] = stdout.trim().split(",").map(Number)
    return w && h ? { width: w, height: h } : null
  } catch {
    return null
  }
}

async function sliceSheet(sheetPath: string, panels: ImagePrompt[], dir: string): Promise<number> {
  const size = await probeSize(sheetPath)
  if (!size) return 0
  let made = 0
  for (let i = 0; i < panels.length; i++) {
    const out = join(dir, panels[i]!.file)
    if (existsSync(out)) continue
    try {
      await run("ffmpeg", ["-y", "-v", "error", "-i", sheetPath, "-vf", panelCropFilter(i, size.width, size.height), "-frames:v", "1", out])
      made++
    } catch {
      // leave this panel missing; it renders as a text card
    }
  }
  return made
}

const IMAGE_FILE = /^(?:beat[-_ ]?)?0*(\d+)\.(png|jpe?g|webp)$/i

async function existingBeatIds(dir: string): Promise<Set<number>> {
  const files = await readdir(dir).catch(() => [] as string[])
  const ids = new Set<number>()
  for (const f of files) {
    const m = f.match(IMAGE_FILE)
    if (m) ids.add(Number(m[1]))
  }
  return ids
}


// ---------------------------------------------------------------------------------------------
// Consistency: one style/character anchor, reused as a reference for every scene
// ---------------------------------------------------------------------------------------------

const ANCHOR_FILE = "_style-anchor"

/** Prompt for the one-off character + style reference picture that every later scene copies. */
export function anchorPrompt(style: string, cast: string[]): string {
  const who = cast.length
    ? `Character reference sheet on a plain cream paper background. Draw EXACTLY ${cast.length} figure${cast.length > 1 ? "s" : ""}, one single copy of each character and no duplicates, standing side by side in a neat row, full body, front view, evenly spaced, nothing else in the picture: ${cast.join("; ")}.`
    : "Style reference sheet on a plain cream paper background: one simple round-headed person standing, a small building, a tree and a table, evenly spaced, nothing else."
  return `${style} ${who} No text, no labels.`.replace(/\s+/g, " ").trim()
}

/** Prompt for a scene when reference pictures are attached (image 0 is always the anchor). */
export function referencedScenePrompt(style: string, cast: string[], scene: string): string {
  const castLine = cast.length ? ` Recurring characters, always drawn exactly like this: ${cast.join("; ")}.` : ""
  return (
    `Image 0 is the style and character reference. Draw a NEW scene in exactly the same art style, line work, colour palette and paper texture as image 0, ` +
    `with the same characters (same faces, hair, glasses and clothes in the same colours). Draw ONLY the characters this scene needs, each exactly once, and no extra people.${castLine} ${style} Scene: ${scene}`
  )
    .replace(/\s+/g, " ")
    .trim()
}

/** A stable number per episode so pictures share a seed family. */
export function episodeSeed(episodeId: number): number {
  return (episodeId * 7919 + 1013) % 2_000_000_000
}

async function readImage(path: string): Promise<{ data: Buffer; mime: string }> {
  const { readFile } = await import("node:fs/promises")
  return { data: await readFile(path), mime: /\.png$/i.test(path) ? "image/png" : "image/jpeg" }
}

export interface IllustrationsDoc {
  dir?: string
  total: number
  found: number
  slicedFromSheets: number
  generated: number
  missing: number[]
  provider?: string
  notes: string[]
}

/** Providers are tried in this order; tests inject fakes. */
export function createIllustrateModule(
  providers: Record<string, IllustrationProvider> = { "gemini-image": createGeminiImageProvider(), cloudflare: createCloudflareProvider() },
): FactoryModule {
  return {
  name: "illustrate",
  stages: [
    {
      name: "illustrate",
      description:
        "Fills the episode's image folder: uses pictures you saved, cuts 2x2 sheets into single pictures, then generates what is still missing through a configured API (Gemini image with billing, or Cloudflare Workers AI free tier). Missing ones become text cards.",
      needs: ["beats.json"],
      produces: ["illustrations.json"],
      defaults: { maxAttempts: 1, timeoutMs: 1_500_000 },
      async run(ctx) {
        const beats = await ctx.readJson<BeatsDoc>("beats.json")
        const prompts = beats.imagePrompts
        const doc: IllustrationsDoc = { dir: beats.imagesDir, total: prompts.length, found: 0, slicedFromSheets: 0, generated: 0, missing: [], notes: [] }
        if (!beats.imagesDir || prompts.length === 0) {
          ctx.log(prompts.length === 0 ? "no illustration beats in this episode" : "test run: skipping the image folder")
          await ctx.writeJson("illustrations.json", doc)
          return
        }
        const dir = beats.imagesDir
        await mkdir(dir, { recursive: true })

        // 2. sheets
        for (const sheet of planSheets(prompts)) {
          const sheetPath = join(dir, sheet.file)
          if (existsSync(sheetPath)) {
            const made = await sliceSheet(sheetPath, sheet.panels, dir)
            doc.slicedFromSheets += made
            if (made) ctx.log(`cut ${sheet.file} into ${made} picture(s)`)
          }
        }

        // 1+3. everything already there, then generate the rest
        let have = await existingBeatIds(dir)
        doc.found = prompts.filter((p) => have.has(p.beatId)).length
        let todo = prompts.filter((p) => !have.has(p.beatId))
        const seedBase = episodeSeed(ctx.episode.id)
        const style = beats.imageStyle
        const cast = beats.cast ?? []

        if (todo.length > 0) {
          const disabled = new Set<string>()
          // The anchor: a picture you already made (best, it carries the look you chose), a saved anchor from an earlier
          // run, or one generated now. Every later scene attaches it so characters and style stay the same.
          let anchor: { data: Buffer; mime: string } | undefined
          const files = await readdir(dir).catch(() => [] as string[])
          const savedAnchor = files.find((f) => f.startsWith(ANCHOR_FILE))
          const userPic = files.filter((f) => IMAGE_FILE.test(f)).sort()[0]
          if (savedAnchor) anchor = await readImage(join(dir, savedAnchor))
          else if (userPic) anchor = await readImage(join(dir, userPic))
          let last: { data: Buffer; mime: string } | undefined

          for (let ti = 0; ti < todo.length; ti++) {
            const p = todo[ti]!
            if (ctx.signal.aborted) break
            let done = false
            for (const [name, prov] of Object.entries(providers)) {
              if (disabled.has(name)) continue
              try {
                if (!prov.available()) throw new StageError(`${name} is not configured`, false)
                const canRef = (prov.maxReferences ?? 0) > 0
                if (canRef && !anchor) {
                  const a = await prov.generate({ prompt: anchorPrompt(style, cast), seed: seedBase, signal: ctx.signal })
                  anchor = a
                  await writeFile(join(dir, `${ANCHOR_FILE}.${a.mime.includes("png") ? "png" : "jpg"}`), a.data)
                  ctx.log(`created the style/character anchor (${name})`)
                }
                const references = canRef && anchor ? [anchor, ...(last && (prov.maxReferences ?? 0) > 1 ? [last] : [])] : []
                const res = await prov.generate({
                  prompt: references.length ? referencedScenePrompt(style, cast, p.scene) : p.prompt,
                  referenceImages: references,
                  seed: seedBase + p.beatId,
                  signal: ctx.signal,
                })
                const ext = res.mime.includes("png") ? "png" : "jpg"
                const outName = p.file.replace(/\.png$/, `.${ext}`)
                await writeFile(join(dir, outName), res.data)
                last = res
                doc.generated++
                doc.provider = name
                done = true
                break
              } catch (err) {
                const msg = err instanceof Error ? err.message : String(err)
                if (/not configured/.test(msg)) {
                  disabled.add(name)
                } else if (/HTTP 4\d\d/.test(msg)) {
                  // Quota exhausted / not allowed: stop using this provider for the rest of the run.
                  disabled.add(name)
                  doc.notes.push(`${name}: ${msg.slice(0, 140)}`)
                  ctx.log(`${name} unavailable (${msg.slice(0, 120)}); not trying it again this run`)
                } else {
                  doc.notes.push(`${name} failed for ${p.file}: ${msg.slice(0, 100)}`)
                }
              }
            }
            if (done) ctx.log(`generated ${p.file} (${doc.provider}) ${ti + 1}/${todo.length}`)
            if (disabled.size >= Object.keys(providers).length) break
          }
        }

        have = await existingBeatIds(dir)
        todo = prompts.filter((p) => !have.has(p.beatId))
        doc.missing = todo.map((p) => p.beatId)
        ctx.log(
          `illustrations: ${prompts.length - doc.missing.length}/${prompts.length} ready (${doc.found} saved, ${doc.slicedFromSheets} from sheets, ${doc.generated} generated)` +
            (doc.missing.length ? `; missing beats ${doc.missing.join(", ")} will be text cards` : ""),
        )
        await ctx.writeJson("illustrations.json", doc)
      },
    },
  ],
  }
}

export const illustrateModule: FactoryModule = createIllustrateModule()
