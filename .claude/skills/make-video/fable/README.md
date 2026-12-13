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
