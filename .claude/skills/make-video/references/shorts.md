# Shorts playbook (make-video)

Read this before every Short: at the idea step, the script step, the packaging step and QC.
Based on Curiosaurus' first five Shorts (Dec 10-12, 2026) and on Shorts that did well in the
same niche on Dec 12, 2026. No hook guarantees views. These rules raise the odds; the data
loop at the end decides what stays.

## The fable format: every daily Short (the user, 2026-12-14)

The daily Shorts copy the *format* of @SensBloxx (3-36M views a Short); the full breakdown, with the beat timings
and why the hits beat the misses, is `docs/research/sensbloxx-format.md`. Read it before every Short. The weekly
long film is unchanged. Where this section and the rules below disagree, this section wins.

- **The script**: their 9-beat template, word for word in its frame lines: "In this world, <one impossible rule>"
  at 0 s -> "You see," 3-4 funny daily-life details -> "And there's only one rule:" -> "But here's the weird part."
  (an ominous sign) -> "My name is <our hero>." (a kid with the *worst* power or most mocked trait, plus a saying
  from a parent or grandparent) -> the disaster, where everyone else fails -> the saying repeated word for word, and
  the mocked trait is the only thing that works -> the rescue with spoken sound words ("Boom!", "Splat!") -> a warm
  callback line. Sentences of 6-9 words.
- **Always hopeful**: a kid's world (school, a bully, a best friend, family), everyone saved, the kid accepted. Never
  eerie, sad or a trap ending: those were their misses (0.17-0.6M against 22-36M).
- **The title** is the world's rule in Title Case, 2-6 words, plus one emoji ("Don't Cross The Blue Line 🌊").
- **New every time**: a new world, rule, power, saying and side cast. Never their worlds, stories, sayings, hero
  name ("Sens") or audio.
- **The approved pilot is the standard** (2026-12-14, `fable/` holds its code and set-up; every Short matches or
  beats it). What it fixed, each measured against the SensBloxx Short "The Ocean Pulls Back":
- **The hero**: one recurring blocky kid in every Short, first person, with a name the user picks, built by
  `blender/fable_cast.py` (black anime layered hair, sunglasses, orange hoodie, jeans; every limb a node pivoted at
  its joint; never redesign him without the user). The side cast (kids, a mom, an old man) comes from the same
  script, recoloured, and is cloned into a walking crowd. All our own models, never a Roblox asset.
- **The look**: 9:16. Blender builds the models and each story's set (headless, `.glb`); Three.js animates them in a
  HyperFrames composition (`hyperframes`, `threejs-*`), every frame a function of t. Day: a gradient sky with a sun
  glow (not three.js `Sky`: too bright), drifting clouds, hazy mountains, soft shadows, `NeutralToneMapping`, light
  bloom. Night: a star dome, a Milky Way, glowing windows and lamps, a warm fill on faces. Detail everywhere: grass and
  flowers (instanced), bunting, props, birds, a walking crowd. AI images allowed for far backdrops (the user); the
  weekly long film keeps the no-generator rule.
- **Motion like his**: the camera never rests (crane drops, fly-throughs, rush-ins, tracking shots, orbits, snap
  push-ins, a light handheld drift; every move starts fast and is still moving at the cut), cuts on the voice's
  phrases about every 1 s, characters quick (walk 3.6 units/s, snap reactions in 0.25 s). Check with `fable/tools/motion.py`
  (camera shift by phase correlation): his mean is 2.4 px/frame, the pilot's 7.0, episode 23's 2.1-3.4; a Short
  under 2 is too slow. (Frame-difference numbers mislead: they count texture, so flat blocky sets score low however
  fast the camera moves.)
- **Captions like his** (overrides Rule 4 and `references/film.md` section 7 for these Shorts): one lowercase word at
  a time, white, Montserrat 800 at 84 px with a thin dark outline and soft shadow, centred at y 1150, timed from the
  voice's word timings, gone 0.45 s after the last word. Check `hyperframes check` shows no safe-area warning.
