import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ResearchBrief } from "../research/index.js"
import type { ScriptDoc } from "../script/index.js"
import type { TopicSpec } from "../topics/index.js"
import type { VoiceManifest } from "../voice/index.js"

/**
 * Everything YouTube Studio asks for, ready to copy-paste (and later to send through the API from the cloud box).
 * Rules follow common creator guidance: the first ~150 characters of the description carry the hook and the main
 * keyword; 3 hashtags; tags are minor (topic words + spelling variants); chapters start at 0:00, at least 3, each
 * 10 s or longer; titles stay under ~60 characters and promise only what the video delivers.
 */

export interface Chapter {
  start: number
  time: string
  title: string
}

export interface YouTubeMeta {
  titles: string[]
  description: string
  tags: string[]
  hashtags: string[]
  chapters: Chapter[]
  categoryId: string
  categoryName: string
  pinnedComment: string
  madeForKids: false
  language: string
  alteredOrSyntheticDisclosure: string
  short: { title: string; description: string; hashtags: string[] }
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`
}

/** Section start times -> YouTube chapters (first at 0:00, each at least 10 s, at least 3 or none). */
export function buildChapters(sections: { title: string; start: number }[], totalSec: number): Chapter[] {
  const sorted = [...sections].sort((a, b) => a.start - b.start)
  const out: Chapter[] = []
  for (const s of sorted) {
    const start = out.length === 0 ? 0 : Math.floor(s.start)
    // dialogue splits a scene into several sections with the same heading: one chapter per scene
    if (out.length && (start - out[out.length - 1]!.start < 10 || s.title === out[out.length - 1]!.title)) continue
    out.push({ start, time: fmtTime(start), title: s.title })
  }
  while (out.length && totalSec - out[out.length - 1]!.start < 10) out.pop()
  return out.length >= 3 ? out : []
}

function cleanTag(t: string): string {
  return t.replace(/[<>#,]/g, " ").replace(/\s+/g, " ").trim().toLowerCase()
}

/** Keeps tags unique and under YouTube's 500-character limit (we stay under 450 to be safe). */
export function fitTags(tags: string[], limit = 450): string[] {
  const out: string[] = []
  let len = 0
  for (const raw of tags) {
    const t = cleanTag(raw)
    if (!t || t.length > 60 || out.includes(t)) continue
    const add = t.length + (out.length ? 1 : 0) + (t.includes(" ") ? 2 : 0)
    if (len + add > limit) break
    out.push(t)
    len += add
  }
  return out
}

function cleanHashtag(h: string): string {
  const core = h.replace(/^#+/, "").replace(/[^A-Za-z0-9]/g, "")
  return core ? `#${core}` : ""
}

export function assembleDescription(args: {
  opening: string
  summary: string
  chapters: Chapter[]
  sources: { title: string; url: string }[]
  credits: string[]
  hashtags: string[]
  /** How this episode was made, when it differs from the pipeline's usual line (e.g. animation drawn in code). */
  madeWith?: string
}): string {
  const parts = [args.opening.trim(), args.summary.trim()]
  if (args.chapters.length) parts.push(["Chapters", ...args.chapters.map((c) => `${c.time} ${c.title}`)].join("\n"))
  if (args.sources.length) parts.push(["Sources", ...args.sources.map((s) => `- ${s.title}: ${s.url}`)].join("\n"))
  parts.push(
    [
      args.madeWith?.trim() ||
        "How this video was made: researched from the sources above, written and fact-checked for this channel, narrated with a synthetic voice and illustrated with AI-assisted artwork.",
      ...(args.credits.length ? ["Photo credits:", ...args.credits.map((c) => `- ${c}`)] : []),
    ].join("\n"),
  )
  if (args.hashtags.length) parts.push(args.hashtags.join(" "))
  return parts.filter(Boolean).join("\n\n").slice(0, 4900)
}

/** Only the sources a fact in the script actually came from (search also returns unrelated pages). */
export function citedSources(research: Pick<ResearchBrief, "sources" | "keyFacts">): { title: string; url: string }[] {
  const cited = new Set(research.keyFacts.map((f) => f.sourceUrl))
  const used = research.sources.filter((s) => cited.has(s.url))
  return used.length ? used : research.sources
}

