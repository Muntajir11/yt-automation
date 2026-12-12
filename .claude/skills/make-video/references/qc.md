# Checks: what runs when, and what must pass

Three kinds of check. All three must pass before anything goes to the user.

## 1. Automatic checks (commands)

| When | Command | Passes when |
|---|---|---|
| Script | `npm run kit -- check N` | prints OK (length for the target, one section per minute or more, stock phrases, repetition, question habits and a question ending, marks the narrator reads badly, originality against earlier episodes, sources) |
| Each HyperFrames project | `npx hyperframes check --json` (`hyperframes-cli`) | no errors; every warning weighed |
| On-screen text | Opuscar `cd "$LIB" && node core/render/readcheck.mjs <project>` when the scene is an Opuscar project | no BAD lines |
| Pilot, each chapter, the full film, the Short | `npm run kit -- film-check <video> [--every 2] [--vertical]` | prints OK: 1920x1080 (or 1080x1920 with `--vertical`), H.264 + AAC, no still stretch over 1.5 s except in the last 6 s, no black frames mid-film, -14 LUFS ±1, true peak under -1 dBFS. For a chapter rendered on its own, ignore the loudness line (only the full mix is mastered) |
| Finish | `npm run kit -- finish N` | QC passed (lengths, Short length, stock phrases, sources, originality) |

**For the Short, also fail** (`shorts.md` Rules 4-6; check yourself, then the film-critic checks again): frame 1 is
a title card or a still image (extract it: `ffmpeg -i short.mp4 -frames:v 1 f1.png`, and compare with a frame at
0.3 s); the spoken hook starts after 0.3 s (the first word's `startSec` in `voice.json` `shortWords`); the Short runs
past 40 s without a written reason in `VISUALS.md`; more than 2 hashtags in `youtube.json` `short.hashtags`.

`film-check` also writes `<video>-sheet.jpg`, a contact sheet (a frame every 2 s for short pieces, 10 s for the
film). Open it and look at it yourself every time.

Two kinds of stillness. `still picture` (a FAIL) is a frame that does not change at all; with film grain on, that
never fires. So `film-check` also prints `LOOK: almost nothing moves a-b s`: stretches where, with the grain
averaged out, nearly the whole picture holds (a still under grain, or one small thing moving on a waiting
backdrop). A `LOOK` line does not fail the check. Open two frames from each one: if the camera and the world have
stopped, fix it (`film.md` section 4); if it is a deliberate quiet beat or a slow move through a dark scene, write
one line saying so in the chapter's notes and tell the critic. A shot can also move and still be dull (a spinner,
a slow zoom on nothing); that is the critic's job.

## 2. Your own review (every piece, before the critic)

Against `film.md` sections 4, 5 and 7:
- On the contact sheet: is every frame a different picture? Depth layers in every frame? Text inside the safe
  areas, readable at phone size, never over the subject? Any of the AI tells?
- In motion (play the pilot or a chapter): does each visual land on its word? Does anything stop moving? Is every
  motion heard? Is the voice clear over the music?
- Against the pilot (for the full film): does every chapter match or beat its look?

## 3. The independent critics (agents in `.claude/agents/`)

They see only the files, never your reasoning, so they judge like a viewer.

| Critic | When | Give it |
|---|---|---|
| **idea-critic** | the 5 ideas (step 1); `STORY.md` (step 2); `script.json` + `VISUALS.md` + `FACTS.md` (step 3) | the files and the mode ("ideas", "story" or "script"); it reads `docs/channel.md` itself |
| **film-critic** | the pilot (step 5); every third chapter and every chapter with a set piece; the finished film and the Short (step 6) | the video, its contact sheet, `WORLD.md`, `STORY.md`, the matching part of `VISUALS.md`, the `LOOK` lines you judged to be fine and why, and (for the full film) the approved pilot and the last episode's `video.mp4` from `output/`, if there is one |

Each returns PASS or FAIL with a scored rubric and exact fixes (a timecode, a line, a file). Fix every FAIL item,
run the automatic checks again, and send it back. **At most 3 rounds**; anything still failing is shown to the user
with the critic's words, never hidden.

A critic's PASS covers what it could check. The film-critic sees frames and measures sound; it does not watch
motion in real time and it cannot hear. Its `NOT CHECKED` line goes to the user with the pilot and with the
finished film, so they know what to watch and listen for.

## 4. Render budgets

- Pilot: under 1 hour in all, Blender part under 10 minutes (`pilot.md`).
- Full film: estimate the Blender time from the pilot's seconds per frame times the film's Blender frames before
  starting; render chapter by chapter in the background while building the next; tell the user the estimate if it
  is over 3 hours.
