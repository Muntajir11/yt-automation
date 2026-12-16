# Next steps: quality, script and speed (2026-12-12)

About 15 minutes of research in three parallel threads (script craft, Blender on two machines, YouTube money and
demand), plus a check of our own scripts and a render-speed test on the RTX 3060. Sources are linked at the end.

## The short answer

1. **Keep long-form at 8-10 minutes.** I suggested 5-6 minutes last time; the data says no. From 1 Feb 2027 new
   channels need **8,000 watch hours** (or 20M Shorts views in 90 days) to join the Partner Program, mid-roll ads
   need **8+ minutes**, and 3-5 minute videos have the weakest engagement in the data. Long-form watch time is our
   only realistic way into the Partner Program; Shorts are for discovery (they also stop earning anything from
   Feb 2027 unless a channel has 10M Shorts views in 90 days).
2. **Speed of production is the number that matters most after quality.** In vidIQ's data, 30.8% of channels that
   posted 52+ videos in a year reached 1,000 subscribers, against 8.7% at 12-51 videos and 1.9% under 12. So the goal
   is one strong long video a week plus Shorts at roughly 25-40% of uploads. That only works with a reusable scene
   library and a faster writing process.
3. **Rendering is not the bottleneck; building and writing are.** The Mac M5 and the 3060 are equal in Blender's
   own benchmark, and a heavy scene renders at about 1 s a frame. Fix the script process first, then build the
   scene library.

## 1. The script: what is wrong with ours, and what works