- **Length depends on the story** (overrides Rule 5's 20-35 s): their hits run 106-145 s; use what the story needs
  and cut every line that does not move it (Rule 5a). Put the reason in `shortScript.lengthReason` so `kit check`
  accepts a script past about 40 s. Render time: about 40 s per 10 s of film, so about 8 minutes for 2 minutes.
- **The voice like his**: one narrator (an ElevenLabs voice the user names; the pilot used Liam), one take, then
  `asetrate=44100*1.525,aresample=44100,atempo=0.8852,loudnorm=I=-15:TP=-1.5:LRA=7` (+7 semitones, 1.35x speed):
  median pitch 190 Hz and 3.5 words/s, his measured numbers. Divide the word timings by 1.35. Measure the result with
  librosa pyin; re-tune the factor if a new voice lands off 190 Hz.
- **Sound like his** (the user approved music for these Shorts): a music bed built from real instrument notes with
  `earshot` recipes (harp arpeggios over strings and bass; tension under the turn; cut dead on the big moment; soft
  wonder after), real effects on every visible action and spoken sound word (`earshot`; `real-sound` / `openverse`
  recordings with the user's OK to download, recorded in `licences.json`), never his tracks or audio. Mix with ffmpeg
  `adelay` cues, a limiter, not `loudnorm` (it flattens the big hit): about -14 LUFS, true peak under -1 dB; cut the
  hit's mids so the word on it stays clear. Check with `earshot timeline` (every cue within 40 ms).
- **Update 2026-12-14 (episode 24)**: the voice recipe above is superseded by `fable/toolkit/voice.py` (pauses cut by spans, `rubberband` +6 semitones, 1.5x, no stretch). The script is about 55 s with an unfinished last sentence that loops into the opening, and a spoken question for the pinned comment (episode 23 stalled at 1.3K views with 0 shares at 2:05). Lighting is dusk (see `fable/README.md`). The avalanche-style effects use `fable/toolkit/volume.js`.
- Rules 1 (crowding), 5a (line by line), 6-8 still apply; Rules 2-3 (topic promise, hook patterns) do not.

## What the first five Shorts taught us

| Short | Views (Dec 12) | Length | What it shows |
|---|---|---|---|
| Mercury harder to reach than Pluto | 1.1K | 29 s | Best opener: "It's not the heat. It's the brakes." Short, one clear twist |
| Why they stopped digging the deepest hole | 636 | ~45 s | Strong mystery topic, slower start |
| He got $180 for a Nobel Prize invention | 226 | ~45 s | Good twist, but the topic is old news |
| Lose your camera for a missed payment? | 9 | ~45 s | Tech/consumer topic, off the science promise |
| How they took a picture of a black hole | 4 | 43 s | 15+ near-identical AI Shorts on the same story; 5 hashtags incl. #smartphone |

The biggest cause of low views was **crowding**: on Dec 12, YouTube search showed 10+ lookalike
Shorts from the last two weeks for "Mercury harder to reach than Pluto" and for "black hole photo
flown on hard drives", most under 200 views. Trend feeds and LLM idea lists hand every automated
channel the same stories. Making the same story again puts us in a pool where viewers have already
swiped past it, and it raises the repetitive or mass-produced content risk for the whole channel.

## Rule 1: crowding check (idea step, hard gate)

Before a topic goes to the user as an option:
1. Search YouTube for the topic in 2-3 wordings (vidIQ search first; YouTube Data API
   search.list with videoDuration=short and publishedAfter = 30 days ago as a fallback).
2. Count Shorts on the same story published in the last 30 days.
   - 0-2: green.
   - 3-4: amber. Allowed only with an angle none of them uses (say which in the idea card).
   - 5 or more: red. Drop it. Do not offer it.
3. Show the count and the best-performing rival (title, views, age) in each idea card.

Prefer evergreen "how does this work / what would happen if" questions over news. News topics
are fine only in the first 24-48 hours, and only when the check is green.

## Rule 2: topic fits the channel promise

The channel = short films about anything, told like a movie by the recurring cast (`docs/channel.md` section 1).
A Short must carry a story beat (a want, a turn, a payoff) on any subject. Drop advice (medical, legal, money),
tragedy bait and topics with no story in them.

## Rule 3: pick one hook pattern, and rotate

Every Short uses exactly one pattern below, named in the script header. Across any 5 Shorts in a
row, use at least 3 different patterns, so the channel doesn't read as one template.

| # | Pattern | Real example (views on Dec 12, 2026) | Our version |
|---|---|---|---|
| 1 | How a strange object works | "How Turtle Anti-Bite Cones Work" 15M (Zack D. Films) | "How a spacesuit glove stops your fingers freezing" |
| 2 | A demo that sounds impossible | "How To Pull A Dry Towel Through Water" 9.8M | "How to boil water without heating it" |
| 3 | A hidden clue | "The Visual Clue That Predicts A Collision" 17M | "The one clue that tells you a star is about to explode" |
| 4 | Huge stakes in one question | "What Could Move A Cybertruck?" 43M | "What would it take to stop the Moon?" |
| 5 | An unlikely hero or culprit | "The Shark That Exposed A Murder" 28M | "The pigeon droppings that almost hid the Big Bang" |
| 6 | A value or scale twist | "She Used A Million Dollar Rock As A Doorstop" 8.6M | "The meteorite a farmer used as a doorstop for 30 years" |
| 7 | Who's to blame | "Who Would Be Liable For The Orangutan's Throw?" 5.2M in 2 days | "Who owns a meteorite that lands in your yard?" |
| 8 | Scale in human terms | "How Big Is the Universe? Counted in YOUs" 25K in 2 days | "How many of you would fit inside the Sun?" |
| 9 | What if, with danger | "What If You Fell Into A Wormhole?" 459K | "What if you fell into Jupiter?" |
| 10 | A contest | "Can planets even lift Jupiter?" 536K | "Which planet would win a tug of war?" |
| 11 | Your body somewhere strange | "This Happens to Your Tears in Space" 20K in a week | "What happens to a sneeze in zero gravity" |
| 12 | Not X, it's Y | Our own Mercury Short: "It's not the heat. It's the brakes." (1.1K, our best) | "Mars isn't red because of rust. Well, not only." |

Check each "Our version" against Rule 1 before using it; these are starting points, not a list
to make in order.

## Rule 4: the first second

- Frame 1 is already moving: a character or object mid-action (the Zack D. Films opening:
  someone holding, pulling or dropping something). Never a title card, never a still image with
  text, never a logo or channel intro.
- The spoken hook starts at 0.0 s and is said in under 2 seconds (about 5-8 words).
- No burned-in subtitles (the user, 2026-12-12) and no separate headline text over the opener; the picture carries
  the hook. Closed captions come from `short.srt` on upload.
- The cover image (the frame shown in the Shorts shelf) is set separately from the opener and
  must not be the first frame of the video.
- Payoff promise inside the first 3 seconds: the viewer knows what question gets answered.

## Rule 5: length and structure

- Target 20-35 seconds. 40 seconds is the ceiling unless the story truly needs more.
- Shape: hook (0-2 s) -> the surprising fact or setup (2-8 s) -> 2-3 fast beats that build
  -> the answer -> a last line that leads back into the first line so the loop feels seamless.
- No "subscribe", "follow for more", or "did you know" openers; no outro card.
- Something changes on screen at least every 1.5 seconds (existing film-check rule applies).

## Rule 5a: the script, line by line

A Short is judged one line at a time, not as a whole. Check the script against these five before `kit check`:

1. **Line 1 sells line 2, line 2 sells line 3.** At every line the viewer decides whether to stay. Each line gives
   just enough to make the next one necessary. A line that sells nothing is cut, however good it is.
2. **A second loop at 60-70%.** Pay the hook's question, but open a new one (about 15-22 s into a 30 s Short)
   before the viewer feels done. Done is when they swipe.
3. **Never fake a setup.** Do not set something up as real and then reveal it was a joke or a dream: it teaches
   viewers that the next hook will not pay. Funny lines are fine; a cheated promise is not.
4. **The 10-word test.** The idea fits in ten words a 10-year-old gets. If it takes thirty, it is not clear yet.
5. **Specific, and short.** A concrete fact the viewer can picture (a number, a name, a date, "45 days", not "a
   while") lands inside the first 10 seconds. Sentences average under about 9 words.

Source: Remy Gaskell's content-principles skill (github.com/aiwithremy/content-principles), restated in our words;
a practitioner's rules, not a study. Our own Shorts numbers (Rule 8) win over them.

## Rule 6: titles, description, hashtags

- Title = the hook question or claim in plain words, under 60 characters, no hashtag stuffing.
- At most 2 hashtags, both directly about the topic (e.g. #space #mercury). Never unrelated
  tags (#smartphone on a black hole Short). #shorts is optional.
- Description: one or two sentences plus sources. Keep the existing AI disclosure text.

## Rule 7: audience settings

- Made for Kids = No for every upload (an old upload set as Made for Kids was removed on Dec 11).
- Comments on.

## Rule 8: data loop (after 48 hours and after 7 days)

For each Short record in studio/episode-N/RESULTS.md: views, engaged views, average view
percentage, "viewed vs swiped away" from YouTube Studio, hook pattern number, length, and the
crowding count at publish time. YouTube Analytics data arrives 2-3 days late.
- Viewed vs swiped away under 60%: the first second failed. Change the opener style next time.
- Average view percentage under 70%: the middle drags. Cut beats.
- After 10 Shorts, rank the hook patterns by engaged views and make the top 3 the default
  rotation; keep 1 slot in 5 for testing a new pattern.
