# Director: journal

One entry per run, newest first: what it did, what it decided and why, what it was unsure about, what it learned.

### 2026-12-14 06:30 - episode 22 - final cut, film-critic round 1 fixes
Did: applied all 5 MUST and 9 SHOULD items from the critic's round 1. Re-rendered chapters 2-10 (chapter 1, the pilot, untouched), reassembled `final/video.mp4` (9:23.9), film-check OK. List in `film/FINAL.md`.
Decided and why:
  - Colour: one amber sheet for every character indoors, with each place's light as an overall grade, because the critic read the per-place lighting sets as different colour models (the user's rule 5). EVA exteriors keep the moon set.
  - Extreme close-ups: framed eyes to chin rather than cutting to a medium, because the critic's rule-4 complaint was a missing mouth, not the size.
  - Mara's relay line: band-limited as a suit radio, with a comm lamp on Jun's suit, rather than a cut, so the wide on the relay still carries the geography.
  - Tail: the sources card runs 7.5 s, which makes the film 3.5 s longer, so the credit is legible for 5 s.
Unsure about: the corner insert (55b) is a blank stretch of paper with a faint glow; it reads as "empty" but is plain. The gestures are keyed to words but only checked as stills.
Learned: none new. Two regressions of my own came from a global hook (the colour lock overriding a custom palette, lip flaps on faces in a photo); a global performance hook needs an opt-out per shot.

### 2026-12-14 04:40 - episode 22 - final cut
Did: built `final/video.mp4` (9:20.4, 1920x1080, 30 fps, -14 LUFS, film-check OK) chapter by chapter.
  - Engine: shots 14-125 are in `film/main/engine/film2.js`; the pilot's `film.js` is untouched. Chapter 1 equals the pilot (mean frame diff about 1/255, voice correlation 1.0).
  - Hooks in `world.js`, `screens.js` and `shots.js` are off for the pilot shots (`PERF.on`). They add lips from voice.json, blinks, breathing, a multiplane subject plane, one colour model per place, painted plates behind close-ups, typing screens, live clocks and moving feed grain.
  - Sound: `film/main/sfx/mix.py` (CC0 recordings already in licences.json, no music). Render and assembly: `film/main/render-chapters.sh`, `assemble.sh`. Progress: `film/FINAL.md`.
Decided and why:
  - Where the storyboard broke the user's pilot rules, I re-planned the shot rather than keep the approved still (PILOT.md, "the user's rules" bind the whole film).
    Rule 4 (no speaker small on a wide, none seen from behind): 14, 17, 37, 45, 47, 52, 56, 58, 59, 63, 69, 70, 77, 85, 90, 92, 97, 101, 114.
    KESTREL visible for its own lines: 29 and 112, and 123 split into a KESTREL close-up on "Incoming transmission" plus the far-side EWS in the hold.
  - Callouts at the pilot's size (rule 3): ELIAS ROOK / ON THE HULL (34), NORA / HIS DAUGHTER (48), INSIDE / OUTSIDE (70), JUN PARK / THE OTHER STATION (91).
  - Bokeh close-ups are replaced by blurred plates of each shot's own place (critic round 1: "this replaces bokeh discs everywhere").
  - The shutdown is a 3.0 s silent beat (film 484.05-487.05). The lever thud lands on the impact frame, and after the flash there is 1.75 s of near-silence.
    The light dims but never goes black (rule 2: no near-black dead frames).
  - The cards sit on terminal glass with the title's sheen, so they keep the title's luma.
  - Typing screens open with glyphs on the cut, because the luma check found near-black frames at three ASCII cuts.
  - Acted on film-check LOOK lines: 34 (the man walks), 54 (keyed to house / people / sun), 65, 78 and 120 (typing paced to the reading). 19 now zooms onto ER-07 on "E R" and "zero"; the old framing missed the label.
Unsure about: most storyboard shots move only through camera, lips, blinks and breathing. Hands and gestures are not re-animated inside a shot (18, 22, 43, 64, 68).
  Nobody has heard the mix (earshot and meters only). The film-critic was not run: I could not start agents from this session.
Learned: lesson proposed, not added. On 2026-12-14 the luma check caught near-black frames on every typing screen that opened empty (91.8, 96.1, 342.5, 431.7, 530.5 s), so a screen should open with text on its first frame. It waits for a critic or user review before it goes into directing.md.

### 2026-12-14 01:30 - episode 22 - pilot, film-critic round 3 fixes
Did: re-rendered `film/pilot/pilot.mp4` (50.6 s; film-check OK) and `pilot-phone.mp4` (6.5 MB).
  - The feed-to-terminal change is now a linear 0.75 s crossfade under a 1.2 s room dim, with the glass kept lit (minimum luma 45).
  - ERR is steady apart from the tap. Callouts are 1.6x larger and their backing stays inside 6% of the edges. The Elias dot is on his suit.
  - The pull-back keeps the screen in frame. The beat is trimmed to 6.5 s, with voice, mix and word times retimed. Mote glow blobs are removed.
  - Measured luma frame to frame: jumps over 8 only at real cuts (3.0, 6.8, 14.3, 20.8, 22.8, 45.77) and the punch (45.07/45.23).
