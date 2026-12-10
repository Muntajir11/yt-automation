import { existsSync } from "node:fs"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { basename, join, resolve } from "node:path"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { loadEpisodeHistory, mostSimilar, outputRoot } from "../history/index.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ResearchBrief } from "../research/index.js"
import { countWords, findRepetitions, findSlopPhrases, parseScriptDoc, type ScriptDoc } from "../script/index.js"
import { DEFAULT_EPISODE_SEC, MAX_EPISODE_SEC, MIN_EPISODE_SEC, NARRATIVE_STRUCTURES, parseTopicSpec, type TopicSpec } from "../topics/index.js"
import type { TrendsDoc } from "../trends/index.js"
import { assembleRecordedVoice, type RecordedFile } from "../voice/index.js"

/**
 * Studio mode: you choose the topic from 5 ideas, and Claude (your Claude Code / Max plan) writes the script.
 *
 * Everything for one episode lives in studio/episode-<id>/:
 *   ideas.json      every idea shown so far (so "5 more ideas" never repeats)
 *   pick.json       the idea you picked
 *   BRIEF.md        what Claude needs to write the script (topic, verified facts, rules, output format)
 *   brief.json      the same as data, for the script checker
 *   script.json     written by the /write-script skill, read back by the pipeline
 *   VOICEOVER.md    voice-in flow: the script, one numbered block per file to record
 *   voice/          voice-in flow: section-01.wav ... section-NN.wav + short.wav, recorded by you
 *   visual-plan.json voice-in flow: what is shown for every ~2 s beat, written by Claude (/make-video)
 */

export function studioRoot(): string {
  return resolve((process.env.STUDIO_DIR ?? "").trim() || "./studio")
}

export function studioDir(episodeId: number): string {
  return join(studioRoot(), `episode-${episodeId}`)
}

export interface TopicIdea extends TopicSpec {
  /** One line on why this will hold a viewer. */
  pitch: string
}

export interface IdeasDoc {
  round: number
  ideas: TopicIdea[]
}

interface IdeasFile {
  rounds: TopicIdea[][]
}

async function readJsonFile<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T
  } catch {
    return null
  }
}

/** Checks a Claude-written script against the same rules the automatic pipeline uses. Returns problems, empty if fine. */
export function checkScript(
  doc: ScriptDoc,
  targetSec: number,
  history: { title: string; narration: string; folder: string }[],
): string[] {
  const problems: string[] = []
  const words = countWords(doc.fullNarration)
  const minWords = Math.round(targetSec * 2.5 * 0.85)
  const maxWords = Math.round(Math.min(MAX_EPISODE_SEC + 20, targetSec + 20) * 2.5)
  if (words < minWords) problems.push(`too short: ${words} words (aim for ${minWords}-${maxWords})`)
  if (words > maxWords) problems.push(`too long: ${words} words (aim for ${minWords}-${maxWords})`)
  if (doc.beats.length < 5) problems.push(`only ${doc.beats.length} sections (need 6-10)`)
  const slop = findSlopPhrases(`${doc.fullNarration}\n${doc.shortScript.narration}`)
  if (slop.length) problems.push(`banned stock phrases: ${slop.join(", ")}`)
  problems.push(...findRepetitions(doc.fullNarration))
  const sim = mostSimilar(doc.fullNarration, history)
  if (sim.score > 0.12) problems.push(`${Math.round(sim.score * 100)}% similar to the earlier episode "${sim.title}"`)
  const shortWords = countWords(doc.shortScript.narration)
  if (shortWords < 55 || shortWords > 120) problems.push(`Short narration is ${shortWords} words (aim for 65-110)`)
  return problems
}