**Our own scripts.** Mercury (our best Short, 1.1K views) has a strong story (Colombo's 1970 idea, the mission named
after him), but **7 of its 8 sections end on a question** ("Why?", "So how do you hit the brakes in empty
space?"). That is the most recognisable AI habit; the kit now fails it, but it shows the model's default. The black
hole Short (4 views) is actually well written: it failed on topic crowding, not on writing. So: the topic decides
whether anyone sees it; the script decides whether they stay.

**What the research says works, ranked by what an agent can actually do:**

| # | Technique | Source | How we apply it |
|---|---|---|---|
| 1 | **Examples of the voice, not rules.** Few-shot examples beat rule lists by a wide margin for style; the prompting method mattered more than model size. Telling a model "don't use em dashes" does not work (12 models kept using them); strip them in code. | arxiv 2509.24930, 2603.27006 | A `voice.md` with 30-50 real lines in our narrator's voice, each paired with the flat AI version. The kit already fails dashes and colons. |
| 2 | **The detail goes in at the planning stage.** An edited generic draft stays generic (post-edited AI text stayed closer to AI style than to the human's). | ACL 2026 long 2030 | A **source file before any writing**: 20-40 raw pieces from primary sources (quotes, logs, letters, numbers, failed attempts), plus transcripts of the top 10 videos so we know what everyone already says. The script must use at least 5 real quotes or document lines and 3 details none of the top videos has. |
| 3 | **Beats joined by "but" or "therefore", never "and then"**; pace by new problems, not by fast editing. | Parker & Stone; George Blackman | Outline as a beat list; a check rejects any "and then" link and any beat that opens no new question. |
| 4 | **Confirm the click in ~7 s, open a loop by ~15 s, say where it ends.** About 55% of viewers leave within 60 s; 5-10 minute videos average about 31.5% retained (second-hand data). | transcript of Galloway/DiGiovanni/Joseph talks; Retention Rabbit via Stripo | First line shows the thumbnail's promise; the central question and the end point by 15 s. |
| 5 | **Planned re-hooks** at about 2:30, 5:00 and 7:30, each closing one question and opening a bigger one. | MrBeast production memo | Already in our story shape; make the times explicit in the beat list. |
| 6 | **Anecdote, then reflection** (Ira Glass): every scene is followed by one or two sentences of why it matters, spread through the film, never a summary at the end. | This American Life | Add to the writing rules. |
| 7 | **Many drafts, then cut 20-30%**, as separate passes (structure, cut, line edit), not regenerate-everything. Kurzgesagt about 12 drafts; CGP Grey 30-50. | kurzgesagt.org, cgpgrey substack | Draft long, cut to length; one pass per job. |
| 8 | **Read it aloud.** CGP Grey reads every script about a dozen times. | Cortex podcast | Render each draft section with the narrator and listen for stumbles and sameness. |
| 9 | **Edit against a list of known AI flaws** (clichés, unnecessary exposition, and five more categories): writer-edited text beat model-edited text, which beat unedited text. | Chakrabarty et al., arxiv 2409.14509 | One line-edit pass per category. |
| 10 | **Plan, then write, with separate agents; critics that cannot see each other or the draft's history.** Agents that talk to each other converge on the same ideas; a model grading its own work just gets more fluent. | Agents' Room (ICLR 2025); arxiv 2402.11436, 2601.08003 | Our critics already see only the files; add two competing drafts of the cold open, midpoint and ending, written blind, and keep the best lines. |

**Humor:** no published process exists for the funny explainer channels. The learning research says a joke that is
off-topic hurts what viewers remember (about two-thirds of studies). So the rule is: **the joke carries the fact**
(an absurd but true comparison, understatement, the narrator's aside), never a joke beside the content.

**What does not work:** rule lists alone, banning em dashes in the prompt, a model judging its own draft, critics
that see each other's notes, taking the first plot the model produces (LLM plots repeat the same patterns; generate
several beat structures and reject the obvious one), and trusting non-expert or model ratings of "creativity".

## 2. The film: Blender on two machines

**Speed, measured and benchmarked:**
- Blender's own benchmark (5.2, Cycles GPU, median): **RTX 3060 Laptop (OptiX) 1964, Apple M5 10-core 1983.** Equal,
  so a 50/50 split is right. (If the Mac is a MacBook Air, it slows under long renders: give it less.) Always OptiX
  on the 3060: CUDA scores about half.
- My test on the 3060 today: **3,000 objects with fog, raytracing, depth of field and motion blur at 1080p: about
  0.9-1.1 s a frame** in EEVEE (0.6-0.8 s without raytracing). A 9-minute film at 24 fps with Blender on 60% of the
  screen is about 7,800 frames: about **2 hours on one machine, about 1 hour on both**. Render is not the problem.

**Two machines, simplest first:**
1. Keep shot scripts and the house-style library in a folder synced with Syncthing (free), relative paths only.
2. Give each machine whole shots (never split one shot: Metal and OptiX could differ slightly), rendering to its own
   output folder; Syncthing brings the PNGs back. Control the Mac over SSH or run Claude Code there too.
3. Flamenco (Blender's free render farm) only later: it needs a real network share (SMB, mounted as a drive letter
   on Windows); it explicitly does not support Syncthing.

**Settings that matter (Blender 5.x manual and release notes):**
- EEVEE raytracing is the biggest optional cost; off it uses light probes, which the manual calls more stable. If on:
  screen-trace at half or quarter resolution.
- Volumetric shadows are very expensive; lower shadow resolution and keep the shadow pool small on the 6 GB card.
- Blender 5.2 makes instancing-heavy scenes up to 2x faster: build crowds, rocks and debris as instances.
- The 5.x compositor has built-in film grain (Sensor Noise), vignette, chromatic aberration, split toning and sun
  beams, and a compositor setup can be saved and reused across files: **one house grade for every shot**.
- No official toon/NPR engine yet; line art is slow unless baked (up to 5x faster baked).

**A house-style library:** one `house_style.blend` with the shared materials, node groups and compositor grade,
appended by name in every shot script (`bpy.data.libraries.load`), with a check that each name was found.

**Asset licences: one correction.** I said Quaternius is CC0 last time. **Since 28 Aug 2026 it has its own licence
(QAL v1.0):** free commercial use, no credit needed, but the models cannot be redistributed as assets. Fine for our
videos; older packs listed as CC0 on OpenGameArt keep CC0. Poly Haven, ambientCG and Kenney are CC0 (Poly Haven's
API wants a unique User-Agent and a visible credit when the live API is used).

**Headless scripting pitfalls:** `bpy.ops` often fails in background mode; use `bpy.data`, or `.poll()` plus
`context.temp_override(...)`. Our shot template already uses the data API and stops on any error.

## 3. Policy and disclosure (no change needed, two notes)

- The July 2025/2026 "inauthentic content" wording targets templated, mass-produced or emotionally manipulative
  content and AI personas posing as experts on health, legal, financial or political topics. Series with a shared
  format are allowed when each video has its own story. Reviewers look at the main theme, the most viewed and newest
  videos, metadata and the About page.
- The altered-content label is needed only for realistic synthetic content; clearly animated films do not need it.
  A designed, non-impersonating narrator voice is not addressed directly (most likely no label; uncertain).
- Enforcement in January 2026 removed at least 16-18 "AI slop" channels.

## 4. What I recommend we do next, in order

1. **Script room** (biggest gain, no new tools): source file before writing, `voice.md` with paired examples, beat
   list with "but/therefore", two blind competing drafts of the hard parts, one edit pass per AI-flaw category,
   a read-aloud pass with the narrator. Update `story.md`, `write-script` and the idea-critic.
2. **Scene library and house look**: lock one Blender look for at least 5 episodes; `house_style.blend` (materials,
   grade, lighting rigs); restyle every imported asset into it; a licence row for each.
3. **Two-machine rendering**: Syncthing folder, whole shots per machine, one timing test of the same shot on the Mac.
4. **Cadence**: one long episode a week (8-10 minutes) plus 1-2 Shorts cut from it; track production hours per
   episode in `docs/channel.md` so we see the library paying off.
5. **Later**: Flamenco, more voices (cast file), the Research tab's outlier data if YouTube gives us access.

## Not verified

Retention Rabbit's numbers and the MrBeast memo are second-hand; EEVEE on the M5 is unmeasured (only Cycles is
benchmarked); Metal vs OptiX look differences are unverified; mid-roll revenue lift (+50% to 2x) is an estimate;
the length and frequency data are correlations, not proof.

## Sources

- YouTube Partner Program: https://support.google.com/youtube/answer/72851 ; 2027 changes:
  https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/
- Mid-rolls: https://support.google.com/youtube/answer/6175006 ; vidIQ: https://vidiq.com/blog/post/youtube-8-minute-mid-roll-ads/
- RPM by niche (AIR, May 2025-May 2026): https://air.io/en/air-data-findings/which-youtube-niche-makes-the-most-money-in-2026-ranked-by-real-rpm-and-cpm
- Inauthentic content: https://support.google.com/youtube/answer/1311392 ; July 2026 update: https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/
- Altered content label: https://support.google.com/youtube/answer/14328491
- Upload frequency and 1,000 subscribers: https://vidiq.com/research/youtube-uploads-1000-subscribers/ ; https://vidiq.com/research/youtube-upload-frequency-study/
- Shorts and long-form mix: https://air.io/en/audience-growth/do-youtube-shorts-help-your-long-form-videos-grow-data-from-18000-channels
- Video length: https://air.io/en/audience-growth/ideal-youtube-video-length-by-niche-data-from-18000-channels
- Few-shot style imitation: https://arxiv.org/pdf/2509.24930v1 ; em dashes: https://arxiv.org/abs/2603.27006
- AI writing flaws taxonomy: https://arxiv.org/abs/2409.14509 ; Agents' Room: https://arxiv.org/abs/2410.02603v2
- Self-bias: https://arxiv.org/abs/2402.11436 ; critic convergence: https://arxiv.org/html/2601.08003v1
- Post-edited AI text stays AI-like: https://aclanthology.org/2026.acl-long.2030.pdf
- But/therefore: https://www.cheatsheet.com/entertainment/south-park-trey-parker-and-matt-stone-1-rule.html/
- Hooks and pacing talk transcript: https://thetranscriptdesk.substack.com/p/the-youtube-playbook-in-37-minutes
- Ira Glass: https://www.thisamericanlife.org/extras/ira-glass-on-storytelling ; Kurzgesagt: https://kurzgesagt.org/youtube/
- CGP Grey drafts: https://cgpgrey.substack.com/p/iteration
- Blender Open Data: https://opendata.blender.org ; Flamenco storage: https://flamenco.blender.org/usage/shared-storage/
- EEVEE settings: https://docs.blender.org/manual/en/latest/render/eevee/render_settings/raytracing.html ;
  5.2 release notes: https://developer.blender.org/docs/release_notes/5.2/eevee/
- Compositor 5.0: https://developer.blender.org/docs/release_notes/5.0/compositor/
- Quaternius licence: https://quaternius.com/license.html ; Poly Haven API: https://polyhaven.com/our-api
