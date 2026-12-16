# The channel: what stays, what changes, what we learned

`/make-video` reads this file before step 1, checks every idea, story and title against it, and adds a row to the
log when an episode is finished. Sections 1 and 2 belong to the user: Claude proposes changes there and waits.

Why it exists: YouTube judges a channel by watching several of its videos in a row (the newest, the most viewed,
the About page). **The identity must repeat**, so it is one channel a viewer can subscribe to. **The story must
not**, so it is not a template. Until 2026-12-11 this channel did the reverse: a new look and a new subject every
video, on one script shape.

## 1. What stays the same in every episode

- **Lane** (the user's decision, 2026-12-13): **a short film about anything.** Any story worth a movie, from
  anywhere: space and the stars, history, nature, people, mysteries, disasters and rescues, inventions, crimes
  solved, documentary subjects, everyday "for a reason" mysteries, "what if"s, odd true stories from any country.
  What makes it this channel is not the topic but the telling: a real story arc (a character who wants something,
  an obstacle, a turn, a payoff), told like a movie by the recurring cast in the house look. True stories keep
  every fact sourced; an imagined story is told as one. Never: medical, legal or money advice; tragedy bait; a
  real person's realistic likeness.
- **Voices** (the user's decision, 2026-12-14, replacing 2026-12-13): **the user's own cloned voice narrates every line** (ElevenLabs `8un8i3WNoZf66Op6IEH3`, `ELEVENLABS_VOICE_ID`), acted expressively with v3 audio tags; sound effects stay. Earlier rule, kept for reference: **no narrator for now.** Every line is spoken by a character of
  the recurring cast, each in the ElevenLabs voice the user names for it (`"speaker"` and `"voices"` in
  `script.json`). Later the user becomes the narrator with their own cloned voice (`ELEVENLABS_VOICE_ID`). The
  VoiceStudio narrator profile `71a4ba00` is retired.
- **Tone of the writing** (for the cast now, for the user's narration later): a curious friend who has read the
  original papers. Dry, exact, a little amused. Takes a position at least
  twice a film ("that is the part I cannot get over"). Says what is unknown or disputed. Never hypes, never
  explains what the viewer should feel, never asks the viewer about themselves. Turns every big number into
  something you could hold, walk or wait through.
- **House look**: not locked. The user is asked the Lemo-Opuscar style for every video (project rule). Claude
  shows the looks of the last 3 episodes with that question and recommends staying with one style, or one saved
  custom style (`~/lemo-opuscar/MY-STYLES.md`), for at least 5 episodes in a row. Three different looks in a row
  read as three channels.
- **Recurring marks** (small things only this channel does, the same every episode): the closing card names the
  film's 2-3 main sources. Nothing else yet. A recurring character or place is the strongest mark a channel can
  have; it is the user's call (see `reports/`).

## 2. What must change from episode to episode

Compared with each of the last 3 rows of the log, a new episode differs in **at least 3 of these 4** (so it may
share one thing with an earlier episode, never two), and never repeats the opening or the ending of the episode
before it:

| | Kinds (name the one used; invent a new kind when none fits) |
|---|---|
| Story | portrait of a person; a myth traced to its source; how a machine or mission works; a scale made physical; a "what if" on real science; a disaster and its cause; a race between rivals |
| Opens with | a scene (a person, a place, a year); two facts that cannot both be true; an object; a number; the myth, stated |
| Ends with | the final image; a callback to the first shot; a name explained; the cost someone paid; what is still unknown (said as a statement) |
| Title | question (How, Why, Who); a person did a thing (He, She, They); number first; "The X that Y"; a belief denied |

Habits seen in the log, to break: 5 of 7 titles start with How, Why or Who; the first four episodes end on a
question to the viewer; four looks in four episodes; no 8-10 minute film yet.

## 3. Episode log (one row per episode, added at step 7)

Episodes 5-9 came from the old automatic pipeline (traffic light, a surreal short film, Ever Given, Morandi
bridge, classroom HEPA filters) and are not models for anything.

| # | Title | Title kind | Story | Opens with | Ends with | Look | Format | Status |
|---|---|---|---|---|---|---|---|---|
| 10 | How Belgium Forced Cloudflare to Pull 1.1.1.1 | question (How) | how it works | scene (1989, two napkins) | question to the viewer | paper cards, AI watercolour | main, 3 min | not uploaded |
| 11 | Who Invents Generic Drug Names? | question (Who) | how it works | scene (two women, Chicago) | question to the viewer | paper cards | main, 2.5 min | not uploaded |
| 12 | Miss a Phone Payment, Lose Your Camera? Apple's New Test | question | news of the week | "Picture..." (second person) | question to the viewer | paper cards | main, 2.5 min | uploaded |
| 14 | Why It's Harder to Reach Mercury Than Pluto | question (Why) | portrait (Bepi Colombo) and how it works | a bare fact, then a question | question | Scale Zoom Explainer (flat navy vector) | main 2:14 and Short | uploaded |
| 15 | He Got $180 for a Nobel Prize Invention | a person did a thing, with a number | portrait (Shuji Nakamura) | two facts that cannot both be true | the cost and the prize (statement) | Neon Tubes | Short only | uploaded |
| 16 | How They Took a Picture of a Black Hole | question (How) | how it works | two facts that cannot both be true | the final image, with a number | Data Physicalization | Short only | uploaded |
| 17 | Why They Stopped Digging the Deepest Hole on Earth | question (Why) | a myth traced to its source | a bare fact | the final image (a rusty cap) | Thermal Camera | Short only | uploaded |
| 19 | How to Make a Falling Weight Tell Time | how-to (you invent it) | invention rebuilt step by step, each flaw forcing the next fix | an object moving at frame 1 with a claim | the real thing (CC0 footage of a pendulum clock) | Blender 3D + HyperFrames, no Opuscar; no music, part labels only | Short only, 89 s (hook pattern 1) | finished, not uploaded |
| 20 | I Went Light Speed. A Cat Was Faster. | a person did a thing (first person), with a twist | a scale made physical, with a comic button (the user's cat) | the premise stated in line 1 ("At light speed, ...") | a gag: a cat bites the astronaut, he yells (bleeped), it runs off into the universe | three.js 3D, all procedural; narrator + IndexTTS 2.5 for the yell | Short only, 20 s (hook pattern 9, crowding red ~6: the user's own topic) | finished, not uploaded |
| 21 | The First Light Bulb Was a Jar of Nothing | a claim (the reveal, stated) | invent-it chain (naive version, its flaw, the fix, the name: the user's reference Short); shares the chain with ep 19, user-requested, so no chain for the next three Shorts | an object moving at frame 1 (a carbon thread already warming) with a "you" command | a name explained ("a glass jar of nothing"), fading into the opening's dark for the loop | Lemo-Opuscar 2.5D Pixel Art (Opuscar only); no music, part labels only | Short only, 15 s (the user's cap; hook pattern 1, crowding green 1) | finished, not uploaded |
| 22 | Don't Open It. The Man Inside Isn't Me. - Sci-Fi Short Film | a line from the film, quoted (new kind) | original fiction, a psychological sci-fi thriller (the user's own story; new kind) | a scene (airlock camera, the commander begging at the glass) | a callback to the first shot (the same recording plays again), then the user's question card | Lemo-Opuscar 80s Cel Anime + CRT ASCII Terminal screens + Liminal Found Footage feeds, one grade; ElevenLabs v3 cast voices, no narrator, no music | main, 9:24; Shorts later (2-3) | finished, not uploaded (user uploads) |
| 23 | The Sun Never Sets ☀️ | the world's rule, Title Case + one emoji (the fable format) | original fiction, a fable: a mocked kid's trait saves the town (the SensBloxx format; first fable Short) | "In this town, ..." + one impossible rule | a warm callback that reverses the mockery (Bruno wears sunglasses in the bath) | fable 3D: Blender models + three.js in HyperFrames, the approved pilot's look; hero Niko; ElevenLabs Liam pitched to 190 Hz; earshot music and effects | Short only, 2:04 (fable format, crowding green 0) | finished, QC passed, user uploads |
| 24 | Your Echo Is Alive 🏔️ | the world's rule, Title Case + one emoji (the fable format) | original fiction, a fable: the kid with the tiniest echo saves the school by whispering (SensBloxx format, built after the ep. 23 post-mortem) | "In this world, ..." + one impossible rule | an unfinished sentence ("That's how I learned that,") and a last frame equal to the first, so the Short loops into its own opening | fable 3D at dusk: Blender models + three.js in HyperFrames; hero Niko; ElevenLabs Charlie, no pauses, +50% speed, +6 semitones; a credited copyrighted song (user's choice) and effects | Short only, 55 s | finished, QC passed, user uploads |
| 26 | How SpaceX Survived 3 Rocket Failures and Won a $1.6 Billion NASA Deal (story title: The $1.6 Billion Comeback) | the user's own: the outcome plus a hard number | true history: from Falcon 1's three failures (the B-nut, the wobble, the stage that hit itself) to the Starship tower catch; the user's script and director's bible | the Starship tower catch as a world first, then "twenty years earlier" | the nut returns: failures happen at the connections; "the answer is still being built"; funny still credit pages | the doc-film kit: 80s cel anime, halftone dossier, blueprint, 60s cut paper; Curiosaurus brand; the user's ElevenLabs clone; sampled-instrument score | long film, 15:54, 11 chapters | finished, QC passed, user uploads |
| 27 | How Marvel Filmed a $500M Movie Without a Script (Test & Compare: The $500M Avengers Movie Nobody Was Allowed to Read; Inside Marvel's $500,000,000 Race to Build Avengers: Doomsday) | the outcome plus a hard number | true production story: Avengers: Doomsday built without a finished script (Kang dropped, Downey as Doom, 27 stars, 10 VFX houses, reshoots, a late lock); the user's Gemini script, verbatim | a cold open from 70% done (blank-paper ending), a HUD character (Disney's Accountant) whose heart rate tracks the cost | a rewind of the whole film in 8 hits, blackout, the $19 popcorn line; a funny credits roll over an Avengers-vs-Thanos-and-Doom fight | the collage kit (new): real photos as cut-out puppets over real plates, micro-gags, punch-ins; the user's clone; sampled score, real foley; the user's own thumbnails (official trailer frame) | long film, 9:51, 8 chapters, 1440p | uploaded 2026-12-16 |

## 4. What the numbers taught us (the daily review, `references/review.md`)

### Rules from the numbers (followed by `/make-video` and the idea research; each with its evidence and date)

- **2026-12-14: line 2 of a Short is a new surprise, never a definition, place name or backstory; the hook line is one sentence under about 12 words; the first 8 s of picture show the claim itself, not a map or label.** Evidence: ep 14, 15 and 17 each lose 30-45 points of viewers in the first fifth, right after the hook (ep 14 at 0:07 inside a 29-word question; ep 17 at 0:05 on a map label; ep 15 on a backstory line).

### Review notes

No public long-form numbers yet (2026-12-11). One entry per review, newest first:

```
<date>, episode N, <days public>: click-through <x%>, average viewed <x%>, still watching at 0:30 <x%>,
  biggest drop at <m:ss> (<what was on screen>), main traffic source <...>
  Lesson: <one line>. Next time: <what changes in ideas, story, opening or packaging>.
```

Once a month the user watches the 5 newest uploads in a row. If they feel like one video, the story kinds in
section 2 change before the next upload; the look does not.

## 5. Posting plan (the user's decision, 2026-12-13; replaces 2026-12-12)

- **Every week**: one 8-10 minute film, and 7 Shorts re-edited from it (one a day), each with its Related video set
  to the film. No Shorts made on their own any more (`docs/long-form-pipeline.md`).
- **Why** (research, `reports/Next steps for quality script and speed.md`): from 1 Feb 2027 new channels need 8,000
  long-form watch hours (or 20M Shorts views in 90 days) to join the Partner Program, and Shorts earn nothing below
  10M views in 90 days. Shorts bring reach; long episodes earn the watch hours and the money.
- **Check on 2027-01-12** (one month): subscribers and views from Shorts versus long episodes, which hook patterns
  win, whether Shorts viewers click through to the long episode, and the real hours each Short and episode took.
  Then the user decides the next month's plan.
