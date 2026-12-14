# Current pipeline audit: what Curiosaurus produces today and why it reads as "AI slop"

Local, read-only audit (2026-12-11). Sources are files on this machine; paths are relative to
`E:\YOUTUBE AUTOMATION PIPELINE\` unless absolute. Frames were extracted with ffmpeg into
`C:\Users\munta\AppData\Local\Temp\claude\s\149246302923\scratchpad\frames\` (sheet10.jpg, sheet12.jpg, sheet14.jpg,
shorts.jpg, thumbs.jpg, covers.jpg) and viewed directly. No renders, servers or uploads were run.

## 1. What has the channel made so far (topics, titles, script style, length)?

### Takeaway
Twelve episode folders in 4 days, with no through-line: tech news, pharma, consumer finance, bridge collapse, ship
grounding, school air filters, space, physics history, geology, plus one surreal AI short film. Titles have moved from
SEO-listicle ("Engineering Secrets of the Suez Blockade") to better curiosity-gap titles ("He Got $180 for a Nobel
Prize Invention"), but every script follows the same shape: question hook, mechanism, twist, ending question to the
viewer.

### Cited Findings
Episodes in `output/` (title | structure | length | narration voice era):
- ep5 "Lester Wire's 1912 Red-Green Traffic Light" | case-study | 275 words | old auto pipeline; no video.mp4 kept — `output/episode-5-*/script.json`
- ep6 "Echo Chamber" | a surreal "cartographer in a folding corridor" film from the Veo/Nano Banana "cinema" pipeline, not an explainer — `output/episode-6-echo-chamber/concept.json`
- ep7 "Why Ever Given Got Stuck: Engineering Secrets of the Suez Blockade" | mystery-reveal | 353 words — `output/episode-7-*/script.json`
- ep8 "The Hidden Flaws That Sank Genoa's Morandi Bridge" | case-study | 180 words over 12 beats — `output/episode-8-*/script.json`
- ep9 "How Classroom HEPA Filters Protect Student Health" | case-study | 327 words over 17 beats, with headings like "Part 1: The HEPA Standard", "Total Enrollment" — `output/episode-9-*/script.json`
- ep10 "How Belgium Forced Cloudflare to Pull 1.1.1.1" | mechanism-deep-dive | 376 words, 186 s — `output/episode-10-*/script.json`
- ep11 "Who Invents Generic Drug Names?" | mystery-reveal | 370 words — `output/episode-11-*/script.json`
- ep12 "Miss a Phone Payment, Lose Your Camera? Apple's New Test" | mystery-reveal | 382 words, 153 s; uploaded (private) 2026-12-10 — `output/episode-12-*/script.json`, `upload.json`
- ep13: started, abandoned (only `studio/episode-13/final`, `voice`)
- ep14 "Why It's Harder to Reach Mercury Than Pluto" | mystery-reveal | 403 words, 134 s; style "Scale Zoom Explainer"; first episode with the locked VoiceStudio narrator — `output/episode-14-*/script.json`, `studio/episode-14/voice/`
- ep15 "He Got $180 for a Nobel Prize Invention" | Short only, style "Neon Tubes" — `output/episode-15-*/script.json` (`"format": "short-only"`)
- ep16 "How They Took a Picture of a Black Hole" | Short only, style "Data Physicalization" — `output/episode-16-*/`
- ep17 "Why They Stopped Digging the Deepest Hole on Earth" | Short only, style "Thermal Camera", 41.7 s — `output/episode-17-*/UPLOAD.md`
- Uploads: ep12 and ep14 (video + Short) and ep15-17 (Shorts) have YouTube ids in `upload.json` (private). Facebook Reels for ep12, 14, 15, 16, 17 are `"state": "posted"` (public) — `output/episode-1*/posts.json`
- Every script has the same structure field: `mystery-reveal` (ep7, 11, 12, 14, 15, 16, 17) or `case-study` (ep5, 8, 9) — the `structure` key in each `script.json`
- Endings are nearly always a question to the viewer: ep10 "It makes me wonder: how many more global IP addresses will get sliced up country by country?"; ep11 "will you check the stem...?"; ep12 "Would you take that deal?"; ep14 "What will two orbiters find where only one has ever circled?" — `output/episode-1{0,1,2,4}-*/script.json`
- AI-tell phrases in older scripts: ep5 "underscoring how a simple hand-cranked device reshaped global road safety"; ep7 "the incident reshaped maritime engineering standards"; ep11 "But this isn't just a quirky linguistic game", "Here's where the system hits a twist", "aren't random gibberish—they're a carefully constructed safety code", "Learning their hidden code helps you..."; ep8/ep11 "hidden"; ep9 "crucial"; em-dashes in ep7, 8, 10, 11 (simple regex count over each `script.json`)
- ep5 narration even describes the visuals ("Animated lines trace the evolution from his wooden frame...") — `output/episode-5-*/script.json`
- ep9/ep8 open with data recitation rather than a story ("In Oakland, California, forty-four thousand eight hundred public school students head to class across ninety-two different school sites...") — `output/episode-9-*/script.json`
- The older LLM brief for ep12 invented an angle not in its own verified facts: working title "Apple's Secret App-Lock Test Almost Locked Out Millions", angle "Silent rollout triggered a class-action lawsuit that halted the feature", while none of the 7 listed facts mention a lawsuit — `studio/episode-12/BRIEF.md`. The final ep12 script dropped it.
- ep14 (Claude-written under the new /make-video rules) reads much better: short sentences, a real person (Giuseppe "Bepi" Colombo), a payoff that ties the mission name back ("He died in nineteen eighty-four, forty-two years before his namesake arrived"). It still leans on the question pattern: 9 question marks in 403 words, "So why...", "Why?", "Could anything actually stay?" — `output/episode-14-*/script.json`
- ep17 Short is tight and factual, debunks the "well to hell" myth, ends without a question — `output/episode-17-*/script.json`

### Inferences
- Topic selection is "whatever is trending" (Google Trends / Hacker News / Wikipedia most-read in the old pipeline; WebSearch + vidIQ outliers in /make-video), so there is no reason for a viewer to subscribe: the next video could be about anything. The channel kit promises "strange facts, games, science, history"; no episode is about games.
- The script quality curve is real (ep5-11 are the worst; ep14-17 are decent), but the identical question-hook / question-ending rhythm is itself a recognisable template.
- Titles from the old pipeline are keyword-stuffed SEO headlines (colon + "Engineering Secrets of", "Hidden Flaws That Sank", "How X Protect Y"), the classic AI-explainer pattern.

### Gaps
- No view/retention data was checked (would need YouTube Analytics or vidIQ, out of scope for a local read-only audit).
- ep5 and ep6 media were not viewed.

## 2. Visual style: consistent or not, and what makes frames look AI-made?

### Takeaway
The look changes completely on every episode, on purpose. Within 4 days the project went through at least 6 visual
engines, and since ep14 the procedure asks the user for a different Lemo-Opuscar style for each video. Individual
frames range from text-only cards (worst) to competent but generic flat-vector space art; the Short covers are
generated images with the telltale AI look.

### Cited Findings
- Engine history from `git log` (2026-12-08 to 12-11): Pollinations AI images + Ken Burns -> "Dark Minimalist Tech" Remotion engine -> "90s mind-bending cinema short-film pipeline with Nano Banana 3 + Veo 3.1" -> per-beat LLM-generated SVG/React animation -> "paper-style card engine (statement, flow, stat, pie...)" -> FLUX.2 klein illustrations "with a style/character anchor" -> Opuscar style per episode + HyperFrames edit.
- The make-video procedure requires a new style choice every time: "ask, every time, for every video: which Lemo-Opuscar style this film should be in" — `.claude/skills/make-video/SKILL.md` §3; same rule in `CLAUDE.md`.
- `docs/channel-safety.md` lists as a safeguard: "Palette, accent colours, layouts and transitions vary by episode"; `src/remotion/paper.tsx` picks one of 3 accent sets by hashing the palette id.
- Styles actually used: ep10 watercolour FLUX illustrations + paper cards; ep12 paper cards; ep14 "Scale Zoom Explainer" (navy flat vector); ep15 "Neon Tubes"; ep16 "Data Physicalization" (grey 3D tabletop); ep17 "Thermal Camera" (infra-red palette) — `script.json` style fields, frames viewed.
- ep12 frames (sheet12.jpg): cream paper, doodle star/squiggle/circle in the same four corners on every frame, centred handwritten phrases ("Camera icon", "Losing Maps and Safari hurts fast", "Planned expansion to other regions"), a "15+" in a hand-drawn ellipse, and a burned-in caption box at the bottom. The frame for "Camera icon" shows the words, not a camera. Text on screen duplicates the narration.
- ep10 frames (sheet10.jpg): one AI watercolour illustration of four people at a table (two have blank, featureless egg heads), a world map with US/Australia tinted, then plain text cards "Adoption Rates", "Data Rerouted Elsewhere".
- ep14 frames (sheet14.jpg): navy starfield with a wavy Milky Way band, a cute yellow cartoon satellite with an eyeball, "FIELD OF VIEW 113 million km" HUD slider, a faceless figure at a desk under a window, big two-tone headline "A slingshot, used as a brake". Clean, but the flat-vector-space look is shared by many explainer channels.
- Shorts frames (shorts.jpg): ep15 neon outlines on a wet brick street; ep16 grey 3D tabletop with drives and gauges plus a tiny "Sources:" text block on screen; ep17 thermal gradient with monospace "IR" HUD and depth labels. Each looks like a different channel.
- Old thumbnails (thumbs.jpg): ep7 and ep10 use the same dark navy template: orange tag ("THE VANISHING", "1989 MEETING"), the full title as white headline, a circular gauge with a stat ("9B ECONOMIC LOSS", "1.1.1.1"). ep12: AI watercolour bald man with glasses holding a phone, "APPS LOCKED". ep14: "Harder than Pluto?" with the cartoon satellite.
- Short covers (covers.jpg): generated with Nano Banana 3, text added in code — `studio/episode-16/PACKAGING.md` ("Picture (generated by the user with Nano Banana 3, text added afterwards in code)"). ep15 cover centres a large ornate neon glyph that represents nothing; ep16 a glowing ring over an aircraft-hold of drives; ep17 a thermal image of children leaning over a well. All three share the same bold condensed white/orange caps.
- Visual plans are now written per sentence and are specific (ep16: "A calendar flips April to November above the buried crate. Label: '7 months'") — `studio/episode-16/VISUALS.md`, `studio/episode-15/VISUALS.md`.

### Inferences
- What reads as AI-made: (a) words on screen instead of pictures (ep12 "Camera icon"); (b) decorative doodles and HUD chrome that explain nothing (corner squiggles, "FIELD OF VIEW" slider, "Diagram, not to scale"); (c) generated illustrations with blank faces and nonsense symbols (ep10 egg heads, ep15 neon glyph); (d) the stock "flat vector + navy starfield + cute satellite" vocabulary; (e) a template thumbnail that pastes the whole title (ep7/ep10).
- The anti-template strategy has backfired. Changing the whole look per episode was meant to avoid YouTube's "repetitive content" flag, but it leaves the channel with no recognisable look. Side by side, the uploads look like six different auto-generated channels, which is its own sign of mass production. A strong channel repeats its *identity* (characters, palette, type, framing) and varies the *story*.
- No recurring character or prop appears in any two episodes.

### Gaps
- Only 4 frames per main video and 2 per Short were sampled; motion quality (easing, pacing) was not judged.
- I did not open the Opuscar style library itself, so I cannot say which styles could be locked as a house style.

## 3. Narration: is the locked synthetic voice a strength or a problem?

### Takeaway
The narrator is the one consistent thing the channel has, and locking it was the right fix. The risk is that it is a
designed synthetic voice with no personality written for it, so on its own it reads as "AI narrator".

### Cited Findings
- Voice history from `git log`: Groq Orpheus TTS -> Edge Neural TTS -> Kokoro ("Narrate with the engine's default voice by default") -> VoiceStudio profile `71a4ba00` ("Episode narrator", a designed voice), locked to one take — `CLAUDE.md`, `.claude/skills/make-video/SKILL.md` §4.
- The skill notes an unlocked designed profile "is re-imagined on every call and each section comes out as a different person", and that one take "once ended with an invented 'Thanks.'" — SKILL.md §4.
- ep14 has per-section WAVs plus `voice-candidates/`; ep17 has 3 takes plus slowed variants — `studio/episode-14/`, `studio/episode-17/voice/`.
- Descriptions disclose it: "Narrated with a synthetic designed voice (not a real person's), animated entirely in code, with an original score" — `output/episode-17-*/description.txt`; `alteredOrSyntheticDisclosure` in `youtube.json`.
- Episodes before ep14 used different engines, so the earliest uploads do not share a voice with the later ones.

### Inferences
- Keep the locked voice; it is the only cross-episode constant. To stop it reading as generic TTS it needs a written persona (catchphrase, point of view, recurring sign-off), not a new engine.
- The channel's own docs say Kokoro is "flat"; any fallback to it would undo the consistency.

### Gaps
- I did not listen to the audio, so tone, pacing and naturalness were not judged by ear.

## 4. Branding: what exists and is it consistent?

### Takeaway
There is a name (Curiosaurus), a slogan ("Curious about everything"), a tidy "field notebook" palette and two
handwriting fonts, but no mascot was ever drawn, and none of it appears in the videos since ep12.

### Cited Findings
- Name and positioning: "Curiosaurus", slogan "Curious about everything"; "Short, hand-drawn videos that answer questions you didn't know you had: strange facts, games, science, history, and the real stories behind the news" — `data/channel-kit/description.txt`, `data/channel-kit/facebook-page/FACEBOOK-PAGE.md`.
- No dinosaur mascot exists as art: the logo is "A big hand-drawn question mark with a yellow sparkle on a cream circle, on a blue background" (FACEBOOK-PAGE.md alt text); the only dinosaur is the 🦕 emoji in the Facebook bio and welcome post. A grep for "mascot/dinosaur" finds nothing outside `scripts/facebook-page-kit.ts` and tests.
- Avatar options: question mark + sparkle, and magnifier with a "?" — `data/channel-kit/avatar-preview.png`.
- Banner: cream paper, "Curious about everything" with "everything" in a blue tilted label, 8 round icon badges (flask, sparkles, lightbulb, gamepad, rocket, globe, magnifier, museum) and corner doodles — `data/channel-kit/banner.png`. These are generic line icons.
- Fonts: Patrick Hand (body) and Gaegu Bold (headlines), Google Fonts — `src/remotion/paper.tsx` lines 3-26.
- Colours: paper `#f6f0e0`, paper dark `#e9dfc4`, ink `#1f2933`, soft ink `#52606d`; accents `#4361ee` blue, `#e4572e` orange-red, `#e8b339` yellow, `#15877c` teal, `#6a4c93` purple — `src/remotion/paper.tsx` lines 28-37.
- Also present: `watermark.png`, `banner-guides.png`, Facebook `cover.png`, `profile-picture.png`, `welcome-post.png` — `data/channel-kit/`.
- The project's own identity statement contradicts the channel kit: "a trusted explainer channel on whatever is trending right now (tech, science, engineering, space, infrastructure, economics)" — `docs/project-context.md`; the kit says "hand-drawn ... games, science, history".

