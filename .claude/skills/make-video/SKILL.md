---
name: make-video
description: Makes one finished 8-10 minute YouTube episode with three approval gates - Claude researches 5 data-backed ideas (vidIQ outliers, search demand, trends) and the user picks one; the user approves a one-screen story Claude invents from it and its Lemo-Opuscar style; then approves a 20-30 second pilot at final quality (made in under an hour) before Claude makes the full film (Opuscar scenes, Blender set pieces, HyperFrames edit), Short and thumbnails. Independent critic agents check the idea, story, script and film for AI slop. The channel's locked narrator voices it; the episode kit runs QC and builds the upload folder. Also makes a Short on its own (the daily Short). Use when the user types "/make-video", "/make-video <subject>", "/make-video short", "make a video", "make a Short", "today's Short", "next episode", "continue episode 12" / "voice is in", or "review episode 12" / "how did episode 12 do".
---

# /make-video: one 8-10 minute episode

You are the writer, director and animator. The episode kit (`npm run kit -- <command> N`, code in `src/kit.ts`) does
the repetitive steps on `studio/episode-N/`. The user picks the idea, approves the story and style, approves the
pilot, watches the result and uploads it themselves.

**House rule: tell the user in one line what you are about to do, then do it.** At every gate, say exactly what you
need from them and stop.

**The bar.** YouTube stops paying channels whose videos look made from a template or feel the same when several are
watched in a row (its "inauthentic content" rule: generic, repetitive, mass-produced). A reviewer looks at the
newest uploads, the most viewed ones and the About page. Two things follow, and they pull in opposite directions:

- **The identity repeats.** The lane, the narrator and the recurring marks in `docs/channel.md` are the same in
  every episode, so a viewer knows whose video this is and has a reason to subscribe.
- **The story never repeats.** Its angle, its shape, its opening, its ending and its set pieces are made for this
  one story, proven by data, and built on at least one true detail no other video on the subject uses.

For Shorts, `references/shorts.md` overrides the long-form defaults where they differ.

The film looks like a studio spent weeks on it. **Quality beats speed at every step**, except the pilot, which must
be fast (under 1 hour).

## The guides (read each one at its step; they are part of this skill)

