# YouTube Factory: notes for Claude

Node 22 + TypeScript, Windows / PowerShell. Build and test: `npm test`, `npx tsc --noEmit` (both must stay clean).

## Making a video: `/make-video`

Type `/make-video` (or `/make-video <subject>`) to make one episode; `.claude/skills/make-video/SKILL.md` is the
full procedure. The split:

- **Three gates, where Claude stops and waits for the user:** (1) the idea: Claude proposes 5 backed by data
  (vidIQ outliers, search demand, trends), or the user gives one; (2) the story in one screen (`STORY.md`), invented from the topic so it does not feel AI-made, plus the
  Opuscar style; (3) a 20-30 s pilot at final quality, made in under an hour (`film/pilot/pilot.mp4`). Each gate loops until the user
  approves; nothing after a gate starts before that.
- **Claude** (creative work, from scratch each time): topic ideas, the story, fact-checking from real sources, the
  script and Short script, the film, the Short and 3 thumbnails, titles, description and tags. **Ask the user
  which Lemo-Opuscar style for every video before any film work.** Opuscar (`/lemo-opuscar:lemo-opuscar`) makes
  the scenes and props in that style; **HyperFrames** (`hyperframes` skills) does the edit only: cuts on the
  narration, transitions, titles, captions, final render. If a style cannot be edited in HyperFrames, say so
  straight away and make that video in Opuscar only. Blender (headless scripts) makes the 3D set pieces.
  Two critic agents (`.claude/agents/idea-critic.md`, `film-critic.md`) check the idea, story, script and film for
  AI slop; `npm run kit -- film-check <video>` checks stills, black frames, loudness and format. Quality is the
  main priority.
- **The user**: picks the topic, approves the story, the style and the pilot, watches the result, runs the upload.
- **Narration: the channel's narrator**, the VoiceStudio profile `71a4ba00` (a designed voice, not a real person's),
  **locked** to one generated take so every section is the same voice; never generate from it unlocked. Claude
  generates `voice/section-NN.wav` + `short.wav`, then `kit voice N --recorded` masters to -14 LUFS and times every
  word. Fallback when VoiceStudio is not running: the engine's default voice (`kit voice N`, Kokoro). The user's own
  voice only when they ask: `kit voiceover N` -> they save the files -> `kit voice N --recorded`.
- **The episode kit** (`npm run kit -- <command> N`, `src/kit.ts`, tests in `test/kit.test.ts`): the repetitive
  steps, on one folder, with no server or database:
  `new` -> `check N` (script rules) -> `voice N` (narration, captions, timings) -> `film-check <video>` -> `finish N` (QC + upload
  folder) -> `upload N` (private; **only the user runs it**).
  A Short on its own (`/make-video short`, the daily Short) is an episode with `"format": "short"` in `script.json`:
  only the Short is checked, voiced, finished and uploaded.

## Folders (generated media: never commit)

- `studio/episode-N/`: `script.json` and `youtube.json` (Claude), `audio/` (kit voice), `PACKAGING.md` and `VISUALS.md` (Claude),
  `voice/` (the narrator's or the user's recordings; optional `VOICEOVER.md`), `film/` (Opuscar scenes in `main/`, `short/`; HyperFrames edit in `edit/`), `final/` (video.mp4,
  short.mp4, thumbnails), `finish.json`
- `output/episode-N-<slug>/`: the upload folder (`video.mp4`, `short.mp4`, thumbnails, `UPLOAD.md`, `youtube.json`,
  `description.txt`, `tags.txt`, `narration.srt`, `script.json`, `qc.json`). Earlier episodes here are what the
  originality checks compare against.
- `data/`, `images/`, `references/`, `voice-samples/`, `clips/`, `music/`
- `docs/channel.md` (committed, not media): the channel's lane, the narrator's character, what must differ between
  episodes, the episode log and what the numbers taught us. `/make-video` reads it first and adds a row per episode;
  its first two sections are the user's to change.

## Publishing dashboard (`npm.cmd run dev`, default tab "Library")

- **Library**: every `output/episode-N-*` folder (read straight from disk, no database), players, thumbnails, and one
  tab per platform (YouTube, Instagram Reel, Facebook Reel, Facebook video) with suggested, editable text (edits are
  saved in `platforms.json`), format checks (ffprobe; a compliant copy is made in `platform/` when needed) and a
  separate upload button per platform. Code: `src/modules/social/*`, `src/ui-library.ts`; plan: `docs/publishing-plan.md`.
- **Connections**: Connect YouTube; Instagram and Facebook connect separately (the accounts need no linking).
  Instagram: paste a token from the Meta app's "Generate token" (Instagram Login, `graph.instagram.com`); it is saved
  to `.env` and renewed weekly. Facebook: `META_APP_ID` + `META_APP_SECRET` in `.env`, then Connect Facebook saves
  the Page token itself.
- **New Facebook post** (Library header): a picture + text posted to the Page after a confirm tick; recorded in
  `output/page-posts.json` (the same picture + text is refused for 24 h).
- Records: YouTube `upload.json`, Instagram/Facebook `posts.json` (remote ids are saved before upload, so a second
  press resumes instead of posting twice).

## The older automatic pipeline (not used by /make-video)

`src/modules/*`, the dashboard (`npm.cmd run dev`) and its pipelines (`episode`, `episode-studio`,
`episode-voiced`, ...) still work and are kept as a fallback; the kit reuses their voice, script-check, QC,
metadata and upload code. The dashboard is still where the one-time "Connect YouTube" sign-in happens.

## Rules from the user

- Say what you are going to do, then do it.
- Never print, ask for or commit secrets; `.env` is gitignored.
- The user starts the dev server themselves (`npm.cmd run dev`). Do not start one; stop only processes you started.
- pglite is single-process: `npm run cli` and `scripts/run-stage.ts` cannot run while the server runs.
- Free tiers only. /make-video episodes are 8-10 minutes. Never clone a real person's voice; the narrator is a designed voice.
- YouTube uploads are always private. Instagram/Facebook posts are public and only go out after the user confirms
  them in the dashboard. Every upload or post is started by the user; never upload or post yourself.
- Commit small and clearly; never commit generated media; do not push without asking.
- In template-literal UI code (`src/ui.ts`), a JS newline inside the page script must be written `"\\n"`.