### Inferences
- The "-saurus" name sets up a dinosaur character that never shows up; the brand is a question mark, which every curiosity channel uses.
- The notebook palette/fonts are coherent, but Patrick Hand + Gaegu + lucide icons on cream is a common "friendly AI explainer" look, and it disappeared from the videos as soon as Opuscar styles took over (ep14+). The banner promises hand-drawn videos; ep15-17 are neon, 3D tabletop and thermal.

### Gaps
- I did not check what is currently live on the YouTube channel page (banner/avatar may differ from the local files).

## 5. What to keep and what to throw away

### Takeaway
Keep the production machinery and the research/voice discipline; throw away the per-episode style roulette, text
cards, generated-image covers, the trending-anything topic feed and the empty mascot promise.

### Cited Findings (what exists and works)
- Episode kit: `new -> check -> voice -> finish -> upload` with QC (length, -14 LUFS, stock phrases, sources, originality vs earlier episodes) — `CLAUDE.md`, `src/kit.ts`, `output/episode-17-*/qc.json`.
- Fact discipline: each description lists real sources (ep17: Wikipedia x2, Skeptoid, ZME Science) and a "How this video was made" line — `output/episode-17-*/description.txt`.
- Packaging-first process with written thumbnail-text rules ("does not repeat or paraphrase the title", "does not give the answer away") — SKILL.md §1b; `studio/episode-16/PACKAGING.md`.
- Per-sentence visual plans in `VISUALS.md` and "show it as it is said" animation bar — SKILL.md §5.
- Publishing dashboard with per-platform upload, posting records and resume-safe ids — `CLAUDE.md`.
- Locked narrator voice (`71a4ba00`) — SKILL.md §4.

