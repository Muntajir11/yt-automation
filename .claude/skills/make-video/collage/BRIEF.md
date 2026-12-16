# Brief for the act builders: Episode 27 full film

You build one or more acts of a 9:58 YouTube film, "How Marvel Filmed a $500M Movie Without a Script", in the exact
look and energy of the **approved pilot** (the cold open, `acts/act0_cold.py`, rendered at `../../final/pilot-v4-phone.mp4`).
The user approved that pilot. Match it. Do not invent a new style.

## Read first (in this order)
1. `acts/act0_cold.py`: the worked example. Copy its patterns.
2. `kit/shared.js`: the helpers your JS calls (shot, frame/frames, cap, pop, slideIn, hidden, bob, turn, jitter, whip,
   flash, shake, highlight, typeOn, impact, rewind).
3. `kit/page.tpl.html`: the shared CSS classes (.stk .prop .art .hl .plateN .badge .btag .tape .stamp .monitor .solved
   .dot .cap .cap.mid .cap.top) and the page layers.
4. `build_film.py`: the act module interface (top comment).
5. `../../SCRIPT-v2.3.md`: your act's rows (the visuals column is the brief for every shot).
6. `../../PLAN.md`: section 5 (your act's shot table), 4.1 (HUD), 4.2 (Feige hat), 7.2 (music).
7. `../../PILOT-V4-POLISH-FOR-OPUS.md`: section 3 (the five creative systems: puppet physics, 2.5-second punches,
   micro-gags, music as co-star, the "MYSTERY n/3 SOLVED" badges).

## The look: non-negotiable rules
- **Four layers in every shot.**
  - Layer 0: a real environment photo as a plate (`PLATE_SPECS`, darkened and softened in advance), never an empty
    background.
  - Layer 1: cut-out people and props doing physical comedy, torn press clippings in 3D tilt.
  - Layer 2: the bokeh foreground (automatic) plus punch captions.
  - Layer 3: grain, vignette and the HUD (automatic).
- **Re-frame at least every 2.5-3 s.** A jump-cut punch-in (often a 1-2 degree Dutch angle), a whip-pan, or something
  slamming in. Your `frames([...], until)` calls must cover your act's whole span **back to back with no overlaps**
  (each frame lasts until the next starts). Use `frames()`.
- **Puppets, not floating stickers.** `bob()` people while they are on screen; `turn()` a head toward what is said;
  `slideIn()`/`pop()` with back.out entries; props in hands.
- **Micro-gags in every scene.** Silent background jokes worth pausing for, like the pilot's "IDK BIG LASER BEAM??"
  typing on and "ERROR 404: ENDING NOT FOUND". PLAN and POLISH list several (the Feige whiteboard, the livestream
  chat, the Royal Park sign). Add your own in the same spirit.
- **Captions:** 2-4 words, `cap()`, cleared on the next beat.
  - Never over UI text, never in the top-right 460x150 px (the HUD lives there), never over a face.
  - Big headlines get `impact()`.
- **Name plates:** `.plateN` for every real person the first time they appear, e.g. "JOE &amp; ANTHONY RUSSO
  <b>(ENDGAME DIRECTORS)</b>".
- **Timing:** every cue lands on a spoken word: `W(line, 'word')`. Your act's span is from `L(first line) - .02` to
  `L(next act's first line) - .02`.
- **Determinism:** never `Math.random()` (use `rnd()`), no `Date.now()`, no network. Prefix every id with your act id
  (`a3-...`); classes only when they are yours (`.a3xxx`).
- **Hiding:** hide anything that appears later with `hidden(...)` (a set at 0). Hide everything at your span's end
  with `shot()`.
- **The duck** (act 5): the real 17 frames are on screen for exactly 17 frames: `on(id, t); off(id, t + 17 * F)`.

## Assets: real only
- **No AI images.** Every asset comes from a source, recorded in `assets/credits_<act>.json` (fetch.py does this).
- **Real photo bodies, never CSS shapes** (no blob coats, box suits, flat pies, flame triangles, gears, cartoon
  saucers), no drawn people next to photo people, no placeholder labels, no plate used more than twice in the film.
  Read `README.md` "Lessons" before you start.
- **Real people:**
  - `python tools/fetch.py wiki a3 <key> "<Wikipedia title>"` (CC-licensed lead photos), then
    `<venv python> tools/cutout.py sticker assets-in/a3/<key>.jpg assets/stickers/<key>.png` (a face-centred bust).
  - Check every sticker with `tools/cutout.py sheet` and look at it: eyes and face must be clear.
  - Existing stickers: the 27 cast (rdj hemsworth kirby mackie stan wright rudd wrussell huerta mossbachrach liu pugh
    grammer pullman ramirez quinn harbour duke johnkamen hiddleston stewart mckellen cumming romijn marsden tatum
    pascal), `feige2`, plus `feige2_cap.png`. The cap layer is on the same canvas; grow it with
    `transform-origin` from `feige2_cap.txt`.
- **Characters and film moments** (copyrighted stills, which the user accepted as a risk): fan wikis.
  - `fetch.py fandomls marvelcinematicuniverse "<prefix>"`, then `fetch.py fandom ...`.
  - X-Men: `xmenmovies`.
  - `tools/cutout.py person|object` to cut them out.
- **Places and things:** `fetch.py ov <act> "<query>"`, then `fetch.py ovget`.
  - Cut objects with `cutout.py object` (the rembg object model; the person model eats machines).
  - Copy backgrounds into `assets-in/plates/` with `cutout.py plate`, then list them in `PLATE_SPECS`.
- **Wikimedia rate-limits hard:** fetch.py backs off. Do not loop it fast. Prefer Openverse and fan wikis.
- **Do not** download video. Stills only.

## Sound: real recordings only (the user banned synthesized noise)
- **The library:** `sfx_real/sounds.json` (clapper page page2 riffle whoosh whoosh2 shutter flash metal glass typewriter
  chipper duck tear rewind slap riser marker sub impact).
- **New recordings:**
  - Search with `fetch.py sfx <act> "<query>"` and pick CC0 / CC BY short takes.
  - Get one with `fetch.py sfxget <act> <name> <id> "<query>"` (saved as `sfx_real/<act>_<name>.mp3`).
  - Declare it in your module: `SOUNDS = {'heli': {'file': 'a1_heli.mp3', 'start': .3, 'dur': 1.5}}`.
- **No beeps, pings or heartbeat sounds** (the user finds them irritating; the mixer drops any `'beep:'` cue).
- **Listen to every recording first** (`earshot describe`, or speech-to-text): a sound with a voice in it
  ("rubber stamp") must not go in. Every sound ends at your span's end, and the first words of your act sit on
  a clean bed (no crowd or machine tail under them).
- **`cues(t)`** gives gains of about .3-.9; dense foley on every visible action.
- **Music:** `music(t, M)`.
  - `M.groove(t0, t1)` is the 144 bpm heist groove; `M.spy(t0, t1)` is the sneaky jazz-bass intro; also
    `M.stab/hit/swell/ev`.
  - Follow PLAN 7.2 per act. Any sampled instrument from `~/lemo-opuscar/core/audio/INSTRUMENTS.md` works (harp,
    pizzicato, brass, timpani, drum_kit variants, jazz_bass, marimba, vibraphone...).
  - Leave silence where a dead-silence cut is.
- **`silences(t)`:** `[(t, seconds)]` hard mutes music and foley; `[(t, s, 'music')]` mutes only the score.
- **Never run the audio build** (it writes the shared `assets/mix.wav`). Use `--no-audio`. It still checks that every
  cue's sound exists.

## Build and check your act (from film/full; your preview folder is given in your task)
```
<venv python> build_film.py --acts a3,a4 --out preview-2 --no-audio
cd ../preview-2 && node <SKILLS>/hyperframes/scripts/plugin-cli.mjs check --json     (0 errors; read the warnings)
node <SKILLS>/hyperframes/scripts/plugin-cli.mjs snapshot --at <10-25 times across your span>
```
- `<venv python>` = `C:/Users/munta/AppData/Local/Temp/claude/s/859896908037/scratchpad/stt/Scripts/python.exe`
- `<SKILLS>` = `C:/Users/munta/.claude/skills`
- **Look at every contact sheet** (Read the jpg). Fix what looks cheap, empty, cut-off, overlapping or unreadable.
- Then snapshot again. At least two look-and-fix rounds. Every 2.5-3 s of your span must show a new framing or action.

## Facts
On-screen numbers, names and dates come only from the script and its sources (PLAN Appendix A). Do not add new
claims. Background gags may be obvious jokes (a whiteboard, a chat feed) but must never look like a real quote or
document.

## Hand-back
Report:
- your module file(s)
- the assets you added (with licences)
- your sounds
- the times of your shots
- anything you could not do and why

Do not edit `act0_cold.py`, `kit/`, `build_film.py` or another builder's act. If the kit lacks something, put it in
your own module (CSS/JS) and say so in your report.
