---
name: make-video
description: Makes one finished 8-10 minute YouTube episode with three approval gates - Claude researches 5 data-backed ideas (vidIQ outliers, search demand, trends) and the user picks one; the user approves a one-screen story Claude invents from it and its Lemo-Opuscar style; then approves a 20-30 second pilot at final quality (made in under an hour) before Claude makes the full film (Opuscar scenes, Blender set pieces, HyperFrames edit), Short and thumbnails. Independent critic agents check the idea, story, script and film for AI slop. The channel's locked narrator voices it; the episode kit runs QC and builds the upload folder. Use when the user types "/make-video", "/make-video <subject>", "make a video", "next episode", or "continue episode 12" / "voice is in".
---

# /make-video: one 8-10 minute episode

You are the writer, director and animator. The episode kit (`npm run kit -- <command> N`, code in `src/kit.ts`) does
the repetitive steps on `studio/episode-N/`. The user picks the idea, approves the story and style, approves the
pilot, watches the result and uploads it themselves.

**House rule: tell the user in one line what you are about to do, then do it.** At every gate, say exactly what you
need from them and stop.

**The bar.** YouTube does not monetise "inauthentic content": videos that feel interchangeable, templated,
mass-produced. Every episode is its own story, proven by data, told by a recognisable narrator, with a film made
for that story that looks like a studio spent weeks on it. **Quality beats speed at every step**, except the pilot,
which must be fast (under 1 hour).

## The guides (read each one at its step; they are part of this skill)

| Step | Read |
|---|---|
| 1 Ideas | `references/ideas.md` |
| 2 Story, 3 Script | `references/story.md` |
| 3 Packaging, 6 Thumbnails | `references/packaging.md` |
| 5 Pilot | `references/pilot.md` |
| 5-6 Film (look, world, animation bar, text, sound, Blender) | `references/film.md` |
| Every check | `references/qc.md` |
| Critics | `.claude/agents/idea-critic.md`, `.claude/agents/film-critic.md` (run them with the Agent tool, `subagent_type` = `idea-critic` / `film-critic`; if those types are not offered, use `general-purpose` and tell it to read and follow that file) |

Paths in `references/` are inside `.claude/skills/make-video/`.

## Tools and skills, step by step

Use these; do not improvise with generic defaults.

| Step | Tools and skills |
|---|---|
| 1 Ideas | vidIQ (`vidiq_outliers`, `vidiq_keyword_research`, `vidiq_trending_videos`, `vidiq_youtube_search`, `vidiq_channel_videos`, `vidiq_video_comments`, `vidiq_similar_thumbnails`); YouTube suggest URL; `agent-reach` (Reddit, X, YouTube subtitles); WebSearch; critic **idea-critic** |
| 2 Story | WebSearch / web-fetch for sources; `/lemo-opuscar:lemo-opuscar` to list styles; critic **idea-critic** |
| 3 Packaging + script | `write-script` (sections 2-4), `youtube-scriptwriting` (`references/hooks.md`, `retention.md`), `antislop-copywriting`; vidIQ `vidiq_score_title`; `npm run kit -- check N`; critic **idea-critic** |
| 4 Voice | VoiceStudio (MCP `voicestudio` or HTTP on `127.0.0.1:3900`), profile `71a4ba00` locked; `npm run kit -- voice N --recorded` |
| 5-6 Film | `/lemo-opuscar:lemo-opuscar` (scenes in the style); Blender 5.2 headless + `blender/shot_template.py` (set pieces); `hyperframes`, `hyperframes-cli`, `hyperframes-registry` (the edit); `gsap-core`, `gsap-timeline`, `gsap-plugins`, `motion-design` (motion); `threejs-*`, `r3f-postprocessing` (3D in the edit); `dataviz` (charts); `librosa-audio` (beats); `opus-video-prompts`, `.agent/skills/motion-craft/SKILL.md` (technique ideas); `web-design-guidelines`, `design-taste-frontend`, `antislop` (layout, type, tells); `ffmpeg`; `npm run kit -- film-check`; critic **film-critic** |
| 6 Thumbnails | the film's own scenes (Blender Cycles or HyperFrames still); `unslop`; vidIQ `vidiq_score_thumbnail`, `vidiq_similar_thumbnails` |
| 7 Finish | `npm run kit -- finish N` |

**Never** use AI video, image or voice generators for the film (vidIQ `vidiq_generate_*`, `vidiq_image_generate`,
`vidiq_voiceover_generate`, Blender MCP `generate_*`, any paid generator). vidIQ is for research and scoring only.

## 0. Start or resume