export function renderBrief(args: {
  episodeId: number
  dir: string
  topic: TopicSpec
  research: ResearchBrief
  targetSec: number
}): string {
  const { topic, research, targetSec } = args
  const words = Math.round(targetSec * 2.5)
  return [
    `# Script brief: episode-${args.episodeId}`,
    "",
    `Write the narration for this video and save it as \`${join(args.dir, "script.json")}\`.`,
    "Use the /write-script skill; it explains the craft rules and how to check the file.",
    "",
    "## Topic",
    `- Working title: ${topic.title}`,
    `- Subject: ${topic.subject}`,
    `- Angle: ${topic.angle}`,
    topic.hook ? `- Hook claim (true, from research): ${topic.hook}` : "",
    topic.stakes ? `- Why the viewer should care: ${topic.stakes}` : "",
    topic.trend ? `- Why it is in the news: ${topic.trend.title}${topic.trend.context ? ` (${topic.trend.context})` : ""}` : "",
    `- Suggested story structure: ${topic.structure}`,
    `- Short angle (a separate 30-45 s vertical video): ${topic.shortAngle}`,
    "",
    "## Length",
    `- About ${targetSec} seconds of narration = about ${words} spoken words (never more than ${Math.round((targetSec + 20) * 2.5)}).`,
    "- 6 to 10 sections, each one flowing paragraph of 3-5 sentences.",
    "",
    "## Verified facts (use ONLY these; never invent numbers, names, dates or quotes)",
    `Summary: ${research.summary}`,
    `Surprising detail: ${research.surprisingDetail}`,
    `Fact for the Short: ${research.shortFact}`,
    ...research.keyFacts.map((f, i) => `${i + 1}. ${f.fact} (source: ${f.sourceTitle}, ${f.sourceUrl})`),
    "",
    "## Output format (exactly this JSON, nothing else in the file)",
    "```json",
    JSON.stringify(
      {
        title: "final title, under 68 characters, states the question or claim",
        beats: [{ heading: "2-4 word section label", narration: "one flowing paragraph, 3-5 sentences" }],
        shortScript: { title: "standalone Short title", narration: "65-110 words, one complete point", visualCue: "one line of visual direction" },
        description: "2-3 plain sentences for the YouTube description",
      },
      null,
      2,
    ),
    "```",
    "",
  ]
    .filter((l) => l !== undefined)
    .join("\n")
}

/** Audio formats accepted for recorded narration (anything other than WAV needs ffmpeg). */
export const RECORDED_AUDIO_EXTS = [".wav", ".mp3", ".m4a", ".flac", ".ogg"]

/** File names (without extension) the user records, in order: one per script section, then the Short. */
export function voiceoverFileNames(sectionCount: number): { sections: string[]; short: string } {
  return { sections: Array.from({ length: sectionCount }, (_, i) => `section-${String(i + 1).padStart(2, "0")}`), short: "short" }
}

export function renderVoiceoverSheet(episodeId: number, voiceDir: string, script: ScriptDoc): string {
  const names = voiceoverFileNames(script.beats.length)
  const block = (n: string, label: string, text: string) => [`## ${n}.wav  (${label})`, "", "```text", text.trim(), "```", ""]
  return [
    `# Voiceover: episode-${episodeId}: ${script.title}`,
    "",
    "Record each block below as its OWN audio file in your voice studio, with your cloned voice.",
    "Paste one block at a time, generate, listen once, and save it with the exact file name shown into:",
    "",
    `\`${voiceDir}\``,
    "",
    `That is ${names.sections.length + 1} files: ${names.sections[0]}.wav ... ${names.sections.at(-1)}.wav and ${names.short}.wav. WAV is best; MP3, M4A, FLAC and OGG also work.`,
    "Read the words exactly as written (the captions use them). Keep about half a second of silence or less at the start and end of each file.",
    "When every file is saved, tell Claude \"voice is in\".",
    "",
    ...script.beats.flatMap((b, i) => block(names.sections[i]!, `section ${i + 1} of ${script.beats.length}: ${b.heading}`, b.narration)),
    ...block(names.short, `the vertical Short: ${script.shortScript.title}`, script.shortScript.narration),
  ].join("\n")
}

/** Finds each expected recording in `dir` (any accepted extension). Returns the paths found and the names missing. */
export async function findRecordings(dir: string, names: string[]): Promise<{ found: Map<string, string>; missing: string[] }> {
  const files = existsSync(dir) ? await readdir(dir) : []
  const found = new Map<string, string>()
  for (const name of names) {
    const hit = files.find((f) => {
      const lower = f.toLowerCase()
      return RECORDED_AUDIO_EXTS.some((ext) => lower === `${name}${ext}`)
    })
    if (hit) found.set(name, join(dir, hit))
  }
  return { found, missing: names.filter((n) => !found.has(n)) }
}