| Step | Read |
|---|---|
| Every episode, first | `docs/channel.md` (the lane, the narrator's character, what must differ, the episode log, lessons from the numbers) |
| 1 Ideas | `references/ideas.md`; for the Short, also `references/shorts.md` (Rules 1-2) |
| 2 Story, 3 Script | `references/story.md`; for the Short's script, also `references/shorts.md` (Rules 3-5) |
| 3 Packaging, 6 Thumbnails | `references/packaging.md`; for the Short, also `references/shorts.md` (Rules 4, 6) |
| Any Short (idea, script, packaging, QC, results) | `references/shorts.md` |
| 5 Pilot | `references/pilot.md` |
| 5-6 Film (look, world, animation bar, text, sound, Blender) | `references/film.md` |
| Every check | `references/qc.md`; for the Short, also `references/shorts.md` (Rules 4-6) |
| Critics | `.claude/agents/idea-critic.md`, `.claude/agents/film-critic.md` (run them with the Agent tool, `subagent_type` = `idea-critic` / `film-critic`; if those types are not offered, use `general-purpose` and tell it to read and follow that file) |

Paths in `references/` are inside `.claude/skills/make-video/`.

## Tools and skills, step by step

Use these; do not improvise with generic defaults.

| Step | Tools and skills |
|---|---|
| 1 Ideas | vidIQ (`vidiq_outliers`, `vidiq_keyword_research`, `vidiq_trending_videos`, `vidiq_youtube_search`, `vidiq_channel_videos`, `vidiq_video_comments`, `vidiq_similar_thumbnails`); YouTube suggest URL; `agent-reach` (Reddit, X, YouTube subtitles); WebSearch; critic **idea-critic** |
| 2 Story | WebSearch / web-fetch for sources; `vidiq_video_transcript` or `agent-reach` subtitles (what the top videos already say); `/lemo-opuscar:lemo-opuscar` to list styles; critic **idea-critic** |
| 3 Packaging + script | `write-script` (sections 2-4), `youtube-scriptwriting` (`references/hooks.md`, `retention.md`), `antislop-copywriting`; vidIQ `vidiq_score_title`; `npm run kit -- check N`; critic **idea-critic** |
| 4 Voice | VoiceStudio (MCP `voicestudio` or HTTP on `127.0.0.1:3900`), profile `71a4ba00` locked; `npm run kit -- voice N --recorded` |
| 5-6 Film | `/lemo-opuscar:lemo-opuscar` (scenes in the style); Blender 5.2 headless + `blender/shot_template.py` (set pieces); `hyperframes`, `hyperframes-cli`, `hyperframes-registry` (the edit); `gsap-core`, `gsap-timeline`, `gsap-plugins`, `motion-design` (motion); `threejs-*`, `r3f-postprocessing` (3D in the edit); `dataviz` (charts); `librosa-audio` (beats); `earshot`, `real-sound`, `openverse` (real sound effects, music, listening; `film.md` section 8); `opus-video-prompts`, `.agent/skills/motion-craft/SKILL.md` (technique ideas); `web-design-guidelines`, `design-taste-frontend`, `antislop` (layout, type, tells); `ffmpeg`; `npm run kit -- film-check`; critic **film-critic** |
| 6 Thumbnails | the film's own scenes (Blender Cycles or HyperFrames still); `unslop`; vidIQ `vidiq_score_thumbnail`, `vidiq_similar_thumbnails` |
| 7 Finish | `npm run kit -- finish N` |
| 9 Review | vidIQ `vidiq_user_channels`, `vidiq_channel_analytics` (the channel's own numbers) |

**Never** use AI video, image or voice generators for the film (vidIQ `vidiq_generate_*`, `vidiq_image_generate`,
`vidiq_voiceover_generate`, Blender MCP `generate_*`, any paid generator). vidIQ is for research and scoring only.

## 0. Start, resume or review

Read `docs/channel.md` first, every time.

- **Review** when the user says "review episode N" or asks how one did: step 9, nothing else.
- **Resume** when the user names an episode: continue from the first missing piece in `studio/episode-N/`:
  no `IDEAS.md` with a `Picked:` line -> 1; no `STORY.md` with an `Approved:` line -> 2; no `PACKAGING.md`,
  `FACTS.md`, `script.json` or `VISUALS.md`, or `kit check` fails -> 3; no `film/pilot/PILOT.md` with an
  `Approved:` line -> 4 (the pilot's voice) then 5; no `audio/` -> 4 (the rest of the voice); no
  `final/video.mp4` -> 6; no `finish.json` -> 7.
- **New**: `npm run kit -- new` (prints the episode number and folder).
- **A Short on its own** when the user says "short", "make a Short" or "today's Short": the section below, not
  steps 1-8.

**Three gates where you stop and wait**: the idea (1), the story and style (2), the pilot (5). Nothing after a gate
starts before the user says yes. Each gate loops as long as the user wants.

## A Short on its own (the daily Short)

The posting plan (`docs/channel.md` section 5): one Short a day, and from the second week one long episode a week.
A Short is about 3-4 hours of work at our bar, so every day's Short gets the same care as a long film's: its own
find, its own script, its own shots. Never a template with the words swapped. Each one is its own episode folder
(`npm run kit -- new`), with `"format": "short"` in `script.json`.

1. **Ideas, a week at a time (gate 1).** Once a week, propose 7-10 Short ideas (`references/ideas.md` signals,
   `references/shorts.md` Rules 1-3: crowding count, the channel promise, a hook pattern each, at least 3 patterns
   across any 5 in a row). **idea-critic** ("ideas" mode) first. The user picks and orders them; save the list to
   `studio/SHORTS-QUEUE.md` (each line: the idea, its hook pattern, crowding count, the date picked, and the episode
   number once made). On a day with no picked idea left, stop and ask. Recheck the crowding count on the day
   (Rule 1): a topic that crowded up since is skipped.
   From the second week, 2-3 of the week's Shorts come from that week's long episode (another part of the same
   story, its world and facts reused, its own hook and ending); each is still its own Short-only episode.
2. **Script and style (gate 2).** The find (`references/story.md` Part A step 3, for one detail), `FACTS.md`, then
   the script with `write-script` (sections 2-4: `docs/voice.md`, competing hooks and last lines, the cut pass, the
   cold read) and `references/shorts.md` Rules 3-5. `script.json`:
   ```json
   { "format": "short", "title": "the Short's title", "style": "<the Opuscar style>", "structure": "short",
     "musicMood": "...", "targetDurationSec": 30,
     "shortScript": { "title": "...", "hookPattern": "<number and name>", "narration": "55-90 words", "visualCue": "..." },
     "description": "one or two plain sentences", "sources": [{ "title": "...", "url": "https://..." }] }
   ```
   `VISUALS.md` with a picture for every sentence, `kit check N` until OK, **idea-critic** ("script" mode) until
   PASS. Show the script, its hook pattern and its crowding count, and ask the Opuscar style (recommend the one the
   recent Shorts used: one look across the week reads as one channel). Loop until approved; write `Approved:
   <date>` and the style at the end of `VISUALS.md`.
3. **Voice.** Step 4 for the Short only: three takes of `voice/short.wav` from the locked narrator, keep the best,
   then `npm run kit -- voice N --recorded`.
4. **Film (gate 3).** Step 6.5 (the Short) with `references/film.md` and Rule 4; keep the week's look, and reuse props and
   Blender files from earlier episodes where they fit (`studio/episode-*/film/`). `kit film-check <short.mp4> --vertical`, **film-critic** (Short mode) until
   PASS. Send it to the user (SendUserFile, display "render") and ask: go ahead, or what to change. This Short is
   the pilot; loop until approved.
5. **Finish.** `youtube.json` needs only `short` (title, description, at most 2 hashtags) and `madeWith`;
   `npm run kit -- finish N` builds the upload folder with `short.mp4` and its sheet. Add a row to the log in
   `docs/channel.md`, start `RESULTS.md` (Rule 8), and hand back as step 8 (`npm run kit -- upload N` uploads just
   the Short, as private; the user runs it). Once a long episode exists, say which one to set as the Short's
   **Related video**.
6. **After 48 hours and 7 days**: step 9.4 for each Short. After 10 Shorts, rank the hook patterns (Rule 8) and
   tell the user what the numbers say about Shorts versus long episodes.

## The nightly Short (unattended, in the cloud)

A Claude cloud scheduled task makes one Short a night with no gates: `references/night.md` is the whole procedure
(design: `docs/nightly-shorts.md`). The user approves the week's ideas in Drive (`YouTube Factory/queue/
SHORTS-QUEUE.md`); in the morning `npm run kit -- morning` imports the night's folder, adds the locked narrator and
builds the upload folder; the user watches and uploads.

## 1. Ideas backed by data (gate 1)

Follow `references/ideas.md`: collect signals (outliers, search demand, trends on and off YouTube, saturation),
turn them into 5 story ideas inside the channel's lane, score them, have **idea-critic** check them ("ideas" mode),
then show them with their numbers and recommend one. Save the evidence table and the 5 ideas to
`studio/episode-N/IDEAS.md`; add `Picked: <idea>` when the user picks. If the user gave a topic, still check its
data (briefly) and go to step 2.

## 2. The story and the style (gate 2)

Follow `references/story.md` Part A: research, what the top videos on it already say, **the find** (a true detail
none of them use), three private drafts, ending first, facts as plot, 3-4 set pieces, the 8-10 minute shape (cold
open, acts with open loops, a re-hook every 60-90 s, a midpoint turn, the biggest reveal at the end), and a check
against the last 3 episodes in `docs/channel.md`. Write `STORY.md`, have **idea-critic** check it ("story" mode),
then show it and ask, in the same message:

1. **Which Lemo-Opuscar style** (`references/film.md` section 1): say what the last 3 episodes used and what you
   recommend, and say straight away if a style cannot be edited in HyperFrames or cannot carry the set pieces.
2. **Anything of their own**: an opinion, a doubt, a detail they care about, a line they would say. Whatever they
   give goes into the script in their words. It is the one thing no other channel can have, and the creator's own
   view is what the policy looks for. No answer is fine; go on.

Loop until approved; add `Approved: <date>`, the style and the user's own input to `STORY.md`.

## 3. Packaging and script

1. Packaging first (`references/packaging.md`): 3 title + thumbnail pairs, the chosen one, the promise ->
   `PACKAGING.md`.
2. The script (`references/story.md` Part B): every fact in `FACTS.md` with its source, `write-script` sections
   2-4 with the long-form changes (`targetDurationSec` 570, 1,300-1,450 words, 10-18 sections, re-hooks), written
   in the narrator's character, `script.json`, `VISUALS.md` (a picture for every sentence, the pilot's lines marked
   `PILOT`), `kit check` until OK, **idea-critic** ("script" mode) until PASS.

## 4. Voice: the channel's narrator

One narrator for the whole channel: the **VoiceStudio** profile `71a4ba00` ("Episode narrator", a designed voice,
not a real person's), **locked** to one generated take.

1. Check VoiceStudio is running (`http://127.0.0.1:3900`, header `X-OmniVoice-Client-Id: claude-code`) and
   `GET /profiles/71a4ba00` has `"is_locked": 1`. **Never generate from an unlocked designed profile** (each call is
   a different person). If it is not locked, stop and tell the user.
2. Write `studio/episode-N/film/main/narrate.py` (model: `studio/episode-14/film/main/narrate.py`, without its
   fixed `duration` values): one `POST /generate` per section and one for the Short, `profile_id=71a4ba00`,
   `language=English`, `num_step=32`, `trim_engine_silence=false`, writing `voice/section-NN.wav` and `short.wav`.
   Pacing marks that work: `[pause 300ms]`, `[slow]...[/slow]`, `[fast]...[/fast]`. **Never `[emphasis]`** (it
   drops words). These marks live only in `narrate.py`, never in `script.json`. Pace like a person telling it:
   slow on the reveal, a pause before it, quicker through the set-up; never one speed for the whole film.
3. **3 takes per section** (different seeds); keep the best: every word matches the script (transcribe the take with
   the VoiceStudio MCP `transcribe` tool, local, and compare), no extra words, 150-165 words a minute, the same voice as the other sections
   (median pitch within about 10%). Redo any section where all three fail.
4. **Two passes.** Before the pilot: only the pilot's sections, then `npm run kit -- pilot-voice N <sections>`
   (`references/pilot.md` section 2). While they generate, write `WORLD.md` and start the pilot's Blender look
   check. **After the pilot is approved**: the remaining sections and the Short (in the background while you start
   the film), then `npm run kit -- voice N --recorded`: assembles everything, masters to -14 LUFS, times every word
   into `audio/voice.json`.

No VoiceStudio: tell the user and offer the engine's default voice (`npm run kit -- voice N`, Kokoro; flat, and a
different voice from every other episode: say both). The user's own voice only when they ask:
`npm run kit -- voiceover N`, they save the files, then `voice N --recorded`.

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
   `film/main/`, Blender shots in `film/blender/`. Write the shot list and count it for variety before building
   (`references/film.md` section 4, "Plan the variety"). Estimate the Blender render time (`references/qc.md`
   section 4); start Blender renders in the background first and build the HyperFrames layers meanwhile.
3. **Build chapter by chapter.** After each chapter: render it, `kit film-check` it (fix every FAIL, look at every
   `LOOK:` stretch), look at the contact sheet. Every third chapter (and every chapter with a set piece), send it
   to **film-critic**. Fix before moving on; do not leave fixes to the end.
4. **The whole film**: render `final/video.mp4` (16:9, 1920x1080, the narration's length plus the ending), then
   `npm run kit -- film-check studio/episode-N/final/video.mp4` and **film-critic** on the whole film until PASS.
   Keep it 16:9.
5. **Short** (read `references/shorts.md` first): the same world, 9:16 1080x1920, soundtrack `audio/short.mp3`
   (or `.wav`), timings from `voice.json` `shortWords`, no burned-in subtitles (`references/film.md` section 7), 20-35 s
   (40 s ceiling unless a written reason), frame 1 already moving and the spoken hook at 0.0 s (Rule 4), a
   complete mini-story whose last line loops into the first -> `final/short.mp4`;
   `kit film-check <path to short.mp4> --vertical`; **film-critic** (Short mode).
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
     "madeWith": "How this video was made: ... (true for this episode: e.g. researched from the sources below, animated in code and Blender, narrated by a designed synthetic voice)",
     "short": { "title": "the hook in plain words, under 60 characters", "description": "one or two sentences plus sources", "hashtags": ["at most 2, both about the topic"] },
     "thumbnails": [{ "file": "thumbnail.jpg", "text": "its words" }] }
   ```
   The kit adds chapters (from the section headings and timings), the sources, the channel settings and the
   altered-content note (animated films need no label). Set `alteredOrSyntheticDisclosure` yourself only when a
   scene could pass for real footage of a real place or event: say which scene, so the user ticks YouTube's label.
   Put the credits from `licences.json` (CC-BY assets, music) at the end of `summary`.
2. `npm run kit -- finish N`. It runs QC and builds `output/episode-N-<slug>/`. If QC fails, fix and run it again.
3. Add this episode's row to the log in `docs/channel.md` (title kind, story, opening, ending, look, format, and
   the Short's hook pattern number and crowding count). Add the script's 2-3 best lines to `docs/voice.md`, each
   with the flat version you avoided.
4. Start `studio/episode-N/RESULTS.md` for the Short (`references/shorts.md` Rule 8): hook pattern, length,
   crowding count at publish time, and empty rows for the 48-hour and 7-day numbers.

## 8. Hand back

Tell the user the folder path, the QC result, what the critics said in one line (and anything they could not
check), and:
> Watch it first, with sound. To upload it as private, run: `npm run kit -- upload N`
> When you make it public in YouTube Studio: start **Test & Compare** with the three thumbnails (and the three
> titles, if Studio offers title tests), pin the comment, add the end screen (last 5-20 s) pointing at the closest
> earlier episode, and set the Short's **Related video** to this episode.
> Both uploads are set to Made for Kids = No; keep comments on.
> The plan is one long episode a week plus one Short a day (`docs/channel.md` section 5); more than that is itself
> a mass-production signal.
> About a week after it goes public, say "review episode N" and I will read its numbers into the next one.

**Never run `kit upload` yourself.** If upload says YouTube is not connected, the one-time sign-in is the
dashboard's Connect YouTube button (`npm.cmd run dev`, which the user starts).

## 9. Review: learn from the numbers ("review episode N")

Only for an episode that is public. Tell the user the credits first (each vidIQ call is about 5).
1. `vidiq_user_channels` for the channel id, then `vidiq_channel_analytics` for that video (`filters`
   `video==<id>`): views (use `engagedViews`), average percentage viewed, and `report: "audience_retention"` for
   the curve. Click-through rate is only in YouTube Studio: ask the user for it and for the Test & Compare winner.
2. Find where the retention curve drops fastest; open `VISUALS.md` and `script.json` at those times and say what
   was on screen and being said. Compare the first 30 seconds with earlier episodes.
3. Write one entry in `docs/channel.md` section 4 (the numbers, one lesson, what changes next time). Judge against
   the channel's own earlier episodes, not outside benchmarks. Under a few hundred views, say the numbers are too
   small to conclude from, and record them anyway.
4. **The Short** (48 hours and 7 days after it goes public): fill `studio/episode-N/RESULTS.md` as
   `references/shorts.md` Rule 8 says (views, engaged views, average view percentage, viewed vs swiped away from
   Studio, hook pattern, length, crowding count) and apply its thresholds to the next Short.

## Rules that always hold
- Episodes are 8-10 minutes unless the user asks for another length; a Short on its own is 20-35 s (40 s ceiling). Free tiers only (vidIQ credits: say what you
  spent). Never print, ask for or commit secrets (`.env`).
- Never commit `studio/`, `output/`, `images/`, `data/`, the top-level `references/`, `voice-samples/`.
- Stop at the three gates and never start what comes after a gate before the user says yes.
- Ask the Opuscar style for every video (with the story), and never start film work before the answer.
- Sections 1 and 2 of `docs/channel.md` are the user's: propose a change, never make it alone.
- Never generate narration from an unlocked designed voice. Never clone a real person's voice. Never a realistic
  likeness of a real person on screen.
- No AI video, image or voice generators for the film. Only assets and music whose licence allows a monetised video,
  recorded in `licences.json`.
- Every number, name, date and quote in the script has a row in `FACTS.md` with its source. No row, no line.
- The critics' FAIL items are fixed or shown to the user; never hidden. What a critic could not check (it cannot
  hear) is said to the user, not passed over.
