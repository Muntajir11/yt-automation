# Collage kit: the full-frame comedy collage (Ep. 27)

How Ep. 27, "How Marvel Filmed a $500M Movie Without a Script" (9:51, uploaded 2026-12-16), was made, as a kit for the
next film of its kind. The user approved the pilot (v4) and the film (v6) after a long series of fix rounds; every
lesson those rounds taught is in "Lessons" below, so the next film starts where this one ended.

**Use it when** the story is about real people, companies, films or events and the user wants the fast, funny
YouTube-explainer energy (real photos as cut-out puppets, a gag in every shot, a HUD character reacting). For a
history or engineering documentary in drawn styles, use `doc-film/` (Ep. 26) instead. The user chooses.

## The look (every shot has all four layers)

| Layer | What | Where it comes from |
|---|---|---|
| 0 plate | a real photo of the place, darkened, softened, vignetted (`PLATE_SPECS`, baked at 2340x1316) | Openverse CC0/CC BY, `tools/fetch.py` |
| 1 puppets | real people as face-centred bust stickers with a white stroke; props and real photo bodies cut out; torn press clippings in 3D tilt | Wikipedia lead photos, fan-wiki stills (accepted risk), Openverse; `tools/cutout.py` |
| 2 front | bokeh, punch captions (2-4 words), impact titles, name plates, micro-gags | the kit |
| 3 over | grain, warm overhead soft-light key, vignette, the HUD character (top right) | the kit |

The camera re-frames every 2.5-3 s (jump-cut punch-ins at 1.12-1.2x with 1-2 degree Dutch tilts, whip-pans, slams).
Puppets bob, turn to what is said and enter with back-out pops. Every cue lands on a spoken word (`W(line, 'word')`).

## Files

