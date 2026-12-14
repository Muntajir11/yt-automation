# Fable Short template (approved pilot, 2026-12-14)

The approved 10-second pilot ("In this town, the sun never sets..."), kept as the reference for every fable Short.
Each Short gets a copy in `studio/episode-N/film/short/` and its own story, sets, shots and sound. Never re-render
this pilot as a Short.

## Set up a Short

1. `npm run kit -- new`, then copy this folder to `studio/episode-N/film/short/`.
2. Copy Three.js into `assets/lib/` from `node_modules/three`: `build/three.module.js`, `build/three.core.js`,
   and into `assets/lib/addons/`: `loaders/GLTFLoader.js`, `utils/{BufferGeometryUtils,SkeletonUtils}.js`,
   `postprocessing/{EffectComposer,RenderPass,UnrealBloomPass,OutputPass,ShaderPass,MaskPass,Pass}.js`,
   `shaders/{CopyShader,LuminosityHighPassShader,OutputShader}.js`.
3. Models: `blender -b --factory-startup --python-exit-code 1 --python ../blender/fable_cast.py -- <short>/assets/models`
   (the hero, the side cast and a town; write each story's own set in a copy of the script, keep the hero as is).
4. Voice -> `audio/voice-raw.mp3` + `audio/words-raw.json` (ElevenLabs with-timestamps), then the processing below,
   then `assets/words.json`. Sound -> `assets/mix.wav`. Render: `npx hyperframes render --output final/short.mp4`.

## Files

- `index.html`: the root composition (1080x1920, word captions, flash and vignette layers, the soundtrack).
- `assets/scene.js`: renderer, light (day, flicker, night), the cast rig and staging, the shot list, captions.
- `assets/detail.js`: clouds, mountains, grass and flowers, bunting, street props, birds, the Milky Way.

## Toolkit v2 (episode 24, "Your Echo Is Alive"): what was built and what it taught

Everything below is in `toolkit/`; copy what a Short needs next to its own `assets/` and edit the story-specific parts.

- `anim.js`: the animation helpers (stride-locked walk, root height that plants the lowest sole, `aimLimb`, damped springs).
- `validate.mjs`: steps the real stage through every frame in Node and reports clipping, floating or sunken feet, the camera inside a wall or a mountain, a hidden subject, actor pops and camera velocity jumps. Cuts are excluded from the pop checks. Run it before every render; it must say "All clear" (small foot contacts on steep slopes are tolerated).
- `volume.js`: the avalanche as a real volume. A ray-marched powder-snow cloud (tileable 3D noise texture, self-shadowing toward the sun, sky ambient, fog, density that follows the terrain height) drawn as a pass after the contact-shadow pass and before depth of field. It needs a scene depth texture: render the scene into a `WebGLRenderTarget` with a `DepthTexture`. (A packed-RGBA depth override material decoded as "everything at the near plane" and hid the whole cloud; do not use it.) Keep the cloud's front line behind every camera, and fade its density near the lens, or a frame turns white.
- `voice.py`: the fable voice. Cut pauses by explicit spans (so word times stay exact), then `rubberband` tempo 1.5 and pitch +6 semitones with shifted formants, then `loudnorm`. The raw take must come from ElevenLabs `with-timestamps`; the script remaps every word time through the cuts. A 0.66x `atempo` stretch with a large `asetrate` shift sounded "weird"; do not use it.
- `cues.mjs` + `mix.py`: export footstep and event times from the stage, then mix voice, music and effects with ffmpeg `adelay`. With a long music file, loop one steady, bar-aligned section; the song's later sections change style and are heard as "different music".
- `compose_build.py` + `build_base.py`: build the cast (winter boots, scarves, beanies) and the snow village in Blender; `../blender/fable_snow_village.py` is the generated result.
- A seamless loop: end the voice on an unfinished sentence that the opening completes ("That's how I learned that," then "In this world, ..."), and make the last half second the opening frame again, running live (negative time up to 0) so nothing freezes.
- Reviewing a finished render: the `video-review` skill (`.agent/skills/video-review/SKILL.md`) lets Gemini in Antigravity watch and hear the MP4 and write a timecoded `REVIEW-GEMINI.md`. Check each note against the frame before acting; it also finds real faults (a black road from long low-sun shadows, boots through a blanket).
- Lighting that matched the reference ("The Ocean Pulls Back"): dusk, not midday. A low orange sun, a violet-blue sky fading to peach, hemisphere fill for the shadows, warm lamp and window glow, hazy distance, a grade with teal shadows and warm highlights, nothing blown out.
