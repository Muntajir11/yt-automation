# Doc-film kit: the animated documentary (house format since Ep. 26)

How Ep. 26, "The $1.6 Billion Comeback" (SpaceX, 15:54), was made, as a kit for the next long film. The user approved
its quality, style and editing ("overall production and the video is good"); start every long documentary from here.

## The look: four 2D styles on one clock

The film is one HTML page rendered frame by frame (Lemo-Opuscar tools, headless Chrome, 24 fps, 1920x1080). Each act
mixes the four Lemo-Opuscar styles, chosen by what the moment needs:

| Engine | Style | Use for |
|---|---|---|
| `kit/st_cel.js` | 80s cel anime on VHS tape (glow, CRT post, camcorder OSD dates) | launches, landings, catches, spectacle, the cold open |
| `kit/st_dossier.js` | halftone dossier (paper, misregistered headlines, rubber stamps) | findings, numbers, verdicts, contracts, the jokes' payoffs |
| `kit/st_blue.js` | blueprint (cyanotype sheet, draw-on line work, notes, balloons) | mechanisms and cause and effect, one red stamp per act |
| `kit/st_spy.js` | 60s cut-paper spy titles (four inks, scissor-cut letters) | chapter cards, title card, gags, the ending, the brand logo |

`kit/core.js` holds the clock (`ls(n)`, `w(n, 'word')`: every cut and reveal lands on a spoken word), `VOICE_END`
(end of narration) and `CREDITS_SEC`. `kit/main.tpl.js` runs the acts in order and resets the canvases every frame.
`examples/ep26/acts/` are all twelve acts of Ep. 26: the quality bar, and the place to copy drawings from (Starship,
tower and arms, Falcon 1, Falcon 9 with legs, Grasshopper, island and night plates, sloshing tank, staging arrows).

## Steps (inside /make-video, after the script is approved)

1. **Script.** The user's script wins, verbatim (sharpen only what they agree to); no length cap when their script
   needs it. Each beat is one spoken line with `"delivery"` (one ElevenLabs v3 tag: curious, amused, tense, wry,
   awed, proud...) and `"pauseAfter"` (0.45 s inside an act, 1.6 s before a chapter card, longer after a big
   moment). Headings = the chapter titles (they become the YouTube chapters and the on-screen chapter cards).
2. **Fact-check before voicing.** A subagent checks every claim of the script against the cited sources and writes
   `FACTS-*.md` (OK / FIX / UNVERIFIED with the source's words). Apply the smallest wording fix; tell the user.
3. **Voice.** `node --env-file=.env --import tsx .claude/skills/make-video/doc-film/tools/voice-lines.ts N [--pilot]`
   (the user's clone, `ELEVENLABS_VOICE_ID`). Takes are cached by voice+delivery+text: re-running only voices what
   changed. Writes `voice.js`, `narration.wav`, the kit's `audio/voice.json` + `narration.srt` and `TRANSCRIPT.txt`.
4. **Listen with a machine.** `tools/stt-check.py N` transcribes every line and prints the ones that differ from the
   script. Re-check suspects with `--model medium.en`. Write digits that misread as words ("Falcon One", "December
   twenty-first") and re-voice only those lines; to keep the film's timing, lengthen `pauseAfter` by what a shorter
   new take saved.
5. **Set up the film folder.** Copy `kit/` to `studio/episode-N/film/full/`, copy `BUILD-GUIDE.md` next to it, write
   a `SHOTS.md` (a style and a picture for every line, landing on spoken words; no two acts alike) and one placeholder
   `acts/actNN.js` per act with its span (`t0 = ls(first) - 0.6`, `t1 = ls(nextFirst) - 0.6`, the last act ends at
   `VOICE_END`), plus the credits act from `kit/acts/credits.template.js` last. `node build-main.mjs`.
6. **Build acts in parallel.** One general-purpose subagent per one or two acts (six for eleven acts), each editing
   only its own act files, reading `BUILD-GUIDE.md`, `SHOTS.md` and `examples/ep26/acts/act01.js` first, and
   checking its own stills. Then a contact sheet every 15 s of the whole film before the long render.
7. **Cards.** Chapter cards show the user's chapter titles; hold each for at least ~1.8 s of readable time. Title
   card: brand line (Curiosaurus logo `curioLogo` + name), the story title, a fading subtitle. End card: the logo, the
   brand, the story title, the tagline, landing on the score's closing sting.
8. **Credits.** `credits.template.js`: still pages that fade (never a scroll: scrolling text judders at 24 fps), a
   still background (the dimmed dusk plate, tower and ship in cut paper), 6 to 8 short credits the user wrote, jokes
   every viewer gets, the user credited by name, "Special Thanks" last, then the logo. About 25 s.
9. **Score and mix.** Copy `examples/ep26/mix.py` and rewrite its per-act score: real sampled instruments
   (`core/audio/sampler.py`: strings, harp, brass stabs, pizzicato sneaks, jazz bass for spy cards, timpani hits), one
   mood per act, silence before big moments, a stab on every chapter card, a closing sting, a light reprise under the
   credits. Foley comes from the acts' `cue()` events. Voice ducks the music ~9 dB; limiter at -1 dBTP.
   `earshot critique` the mix; credit CC BY samples (MuldjordKit drums) in the description.
10. **Render.** From the Lemo-Opuscar folder, with `PLAYWRIGHT_CHROME` set: `events.mjs`, `video.mjs --fps 24
    --workers 6` (~10 min for 16 min of film), `mix.py`, `mux.sh` (-14 LUFS). Then `kit film-check`, a 960x540 copy
    under 30 MB for the user's phone, `SendUserFile`.
11. **Thumbnails.** Three from the film's own frames (`examples/ep26/thumbs.py`: a split, a band, a crossed-out
    snapshot; the title's 3-4 words, never over the subject) plus Nano Banana prompts the user can compare
    (`examples/ep26/NANO-BANANA-PROMPTS.md`). Real photos from the web are never used.
12. **Finish.** `youtube.json` (the user's title first, description, tags, pinned comment, synthetic-voice line,
    sample credits), `sources` in `script.json`, `targetDurationSec` = the film's length, then `kit finish N`.

## Lessons from Ep. 26 (do not relearn them)

- A canvas setting (textAlign, alpha, transform) leaking between frames broke letter spacing: `main.tpl.js` resets
  `fg` and `sg` every frame; keep it.
- `piece()` caches cut-paper shapes by key across the whole film: prefix every key with the act (`a7_...`).
- `halftone()` lays dots in screen space: draw it outside rotated or scaled transforms.
- `w(n, 'word', k)`: a word said twice in a line needs its occurrence `k`.
- The voice can garble digits at the start of a line ("Falcon 1 flew" -> "seventeen fun flew") and mis-say dates:
  always run the STT check before rendering, and fix with spelled-out words.
- A chapter card shorter than ~1.5 s is unreadable; tie its end to a word ~2 s into the line.
- Credits: still pages, big type, no drifting background, nothing bright behind the text.
- Long renders: picture, mix and mux in one background command; stills for review while it runs.