export const studioModule: FactoryModule = {
  name: "studio",
  stages: [
    {
      name: "topic-ideas",
      description: "Suggests 5 distinct story ideas (from your subject, or from what is trending) for you to pick on the dashboard. Rerun it for 5 more; it never repeats earlier ideas.",
      needs: ["trends.json"],
      produces: ["topic-ideas.json"],
      defaults: { maxAttempts: 3, timeoutMs: 120_000 },
      async run(ctx) {
        const dir = studioDir(ctx.episode.id)
        await mkdir(dir, { recursive: true })
        const file = join(dir, "ideas.json")
        const previous = (await readJsonFile<IdeasFile>(file))?.rounds ?? []
        const shown = previous.flat().map((i) => i.title)
        const history = await loadEpisodeHistory(outputRoot(ctx.episode.params), `episode-${ctx.episode.id}-`)
        const seed = typeof ctx.episode.params.topic === "string" ? ctx.episode.params.topic.trim() : ""
        const trends = await ctx.readJson<TrendsDoc>("trends.json").catch(() => null)
        const target = Math.min(MAX_EPISODE_SEC, Math.max(MIN_EPISODE_SEC, Number(ctx.episode.params.targetDurationSec) || Number(process.env.EPISODE_DURATION_SEC) || DEFAULT_EPISODE_SEC))

        const { data } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>("llm", (llm) =>
          completeJson(llm, {
            messages: [
              {
                role: "system",
                content: [
                  "You find STORIES for a small, trusted explainer channel. Return ONLY JSON.",
                  "Every idea must be a real, well-documented story with: a person or group who wants something, a conflict or mystery, and a surprising, true outcome. Reject pure topics ('how X works') unless you can name the people and the twist.",
                  "Mass appeal: a curious friend with no background must care within 5 seconds. No celebrity gossip, tragedies of named people, crime reports, partisan politics, medical or financial advice.",
                  "REAL STORIES ONLY: every idea must come from one of the trending items given (copy its title into `trend`) or from a famous, well-documented event you are certain about. Never invent people, companies, numbers or events.",
                  "Make the 5 ideas genuinely different from each other (subject, era, place, structure).",
                  "`hook` is the most surprising true claim in one sentence, without giving away the answer.",
                ].join("\n"),
              },
              {
                role: "user",
                content: [
                  seed ? `The viewer asked for videos about: ${seed}. All 5 ideas must fit this.` : "Base ideas on what is trending (below) or timely subjects behind the news.",
                  !seed && trends?.items.length ? `Trending now:\n${trends.items.slice(0, 30).map((t) => `- ${t.title}${t.context ? ` (${t.context})` : ""}`).join("\n")}` : "",
                  shown.length || history.length ? `Do NOT suggest these or anything close: ${[...shown, ...history.map((h) => h.title)].join(" | ")}` : "",
                  `Target length ${target} seconds.`,
                  `Return { "ideas": [ 5 × { "title": "under 68 chars", "subject": "", "angle": "", "hook": "", "stakes": "", "pitch": "one line: why a viewer will not skip", "structure": one of ${JSON.stringify(NARRATIVE_STRUCTURES)}, "visualStyle": "", "musicMood": "", "targetDurationSec": ${target}, "shortAngle": "", "whyUnique": "", "searchQueries": ["3-5 Wikipedia queries"], "trend": { "title": "the trending item it comes from, verbatim (omit if it is a documented historical event)", "source": "google | hackernews | wikipedia" } } ] }`,
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
            ],
            temperature: 0.95,
            maxTokens: 6000,
            signal: ctx.signal,
          }),
        )
        // Accept { ideas: [...] }, a bare array, or any single array-valued key; fill optional fields so one
        // missing detail (music mood, style) does not throw a whole idea away.
        const obj = data as Record<string, unknown> | unknown[]
        const list: unknown[] = Array.isArray(obj)
          ? obj
          : Array.isArray(obj?.ideas)
            ? (obj.ideas as unknown[])
            : ((Object.values(obj ?? {}).find((v) => Array.isArray(v)) as unknown[] | undefined) ?? [])
        const ideas: TopicIdea[] = []
        const errors: string[] = []
        for (const raw of list) {
          if (typeof raw !== "object" || raw === null) continue
          const r = raw as Record<string, unknown>
          const filled = {
            ...r,
            structure: NARRATIVE_STRUCTURES.includes(r.structure as never) ? r.structure : "mystery-reveal",
            visualStyle: typeof r.visualStyle === "string" && r.visualStyle.trim() ? r.visualStyle : "illustrated explainer",
            musicMood: typeof r.musicMood === "string" && r.musicMood.trim() ? r.musicMood : "curious, light",
            shortAngle: typeof r.shortAngle === "string" && r.shortAngle.trim() ? r.shortAngle : r.hook,
            whyUnique: typeof r.whyUnique === "string" && r.whyUnique.trim() ? r.whyUnique : r.pitch ?? r.angle,
            angle: typeof r.angle === "string" && r.angle.trim() ? r.angle : r.hook,
            subject: typeof r.subject === "string" && r.subject.trim() ? r.subject : r.title,
            searchQueries: Array.isArray(r.searchQueries) && r.searchQueries.length >= 2 ? r.searchQueries : [r.subject ?? r.title, r.title].filter(Boolean),
          }
          try {
            const spec = parseTopicSpec(filled, target)
            const pitch = typeof r.pitch === "string" ? r.pitch.trim() : spec.whyUnique
            ideas.push({ ...spec, pitch })
          } catch (err) {
            errors.push(err instanceof Error ? err.message : String(err))
          }
        }
        if (ideas.length < 3) ctx.log(`model returned ${list.length} idea(s); problems: ${errors.slice(0, 3).join(" | ") || "no list found"}; raw start: ${JSON.stringify(data).slice(0, 300)}`)
        if (ideas.length < 3) throw new StageError(`only ${ideas.length} usable ideas came back`, true)
        const rounds = [...previous, ideas.slice(0, 5)]
        await writeFile(file, JSON.stringify({ rounds }, null, 2), "utf8")
        ctx.log(`round ${rounds.length}: ${ideas.slice(0, 5).map((i) => `"${i.title}"`).join(", ")}`)
        const doc: IdeasDoc = { round: rounds.length, ideas: ideas.slice(0, 5) }
        await ctx.writeJson("topic-ideas.json", doc)
      },
    },
    {
      name: "topic.choose",
      description: "Turns the idea you picked on the dashboard into topic.json.",
      needs: ["topic-ideas.json", "trends.json"],
      produces: ["topic.json"],
      defaults: { maxAttempts: 1, timeoutMs: 10_000 },
      async run(ctx) {
        const ideas = await ctx.readJson<IdeasDoc>("topic-ideas.json")
        const pick = await readJsonFile<{ index: number }>(join(studioDir(ctx.episode.id), "pick.json"))
        const idea = pick ? ideas.ideas[pick.index] : undefined
        if (!idea) throw new StageError("no idea picked yet: press Pick on one of the ideas in the dashboard", false)
        const { pitch: _pitch, ...topic } = idea
        // Link the idea back to its trending item so research can read the real news article.
        if (topic.trend) {
          const trends = await ctx.readJson<TrendsDoc>("trends.json").catch(() => null)
          const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
          const match = trends?.items.find((t) => key(t.title) === key(topic.trend!.title))
          if (match) topic.trend = { ...topic.trend, url: match.url, context: match.context }
        }
        ctx.log(`picked "${topic.title}"${topic.trend?.url ? ` (news: ${topic.trend.url})` : ""}`)
        await ctx.writeJson("topic.json", topic)
      },
    },
    {
      name: "script-brief",
      description: "Writes studio/episode-<id>/BRIEF.md (topic, verified facts, rules, output format) for the /write-script skill in Claude Code.",
      needs: ["topic.json", "research.json"],
      produces: ["script-brief.json"],
      defaults: { maxAttempts: 1, timeoutMs: 20_000 },
      async run(ctx) {
        const [topic, research] = await Promise.all([ctx.readJson<TopicSpec>("topic.json"), ctx.readJson<ResearchBrief>("research.json")])
        const dir = studioDir(ctx.episode.id)
        await mkdir(dir, { recursive: true })
        const brief = { episodeId: ctx.episode.id, dir, targetSec: topic.targetDurationSec, topic, research }
        await writeFile(join(dir, "BRIEF.md"), renderBrief(brief), "utf8")
        await writeFile(join(dir, "brief.json"), JSON.stringify(brief, null, 2), "utf8")
        ctx.log(`brief ready: ${join(dir, "BRIEF.md")}. In Claude Code run: /write-script episode-${ctx.episode.id}`)
        await ctx.writeJson("script-brief.json", { dir, command: `/write-script episode-${ctx.episode.id}` })
      },
    },
    {
      name: "script.load",
      description: "Reads the script Claude saved in studio/episode-<id>/script.json, checks it (format, stock phrases, repetition, length, originality) and hands it to the rest of the pipeline.",
      needs: ["topic.json", "research.json", "script-brief.json"],
      produces: ["script.json", "narration.txt"],
      defaults: { maxAttempts: 1, timeoutMs: 20_000 },
      async run(ctx) {
        const [topic, research] = await Promise.all([ctx.readJson<TopicSpec>("topic.json"), ctx.readJson<ResearchBrief>("research.json")])
        const path = join(studioDir(ctx.episode.id), "script.json")
        if (!existsSync(path)) throw new StageError(`no script yet: run /write-script episode-${ctx.episode.id} in Claude Code (expects ${path})`, false)
        let raw: unknown
        try {
          raw = JSON.parse(await readFile(path, "utf8"))
        } catch (err) {
          throw new StageError(`script.json is not valid JSON: ${err instanceof Error ? err.message : String(err)}`, false)
        }
        const doc = parseScriptDoc(raw, topic, research)
        const history = await loadEpisodeHistory(outputRoot(ctx.episode.params), `episode-${ctx.episode.id}-`)
        const problems = checkScript(doc, topic.targetDurationSec, history)
        if (problems.length) throw new StageError(`script needs fixing (ask Claude to fix and save again, then rerun this step): ${problems.join("; ")}`, false)
        ctx.log(`loaded Claude's script: ${doc.beats.length} sections, ${doc.wordCount} words, ~${doc.estimatedDurationSec}s`)
        await ctx.writeJson("script.json", doc)
        await ctx.write("narration.txt", doc.fullNarration, "text/plain; charset=utf-8")
      },
    },
    {
      name: "voiceover-sheet",
      description: "Voice-in flow: writes studio/episode-<id>/VOICEOVER.md, one numbered block per section (plus the Short) to record in your own voice studio, and makes the voice/ folder to save them in.",
      needs: ["script.json"],
      produces: ["voiceover.json"],
      defaults: { maxAttempts: 1, timeoutMs: 20_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const dir = studioDir(ctx.episode.id)
        const voiceDir = join(dir, "voice")
        await mkdir(voiceDir, { recursive: true })
        const sheet = join(dir, "VOICEOVER.md")
        await writeFile(sheet, renderVoiceoverSheet(ctx.episode.id, voiceDir, script), "utf8")
        const names = voiceoverFileNames(script.beats.length)
        ctx.log(`voiceover sheet ready: ${sheet}. Record ${names.sections.length} sections + the Short into ${voiceDir}`)
        await ctx.writeJson("voiceover.json", { sheet, voiceDir, files: [...names.sections, names.short].map((n) => `${n}.wav`) })
      },
    },
    {
      name: "voice.import",
      description: "Voice-in flow: reads the narration you recorded (studio/episode-<id>/voice/section-NN + short), normalizes loudness to -14 LUFS, times every word (Groq Whisper if set) and hands it on exactly like the voice stage.",
      needs: ["script.json", "voiceover.json"],
      produces: ["narration.wav", "narration.srt", "short-narration.wav", "voice.json"],
      defaults: { maxAttempts: 1, timeoutMs: 600_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voiceDir = join(studioDir(ctx.episode.id), "voice")
        const names = voiceoverFileNames(script.beats.length)
        const { found, missing } = await findRecordings(voiceDir, [...names.sections, names.short])
        if (missing.length) {
          throw new StageError(`missing recordings in ${voiceDir}: ${missing.map((n) => `${n}.wav`).join(", ")} (see VOICEOVER.md); save them, then rerun this step`, false)
        }
        const load = async (name: string): Promise<RecordedFile> => {
          const path = found.get(name)!
          return { file: basename(path), audio: await readFile(path) }
        }
        const sections = await Promise.all(names.sections.map(load))
        const result = await assembleRecordedVoice({ script, sections, short: await load(names.short), workDir: ctx.workDir, signal: ctx.signal, log: ctx.log })
        await ctx.write("narration.wav", result.main.audio, result.main.contentType)
        await ctx.write("narration.srt", result.srt, "application/x-subrip")
        await ctx.write("short-narration.wav", result.short.audio, result.short.contentType)
        await ctx.writeJson("voice.json", result.manifest)
      },
    },
  ],
}
