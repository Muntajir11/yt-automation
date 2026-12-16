---
name: make-video
description: Makes the week's 8-10 minute YouTube film and its 7 Shorts, with three approval gates - the user picks an idea from the daily idea bank (or brings one), and in a morning session approves the packaging (title and 3 thumbnails, locked first) and the full script with its characters; an audience-psychologist agent sharpens the hooks; a director agent renders a still of every scene on a private storyboard page for the user's approval; then a 30-60 second pilot at final quality; then the final cut (Lemo-Opuscar scenes, Blender set pieces, HyperFrames edit), 3 thumbnails and 7 Shorts re-edited from the film. ElevenLabs voices the narrator and characters; critic agents check every stage; the episode kit runs QC and builds the upload folder. Use when the user types "/make-video", "/make-video <subject>", "make a video", "this week's episode", "next episode", "continue episode 12", "the scenes are approved", "review episode 12" / "how did episode 12 do", "run the review" / "why are my videos failing", or "find ideas now" / "new ideas".
---

# /make-video: the week's 8-10 minute film and its Shorts

The weekly plan is `docs/long-form-pipeline.md`. You run it with two permanent agents: the **director**
(`.claude/agents/director.md`) and the **audience psychologist** (`.claude/agents/audience-psychologist.md`), plus
the critics. The episode kit (`npm run kit -- <command> N`, `src/kit.ts`) does the repetitive steps on
`studio/episode-N/`. The user picks the idea, approves the script, the scenes and the pilot, watches the result and
uploads it themselves.

**House rule: tell the user in one line what you are about to do, then do it.** At every gate, say exactly what you
need from them and stop.

**The bar.** YouTube stops paying channels whose videos look templated or feel the same when watched in a row (its
"inauthentic content" rule). So:
- **The identity repeats:** the lane, a house format (the doc-film kit: four Lemo-Opuscar 2D styles in every
  film, `doc-film/README.md`; or, when the user picks it, the collage kit: real-photo cut-out comedy, `collage/README.md`,
  Ep. 27), the Curiosaurus brand on the title card, chapter cards and end card, the narrator's
  voice (the user's clone), the funny credit pages, the marks in `docs/channel.md`.
- **The story never repeats:** its angle, shape, opening, ending and set pieces are made for this one story, proven
  by data, with at least one true detail no other video on the subject uses.
**Quality beats speed at every step.** The film looks like a studio spent weeks on it.

## The guides (read each at its step; paths in `references/` are inside `.claude/skills/make-video/`)

| Step | Read |
|---|---|
| Every episode, first | `docs/channel.md` (section 4: the rules from the numbers), `docs/long-form-pipeline.md` |
| 1 Ideas | `references/ideas.md` |
| 2 Packaging | `references/packaging.md`, `docs/knowledge/audience.md` |
| 2 Story, script | `references/story.md`, `docs/voice.md` |
| 3 Hooks | `docs/knowledge/audience.md` |
| 4-7 Scenes, pilot, film | `references/film.md`, `references/pilot.md`, `docs/knowledge/directing.md` |
| 8 Shorts | `references/shorts.md` |
| Every check | `references/qc.md` |
| Agents | `.claude/agents/director.md`, `audience-psychologist.md`, `idea-critic.md`, `film-critic.md` (Agent tool, `subagent_type` = the file name; if a type is not offered, use `general-purpose` and tell it to read and follow that file) |

## Tools and skills, step by step

Use exactly these for each step; do not improvise with generic defaults or other skills. Agents run as subagents
and cannot load skills as a tool: they read the named skills' `SKILL.md` files (the director's list is in its file).

