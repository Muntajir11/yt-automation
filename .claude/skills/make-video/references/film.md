# The film: look, world, motion, text and sound (steps 5-6)

The standard: a viewer should not be able to tell the film was made by an agent. It looks like a studio spent
weeks on it: one consistent world, depth in every shot, nothing ever still, light that feels real, sound on
everything that moves. Read this whole file before any film work, and again before the full film.

## 1. The look (asked with the story, gate 2)

**Ask the user, for every video, which Lemo-Opuscar style** (user rule). Use `/lemo-opuscar:lemo-opuscar` to get the
library (`~/lemo-opuscar`), list its styles (`$LIB/styles/`), and offer 3-4 that suit this story, one line each on
why, then accept any other the user names. **Say what the last 3 episodes used** (`docs/channel.md` log) and put
continuity first: the house look if `docs/channel.md` names one, otherwise the last episode's style when it can
carry this story, and say plainly that a new look every episode makes the uploads read as different channels.
The user still decides. For each one you offer, check its `STYLE.md` and say straight away if:
- it cannot be edited in HyperFrames (one continuous take, a grade or grain over the finished film, material that
  only composites inside Opuscar): then that film is made in Opuscar only. **Opuscar-only path**: Opuscar's own
  project, timeline, music grid and render (`$LIB/DIRECTOR.md`, `$LIB/TECHNIQUE.md`) replace HyperFrames
  everywhere in this skill (the pilot, chapters, the Short); Blender shots go in as image sequences the way the
  style's `STYLE.md` takes material; `kit film-check`, the critics and every rule here apply unchanged;
- it cannot carry the planned set pieces (say which tool would and how it would blend in).

## 2. Who makes what