### Inferences
Keep:
- The kit, QC, dashboard and upload records (pure infrastructure, style-agnostic).
- The locked narrator, plus a written persona for it.
- The research/sources rule, packaging-first rule, thumbnail-text rules, VISUALS.md per-sentence planning.
- Possibly the name "Curiosaurus", but only if the rebrand actually draws the dinosaur and makes it the on-screen host; otherwise rename.
- The best-performing story shapes: a real person + a surprising number + a myth corrected (ep14 Colombo, ep15 Nakamura, ep17 Kola).

Throw away or change:
- "A new Opuscar style every video" and per-episode palette hashing: replace with one locked house style, recurring character(s) and recurring props; vary only story and set dressing.
- Text-card scenes and on-screen sentences that repeat the narration (ep12), corner doodles and decorative HUD chrome.
- AI-generated covers/illustrations (Nano Banana / FLUX): blank faces, nonsense glyphs. If generated art stays, it must be anchored to the drawn house character and checked frame by frame.
- The dark gauge thumbnail template that repeats the full title (ep7, ep10).
- Trending-anything topics: pick a narrow lane the brand can own (the strongest material so far is space/engineering/science stories with a human at the centre).
- The always-a-question ending and the "So why...? / Why? / But..." rhythm.
- The generic icon-badge banner and the question-mark avatar if a mascot is introduced.
- Old uploads that do not fit the new look (ep6 surreal film, ep9 HEPA, ep5) should not be published.

### Gaps
- Which Opuscar styles can be extended with a recurring character was not checked.
- No audience data to say which of the 5 published Shorts/videos did best.

---
Not checked: audio by ear, motion/pacing in full playback, live channel pages, analytics. `.env` was not read.