| File | What |
|---|---|
| `build_film.py` | loads `acts/act*.py`, writes `index.html` (HyperFrames) and builds the mix: sampled score (`~/lemo-opuscar/core/audio/sampler.py`), real-recording foley, ducking, dead-silence cuts, -14 LUFS. Flags: `--no-audio`, `--acts a1,a2 --out preview-N` (a builder's own preview folder), `--plates`. Read its top comment for the act module interface. |
| `kit/page.tpl.html`, `kit/shared.js` | the page shell, shared CSS classes and the JS helpers (shot, frames, cap, pop, slideIn, bob, turn, impact, rewind, the HUD...) |
| `voice_full.py` | the voice at the approved pace: clamp pauses, 1.18x, fade each tail, join; times every word (retries a short alignment and stops if it stays short) -> `words.json`; then runs `kit_voice.py` |
| `kit_voice.py` | puts `audio/voice.json` (chapters) and `narration.srt` (captions, the script's own words) on the film clock |
| `tools/fetch.py` | Wikipedia lead photos, Openverse photos and recordings, fan-wiki stills; logs every licence to `assets/credits_<act>.json` |
| `tools/cutout.py` | sticker (face-centred bust), person, object (rembg isnet), plate, contact sheet |
| `tools/audio_qc.py` | sound QC before any render: spelled-out letters, unheard words, speech in the bed, a loud bed under an act's first words |
| `tools/make_thumbs.py` | a thumbnail from a reference frame: paint out old text, grade, set two lines in the original's layout |
| `BRIEF.md` | the brief every act builder gets; copy it into the film folder |
| `sfx_real/sounds.json`, `licences.json` | the shared recording library (mp3s are media: re-fetch with `fetch.py sfxget`) |
| `examples/ep27/acts/` | all nine act modules of Ep. 27: the quality bar and the place to copy patterns from |
| `examples/ep27/*.md` | the user's pilot and film fix lists for Ep. 27: what "top quality" meant to them, item by item |

## Steps (after the script is approved)

1. **Folder.** Copy this folder's files into `studio/episode-N/film/full/` (`acts/` starts empty; copy
   `examples/ep27/acts/act0_cold.py` as the worked example). A scratch Python venv with numpy, soundfile, scipy,
   soxr, pillow, faster-whisper, `opencv-python-headless<5` and rembg runs the tools.
2. **Voice.** `script.json` beats with `delivery`, `pauseAfter` and, when a word needs it, `say` (the text the voice
   reads; the screen keeps `narration`). `voice-lines.ts N`, then `voice_full.py`, then `tools/audio_qc.py`'s line
   check. Fix every flag before a single shot is built (timings follow the voice).
3. **Pilot** (gate 3): the cold open at final quality, rendered, checked, sent. Nothing else until it is approved.
4. **Acts in parallel.** One subagent per one or two acts, each with `BRIEF.md`, its own preview folder and the
   approved cold open as the example. Each runs `check`, snapshots every 1.5 s and a safe-box sweep (no text outside
   x 96-1824 / y 54-1026 at any moment, punches included; no label covering another) before reporting.
5. **Join and critic before the long render.** Full build with audio, `audio_qc.py`, HyperFrames `check`, then the
   film-critic on a contact sheet every 2 s. Fix, then render (14k frames: ~19 min), `kit film-check`, the critic
   again on the render, then the masters.
6. **Masters.** Phone copy 960x540 under 30 MB (`-b:v 290k -c:a aac -b:a 80k`) for the user; the YouTube master
   2560x1440 (`scale=2560:1440:flags=lanczos`, crf 17) as `final/video.mp4`.
7. **Finish.** `youtube.json`, viewer-facing chapter names (the beat headings), `kit finish N`, a sources-and-credits
   Google Doc shared by link (the CC BY list never fits the description), the subtitle file, the AI-use answer.

## Lessons (Ep. 27: each cost a fix round)

**Voice**
- Never send an ALL-CAPS word to ElevenLabs: v3 reads it as an acronym ("O-N-E", "A-N-D Y-E-T", "I-M-A-X") or
  garbles it ("ONE PROBLEM" -> "Own problem"). Keep caps on screen; put the word lowercase in `say`.
- A name the voice gets wrong gets a phonetic `say` ("Rebecca Ro-myne"); the user decides the pronunciation.
- silenceremove must not trim the start of a take (it ate "Easy."); clamp internal pauses only.
- Speech-to-text alignment can stop after two words: retry, then stop loudly (voice_full.py does).
- Check re-voiced lines with medium.en; small.en misses slurs ("none of T-movie").

**Sound** (real recordings only; the user banned synthesized noise)
- Listen to every recording before it goes in: one "rubber stamp" sound had a man saying "rubber stamp" in it, and
  it fired six times. `audio_qc.py` finds speech in the bed.
- No beeps, pings or heartbeat sounds anywhere: the user found them irritating. The HUD's trace moves silently.
- Every sound ends at its act's last frame (0.2 s fade): a woodchipper tail and a sub hit ran 3 s into the next act
  and buried its first line. The first words of an act are clean: no crowd beds under them.
- A planned "cut to silence" mutes the score, not the voice.

**Picture**
- Text stays inside title-safe at every moment, punches included: the first full film failed the critic on 11 cut-off
  or covered labels. Keep the punch target central, fade edge items before a punch, and sweep every 0.5 s.
- Punches stay at 1.12-1.2x (the user's energy). Flattening them to stay safe is the wrong fix.
- Real photo bodies, never CSS shapes: beige blob "trench coats", black-box "mocap suits", a flat pie, a flame
  triangle, a macaroni sandworm, settings gears and a gold saucer all read as AI slop and were replaced.
- Drawn people next to photo people looks cheap: one drawn VFX artist among photo cut-outs was flagged.
- No placeholder text on screen ("VFX STUDIO #4"): name real things or cut the tag.
- One plate photo, at most two uses in a film (the same green-screen crane photo appeared seven times).
- Check source stills for drawn effects baked in (an animated-series frame carried a fire blob and a neon outline).
- A person without a free photo is a real problem: look harder (press photos on fan wikis) before using a silhouette.

**Structure**
- The end screen is a fun credits roll over a battle of the film's characters, with the user's credits: short,
  funny, "DIRECTED BY MUNTAJIR". No empty video-card frames, no "click here" voice line.
- The 17-frame duck lands because it is exactly 17 frames and the narrator dares the viewer: interactive beats win.
- Micro-gags (whiteboards, chat feeds, signs) are what the user praised most: one per shot, pause-worthy.

**Delivery**
- Chapters and captions come from the film's own clock (`kit_voice.py`), never the raw takes.
- Chapter names are for viewers ("The Script Nobody Could Read"), not production notes ("MIDPOINT RETENTION SPIKE").
- Credits for 100+ CC BY items go in a Google Doc linked from the description (the description limit is 5,000).
- AI use: a synthetic voice speaking as a real person (the Feige skit) means "Yes", unless the skit is tagged as
  parody on screen. Category: Film & Animation.
- Titles name the subject people search for, and every claim in a title matches the film.
