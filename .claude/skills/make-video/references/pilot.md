# The pilot (step 5, gate 3)

**One 20-30 second piece at final quality**: picture, motion, typography, narration, score and sound effects, all
finished. It is the quality test for the whole film, so it gets the same care as the finished video: no
placeholders, no "the final will look better". The user judges the whole film from it.

**Time budget: under 1 hour from the moment the pilot's narration is ready to the file in front of the user**
(building, rendering and one critic round; a second critic round, if needed, may add about 15 minutes). It is
fast because only the pilot's lines are voiced before it, the set piece is short, and work runs in parallel.

## 1. Choose the 20-30 seconds (while writing `VISUALS.md`)

The cold open (0:00 to about 0:25), because it must hook the viewer anyway, **plus the biggest set piece if it
fits**. If the set piece is later in the film, take the cold open's first 12-18 s and **6-10 s** of the set piece,
joined by the film's real transition. Mark the chosen sentences in `VISUALS.md` as `PILOT` and note which script
sections they come from.

## 2. Voice only the pilot's lines first

The rest of the episode is voiced after gate 3, so a "change the story" at the pilot costs nothing.
1. Generate the takes for the pilot's sections only (SKILL.md step 4, the same locked profile, seeds and checks).
2. `npm run kit -- pilot-voice N <sections, e.g. 1,2,7>`: joins those `voice/section-NN.wav` takes, masters them
   to -14 LUFS and times every word exactly as the full voice step does, into `film/pilot/audio/`
   (`narration.mp3` or `.wav`, and `voice.json` with `mainWords` and `beatTimings`). Cut the pilot's lines out of
   it by those word times (first word minus 0.3 s, last word plus 0.5 s). Everything lands on these times.
3. The full `kit voice N --recorded` runs after the pilot is approved; the pilot's sections keep the same takes, so
   the film sounds exactly like the pilot.

## 3. Build in parallel

- **Start the slow part first**: the Blender set piece (from `blender/shot_template.py`). Render frame 1 as a still
  at half size (`--still 1 --res 50`), look at it, fix it. Then render a few frames at full size and read the
  `FRAME` lines (the first frame includes shader compile; the second frame's time is the real one). The set
  piece's frames (6-10 s = 180-300 frames) must render in **about 10 minutes**: at most about 2 s a frame. If it
  is slower: lower samples (EEVEE 8-16), drop motion blur, fewer lights and smaller textures, render only the
  moving element and hold the background as one still plate. Then start the full range **in the background**
  (`run_in_background`).
- **Meanwhile**, build the rest in HyperFrames (or in Opuscar for an Opuscar-only style, `film.md` section 2): the
  scenes in the style, the typography, the in-world transition, the score and effects, the camera layer, all timed
  on `film/pilot/audio/voice.json`. Do not start the HyperFrames render until Blender is done: they share the one GPU.
- **Delegate when it helps**: an independent piece (a background plate, a sound bed) can go to a subagent with
  `WORLD.md`, the exact seconds and the bar from `film.md` section 4. Never delegate the look-and-fix loop of the
  set piece; you own that.

## 4. Check before the user sees it

1. Render `studio/episode-N/film/pilot/pilot.mp4` (1920x1080, 30 fps, H.264 + AAC).
2. `npm run kit -- film-check studio/episode-N/film/pilot/pilot.mp4 --every 2`. Fix every problem it lists. Each
   `LOOK: almost nothing moves a-b s` line is a stretch to open and judge (`qc.md` section 1): in a pilot, fix it.
3. Look at the contact sheet yourself against `film.md` section 4 (density, depth, light, text) and section 5
   (the AI tells).
4. Send it to the **film-critic** agent with: the pilot, the contact sheet, `WORLD.md`, `STORY.md`, the pilot's
   lines in `VISUALS.md`, and `film/pilot/audio/voice.json` plus where each pilot part starts in that narration (the pilot's own clock). Fix every FAIL item
   and check again. At most 3 rounds; anything still failing is listed for the user.

## 5. Show the user (gate 3)

Send the pilot with SendUserFile (display "render"); if that tool is not available, give its absolute path. Add
three short lines:
- what it shows (which seconds of the film, which set piece);
- what the rest of the film adds (the other set pieces, the places it travels to);
- what you would still improve, honestly, and what the critic said;
- what nobody has checked by ear: the critic measures loudness and the gap between voice and music, it cannot
  hear whether the voice sounds right or the score fits. Ask the user to listen with headphones.

Ask: **go ahead with the full film, change the look, or change the story?** Loop until they approve (a change of
story goes back to step 2; a change of look rebuilds the pilot). Then write `film/pilot/PILOT.md`:
`Approved: <date>`, the user's notes, and the decisions that now bind the whole film (palette, type, the camera
feel, the sound). The full film must match or beat the pilot shot for shot.