| Step | Tools and skills |
|---|---|
| 1 Ideas | the idea bank in Drive (`G:\My Drive\YouTube Factory\ideas\`); `yt-research` + `yt-ideation` (method); free sources: yt-dlp YouTube search and outliers, YouTube and Google autocomplete, Google Trends, WebSearch, `agent-reach` (Reddit, X, subtitles); vidIQ only as an optional extra; **idea-critic** |
| 2 Packaging + script | **audience-psychologist** with `yt-packaging` (title + thumbnail pairs), the title study in `references/packaging.md`, `youtube-thumbnail` (3 concepts); `write-script`, `youtube-scriptwriting`, `antislop-copywriting`; `npm run kit -- check N`; **idea-critic** |
| 3 Hooks | **audience-psychologist** |
| 4 Voice | ElevenLabs, the user's clone as narrator: `doc-film/tools/voice-lines.ts N` (one line per beat, v3 `delivery` tags, cached takes), then `doc-film/tools/stt-check.py N` (machine listening against the script) |
| 5-7 Scenes, pilot, film | **the doc-film kit** (`doc-film/README.md`, `BUILD-GUIDE.md`, `examples/ep26/` = the quality bar); **director**; `/lemo-opuscar:lemo-opuscar` (the house style); Blender 5.2 headless + `blender/shot_template.py` (set pieces); `hyperframes`, `hyperframes-cli`, `hyperframes-registry` (the edit); `gsap-*`, `motion-design`; `earshot`, `real-sound`, `openverse` (sound); `ffmpeg`; `npm run kit -- storyboard N`, `npm run kit -- film-check`; the claude-artifacts tools (the storyboard page); **film-critic** |
| 8 Shorts, thumbnails | **audience-psychologist** (picks and hooks); the film's own scenes re-rendered 9:16; `youtube-thumbnail` (the Nano Banana prompts the user runs, then Claude adds the words; the Short cover too) |
| 9 Finish | `npm run kit -- finish N` |
| 10 Review | `references/review.md`; `npm run report`; **audience-psychologist**; yt-dlp / vidIQ for rivals |

**Never** use AI image or video generators for the film (vidIQ `vidiq_generate_*`, `vidiq_image_generate`, Blender
MCP `generate_*`, any paid generator). The user's Nano Banana pictures are references only, never on screen.
Voices: ElevenLabs voices the user names for each character (2026-12-13); no clone of anyone else's voice (the user's own clone, once they make it, is allowed).

## 0. Start, resume or review

Read `docs/channel.md` and `docs/long-form-pipeline.md` first, every time. **Follow every rule in `docs/channel.md` section 4
("Rules from the numbers") and say which ones shaped this episode.**
- **Review now** ("run the review", "review the channel", "why are my videos failing", "review episode N"): step 10
  only, the same as the 11 a.m. scheduled run (`references/review.md`, starting with `npm run report`).
- **Ideas now** ("find ideas now", "new ideas", "refresh the idea bank"): the 06:00 research on demand: follow
  `references/ideas.md` with the rules in `docs/channel.md` section 4, write `G:\My Drive\YouTube Factory\ideas\<date>.md`
  and update `IDEA-BANK.md` there, then show the top ideas in full and stop.
- **Resume** an episode: continue from the first missing piece in `studio/episode-N/`: no `IDEAS.md` with
  `Picked:` -> 1; no `PACKAGING.md` with `Locked:` -> 2; no `STORY.md` + `script.json` with `Approved:` in
  `STORY.md` -> 2; no `HOOKS.md` -> 3; no `audio/` -> 4; no `film/storyboard/APPROVED` -> 5; no
  `film/pilot/PILOT.md` with `Approved:` -> 6; no `final/video.mp4` -> 7; fewer than 7 Shorts in `final/shorts/` -> 8;
  no `finish.json` -> 9.
- **New**: `npm run kit -- new`.

**Three gates where you stop and wait: the script (2), the scenes (5), the pilot (6).** Nothing after a gate starts
before the user says yes. Each gate loops as long as the user wants.

## 1. The idea (from the idea bank)

A cloud task researches every morning at 06:00 IST (`references/ideas.md`) and keeps a ranked idea bank in
`G:\My Drive\YouTube Factory\ideas\IDEA-BANK.md`: each idea with its data, rivals, the find, a title and a
thumbnail concept. Show the user the top 5-6 in full (what happens, the twist, proof with numbers, rivals, the
title and thumbnail idea). The user picks one or brings their own (then check its data briefly). Write the evidence
and `Picked: <idea>` to `studio/episode-N/IDEAS.md`.

## 2. The morning session: packaging, story, script (gate 1: the script)

About 45-60 minutes with the user.
1. **Packaging first** (`references/packaging.md`, with the **audience-psychologist**): 3 title options and 3
   thumbnail concepts that promise one clear thing, scored and checked against what wins in the niche. The user
   picks; write `PACKAGING.md` with `Locked: <date>`. The script must deliver that promise.
2. **The story** (`references/story.md` Part A): the recurring cast of robots and avatars (never a realistic human
   face), the find, facts as plot, the 8-10 minute shape (cold open, acts, a re-hook every 60-90 s, a midpoint turn,
   the biggest reveal at the end), checked against the last 3 episodes in `docs/channel.md`. Ask for the user's own
   input (an opinion, a doubt, a line) and put it in their words.
3. **The script** (`references/story.md` Part B): every fact in `FACTS.md` with its source; `script.json`
   (`targetDurationSec` 570, 1,300-1,450 words, connected sentences); **for now there is no narrator: every line
   is spoken by a character**, so every section has `"speaker": "<name>"` and so does `shortScript` (same `heading` as the scene), and `"voices"` maps each character to
   an ElevenLabs voice id; `VISUALS.md` (a picture for every sentence, the pilot's lines marked `PILOT`);
   `kit check` until OK; **idea-critic** ("story", then "script" mode) until PASS.
Show the whole script; loop on the user's changes; add `Approved: <date>` and their input to `STORY.md`.

## 3. Hooks pass

The **audience-psychologist** rewrites the first 30 seconds, every re-hook and the ending for retention, and lists
the 7 strongest moments for the Shorts. Apply what keeps the story intact (`HOOKS.md`: what changed and why); show
the user anything that changes the story.

## 4. Voices (ElevenLabs, the user's clone)

The narrator is the user's own ElevenLabs clone (`ELEVENLABS_VOICE_ID`), voicing every line expressively; sound
effects and music stay. Every beat is one spoken line with a `delivery` (one v3 tag) and a `pauseAfter`.
1. **Fact-check first** (a subagent, every claim against the cited sources, `FACTS-*.md`), so lines are voiced once.
2. `node --env-file=.env --import tsx .claude/skills/make-video/doc-film/tools/voice-lines.ts N` (`--pilot` for the
   pilot's beats): voices only changed lines (cached by voice+delivery+text), masters to -14 LUFS, writes the film's
   `voice.js`, the kit's `audio/voice.json` + `narration.srt` and `TRANSCRIPT.txt`.
3. **Machine listening:** `doc-film/tools/stt-check.py N` (faster-whisper) prints every line that differs from the
   script. Spell out what the voice misreads ("Falcon One", "December twenty-first"), re-voice only those lines,
   and keep later lines on their timing by adjusting `pauseAfter`. The film is cut to these timings.

## The director supervises every render (steps 5-8)

From the first storyboard still to the last thumbnail, the **director** is the head of production. You (this
session) and any helper you start are the crew: you build and render, the director decides. After **every** render
(a still, a scene, a Blender shot, a chapter, the whole film, a Short, a thumbnail) call the director with
step `supervise <what>` and the file paths. It returns **APPROVED** or **FIX** with numbered fix orders (shot,
timecode, what is wrong, the exact change: angle, lens, framing, move, timing, light). Apply every order exactly,
re-render, and send it back; loop until APPROVED. Nothing moves to the next shot, chapter or gate, and nothing goes
to the user, without the director's APPROVED. If you disagree with an order, say why to the director once; its
answer stands (the user can overrule it). The **film-critic** stays an independent second opinion on top, at the
points below; a critic FAIL goes back through the director as fix orders.

## 5. Scenes and the storyboard (gate 2: the scenes)

The **director** writes the shot list (every shot: framing, move, length, why; `references/film.md` section 4, plan
the variety), builds every scene in the house Opuscar style (Blender only for set pieces), renders **one still per
shot** into `film/storyboard/shot-NN.png`, and writes `film/storyboard/shots.json`
(`[{ "n", "still", "line", "seconds", "chapter", "notes" }]`). `npm run kit -- storyboard N` checks every still and
writes `film/storyboard/index.html`. Publish that folder as a **private artifact** with the claude-artifacts tools
(read its `guide` pages topic first; `publish_files`, the page plus every still) and send the user the link. They
comment per shot or reply in chat, with references if they like. Apply, re-render the changed stills, republish.
When every scene is approved, write `film/storyboard/APPROVED` (the date). Nothing moves before this.

## 6. The pilot (gate 3)

`references/pilot.md`, now **30-60 s**: the cold open and the first scene at final quality (voices, sound, edit).
`kit film-check`, the contact sheet, **film-critic** until PASS (at most 3 rounds). Send it (SendUserFile, display
"render") and ask: go ahead, or what to change. Loop until approved; `film/pilot/PILOT.md` with `Approved: <date>`
and the binding decisions.

**Right after the pilot is approved** (the cast's look is now final): the `youtube-thumbnail` skill turns the 3
locked concepts into 3 Nano Banana prompts (the episode's robot or avatar as the face, no text in the image) plus a
9:16 prompt for the Short cover. Give them to the user with the folder `studio/episode-N/thumbs-src/` (`a.png`,
`b.png`, `c.png`, `cover.png`), so they generate the images while the final cut renders.

## 7. The final cut

A collage film (real people, films or companies, comedy energy; the user's choice) follows `collage/README.md`
instead, including its "Lessons" and `collage/tools/audio_qc.py` before every render. A drawn documentary: follow
`doc-film/README.md` (steps 5-12): the film folder from `doc-film/kit/`, `SHOTS.md` (a style and a picture for
every line), one placeholder per act, acts built in parallel by subagents (one or two acts each, own files only,
`BUILD-GUIDE.md` + `examples/ep26/acts/act01.js` first), chapter cards with the user's chapter titles, the title and
end cards with the Curiosaurus brand, the credit pages (`kit/acts/credits.template.js`, the user's own funny credits),
a contact sheet every 15 s before the long render, the sampled-instrument score (`examples/ep26/mix.py`), then
render, mix, mux, `kit film-check`, a phone copy under 30 MB, and the director's and **film-critic**'s review.
Confirm the narration is in the mix.

## 8. Shorts and thumbnails

- **7 Shorts** (`references/shorts.md`), from the moments the audience psychologist chose: each **rebuilt** for 9:16
  from the film's own scenes (re-rendered vertical, never a centre crop), with its own hook in the first second and
  its own ending that loops, 20-35 s, captions off-screen (`short.srt`), into `final/shorts/short-1.mp4` ...
  `short-7.mp4`; `kit film-check --vertical`, **film-critic** (Short mode).
  For now `kit finish` and the uploader take one Short: copy `short-1.mp4` to `final/short.mp4`; the other six go
  up through YouTube Studio until the kit uploads all seven (a planned extension).
- **3 thumbnails from the film's own frames** (`doc-film/examples/ep26/thumbs.py`), plus Nano Banana prompts the
  user can compare (`doc-film/examples/ep26/NANO-BANANA-PROMPTS.md`); real photos from the web never. With the
  user's images in `thumbs-src/`: add the 0-4 words with Pillow,
  run the skill's synergy and mobile checks and the side-by-side with the top 10 rival thumbnails, then
  `final/thumbnail.jpg`, `-b`, `-c` (1280x720, under 2 MB) and `final/cover.jpg` for the Short. If an image is
  missing, remind the user; a frame rendered from the film is the fallback only if they say so.

## 9. Finish

1. `youtube.json` (titles from `PACKAGING.md`, opening, summary, tags, hashtags, pinned comment, `madeWith` with the
   synthetic-voice line and any CC BY sample credits, thumbnails). The kit adds chapters (one per scene heading: the
   user's chapter titles), sources and settings. Set `targetDurationSec` to the film's real length. Set
   `alteredOrSyntheticDisclosure` only when a scene could pass for real footage of a real place or event.
2. `npm run kit -- finish N` (QC, then `output/episode-N-<slug>/`). Fix and rerun on a QC failure.
3. Add the episode's row to the log in `docs/channel.md`; the script's 2-3 best lines to `docs/voice.md`.
4. The **director** and the **audience psychologist** each add one dated lesson to their knowledge file (what
   worked, what did not), per its rules.

## Hand back

Tell the user the folder, the QC result, the critics in one line (and what they could not check), and:
> Watch it first, with sound. To upload it as private, run: `npm run kit -- upload N`
> When you make it public: start **Test & Compare** with the three thumbnails, pin the comment, add the end screen
> pointing at the closest earlier episode. Post one Short a day, each with this film as its **Related video**.
> Made for Kids = No; comments on.

**Never run `kit upload` yourself.** The YouTube sign-in is the dashboard's Connect YouTube (the user starts
`npm.cmd run dev`).

## 10. Review: why videos win or fail

`references/review.md`, every morning (a scheduled task on the laptop) and on request: `npm run report` gathers the
numbers (live counts, views per day, retention once YouTube's analytics catch up), then the **audience psychologist**
compares the videos against each other, finds the exact second viewers leave and why, checks the rivals that beat a
failing video, writes `reports/daily/<date>-review.md`, and turns each backed lesson into a dated rule in
`docs/channel.md` section 4. Ask the user for what only YouTube Studio shows (click-through rate, Shorts viewed vs
swiped away) when it would settle a question.

## Rules that always hold
- One long film a week (8-10 minutes, longer when the user's own script needs it), 7 Shorts from it. Never print, ask for or commit secrets (`.env`).
- Never commit `studio/`, `output/`, `images/`, `data/`, the top-level `references/`, `voice-samples/`.
- Stop at the three gates (script, scenes, pilot) and never start what comes after a gate before the user says yes.
- The doc-film format (four Lemo-Opuscar 2D styles, `doc-film/`) is the house format for long films; the collage
  format (`collage/`, real photos as puppets) is used when the user picks it, as for Ep. 27; a change is the user's call. Every episode keeps `studio/episode-N/TRANSCRIPT.txt` current.
- Sections 1 and 2 of `docs/channel.md` are the user's: propose a change, never make it alone.
- Never clone anyone else's voice (the user's own cloned voice is allowed). Never a realistic human face on screen (robots and avatars instead).
- No AI image or video generators for the film. Only assets and music whose licence allows a monetised video,
  recorded in `licences.json`. A sampled-instrument score ducked ~9 dB under the voice (no melodic stock tracks); no burned-in subtitles (part
  labels are fine).
- Every number, name, date and quote in the script has a row in `FACTS.md` with its source. No row, no line.
- The critics' FAIL items are fixed or shown to the user; never hidden. What a critic could not check is said.
- Voice and sound (learned on Ep. 27): never send an ALL-CAPS word to ElevenLabs (it spells it out: put it lowercase in
  `say`); no beeps, pings or heartbeat sounds; listen to every recording for speech before it goes in; every sound
  ends at its act's cut. Chapters and captions follow the film's clock, with viewer-facing chapter names.
