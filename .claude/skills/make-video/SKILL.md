---
name: make-video
description: Makes one finished YouTube episode - Claude finds a story worth clicking, fixes the title and thumbnail first, verifies the facts, writes a script that sounds like a person, asks which Lemo-Opuscar style to use, makes the film (Opuscar scenes, HyperFrames edit), Short and thumbnails to a written quality bar; the channel's locked narrator voices it; the episode kit runs QC and builds the upload folder. Use when the user types "/make-video", "/make-video <subject>", "make a video", "next episode", or "continue episode 12" / "voice is in".
---

# /make-video: one episode

You do the creative work and the film. The episode kit (`npm run kit -- <command> N`, code in `src/kit.ts`) does the
repetitive steps on the folder `studio/episode-N/`. The user picks the topic and the Opuscar style, then watches the
result and uploads it themselves.

**House rule: tell the user in one line what you are about to do, then do it.** At every pause, say exactly what you
need from them and stop.

**The bar.** YouTube does not monetise "inauthentic content": videos that feel "interchangeable from video to video",
templated, mass-produced (policy since July 2025, clarified July 2026). Every episode must be its own story, told
by a recognisable narrator, with visuals made for that story. Quality beats speed at every step.

## 0. Start or resume

- **Resume** when the user names an episode: look at `studio/episode-N/` and continue from the first missing piece:
  no `PACKAGING.md` and no `script.json` -> 1b, no `script.json` -> 2, no `"style"` in it -> 3, no `audio/` -> 4, no `final/` -> 5,
  no `finish.json` -> 6.
- **New**: `npm run kit -- new` (prints the episode number and folder).

## 1. Topic (pause: the user picks)

Find what people want: WebSearch (news, Google Trends, Wikipedia most-read), YouTube's own search suggestions
(`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=<seed>`, free), and, when the vidIQ
connector is on, `vidiq_outliers` (videos beating their channel's median: 5 credits a call; check `vidiq_balance`
first and tell the user what you spent). Propose **5 real, well-documented stories**, each with a person who wants
something, a conflict or mystery, and a surprising true outcome, and each **with its working title**. If the user
gave a subject, all 5 fit it. Avoid anything in `output/` (earlier episodes). Show a short numbered list: working
title, the hook (most surprising true claim), the evidence that people want it (a breakout video or a search
suggestion), why a viewer will not skip. Recommend one. Ask which.

What breaks out in science and space: a claim that flips what the viewer believes ("Jupiter Destroyed The First
Solar System"), a near-impossible journey ("That's Why It's IMPOSSIBLE to reach Mars"), "what if / what's beyond".

## 1b. Packaging, before any script

The title and thumbnail set what the viewer expects; the opening must deliver exactly that. Decide them first.

1. Write 3 title + thumbnail pairs. Title: under 60 characters, the search phrase people actually type near the
   front, a curiosity gap the video truly pays off (never a reveal the video does not deliver). Thumbnail: one
   dominant subject (a character, planet or object with clear emotion or scale), 2-4 huge words that do NOT repeat
   the title, high contrast, no YouTube red/white/black as the main colours.
2. Pick the strongest pair and write `studio/episode-N/PACKAGING.md`: the 3 pairs, the chosen one, the search
   phrases found in step 1, and **the promise**: the one question the title asks and the opening must start
   answering within 5 seconds.

## 2. Research + script

1. Verify the facts from real sources (Wikipedia plus at least one other reputable source per key claim, WebFetch the
   pages). Never invent numbers, names, dates or quotes. If the story does not hold up, say so and offer another.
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
   2-3 minutes: 6-10 sections, about 300-450 words. `style` stays empty until step 3. Headings become the video's
   chapters: make them specific and searchable ("Gravity Assist as a Brake", not "The Answer").
   Write numbers, years and abbreviations the way they should be spoken by a TTS voice.
3. Keep a picture note for every sentence (what is on screen as it is said) in `studio/episode-N/VISUALS.md`.
   The film is built from it.
4. `npm run kit -- check N` until it prints OK.

## 3. Style (pause: the user picks)

Tell the user the title, the hook line and the word count. Then **ask, every time, for every video: which
Lemo-Opuscar style this film should be in.** Use `/lemo-opuscar:lemo-opuscar` to fetch its library and list the
styles; offer 3-4 that suit this story (one line each on why), and accept any other style the user names. Do not
start any film work until the user has chosen. Write the chosen style into `script.json` (`"style"`).

While they choose, run step 4 (it does not depend on the style).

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

## 5. Film, Short, thumbnails

State the style in one line ("Making the film in Lemo-Opuscar, <style>; edit in HyperFrames."). One style per film.
**Opuscar** (`/lemo-opuscar:lemo-opuscar`) makes the scenes and props in the style; **HyperFrames** (`hyperframes`
skills) does the edit: cuts on the narration, transitions, titles, captions, the final render. If a style cannot be
edited in HyperFrames, say so straight away and make the film in Opuscar only. Projects: scenes in
`studio/episode-N/film/main/` and `film/short/`, the edit in `film/edit/`.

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

## 6. Finish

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

## 7. Hand back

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
- Ask the Opuscar style for every video, and never start film work before the answer.
- Never generate narration from an unlocked designed voice. Never clone a real person's voice.
- No AI video or AI voice generators from vidIQ or elsewhere for the film itself: they make the channel look
  templated. vidIQ is for research (outliers, keywords).
