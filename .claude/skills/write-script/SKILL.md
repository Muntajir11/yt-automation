---
name: write-script
description: Writes the narration script for a YouTube Factory episode in studio mode. Use when the user says "/write-script episode-12", "write the script for episode 12", or similar. Reads studio/episode-N/BRIEF.md, writes a story-driven, hook-first script, checks it with the pipeline's own checker and saves studio/episode-N/script.json.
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

## 2. Plan before writing (keep this in your head or a scratch note, not in the file)
1. **The one question** the whole video withholds until near the end, and **the payoff** that answers it. The hook
   raises the question; it must NOT give the answer away.
2. **Shock-score the facts** (1-100: how many viewers would NOT know this?). Build on the 80+ ones. Put your
   second-best surprise early and the best one late.
3. **Protagonist and stakes.** Who wants what, what stands in the way, what it costs. A concrete "you" counts.
4. **Outline 6-10 sections.** Each section answers the question the previous one raised and ends by raising a
   new, bigger one (an open loop the next section closes). Mark where the twist lands: the moment the obvious
   explanation turns out to be wrong. It must be a real reversal from the facts, not an announced one.

## 3. Write the narration
- **Hook (first 1-2 sentences, under 25 words):** drop into a specific moment or a startling true fact, and open
  the question. No greeting, no "today", no "in this video".
- **Talk like one curious, honest person to a friend.** Contractions. Short punchy lines mixed with longer ones.
  Concrete nouns, names, places, numbers compared to everyday things. Say what is uncertain or disputed.
- **Show, don't announce.** Never say "here's the twist", "it gets stranger", "the answer will surprise you".
  Just deliver the surprise.
- **Explain any technical term once with an everyday comparison.** At most three technical terms in total.
- **Never repeat** a fact, phrase or number; after the first mention use a nickname.
- **End** by answering the question in one clear line, then one concrete thought or real open question.
  No moral, no slogan, no "like and subscribe".
- **Facts:** use ONLY the verified facts in the brief. Never invent numbers, dates, names or quotes.
- **The Short** (`shortScript`) is its own 65-110 word mini-story on the brief's Short angle: hook in the first
  line, one payoff, works without the main video.

## 4. Be your own toughest viewer
Read the draft as someone who is ready to swipe away. For every section score 1-10 "would I keep watching?" and
name the exact line where attention drops. Rewrite every section under 8. Then do one pass for AI tells: empty
words (unlock, journey, delve, testament, landscape), symmetrical lists of three, "not just X, but Y", hedging,
and identical sentence openings.

## 5. Save and check
1. Write the JSON exactly in the brief's output format to `studio/episode-N/script.json` (UTF-8, nothing else in
   the file). Sections go in `beats`, each with `heading` and `narration`.
2. Run: `node --import tsx scripts/check-script.ts episode-N`
3. If it prints FAIL, fix every listed problem, save, and run it again until it prints OK.

## 6. Hand back
Tell the user, briefly: the title, the hook line, the word count and the checker result. Then tell them to press
**Script saved, continue** on the episode's page in the dashboard.