| Layer | Tool | Read first |
|---|---|---|
| Scenes and props in the chosen style | **Opuscar** (`/lemo-opuscar:lemo-opuscar`, then `$LIB/AGENTS.md`, `$LIB/DIRECTOR.md`, `$LIB/TECHNIQUE.md`, the style's `STYLE.md`) | `DIRECTOR.md` §3-10 |
| Set pieces and real 3D worlds: true scale, real light, volumetrics, simulations, planets, cutaways | **Blender 5.2 LTS** by headless script (section 6) | this file, section 6; `threejs-*` skills are not needed for Blender |
| Real-time 3D, particles, glow, depth of field inside the edit | **three.js in HyperFrames** | `hyperframes` → `references/types/3d.md`, `references/runtimes.md`; `threejs-fundamentals`, `threejs-lighting`, `threejs-materials`, `threejs-postprocessing`, `threejs-shaders`, `r3f-postprocessing` as needed |
| The edit: cuts on the narration, transitions, typography, labels, counters, maps, charts, the sound mix, the render | **HyperFrames** | `hyperframes` (contract, work loop), `references/spec.md`, `references/motion.md`, `references/film.md`, `references/types/explainer.md`, `references/sound.md`, `references/review.md`; `hyperframes-cli`; `hyperframes-registry` before hand-building any named effect |
| Motion quality (easing, timing, choreography) | GSAP inside HyperFrames | `gsap-core`, `gsap-timeline`, `gsap-plugins` (SplitText, MorphSVG, DrawSVG, CustomEase), `gsap-performance`, `motion-design` |
| Charts and numbers on screen | HyperFrames | `hyperframes` → `references/types/data.md`, `dataviz` |
| Ideas for techniques | reference | `opus-video-prompts` (703 real prompts behind viral code-made videos), `.agent/skills/motion-craft/SKILL.md` (documentary shotcraft rules) |
| Media checks, frames, loudness | ffmpeg | `ffmpeg` skill; `npm run kit -- film-check` (code `src/film-check.ts`; `qc.md` section 1) |
| Music analysis (beats for cuts) | librosa | `librosa-audio` |

Never: AI video or AI image generators for anything on screen (vidIQ `vidiq_generate_*`, the Blender MCP's
`generate_3d` / `generate_image` / `generate_video`, any paid generator). They make the channel look templated and
break the user's rules. vidIQ is for research only.

## 3. The world (write `studio/episode-N/WORLD.md` before the pilot)

One film is one world. Decide it once, write it down, and build every shot from it. Start with one line on what
this film carries over from the channel (the narrator, the recurring marks in `docs/channel.md`, the house look
if there is one) and what is new for this story. Then:
- **Palette**: 5-7 hex colours with roles (background, key light, accent for "look here", danger, text). Text
  colours pass 4.5:1 contrast on their background.
- **Type**: at most two families (one display, one text), with sizes (see section 7). Bundled HyperFrames fonts or
  a file in `assets/fonts/` with a licence that allows commercial use.
- **Places**: every location the story visits, how they connect (the camera travels between them), the light in
  each (time of day, colour of the key light, haze).
- **Cast and props**: each recurring character or object, drawn or modelled once and reused; their silhouettes
  must read at a glance.
- **Camera language**: lens feel (wide for scale, long for intimacy), the default move (slow push, drift, orbit),
  when the camera is allowed to cut hard.
- **Sound palette**: the ambience of each place and the family of effects (no background music, section 8).
- **Signature detail**: one thing only this film has (a recurring counter, a texture, a transition, a light), and
  not the signature of the last episode.

## 4. Density and life: the animation bar

Check every shot against this list; the pilot and every chapter must pass it.
- **One world, not slides.** The camera never stops: it pushes, drifts, orbits or travels. Transitions happen
  inside the world (fly through a window, a planet becomes an eye, a match cut on shape or motion). At least one
  in-world transition per minute; plain crossfades are the exception.
- **Depth in every shot**: at least 3 depth layers (foreground passing close to the lens, the action, the
  background, the sky or space behind), with parallax (near layers move faster) and depth of field.
- **Two rhythms at once**: a **main event every 4-6 s** (the story beat, landing on the word that names it) and a
  **small event every 1-2 s** (dust drifts, a light flickers, a tiny character reacts, a counter ticks, a bird
  crosses). Never a fully still frame; `film-check` flags any freeze over 1.5 s.
- **Background storytelling**: small things living their own little stories behind the narration, so a rewatch
  finds more.
- **Light and atmosphere**: a real light source with moving shadows in every scene, volumetric beams or haze where
  the place has air, bloom on bright things, colour that changes with time and mood.
- **A camera layer**: subtle grain, soft vignette, a little lens glow and motion blur on fast moves. Clean,
  perfectly smooth gradients read as AI.
- **Computed motion** where it exists (orbits, particles, debris, fluids, crowds from a simulation) instead of
  hand-placed paths.
- **Characters with weight**: anticipation before a move, overshoot and settle, follow-through on secondary parts.
- **Real data**: true scale, real NASA textures and models, real star positions, real maps and measurements.
- **Show it as it is said**: each visual lands on the word that names it (word timings in `audio/voice.json`).
- **Highlight what is spoken**: arrows, colour pops, dim the rest. **Cut decoration** that explains nothing.
- **Shot variety**: wide for scale, close for detail, macro, point of view, top-down; no more than 3 shots in a row
  at the same size.
- **Ease everything**, nothing linear unless it is mechanical; secondary motion quick, the key element slower with
  a longer hold.

**Plan the variety before building** (step 6.2). From `VISUALS.md`, write the shot list: one row per shot with its
time, shot size, camera move, tool (Opuscar, Blender, three.js, HyperFrames) and the transition into it. Then
count. No backdrop under more than 2 shots in a row; no layout or transition used for more than a quarter of the
shots, no camera move for more than a third; at least 3 shot sizes in every minute; every act visits a place the
act before did not. Fix
the list, not the finished film. A film where every shot is the same stage with new props on it is a slideshow,
however much moves.

## 5. Hand-made, not AI-made: what to avoid

The tells that make animation look generated, and must never appear: purple/blue neon gradients on everything,
glowing outlines on every object, floating icons with no world around them, text cards that repeat the narration,
symmetric centred layouts in every shot, stock-looking line icons, a "HUD" with sliders and readouts that mean
nothing, characters with blank faces, the same transition every cut, everything in the frame moving at one speed,
perfectly even spacing, glyphs or symbols that mean nothing. From this channel's own earlier films, also never:
one backdrop (the same starfield, the same paper) under every shot; a label or widget parked in the same corner
of every frame ("Diagram, not to scale", a scale bar that measures nothing); the narration's sentence written
along the bottom of the main film; words on screen where the thing itself should be drawn; a frame where only one
small thing moves while everything else waits. Also read the `antislop` skill (it is about UI, but its
list of generated-look tells applies to frames) and the `unslop` skill for on-screen title cards and labels (thumbnails: the `youtube-thumbnail` skill).

## 6. Blender (set pieces and 3D worlds)

- **Blender 5.2.5 LTS**: `"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"`. GPU: RTX 3060 Laptop via
  OptiX. Measured: a simple scene renders in about 2 s a frame in EEVEE after the first frame (about 18 s, shader
  compile), about 12 s in Cycles at 64 samples.
- **Every shot is a script** in `studio/episode-N/film/blender/`, built from
  `.claude/skills/make-video/blender/shot_template.py` (it sets the camera, colour management, transparent output,
  EEVEE, frame range and output). Run it headless:
  `"<blender.exe>" -b --factory-startup --python-exit-code 1 --python shot.py -- --out <dir> --start 1 --end 240`.
  The script is the source of truth: a shot can always be rebuilt exactly.
- **The live Blender MCP** (server "blender", when the user has Blender open with the add-on running) is for
  exploring a look with the user watching: build, `look` at the viewport, adjust. Once it looks right, write it
  into the shot script. Never use its `generate_*` tools. Ask the user to save their file before you change it.
- **Output**: PNG RGBA sequences, **Standard** view transform (so colours match the HyperFrames layers exactly),
  30 fps, 1920x1080. Use AgX only for full-frame plates that carry no brand colours.
- **Speed**: EEVEE for the film; Cycles only for thumbnails and very short hero shots. Render the first frame,
  measure, multiply by the frame count, and if the estimate is over the budget (`pilot.md`, `qc.md`), simplify
  (fewer lights, lower samples, smaller textures, render only the moving layer and hold the rest as a still).
  Render in the background while you build the HyperFrames layers.
- **Data API, not operators**, where possible (`bpy.data...` instead of `bpy.ops...`): operators fail without the
  right context in headless mode.
- **Assets**: only CC0, public domain or CC-BY (credit in the description): Poly Haven, ambientCG, Kenney, NASA 3D
  Resources and image library, Smithsonian Open Access (check each item). Never NC or ND. Record each one in
  `studio/episode-N/licences.json` (`{file, source, url, licence, credit}`). Poly Haven forbids bulk scraping:
  download only what the shot needs.

## 7. Text, labels and layout

- **Text is not narration.** Labels name the thing next to it in 1-4 words; numbers appear as big counters; a
  sentence on screen only when it is a quote with its source.
- **Safe zones**: everything inside the 90% action-safe box; text inside the 80% title-safe box. Keep the lower
  right corner clear in the last 20 s (YouTube end screen) and the bottom 15% light where the player draws controls.
- **Sizes at 1080p**: labels at least 36 px, key numbers and titles 96-180 px, nothing under 28 px. Test at phone
  size: the frame scaled to 640 px wide must still read.
- **Placement**: the label sits next to its object with a short leader line, never over the subject's face or the
  action; align to a grid; never centre everything; one accent colour for "look here".
- **Reading time**: text settles before it is read and stays up at least 1.5 s + 1 s per 15 characters (Opuscar's
  `core/render/readcheck.mjs` prints no BAD). Nothing crosses text (stars, lines, particles, other labels).
- **No burned-in captions or subtitles, in the main film or in the Short** (the user, 2026-12-12; the kit uploads
  `narration.srt` / `short.srt` as closed captions the viewer can turn on). Labels that name a thing (1-4 words, beside
  it) are not subtitles and stay; `audio/voice.json` `shortWords` still times every picture and label.
- For layout and type judgement, read `web-design-guidelines` and `design-taste-frontend` (spacing, hierarchy,
  contrast, alignment apply to frames too) and `hyperframes` → `references/captions.md`, `references/overlays.md`.

## 8. Sound: half the film

- **Real sound first** (installed globally, 2026-12-12):
  - `earshot` skill and MCP server (CLI `earshot`): makes effects, foley and beds from public-domain recordings
    (`earshot make "a wooden drawer closing" -o x.wav`, `earshot sfx` / `kit` for a film's effects), and listens for
    you (`describe`, `match`, `find`, `realness`, `timeline`, `critique`): use it before saying how any audio sounds.
  - `real-sound` skill: the full soundtrack pipeline from real licensed recordings (cue list from the picture,
    sourcing, licence audit, a music edit on bar lines, a deterministic mix, QA, critics, master, credits). Its
    `{{PY}}` is `C:\Users\munta\AppData\Roaming\uv\tools\earshot\Scripts\python.exe`.
  - `openverse` skill: search Freesound, Wikimedia Commons and Jamendo for CC0 / CC BY recordings (free API, no key).
  Code-synthesised effects (numpy) are the fallback only when none of these has the sound.
- **No background music** (the user, 2026-12-12: "don't add any background music"). The soundtrack is the
  narrator, the effects on every visible motion, and the ambience of the place. HyperFrames' `references/sound.md`
  covers sound design.
- **Every visible motion has a sound**: whooshes on camera moves, impacts, clicks, rumbles; an ambience bed for
  every place (room tone, wind, the hum of space).
- **Free sources only, licence recorded** in `licences.json`: earshot (free for any use), Freesound CC0 (CC-BY with
  credit) via the `openverse` skill.
- **Mix**: effects and ambience well under the voice (ambience about 20 dB under, effects peaking on their motion);
  the full mix at -14 LUFS integrated, true peak -1.5 dBTP (two-pass `loudnorm`; `film-check` fails above -1).
- **Silence is a tool**: one quiet beat before the biggest reveal.

## 9. Ending

The biggest reveal in the last 60-90 s, the final image, then a closing card and a fade of picture and sound
together (2-5 s). The closing card names the film's 2-3 main sources (short names, in the film's type); it is one
of the channel's recurring marks and shows the research on screen. Never stop abruptly. The last 20 s keep the lower right clear for YouTube's end screen and keep
moving (drift, particles, light); only the final card and fade may be still, at most 6 s (`film-check` allows a
still end of 6 s and no more).
The Short fades too (about 1.5-2 s).
