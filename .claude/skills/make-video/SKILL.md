---
name: make-video
description: Makes one finished YouTube episode with three approval gates - the user picks a topic (or gives one), approves a one-screen story Claude invents from it (true or imagined on real science, written to not feel AI-made) and its Lemo-Opuscar style, then approves a 15-30 second pilot at final quality before Claude makes the full film (Opuscar scenes, Blender set piece, HyperFrames edit), Short and thumbnails; the channel's locked narrator voices it; the episode kit runs QC and builds the upload folder. Use when the user types "/make-video", "/make-video <subject>", "make a video", "next episode", or "continue episode 12" / "voice is in".
---

# /make-video: one episode

You do the creative work and the film. The episode kit (`npm run kit -- <command> N`, code in `src/kit.ts`) does the
repetitive steps on the folder `studio/episode-N/`. The user picks the topic, approves the story and the Opuscar
style, approves the pilot, then watches the result and uploads it themselves.

**House rule: tell the user in one line what you are about to do, then do it.** At every pause, say exactly what you
need from them and stop.

**The bar.** YouTube does not monetise "inauthentic content": videos that feel "interchangeable from video to video",
templated, mass-produced (policy since July 2025, clarified July 2026). Every episode must be its own story, told
by a recognisable narrator, with visuals made for that story. Quality beats speed at every step.

## 0. Start or resume

- **Resume** when the user names an episode: look at `studio/episode-N/` and continue from the first missing piece:
  no `STORY.md` -> 1, `STORY.md` without an `Approved:` line -> 2 (show it again), no `script.json` -> 3, no `audio/`
  -> 4, no `film/pilot/PILOT.md` with an `Approved:` line -> 5, no `final/` -> 6, no `finish.json` -> 7.
- **New**: `npm run kit -- new` (prints the episode number and folder).

The flow has **three gates where you stop and wait for the user**: the topic (1), the story (2) and the pilot (5).
Nothing after a gate starts before the user says yes. Each gate can loop as many times as the user wants.

## 1. Topic (gate 1)

**If the user gave a topic** (with or without a brief), skip the list: go straight to step 2 with it.

