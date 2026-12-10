# YouTube Factory: notes for Claude

Node 22 + TypeScript, Remotion for video, Windows / PowerShell. One kernel runs pluggable stages
(`src/modules/*`) in named pipelines; the dashboard (`npm.cmd run dev`, http://127.0.0.1:3000) shows episodes,
gates and artifacts. Build and test: `npm test`, `npx tsc --noEmit` (both must stay clean).

## Making a video: `/make-video`

Type `/make-video` (or `/make-video <subject>`) to make one episode; `.claude/skills/make-video/SKILL.md` is the
full procedure. Pipeline `episode-voiced` (in `src/modules/export/index.ts`):

trends -> topic-ideas -> **gate topic.pick** (user picks 1 of 5) -> topic.choose -> research -> script-brief ->
**gate script.write** (Claude verifies facts and writes script.json) -> script.load -> voiceover-sheet ->
**gate voice.record** (user records; Claude writes visual-plan.json) -> voice.import -> beats.plan -> illustrate ->
scenes.template -> video -> shorts -> thumbnail -> qc -> youtube-meta -> export

- Claude drives it with `node --import tsx scripts/factory.ts <command>` against the RUNNING dashboard (it reads the
  admin login from `.env` itself and never prints it). Run it with no arguments for the command list.
- The user records narration in their own free voice studio (cloned voice). The pipeline never synthesizes or
  clones a voice in this flow; `voice.import` only reads their files, normalizes loudness to -14 LUFS, and times
  the words (Groq Whisper when `GROQ_API_KEY` is set, else by word length). Captions always keep the script's words.
- Film engine: the Remotion paper-notebook pipeline by default. Opuscar or other code-film skills are used only when
  the user asks for them. Always say which engine, and never mix engines in one film.

## Folders (generated media: never commit)

- `studio/episode-N/`: `ideas.json`, `pick.json`, `BRIEF.md` / `brief.json`, `script.json` (Claude),
  `VOICEOVER.md` (blocks to record), `voice/section-01.wav ... section-NN.wav + short.wav` (user),
  `visual-plan.json` (Claude), `film/` (downloads for an alternative film engine)
- `images/episode-N/`: illustrations and `PROMPTS.md`
- `output/episode-N-<slug>/`: the finished episode (`video.mp4`, `short.mp4`, 3 thumbnails, `UPLOAD.md`,
  `youtube.json`, `description.txt`, `tags.txt`, `narration.srt`, `qc.json`)
- `data/` (pglite database + artifacts), `references/`, `voice-samples/`, `clips/`, `music/`

## Rules from the user

- Say what you are going to do, then do it.
- Never print, ask for or commit secrets; `.env` is gitignored.
- The user starts the dev server themselves (`npm.cmd run dev`). Do not start one; stop only processes you started.
- pglite is single-process: `npm run cli` and `scripts/run-stage.ts` cannot run while the server runs.
- Free tiers only. Episodes are 2-3 minutes. No local voice cloning by the pipeline.
- Uploading is a manual dashboard click and always private. Never upload or call the upload API yourself.
- Commit small and clearly; never commit generated media; do not push without asking.
- In template-literal UI code (`src/ui.ts`), a JS newline inside the page script must be written `"\\n"`.