export function fallbackMeta(script: ScriptDoc, topic: TopicSpec): Omit<YouTubeMeta, "description" | "chapters"> & { opening: string; summary: string } {
  const words = `${topic.subject} ${topic.title}`.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []
  return {
    titles: [script.title.slice(0, 70)],
    opening: topic.hook ?? script.beats[0]?.narration.split(/(?<=[.!?])\s/)[0] ?? script.title,
    summary: script.description.split("\n\nSources:")[0] ?? "",
    tags: [...new Set(words)].slice(0, 15),
    hashtags: ["#explained", "#history", "#science"],
    categoryId: "27",
    categoryName: "Education",
    pinnedComment: "What surprised you most about this story?",
    madeForKids: false,
    language: "en",
    alteredOrSyntheticDisclosure: "Probably not required (illustrated, clearly not realistic footage). Check YouTube's rules if a scene could be mistaken for real footage.",
    short: { title: script.shortScript.title.slice(0, 60), description: script.shortScript.narration.split(/(?<=[.!?])\s/)[0] ?? "", hashtags: ["#shorts"] },
  }
}

export const publishModule: FactoryModule = {
  name: "publish",
  stages: [
    {
      name: "youtube-meta",
      description: "Writes the YouTube fields to copy-paste: 3 title options, description with chapters/sources/hashtags, tags, category, pinned comment, and the Short's title and description.",
      needs: ["topic.json", "script.json", "research.json", "voice.json"],
      produces: ["youtube.json"],
      defaults: { maxAttempts: 2, timeoutMs: 120_000 },
      async run(ctx) {
        const [topic, script, research, voice] = await Promise.all([
          ctx.readJson<TopicSpec>("topic.json"),
          ctx.readJson<ScriptDoc>("script.json"),
          ctx.readJson<ResearchBrief>("research.json"),
          ctx.readJson<VoiceManifest>("voice.json"),
        ])
        const sectionTimes = script.beats.map((b, i) => ({ title: b.heading, start: voice.beatTimings?.[i]?.startSec ?? 0 }))
        const base = fallbackMeta(script, topic)
        let meta = base
        let chapterTitles = sectionTimes.map((s) => s.title)

        try {
          const { data } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>("llm", (llm) =>
            completeJson(llm, {
              messages: [
                {
                  role: "system",
                  content: [
                    "You write YouTube metadata for a small explainer channel. Aim for clicks AND trust: every promise must be delivered by the video. Return ONLY JSON.",
                    "- titles: 3 options, each under 60 characters, specific and curiosity-driven (a question, a surprising claim, or a number), no ALL CAPS, no emoji spam, no lies. Option 1 is the strongest.",
                    "- opening: the first two lines of the description (under 150 characters total), restating the hook with the main search phrase.",
                    "- summary: 80-140 words in plain language, natural keywords, no keyword stuffing, no 'in this video'.",
                    "- chapterTitles: one short, intriguing title (2-5 words) per section, same count and order as given.",
                    "- tags: 10-18 tags: the main topic, key names/places, broader subject, and common spelling variants.",
                    "- hashtags: exactly 3 (one broad, two specific), no spaces.",
                    "- pinnedComment: a genuine question that invites viewers to share an opinion or experience about the story (not 'like and subscribe').",
                    "- category: 'Education' or 'Science & Technology'.",
                    "- short: title under 50 characters that works alone, a one-line description, and 3 hashtags including #shorts.",
                  ].join("\n"),
                },
                {
                  role: "user",
                  content: [
                    `Working title: ${script.title}`,
                    topic.hook ? `Hook: ${topic.hook}` : "",
                    `Narration: ${script.fullNarration.slice(0, 2500)}`,
                    `Sections (in order): ${script.beats.map((b, i) => `${i + 1}. ${b.heading}`).join(" | ")}`,
                    `Short narration: ${script.shortScript.narration}`,
                    'Return: { "titles": [], "opening": "", "summary": "", "chapterTitles": [], "tags": [], "hashtags": [], "pinnedComment": "", "category": "", "short": { "title": "", "description": "", "hashtags": [] } }',
                  ]
                    .filter(Boolean)
                    .join("\n"),
                },
              ],
              temperature: 0.7,
              maxTokens: 2500,
              signal: ctx.signal,
            }),
          )
          const o = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>
          const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : [])
          const shortObj = (typeof o.short === "object" && o.short !== null ? o.short : {}) as Record<string, unknown>
          const titles = strs(o.titles).map((t) => t.slice(0, 100)).slice(0, 3)
          const ct = strs(o.chapterTitles)
          if (ct.length === sectionTimes.length) chapterTitles = ct.map((t) => t.slice(0, 60))
          const science = typeof o.category === "string" && /science|tech/i.test(o.category)
          meta = {
            ...base,
            titles: titles.length ? titles : base.titles,
            opening: typeof o.opening === "string" && o.opening.trim() ? o.opening.trim().slice(0, 300) : base.opening,
            summary: typeof o.summary === "string" && o.summary.trim() ? o.summary.trim() : base.summary,
            tags: strs(o.tags).length ? strs(o.tags) : base.tags,
            hashtags: strs(o.hashtags).length ? strs(o.hashtags) : base.hashtags,
            pinnedComment: typeof o.pinnedComment === "string" && o.pinnedComment.trim() ? o.pinnedComment.trim() : base.pinnedComment,
            categoryId: science ? "28" : "27",
            categoryName: science ? "Science & Technology" : "Education",
            short: {
              title: typeof shortObj.title === "string" && shortObj.title.trim() ? shortObj.title.trim().slice(0, 100) : base.short.title,
              description: typeof shortObj.description === "string" && shortObj.description.trim() ? shortObj.description.trim() : base.short.description,
              hashtags: strs(shortObj.hashtags).length ? strs(shortObj.hashtags) : base.short.hashtags,
            },
          }
        } catch (err) {
          if (ctx.signal.aborted) throw err
          ctx.log(`metadata model unavailable (${err instanceof Error ? err.message.slice(0, 120) : String(err)}); using fallback fields`)
        }

        const hashtags = meta.hashtags.map(cleanHashtag).filter(Boolean).slice(0, 3)
        const shortTags = [...new Set(["#shorts", ...meta.short.hashtags.map(cleanHashtag).filter(Boolean)])].slice(0, 3)
        const chapters = buildChapters(sectionTimes.map((s, i) => ({ ...s, title: chapterTitles[i] ?? s.title })), voice.mainDurationSec)
        const doc: YouTubeMeta = {
          titles: meta.titles,
          description: assembleDescription({ opening: meta.opening, summary: meta.summary, chapters, sources: citedSources(research), credits: [], hashtags }),
          tags: fitTags([...meta.tags]),
          hashtags,
          chapters,
          categoryId: meta.categoryId,
          categoryName: meta.categoryName,
          pinnedComment: meta.pinnedComment,
          madeForKids: false,
          language: "en",
          alteredOrSyntheticDisclosure: base.alteredOrSyntheticDisclosure,
          short: { title: meta.short.title, description: `${meta.short.description}\n\n${shortTags.join(" ")}`.trim(), hashtags: shortTags },
        }
        ctx.log(`titles: ${doc.titles.map((t) => `"${t}"`).join(" / ")}; ${doc.tags.length} tags; ${doc.chapters.length} chapters`)
        await ctx.writeJson("youtube.json", doc)
      },
    },
  ],
}

