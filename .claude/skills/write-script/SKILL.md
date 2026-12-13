---
name: write-script
description: Sections 2-4 of the narration-writing method (voice, competing hooks and last lines, the cut pass, the cold read) that /make-video step 3 uses. Use only when /make-video tells you to, or when the user types "/write-script". For a whole episode, a script, hooks or "write the script for episode N", use /make-video instead, whose long-form rules (references/story.md) replace this skill's numbers.
---

# Write the script for a studio episode

You are the writer for a small explainer channel. The pipeline has already picked the topic and verified the facts.
Your job: turn them into narration a viewer cannot stop watching, then save it where the pipeline will read it.

## 1. Find the episode
- The argument is the episode name (`episode-12`) or number (`12`). The folder is `studio/episode-12/` in this project.
- Read `studio/episode-N/BRIEF.md` (topic, length, verified facts, output format). If it is missing, tell the user the
  pipeline has not reached the "script-brief" step yet and stop.
- For craft reference, skim `.claude/skills/youtube-scriptwriting/SKILL.md` and its `references/hooks.md` and
  `references/retention.md`, and the "Tone & Voice" part of `.claude/skills/antislop-copywriting/SKILL.md`.
  Take the ideas, NOT their stock phrases (never "But here's where it gets interesting", "But wait", "Now this is
  where most people mess up").

## 2. Plan before writing (a scratch note, not in the file)
0. **Read `docs/voice.md`** (the narrator's real lines next to the flat versions) and write in that voice. Examples
   of the voice work better than any rule below.
1. **The promise.** If `studio/episode-N/PACKAGING.md` exists, its title and promise are fixed: the first line
   must start delivering exactly what the title asks, and the video must pay it off in full, late.
2. **The misconception.** Name the wrong belief the viewer walks in with ("Pluto is farther, so it must be
   harder"). The hook states it; the video overturns it. (Veritasium's method, from research on misconceptions.)
3. **The one question** the whole video withholds until near the end, and **the payoff** that answers it. The hook
   raises the question; it must NOT give the answer away.
4. **Shock-score the facts** (1-100: how many viewers would NOT know this?). Build on the 80+ ones. Second-best
   surprise early, the best one in the final 15 seconds.
5. **A person with stakes.** Who wants what, what stands in the way, what it costs. Tell their part as a scene (a
   place, a year, what they did), not a summary.
6. **Beats joined by "but" or "therefore".** List 8-12 beats as one line each. Every link between two beats must be
   "but" or "therefore", never "and then" (Parker and Stone's rule). Rewrite any "and then" link until it is
   cause or conflict. Group the beats into the 6-10 sections.
7. **A picture for every sentence.** Next to each planned sentence, note what is on screen as it is said. A
   sentence with no picture is usually a sentence with no fact: cut it.

## 3. Write the narration
- **Hook (first 1-2 sentences, under 25 words):** the misconception or a startling true fact, the title's question
  open. No greeting, no "today", no "in this video".
- **One honest, curious person talking to a friend.** Contractions. Plain words. Take a position ("that's the
  part I find wild"); say what is unknown or disputed.
- **Specific beats vague.** At least one concrete detail per section: a number compared to something everyday, a
  name, a date, a place, a sound or a sight. Never "experts say" or "scientists believe": name who, when, how much.
- **Vary the rhythm.** Sections are as long as they need, not all the same shape: a two-sentence punch, then a
  longer scene. Sentence lengths vary; most stay under 20 words (it is read aloud, one idea per sentence).
- **Show, don't announce.** Never "here's the twist", "it gets stranger", "the answer will surprise you". Just
  deliver the surprise.
- **A scene, then why it matters.** After each scene, one or two sentences of what it means, spread through the
  film (Ira Glass's anecdote-then-reflection). Never saved up as a summary at the end.
- **Jokes carry the fact.** An absurd but true comparison, an understatement, a dry aside about what someone did.
  A joke beside the content makes viewers remember less, so cut any joke that teaches nothing.
- **Technical terms:** explain each once with an everyday comparison; at most three in total.
- **Never repeat** a fact, phrase or number; after the first mention use a nickname.
- **End** with the final reveal in the last 15 seconds, the question answered in one clear line, then one spoken
  line that hands off to a related idea. No wind-down, no moral, no slogan, no "like and subscribe".
- **Facts:** use ONLY verified facts. Never invent numbers, dates, names or quotes.
- **The Short** (`shortScript`) is its own 55-90 word mini-story (`make-video/references/shorts.md` Rules 3-5): hook in the first line, one payoff, works
  without the main video (not a teaser).

### Banned: the tells of AI-written narration
Fix every one you find (sources: Wikipedia "Signs of AI writing"; Reuters Institute on AI prose):
- correcting a claim nobody made: "It's not X, it's Y", "not just X, but Y", "You'd think X. It's not."
- habitual groups of three (one is fine; a pattern is a tell);
- "serves as", "stands as", "boasts", "features" where "is" or "has" would do;
- trailing "-ing" clauses that add vague meaning: "..., highlighting / reflecting / underscoring ...";
- inflated significance: testament, pivotal, landscape, tapestry, crucial, delve, realm, intricate, showcase,
  underscore, navigate, resonate, journey, unlock;
- vague attribution: "experts say", "many believe";
- tidy endings: a moral, a "the future remains bright" summary, a slogan;
- empty sentences: if a sentence has no fact, no picture and no turn, delete it;
- identical sentence openings, and symmetrical sentence pairs;
- colons, brackets and dashes in narration (TTS reads them badly): use full stops and commas.

## 4. Competing drafts, three passes, then a cold read
0. **Competing drafts of the hard parts.** The hook (first 30 s, or a Short's first line), the midpoint turn and
   the ending decide the video, and a model's first try is its most average one. Have two fresh subagents each
   write their own version of those three parts, given only the plan, `FACTS.md` and `docs/voice.md` (not your
   draft, not each other's). Keep the best version of each part, or the best lines from all three; never average
   them. For a Short, only the hook and the last line.
1. **Overwrite, then cut.** Write the first draft 20-30% long, then cut to length: every sentence with no fact, no
   picture and no turn goes first. Cutting a full draft keeps the strongest lines; padding a thin one keeps the
   weakest.
2. **Structure pass.** Check the beat links ("but"/"therefore"), the promise in line one, the payoff late, the
   best surprise in the last 15 seconds.
3. **Ear pass.** Read every section as the narrator will say it. Fix tongue-twisters, numbers, acronyms, anything
   a TTS voice would stumble on, and any sentence you would not say out loud to a friend.
4. **Tells pass.** Go through the banned list line by line.
5. **Cold read.** Give a fresh subagent ONLY the draft, the title and this skill's sections 2-3 (not your reasoning),
   and ask it to act as a viewer ready to swipe away: score each section 1-10 "would I keep watching?", name the
   exact line where attention drops, and list every banned tell it finds. Rewrite every section under 8 and fix
   every tell, then repeat the tells pass.

## 5. Save and check
1. Write the JSON exactly in the brief's output format to `studio/episode-N/script.json` (UTF-8, nothing else in
   the file). Sections go in `beats`, each with `heading` and `narration`.
2. Run: `node --import tsx scripts/check-script.ts episode-N`
3. If it prints FAIL, fix every listed problem, save, and run it again until it prints OK.

## 6. Hand back
Tell the user, briefly: the title, the hook line, the word count and the checker result. Then tell them to press
**Script saved, continue** on the episode's page in the dashboard.