Decided and why: the critic said "near-black", so I measured instead of judging by eye. Linear rather than eased fades, because an ease's steep middle produced the 10-12 per-frame drops.
  Jun's close-up crest: measured at the same screen scale, the crest-to-eye over eye-to-chin ratio is 1.88 in the close-up against 1.79 at mid shot (the same rig).
  The difference came from scale and background, so the only change was matching his look direction.
Unsure about: whether the critic accepts the crest measurement; the mix by ear.
Learned: proposed for directing.md once a second episode confirms it: measure whole-frame luma frame to frame on every render; eased fades between very different brightnesses jump more than 8 a frame in the middle, linear ones do not. Evidence: film-critic round 3, episode 22 (92 to 14 in one frame), fixed to a maximum of 5.6.

### 2026-12-14 00:40 - episode 22 - pilot, the user's notes (flicker, title, names, speakers)
Did: re-planned and re-rendered `film/pilot/pilot.mp4` (52.1 s; film-check OK; -14 LUFS, -3.4 dBTP) and made `pilot-phone.mp4` (720p, 6.6 MB).
  Removed flicker at the source (CRT and tape `flick` set to 0, still paused frames, smoothed lamp, slow readouts).
  Title: a dim-and-push into the monitor, the feed tears, the title types on, holds 3.5 s, an invisible cut to the same title on the
  room's main terminal, and the camera pulls back. The beat grew from 2.4 s to 8.0 s, with voice and mix retimed.
  Added name callouts. Moved Jun's first line to a single (8b) and "It did not respond well" to a Jun-foreground two-shot (12).
  Moved the wall clock inside the frame and brought Jun's close-up to his mid-shot scale.
  Wrote the user's five rules into `film/pilot/PILOT.md` as binding for the whole film.
Decided and why: the title lives on a control-room terminal, because the user asked for a smooth in-world move and every machine screen in this film is the CRT
  (STYLE-PLAN.md section 1). The cut between the two monitors happens full frame to full frame on identical content, so it does not read as a cut. Callouts use the CRT log
  font, in the screens' own language, and point at the body, never the face. The user found the speaker on a wide ambiguous, so wides now carry no dialogue.
Unsure about: the feed tear at 26.2-26.5 is still a burst of noise (shorter and weaker now); whether the user reads it as part of the transition or as a fault.
  The mix is not heard.
Learned: the user's notes on gate 3 are evidence under directing.md's rules. Proposed for "Lessons from our episodes" (not added yet; waiting for the user to confirm these as channel-wide):
  2026-12-13, episode 22: never play a line on a wide where the speaker is small; cut to them. Evidence: the user's pilot review, "the viewer cannot understand who is speaking".
  2026-12-13, episode 22: name every character with a callout the first time they appear. Evidence: the same review, "cannot understand which character is which".

### 2026-12-13 23:55 - episode 22 - pilot, film-critic round 1 fixes
Did: applied the critic's 9 orders plus the optional early start of the first log line in `film/main/engine/film.js` (painted defocused room plates, shot 11 push and arc with foreground planes and the
  heater insert 11b, a big stuttering ERR with Jun's tap and glare, the crane starting with the crew below the frame, real console readouts, shot 3 in a safe
  margin, a CRT title card, the 'amber' colour model for everyone, screen glow occluded behind figures). Added CC0 foley to `film/pilot/sfx/mix.py` and re-rendered
  `film/pilot/pilot.mp4` (46.5 s; film-check OK, -14 LUFS, -3.4 dBTP).
Decided and why: one lighting set (amber, the instrument-lit room in VISUALS.md) for everyone, because the critic asked for one model per
  character and approved shot 6 already uses it. For the title I took the critic's CRT-font option over a new chrome logotype: every machine screen in the film is
  the CRT terminal (STYLE-PLAN.md section 1), so the title becomes part of the world instead of a template. I left out the round-element match cut in shot 12 (optional).
Unsure about: Jun's close-up hair (same rig, spikier at 2.3x); the title is 0.8 s under its reading time; how the mix sounds (not heard).
Learned: none yet. Candidate if the critic or the user confirms it: close-ups need a painted defocused plate of the real set, never generic bokeh (film-critic, episode 22 pilot round 1).