- **Resume** when the user names an episode: continue from the first missing piece in `studio/episode-N/`:
  no `IDEAS.md` with a `Picked:` line -> 1; no `STORY.md` with an `Approved:` line -> 2; no `PACKAGING.md`,
  `script.json` or `VISUALS.md`, or `kit check` fails -> 3; no `film/pilot/PILOT.md` with an `Approved:` line ->
  4 (the pilot's voice) then 5; no `audio/` -> 4 (the rest of the voice); no `final/video.mp4` -> 6; no
  `finish.json` -> 7.
- **New**: `npm run kit -- new` (prints the episode number and folder).

**Three gates where you stop and wait**: the idea (1), the story and style (2), the pilot (5). Nothing after a gate
starts before the user says yes. Each gate loops as long as the user wants.

## 1. Ideas backed by data (gate 1)

Follow `references/ideas.md`: collect signals (outliers, search demand, trends on and off YouTube, saturation),
turn them into 5 story ideas, score them, have **idea-critic** check them ("ideas" mode), then show them with
their numbers and recommend one. Save the evidence table and the 5 ideas to `studio/episode-N/IDEAS.md`; add
`Picked: <idea>` when the user picks. If the user gave a topic, still check its data (briefly) and go to step 2.

## 2. The story and the style (gate 2)

Follow `references/story.md` Part A: research, three private drafts, ending first, facts as plot, 3-4 set pieces,
the 8-10 minute shape (cold open, acts with open loops, a re-hook every 60-90 s, a midpoint turn, the biggest reveal
at the end). Write `STORY.md`, have **idea-critic** check it ("story" mode), then show it **and ask which
Lemo-Opuscar style** (`references/film.md` section 1; say straight away if a style cannot be edited in HyperFrames
or cannot carry the set pieces). Loop until approved; add `Approved: <date>` and the style.

## 3. Packaging and script

1. Packaging first (`references/packaging.md`): 3 title + thumbnail pairs, the chosen one, the promise ->
   `PACKAGING.md`.
2. The script (`references/story.md` Part B): verified facts, `write-script` sections 2-4 with the long-form
   changes (`targetDurationSec` 570, 1,300-1,450 words, 10-18 sections, re-hooks), `script.json`,
   `VISUALS.md` (a picture for every sentence, the pilot's lines marked `PILOT`), `kit check` until OK,
   **idea-critic** ("script" mode) until PASS.

## 4. Voice: the channel's narrator

One narrator for the whole channel: the **VoiceStudio** profile `71a4ba00` ("Episode narrator", a designed voice,
not a real person's), **locked** to one generated take.

1. Check VoiceStudio is running (`http://127.0.0.1:3900`, header `X-OmniVoice-Client-Id: claude-code`) and
   `GET /profiles/71a4ba00` has `"is_locked": 1`. **Never generate from an unlocked designed profile** (each call is
   a different person). If it is not locked, stop and tell the user.
2. Write `studio/episode-N/film/main/narrate.py` (or reuse the last episode's): one `POST /generate` per section
   and one for the Short, `profile_id=71a4ba00`, `language=English`, `num_step=32`, `trim_engine_silence=false`,
   writing `voice/section-NN.wav` and `short.wav`. Pacing marks that work: `[pause 300ms]`, `[slow]...[/slow]`,
   `[fast]...[/fast]`. **Never `[emphasis]`** (it drops words). These marks live only in `narrate.py`, never in
   `script.json`.
3. **3 takes per section** (different seeds); keep the best: every word matches the script (transcribe the take with
   the VoiceStudio MCP `transcribe` tool, local, and compare), no extra words, 150-165 words a minute, the same voice as the other sections
   (median pitch within about 10%). Redo any section where all three fail.
4. **Two passes.** Before the pilot: only the pilot's sections, then `npm run kit -- pilot-voice N <sections>`
   (`references/pilot.md` section 2). While they generate, write `WORLD.md` and start the pilot's Blender look
   check. **After the pilot is approved**: the remaining sections and the Short (in the background while you start
   the film), then `npm run kit -- voice N --recorded`: assembles everything, masters to -14 LUFS, times every word
   into `audio/voice.json`.

No VoiceStudio: tell the user and offer the engine's default voice (`npm run kit -- voice N`, Kokoro; flat, say so).
The user's own voice only when they ask: `npm run kit -- voiceover N`, they save the files, then
`voice N --recorded`.

## 5. The pilot (gate 3)

Follow `references/pilot.md`: 20-30 s at final quality (cold open + the biggest set piece), **under 1 hour** with the
Blender part under 10 minutes, built in parallel. Write `WORLD.md` first (`references/film.md` section 3). Check
with `kit film-check`, your own look at the contact sheet, and **film-critic** until PASS (at most 3 rounds). Send
it to the user (SendUserFile, display "render"; else its absolute path) and ask: go ahead, change the look, or change the story? Loop
until approved; write `film/pilot/PILOT.md` with `Approved: <date>` and the binding decisions.

## 6. Film, Short, thumbnails

The approved pilot is the standard: every shot matches or beats it. One style per film. Say it in one line ("Making
the film in Lemo-Opuscar, <style>; set pieces in Blender; edit in HyperFrames.").

1. **Re-read `references/film.md`** (all of it).
2. **Plan the chapters**: one HyperFrames sub-composition per script section (`film/edit/compositions/`), scenes in
   `film/main/`, Blender shots in `film/blender/`. Estimate the Blender render time (`references/qc.md` section 4);
   start Blender renders in the background first and build the HyperFrames layers meanwhile.
3. **Build chapter by chapter.** After each chapter: render it, `kit film-check` it, look at the contact sheet. Every
   third chapter (and every chapter with a set piece), send it to **film-critic**. Fix before moving on; do not
   leave fixes to the end.
4. **The whole film**: render `final/video.mp4` (16:9, 1920x1080, the narration's length plus the ending), then
   `kit film-check final/video.mp4` and **film-critic** on the whole film until PASS. Keep it 16:9.
5. **Short**: the same world, 9:16 1080x1920, soundtrack `audio/short.mp3` (or `.wav`), timings and big captions
   from `voice.json` `shortWords` (`references/film.md` section 7), 15-60 s, a complete mini-story ->
   `final/short.mp4`; `kit film-check final/short.mp4 --vertical`; **film-critic**.
6. **Thumbnails** (`references/packaging.md`): 3 different concepts from the film's own world ->
   `final/thumbnail.jpg`, `thumbnail-b.jpg`, `thumbnail-c.jpg`; check at 320 px wide.
7. Confirm the narration is really in the mix (its envelope matches `audio/narration.mp3`, or `.wav`).

## 7. Finish

1. Write `studio/episode-N/youtube.json`:
   ```json
   { "titles": ["the packaging title", "alternative", "alternative"],
     "opening": "the promise, with the search phrase, as the first sentence of the description",
     "summary": "2-3 sentences that use the other search phrases naturally", "tags": ["search phrases first"],
     "hashtags": ["#2-3"], "pinnedComment": "an easy question viewers can answer in one word",
     "madeWith": "How this video was made: ... (true for this episode: e.g. animated in code and Blender, synthetic narrator)",
     "alteredOrSyntheticDisclosure": "Narrated by a designed synthetic voice (not a real person's); visuals are animated, not real footage.",
     "short": { "title": "...", "description": "one line", "hashtags": ["#shorts"] },
     "thumbnails": [{ "file": "thumbnail.jpg", "text": "its words" }] }
   ```
   Always set `alteredOrSyntheticDisclosure` (the kit's default text is wrong for this channel). The kit adds chapters (from the section headings and timings), the sources and the channel settings. Put the
   credits from `licences.json` (CC-BY assets, music) at the end of `summary`.
2. `npm run kit -- finish N`. It runs QC and builds `output/episode-N-<slug>/`. If QC fails, fix and run it again.

## 8. Hand back

Tell the user the folder path, the QC result, what the critics said in one line, and:
> Watch it first. To upload it as private, run: `npm run kit -- upload N`
> When you make it public in YouTube Studio: start **Test & Compare** with the three thumbnails, pin the comment,
> add the end screen (last 5-20 s), and set the Short's **Related video** to this episode.

**Never run `kit upload` yourself.** If upload says YouTube is not connected, the one-time sign-in is the
dashboard's Connect YouTube button (`npm.cmd run dev`, which the user starts).

## Rules that always hold
- Episodes are 8-10 minutes unless the user asks for another length. Free tiers only (vidIQ credits: say what you
  spent). Never print, ask for or commit secrets (`.env`).
- Never commit `studio/`, `output/`, `images/`, `data/`, the top-level `references/`, `voice-samples/`.
- Stop at the three gates and never start what comes after a gate before the user says yes.
- Ask the Opuscar style for every video (with the story), and never start film work before the answer.
- Never generate narration from an unlocked designed voice. Never clone a real person's voice. Never a realistic
  likeness of a real person on screen.
- No AI video, image or voice generators for the film. Only assets and music whose licence allows a monetised video,
  recorded in `licences.json`.
- The critics' FAIL items are fixed or shown to the user; never hidden.
