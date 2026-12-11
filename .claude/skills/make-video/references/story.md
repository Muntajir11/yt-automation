# The story (step 2) and the long-form script (step 3)

## Part A: the story in short (gate 2)

The user judges here whether this will feel like a real story or AI slop, **before any script exists**. Turn one
topic into a story nobody has told this way. Work like a writers' room, in a scratch note:

1. **Research enough to build on**: the key facts from real sources (Wikipedia plus at least one other reputable
   source per key claim; fetch the pages). Never invent numbers, names, dates or quotes. If a true story does not
   hold up, say so and offer another.
2. **Draft three different stories privately**, each from a different angle: a different character (a person, an
   object, a probe, a photon, the planet itself), a different point in time, or a different "what if". Never start
   from a list of facts about the topic; start from **a character who wants something** and **a situation**.
3. **Write the ending first** for each: the one feeling the viewer leaves with (awe, dread, a laugh, a lump in the
   throat) and the final image. Then build the road to it.
4. **The facts are the plot.** Every real fact is something that happens to the character: an obstacle, a twist,
   a cost, a clock ticking. A fact that is only recited gets cut or turned into an event.
5. **Set pieces nobody has seen**: for 8-10 minutes, plan **3-4**, about one every 2-3 minutes, and name the
   biggest one (the shot viewers screenshot and share: a real-scale journey, a cutaway, a simulation, time passing
   at an impossible speed). Say how each will be made (Blender, three.js in HyperFrames, Opuscar).
6. **Kill the AI tells in the story itself**: no "imagine a world where", no question-hook-then-question-ending,
   no list of facts in disguise, no moral at the end, no generic everyman. Specific beats vague: a year, a place,
   a number the viewer can feel.
7. **Pick the strongest** by these checks: would a friend retell it? Does it surprise in the middle, not only at
   the end? Is it obviously not interchangeable with another video?

### The long-form shape (8-10 minutes)

- **0:00-0:30, the cold open**: drop into the most gripping moment or the strangest true fact, then the promise
  (what this video will show). No logo, no "in this video".
- **Acts of 2-3 minutes**, each with its own question, a turn and a set piece. End each act on an open loop (a
  new question) so the viewer has a reason to stay.
- **A re-hook every 60-90 seconds**: a reveal, a reversal, a jump in scale, a new character, a ticking number.
  Retention drops where nothing changes; plan where it would drop and put a turn there.
- **The midpoint turn** (around 45-55%): the thing the viewer believed so far is wrong or bigger.
- **The last 60-90 seconds**: the biggest reveal, the final image, a quiet beat, then the ending. No summary, no
  moral, no "like and subscribe".

Write `studio/episode-N/STORY.md` (one screen; the user reads it in a minute):
- **Logline**: one sentence: the character, what they want, what stands in the way.
- **What happens**: 8-12 short lines, beginning to end, grouped by act, each what is on screen and what the viewer
  learns. Mark the cold open, the midpoint turn and the ending.
- **The ending**: the final image and the feeling.
- **Set pieces**: 3-4, one line each, with how each is made; the biggest one first.
- **The facts it stands on**: 6-10 key facts, each with its source.
- **The other two angles**: one line each, so the user can switch.

Before showing it, send `STORY.md` to the **idea-critic** agent (story mode). Fix every FAIL item; at most 3 rounds.

Then show it and ask, in the same message, **which Lemo-Opuscar style** the film should be in (see `film.md`,
"The look"). Loop on the user's notes until they approve; then add `Approved: <date>` and the style to `STORY.md`.

## Part B: the script (step 3)

1. **Verify every fact** the script will use (as in Part A, step 1). The approved `STORY.md` is the plan: the
   script tells that story, beat for beat. If research breaks a beat, tell the user before changing the story.
2. **Write it with `.claude/skills/write-script/SKILL.md`, sections 2-4** (the plan, the voice, the three passes
   and the cold read). These long-form rules **replace** write-script's numbers where they differ ("6-10 sections",
   "best surprise in the final 15 seconds"):
   - **Length**: `targetDurationSec` **570**, **1,300-1,450 words** (the kit accepts 1,211-1,475 for 570; at the
     narrator's 150-165 words a minute that is about 8-9.5 minutes). `kit check` prints the count.
   - **Sections**: one per 30-60 seconds, so **10-18 sections**. Each section is one scene of the story with one
     job; the headings become YouTube chapters (specific and searchable).
   - **Re-hooks**: mark them in your plan; each act's last line opens the next question.
   - The hook rules (first 1-2 sentences) and the ending rules (final reveal in the last 60-90 seconds, no wind-down)
     still apply; the "best surprise in the last 15 seconds" becomes "the biggest reveal in the last 90 seconds".
   - Write numbers, years and abbreviations the way the narrator should say them. Pacing marks (`[pause 300ms]`,
     `[slow]`) go only in `narrate.py`, never in `script.json` (they would break captions and word timing).
   - The kit flags a 4-word phrase used 3+ times and a word used about once per 150 words or more (names are
     exempt); fix those by rewriting, not by cycling synonyms.
3. **Format of `studio/episode-N/script.json`**:
   ```json
   { "title": "the packaging title", "style": "<the approved Opuscar style>", "structure": "story",
     "musicMood": "...", "targetDurationSec": 570,
     "beats": [{ "heading": "chapter title people would search", "narration": "the section" }],
     "shortScript": { "title": "...", "narration": "65-110 words, its own mini-story", "visualCue": "..." },
     "description": "2-3 plain sentences",
     "sources": [{ "title": "page title", "url": "https://..." }] }
   ```
4. **`VISUALS.md`**: a picture note for every sentence (what is on screen as it is said, which layer moves, which
   sound plays). The film is built from it. Mark the pilot's 20-30 seconds (see `pilot.md`).
5. `npm run kit -- check N` until it prints OK.
6. Send `script.json` and `VISUALS.md` to the **idea-critic** agent (script mode). Fix every FAIL; at most 3
   rounds, then `kit check` again.