### 2026-12-13 23:20 - episode 22 - pilot (gate 3)
Did: `studio/episode-22/film/pilot/pilot.mp4` (46.5 s, shots 1-13, 30 fps, -14.0 LUFS, -3.4 dBTP; film-check OK). Built the film engine
  `film/main/engine/` (a copy of the approved storyboard engine plus `film.js` with time-based shots and `words.js`), the mix
  `film/pilot/sfx/mix.py` from 13 CC0 Freesound recordings (`studio/episode-22/licences.json`), `film/pilot/audio/` (voice cut, word times,
  mix) and `film/pilot/PILOT.md`. No new ElevenLabs audio.
  Skills and docs read: pilot.md, film.md, directing.md, STYLE-PLAN.md, SHOTS.md, VISUALS.md, the engine's cel/post/vhs/crt/term code,
  and the earshot, real-sound and openverse SKILL.md files.
Decided and why: the pilot ends on "Incoming transmission." with the voice cut at 43.80. "Source" starts at 43.82, so the
  "last word + 0.5 s" rule would have clipped its first syllable; I cut in the measured silence instead. The pilot runs 46.5 s, past
  the asked 35-45 s, because the title's 2.4 s beat sits inside it. I animated on the approved drawing code rather than redrawing, so
  every shot's framing matches its approved still (directing.md section 7, storyboard before animation). Characters move on twos, lips and
  blinks on threes (cel-anime-80s STYLE.md). Each shot gets at least three parallax planes through one camera function (film.md section 4).
  Shot 4 held a near-still wide for 2 s after the pull-back, so KESTREL's lens now snaps to camera on "begging" (a motivated main event,
  film.md section 4). Beds started 35 dB under the voice (earshot timeline gaps at -49 LUFS); I raised them by about 10 dB to land near
  film.md section 8's roughly 20 dB.
Unsure about: the mix by ear (bed levels, the knock's weight, whether the alarm tone reads as "the station" or as a household alarm).
  Shot 8's first 0.5 s shows the top of Jun's head at the frame's bottom edge. The 12 fps title flicker against the user's taste.
  A listen and the film-critic would settle these.
Learned: none (no review yet).

### 2026-12-13 22:32 - episode 22 - shot list + storyboard (gate 2)
Did: wrote `studio/episode-22/film/STYLE-PLAN.md` (which style goes on which shots, one palette and grade, the transitions),
  `studio/episode-22/SHOTS.md` (125 shots cut to `audio/voice.json`, film length 9:15.8 with inserted silent beats), and
  `film/storyboard/shotlist.py` (the one source for SHOTS.md, shots.json and the counts). Built a storyboard engine in
  `film/storyboard/engine/` from the library's own cel, ASCII-terminal and found-footage code, rendered `shot-01.png` to
  `shot-125.png`, wrote `shots.json`, and built `index.html` with `npm run kit -- storyboard 22`.
  Skills and docs read: directing.md, channel.md, film.md, the lemo-opuscar SKILL.md, AGENTS.md, DIRECTOR.md and TECHNIQUE.md,
  and the STYLE.md of cel-anime-80s, ascii-crt, backrooms and crayon-book.
  Not read: hyperframes and the earshot skills (no edit or sound in this step).
Decided and why:
- Camera feeds use Liminal Found Footage (`backrooms`). Its "camera set down, recording alone" move fits a fixed airlock camera,
  its autofocus overshoot does the script's "focus finds the crack", and its one-saturated-colour rule keeps the amber lamp
  that HOOKS.md asks for to match the thumbnail. I rejected thermal-camera, one-bit-dither and security-xray.
- Nora's drawing is a crayon prop in colour, not glyphs. The empty corner is the plant and must read (shot 49), and it
  is the film's one warm natural colour (directing.md 6: withhold a colour).
- Ice blue, the terminal style's one allowed second colour, is withheld until shot 78 ("two stations") and then used only for the
  other station. So the phase warning stays amber inverse video, and the red-orange danger colour lives in the cel room light.
- The whole film shares the cel videotape-on-CRT pass. That makes it an Opuscar-only film (film.md 1), with no Blender:
  nothing needs real 3D, and 3D would break the flat cels.
- I replaced 42 "locked" moves with small motivated moves (film.md 4: the camera never stops; the cap is a third).
- I mirrored the other Elias's shots so he faces left, for screen direction from shot 70 (Elias left, window right), and kept the
  crack on the same side of his face.
Unsure about: 70 of 125 cuts are plain cuts on the line, against film.md's "no transition above a quarter". I think the rule
  is aimed at designed transitions, not dialogue cutting, but the critic or the user should rule on it. The close-ups sit
  on bokeh plates; in motion they need blurred room plates. Faces are stylised 80s cels; the men still read young in some
  close-ups (55, 74, 105). The sources card needs the user's credit name. The title card is 2.4 s, which is HOOKS.md's
  "under 2.5 s" but under the cel style's own 4 s title hold.
Learned: none proposed (no review or numbers yet).

