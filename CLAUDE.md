# YouTube Factory: notes for Claude

Node 22 + TypeScript, Windows / PowerShell. Build and test: `npm test`, `npx tsc --noEmit` (both must stay clean).

## Making a video: `/make-video`

The weekly plan is `docs/long-form-pipeline.md`; `.claude/skills/make-video/SKILL.md` is the full procedure. One
8-10 minute film a week, and 7 Shorts re-edited from it (one a day). The split:

- **Three gates, where Claude stops and waits for the user:** (1) the script, after a morning session that picks an
  idea from the daily idea bank (or the user's own), locks the title and 3 thumbnail concepts first, then the story
  with its recurring cast of robots and avatars; (2) the scenes: a still of every shot on a private storyboard page
  (`npm run kit -- storyboard N`, published as an artifact); (3) a 30-60 s pilot at final quality. Each gate loops
  until the user approves; nothing after a gate starts before that.
- **Agents**: the director (`.claude/agents/director.md`) and the audience psychologist
  (`.claude/agents/audience-psychologist.md`), each with a knowledge file in `docs/knowledge/` that grows from the
  channel's own numbers; the critics `idea-critic.md` and `film-critic.md`. The director and the psychologist write a journal per run in `docs/agents/<name>/JOURNAL.md`
  (what they decided and why) and follow the user's notes in `docs/agents/<name>/NOTES.md`; each has a home session in
  the sidebar's "Agents" section.
- **Look**: the doc-film kit (`.claude/skills/make-video/doc-film/`): four Lemo-Opuscar 2D styles mixed per act (80s
  cel anime, halftone dossier, blueprint, 60s cut paper), the Curiosaurus brand on title, chapter and end cards, funny
  still credit pages; Ep. 26 is the quality bar. Blender only for set pieces. No AI image or video generators on
  screen; the user's Nano Banana pictures are references (and thumbnail options) only.
- **Voices: ElevenLabs** (Starter plan): the narrator is the user's own clone (`ELEVENLABS_VOICE_ID`), one line per
  beat with a v3 `delivery` tag, voiced by `doc-film/tools/voice-lines.ts` and checked by machine listening
  (`doc-film/tools/stt-check.py`) before any render. Never clone anyone else's voice.
- **Daily ideas**: a cloud scheduled task researches at 06:00 IST into `G:\My Drive\YouTube Factory\ideas\`
  (Google Drive). **Daily numbers**: `npm run report` (YouTube Analytics, read-only).
- **The user**: picks the idea, approves the script, the scenes and the pilot, watches the result, runs the upload.
- **The episode kit** (`npm run kit -- <command> N`, `src/kit.ts`, tests in `test/kit.test.ts`): `new` -> `check N`
  -> `voice N` -> `storyboard N` -> `film-check <video>` -> `finish N` (QC + upload folder) -> `upload N` (private;
  **only the user runs it**).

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
- Free tiers only, except the ElevenLabs plan the user pays for. /make-video episodes are 8-10 minutes. Never clone anyone else's voice (the user's own clone is allowed).
- YouTube uploads are always private. Instagram/Facebook posts are public and only go out after the user confirms
  them in the dashboard. Every upload or post is started by the user; never upload or post yourself.
- Commit small and clearly; never commit generated media; do not push without asking.
- In template-literal UI code (`src/ui.ts`), a JS newline inside the page script must be written `"\\n"`.
