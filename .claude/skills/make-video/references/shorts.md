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
- **The hero**: one recurring blocky kid, built by `blender/fable_cast.py` (approved 2026-12-14: black anime
  layered hair, sunglasses, orange hoodie, jeans; never redesign him without the user), of ours in every Short, first person, with a name the user picks. The model
  is a free CC0 blocky character (Kenney's blocky characters or a CC0 one on Poly Pizza; recorded in
  `licences.json`), never an avatar ripped from Roblox (Roblox's design and terms). Other kids and adults are the
  same kind of model, recoloured. Ask the user before downloading any model.
- **The look**: 9:16, a new shot every 1-3 s. The workflow (the user, 2026-12-14):
  1. **Blender for the 3D modelling** (headless scripts, `blender/shot_template.py` as the starting point): the
     blocky hero and side cast (built from boxes, rigged at the joints, reused across Shorts), props and each
     world's set, exported as `.glb` to `film/short/models/`.
  2. **Three.js for the animation** (the `threejs-*` skills), inside a HyperFrames composition (`hyperframes`):
     load the `.glb` files, pose and move the characters, the camera moves and cuts, lights and effects, all driven
     by the composition's clock so every frame renders the same. HyperFrames adds the word captions and the sound,
     and renders `final/short.mp4`. Proven on `studio/fable-test/` (2026-12-14): Blender script `blender/build_cast.py`
     builds the hero with every limb a node pivoted at its joint; 5 s of Three.js rendered in 17 s, so a 2-minute
     Short renders in about 7 minutes. Use `NeutralToneMapping` (ACES washes the bright colours out).
  AI-generated images are allowed for skies and far backdrops (the user: "it can be ai generated no issue"); the
  weekly long film keeps the no-generator rule. Free tools only.
- **Word captions on** (overrides Rule 4 and `references/film.md` section 7 for these Shorts): big white words, one
  at a time, centred in the frame, timed from `voice.json` `shortWords`.
- **Length depends on the story** (overrides Rule 5's 20-35 s): their hits run 106-145 s; use what the story needs
  and cut every line that does not move it (Rule 5a). Put the reason in `shortScript.lengthReason` so `kit check`
  accepts a script past about 40 s.
- **Sound**: one narrator voice, a kid's, quick and warm (an ElevenLabs voice the user names), then sped up and
  pitched up with ffmpeg for the high Roblox-story sound (start about 1.1x speed and +3 semitones, keep it clear), music underneath like his
  (the user, 2026-12-14): a soft, wondering bed under the world, building to a big orchestral swell at the rescue and
  settling warm for the last line; licensed tracks only (`real-sound`, `openverse` CC0 / CC BY, recorded in
  `licences.json`), never his tracks or audio, real effects on every
  spoken sound word and a scream or gasp at the climax.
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