**If not**, find what people want: WebSearch (news, Google Trends, Wikipedia most-read), YouTube's own search
suggestions (`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=<seed>`, free), and, when the
vidIQ connector is on, `vidiq_outliers` (videos beating their channel's median: 5 credits a call; check
`vidiq_balance` first and tell the user what you spent). Propose **5 ideas**, mixing two kinds:
- **True stories**: a real person who wants something, a conflict or mystery, a surprising true outcome.
- **Imagined stories on real science**: a "what if" with a character, where the real facts are the plot ("are we
  alone?" told as a journey; "if the Sun went out" told as the 8 minutes before anyone knew).

For each: a working title, one line on what happens, the most surprising true fact in it, and the evidence that
people want it (a breakout video or a search suggestion). Avoid anything in `output/` (earlier episodes).
Recommend one. Ask which, or whether to look again. Loop until the user picks or gives their own.

What breaks out in science and space: a claim that flips what the viewer believes ("Jupiter Destroyed The First
Solar System"), a near-impossible journey ("That's Why It's IMPOSSIBLE to reach Mars"), "what if / what's beyond".

## 2. The story, in short (gate 2)

The user judges here whether this will feel like a real story or AI slop, **before any script exists**. Your job is
to turn one topic into a story nobody has told this way. Work like a writers' room, in a scratch note:

1. **Research first** (enough to build on): the key facts from real sources (Wikipedia plus at least one other
   reputable source per key claim, WebFetch the pages). Never invent numbers, names, dates or quotes. If a true
   story does not hold up, say so and offer another.
2. **Draft three different stories privately**, each from a different angle: a different character (a person, an
   object, a probe, a photon, the planet itself), a different point in time, or a different "what if". Never start
   from a list of facts about the topic; start from **a character who wants something** and **a situation**.
3. **Write the ending first** for each: the one feeling the viewer leaves with (awe, dread, a laugh, a lump in the
   throat) and the final image. Then build the road to it.
4. **The facts are the plot.** Every real fact is something that happens to the character: an obstacle, a twist, a
   cost, a clock ticking. A fact that only gets recited is cut or turned into an event.
5. **One set piece nobody has seen**: the shot viewers will screenshot and share (a real-scale journey, a cutaway,
   a simulation, time passing at an impossible speed). Name it and how it will be made.
6. **Kill the AI tells in the story itself**: no "imagine a world where", no question-hook-then-question-ending, no
   list of facts in disguise, no moral at the end, no generic everyman. Specific beats vague: a year, a place, a
   number the viewer can feel.
7. **Pick the strongest** of the three by these checks: would a friend retell it? Does it surprise in the middle,
   not only at the end? Is it obviously not interchangeable with another video?

Write `studio/episode-N/STORY.md` and show it to the user (keep it to one screen):
- **Logline**: one sentence, the character, what they want, what stands in the way.
- **What happens**: 6-10 short lines, beginning to end, each what is on screen and what the viewer learns.
- **The twist / ending**: the final image and the feeling.
- **The set piece**: what it is, how it will be made.
- **The facts it stands on**: 4-6 key facts, each with its source.
- **The other two angles**: one line each, so the user can switch.

Then ask, in the same message, **which Lemo-Opuscar style** the film should be in: use `/lemo-opuscar:lemo-opuscar`
to fetch the library, offer 3-4 styles that suit this story (one line each on why), and accept any other the user
names. If a style cannot carry the set piece or cannot be edited in HyperFrames, say so.

Loop on the user's notes (rewrite, switch angle, new story) until they approve. Then add `Approved: <date>` and
the style to `STORY.md`.

## 3. Packaging, research and script

**Packaging first.** The title and thumbnail set what the viewer expects; the opening must deliver exactly that.

1. Write 3 title + thumbnail pairs. Title: under 60 characters, the search phrase people actually type near the
   front, a curiosity gap the video truly pays off (never a reveal the video does not deliver). Thumbnail: one
   dominant subject (a character, planet or object with clear emotion or scale), 2-4 huge words that do NOT repeat
   the title, high contrast, no YouTube red/white/black as the main colours.
   **Thumbnail text** (0-4 words; a number counts as one; no text beats weak text). The title asks the question,
   the picture shows the strange part, the words add what neither says: the conflict ("THEY SAID STOP"), the
   surprise ("INTERNET TOO SLOW") or a concrete number with stakes ("180°C DOWN THERE"). Check each candidate:
   - it does not repeat or paraphrase the title ("$180 FOR A NOBEL?" under "He Got $180 for a Nobel..." fails);
   - it does not give the answer away ("TOO BIG TO EMAIL" fails), and it is true to the sources;
   - it is not a bare fact without stakes ("12 KM DOWN" fails), and a viewer reading it thinks "wait, what?";
   - it reads at 320 px wide, sits clear of the subject, and points at it when it names it.
   The picture is a moment with tension or scale, not an object on a plain background. Never a realistic likeness
   of a real person. A Short's cover is 9:16 1080x1920 and cannot be A/B tested, so choose it well the first time.
2. Pick the strongest pair and write `studio/episode-N/PACKAGING.md`: the 3 pairs, the chosen one, the search
   phrases found in step 1, and **the promise**: the one question the title asks and the opening must start
   answering within 5 seconds.

**Then the script:**

1. Verify every fact the script will use, as in step 2. The approved `STORY.md` is the plan: the script tells that
   story, beat for beat. If research breaks a beat, tell the user before changing the story.
2. Write the script with `.claude/skills/write-script/SKILL.md`, sections 2-4 (the plan, the voice, the three
   passes and the cold read). Format of `studio/episode-N/script.json`:
   ```json
   { "title": "the packaging title", "style": "", "structure": "mystery-reveal", "musicMood": "...",
     "targetDurationSec": 150,
     "beats": [{ "heading": "chapter title people would search", "narration": "the section, as long as it needs" }],
     "shortScript": { "title": "...", "narration": "65-110 words, its own mini-story", "visualCue": "..." },
     "description": "2-3 plain sentences",
     "sources": [{ "title": "page title", "url": "https://..." }] }
   ```
   2-3 minutes: 6-10 sections, about 300-450 words. `style` is the one approved in `STORY.md`. Headings become the video's
   chapters: make them specific and searchable ("Gravity Assist as a Brake", not "The Answer").
   Write numbers, years and abbreviations the way they should be spoken by a TTS voice.
3. Keep a picture note for every sentence (what is on screen as it is said) in `studio/episode-N/VISUALS.md`.
   The film is built from it.
4. `npm run kit -- check N` until it prints OK.

## 4. Voice: the channel's narrator

One narrator for the whole channel, so viewers recognise it. It is the **VoiceStudio** profile `71a4ba00`
("Episode narrator", a designed voice, not a real person's), **locked** to one generated take.

1. Check VoiceStudio is running (`http://127.0.0.1:3900`, header `X-OmniVoice-Client-Id: claude-code`) and that
   `GET /profiles/71a4ba00` has `"is_locked": 1`. **Never generate from an unlocked designed profile**: it is
   re-imagined on every call and each section comes out as a different person. If it is not locked, stop and tell
   the user.
2. Write `studio/episode-N/film/main/narrate.py` (or reuse the last episode's): one `POST /generate` per section
   and one for the Short, `profile_id=71a4ba00`, `language=English`, `num_step=32`, `trim_engine_silence=false`,
   writing `studio/episode-N/voice/section-NN.wav` and `short.wav`. Pacing marks that work: `[pause 300ms]`,
   `[slow]...[/slow]`, `[fast]...[/fast]`. **Never `[emphasis]`**: it drops words. Get emphasis from word order and
   short sentences instead.
3. Make **3 takes per section** (different seeds) and keep the best by these checks; redo any section that fails all
   three:
   - every word matches the script (transcribe with the kit's `transcribeWordsWithWhisper`); no extra words (a take
     once ended with an invented "Thanks.");
   - pace 150-165 words a minute;
   - the same voice as the other sections: median pitch within about 10% of the episode's median (a rough check;
     also listen to the start of each section if you can).
4. `npm run kit -- voice N --recorded`: assembles, masters to -14 LUFS, times every word.

If VoiceStudio is not available, tell the user and offer the engine's default voice (`npm run kit -- voice N`,
Kokoro) as a fallback; it is flat, so say so. **The user's own voice** (only when they ask): `npm run kit --
voiceover N`, they save `voice/section-NN.wav` + `short.wav`, then `npm run kit -- voice N --recorded`.

## 5. The pilot (gate 3)

Before the full film, make **one 15-30 second piece at final quality**: the opening hook, plus the set piece if it
fits (otherwise the set piece alone). It uses the real narration from step 4, the chosen style, the score and sound,
and every rule of the animation bar in step 6. It is the quality test for the whole film, so it gets the same care
as the finished video: no placeholders, no "the final will look better".

1. Build it in `studio/episode-N/film/pilot/` and render `film/pilot/pilot.mp4` (16:9, 1920x1080).
2. Look at it yourself first: a contact sheet of stills every 2 s against the bar. Fix what fails, render again.
3. Send it to the user (SendUserFile, display "render") with three lines: what it shows, what the rest of the film
   will add, and what you would still improve.
4. Ask: go ahead with the full film, change the look, or change the story? Loop until they approve (a change of
   story goes back to step 2). Then write `film/pilot/PILOT.md` with `Approved: <date>` and the notes that set the
   bar for the full film.

## 6. Film, Short, thumbnails

The approved pilot is the standard: every shot must match it or beat it. State the style in one line ("Making the
film in Lemo-Opuscar, <style>; edit in HyperFrames."). One style per film.
**Opuscar** (`/lemo-opuscar:lemo-opuscar`) makes the scenes and props in the style; **HyperFrames** (`hyperframes`
skills) does the edit: cuts on the narration, transitions, titles, captions, the final render. If a style cannot be
edited in HyperFrames, say so straight away and make the film in Opuscar only. Projects: scenes in
`studio/episode-N/film/main/` and `film/short/`, the edit in `film/edit/`.

**The set piece** gets the most time of any shot. When it needs real 3D (true scale, a cutaway, a simulation, a
camera flying through space), build it in **Blender** with a script run headless
(`"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --python-exit-code 1 --python
shot.py -- <args>`; Blender 5.2.5 LTS, RTX 3060 via OptiX; a simple scene renders in about 2 s a frame in EEVEE
after the first frame, about 12 s in Cycles at 64 samples), saved in `film/main/blender/`, rendered with EEVEE as
transparent PNGs with the **Standard** view transform (so colours match HyperFrames), then composited in the edit.
Use real data where it exists (NASA textures and 3D models, real star positions, real measurements). Only assets
whose licence allows a monetised video (CC0, public domain, or CC-BY with credit in the description); never NC or
ND. If Blender is not installed, say so and build the set piece in the chosen style instead.

**The animation bar** (from Mayer's multimedia research and premium explainer studios; check every one):
- **Show it as it is said.** Each visual lands on the word that names it (word timings in `audio/voice.json`).
- **A new visual idea per narration sentence** (about every 4-8 s), from `VISUALS.md`. Between ideas, small
  continuous motion: a slow camera push (2-5%) on every held shot, drifting/parallax background, breathing
  details. **Never a fully still frame.**
- **Highlight what is spoken**: arrows, colour pops, dim everything else. **Cut decoration** that explains nothing.
- **Text**: short labels next to the thing, never the narration's sentences. Text is the most stable thing on
  screen: it settles before it is read and stays up at least 1.5 s + 1 s per 15 characters (Opuscar's
  `readcheck.mjs` must print no BAD). Nothing crosses text (stars, lines, other labels).
- **Ease everything**; anticipation and follow-through on the main action; secondary motion quick, the key element
  slower with a longer hold.
- **Sound**: a score written for this episode, foley synced to on-screen events, the voice about 10 dB over the
  music, -14 LUFS.
- **Ending**: the last reveal in the final 15 s, then a closing card and a fade of picture and sound together
  (2-5 s). Never stop abruptly. The Short fades too (about 1.5-2 s).

**Review before the final render** (fix, then look again):
1. A contact sheet of stills every 10 s and at every scene change. Check against the bar: overlaps, clutter,
   still frames, labels cut off by a scene change, anything that does not match its sentence.
2. One full low-resolution preview render for timing and pacing.
3. Then the final render: `studio/episode-N/final/video.mp4` (16:9, 1920x1080, the narration's length plus the
   ending). Keep the main film 16:9: a square or vertical upload up to 3 minutes counts as a Short.

**Short**: same style, 9:16 1080x1920, soundtrack `audio/short.mp3`, timings from `voice.json` `shortWords`, big
captions from `audio/short.srt`, 15-60 s, a complete mini-story (not a teaser) -> `final/short.mp4`.

**Thumbnails**: the chosen packaging thumbnail plus 2 strong alternatives (for YouTube's Test & Compare), 1280x720
JPG under 2 MB, rendered from the film project in the same style -> `final/thumbnail.jpg`, `thumbnail-b.jpg`,
`thumbnail-c.jpg`. Check each at phone size (about 320 px wide): the words must still read.

**Check with ffmpeg** (the `ffmpeg` skill): both videos have the narration audio, H.264 + AAC, the right size and
length, -14 LUFS; the narration really is in the mix (its envelope matches `audio/narration.mp3`).

## 7. Finish

1. Write `studio/episode-N/youtube.json`:
   ```json
   { "titles": ["the packaging title", "alternative", "alternative"],
     "opening": "the promise, with the search phrase, as the first sentence of the description",
     "summary": "2-3 sentences that use the other search phrases naturally", "tags": ["search phrases first"],
     "hashtags": ["#2-3"], "pinnedComment": "an easy question viewers can answer in one word",
     "madeWith": "How this video was made: ... (true for this episode: e.g. animated in code, synthetic narrator)",
     "short": { "title": "...", "description": "one line", "hashtags": ["#shorts"] },
     "thumbnails": [{ "file": "thumbnail.jpg", "text": "its words" }] }
   ```
   The kit adds chapters (from the section headings and timings), the sources and the channel settings.
2. `npm run kit -- finish N`. It runs QC (length, Short length, stock phrases, sources, originality vs earlier
   episodes) and builds `output/episode-N-<slug>/`. If QC fails, fix and run it again.

## 8. Hand back

Tell the user the folder path, the QC result, and:
> Watch it first. To upload it as private, run: `npm run kit -- upload N`
> When you make it public in YouTube Studio: start **Test & Compare** with the three thumbnails (it picks the winner
> by watch time; it does not run on private videos or Shorts), pin the comment, add the end screen (last 5-20 s),
> and set the Short's **Related video** to this episode.

**Never run `kit upload` yourself.** If upload says YouTube is not connected, the one-time sign-in is still the
dashboard's Connect YouTube button (`npm.cmd run dev`, which the user starts).

## Rules that always hold
- Episodes are 2-3 minutes unless the user asks for another length. Free tiers only. Never print, ask for or commit
  secrets (`.env`).
- Never commit `studio/`, `output/`, `images/`, `data/`, `references/`, `voice-samples/`.
- Stop at the three gates (topic, story, pilot) and never start what comes after a gate before the user says yes.
- Ask the Opuscar style for every video (with the story, step 2), and never start film work before the answer.
- Never generate narration from an unlocked designed voice. Never clone a real person's voice.
- No AI video or AI voice generators from vidIQ or elsewhere for the film itself: they make the channel look
  templated. vidIQ is for research (outliers, keywords).