/** The human-readable upload sheet saved next to the video: every field in the order YouTube Studio asks for it. */
export function renderUploadSheet(meta: YouTubeMeta, opts: { thumbnails: { file: string; text: string }[]; shortDurationSec?: number; noShort?: boolean; qcPassed: boolean }): string {
  const short = opts.noShort
    ? ["## Short", "", "No Short in this folder yet: the Shorts come later, each with this video as its Related video.", ""]
    : [
        "## Short",
        "",
        `Upload \`short.mp4\`${opts.shortDurationSec ? ` (${Math.round(opts.shortDurationSec)} s)` : ""}. Link it to the main video with the "Related video" field.`,
        "",
        "### Title",
        meta.short.title,
        "",
        "### Description",
        "```",
        meta.short.description,
        "```",
        "",
      ]
  return [
    "# Upload sheet",
    "",
    opts.noShort
      ? "Upload `video.mp4` from this folder. Copy each field below into YouTube Studio."
      : "Upload `video.mp4` and `short.mp4` from this folder. Copy each field below into YouTube Studio.",
    "",
    "## Video",
    "",
    "### Title (pick one; #1 recommended)",
    ...meta.titles.map((t, i) => `${i + 1}. ${t}`),
    "",
    "### Description",
    "```",
    meta.description,
    "```",
    "",
    "### Tags (paste as is)",
    "```",
    meta.tags.join(", "),
    "```",
    "",
    "### Thumbnails",
    `Upload \`${opts.thumbnails[0]?.file ?? "thumbnail.jpg"}\` as the thumbnail, then use **Test & Compare** with all three so YouTube picks the winner:`,
    ...opts.thumbnails.map((t) => `- \`${t.file}\`: "${t.text}"`),
    "",
    "### Other settings",
    `- Category: ${meta.categoryName}`,
    "- Audience: No, it's not made for kids",
    `- Language: English · Captions: upload \`narration.srt\` (Subtitles > Upload file > With timing)`,
    `- Altered or synthetic content: ${meta.alteredOrSyntheticDisclosure}`,
    "- Chapters: already in the description (YouTube detects them automatically).",
    "",
    "### Pinned comment (post it yourself right after publishing, then pin it)",
    meta.pinnedComment,
    "",
    ...short,
    "## Before you publish (keeps the channel safe)",
    "- Watch the whole video once. Fix or cut anything that is wrong, unclear or repetitive.",
    "- Add something of your own: change a title word, answer comments personally, add a line to the description.",
    `- Automated QC: ${opts.qcPassed ? "passed" : "FAILED, check qc.json"}.`,
    "",
  ].join("\n")
}
