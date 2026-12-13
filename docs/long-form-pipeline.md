# The weekly long-form pipeline (draft 1, 2026-12-13)

Decided with the user on 2026-12-13. Replaces the nightly-Short plan (`docs/nightly-shorts.md`, retired): the channel
now makes **one 8-10 minute film a week**, and every Short is **re-edited from that film**. Keeps every project rule:
the user approves at each gate and starts every upload; no AI image, video or voice *generators* make the film;
narration and characters use designed or stock voices only (never a clone of a real person).

## 1. What stays fixed

| | Decision |
|---|---|
| Output | 1 long episode a week (8-10 min, 16:9) + 7 Shorts re-edited from it (one a day) |
| Look | **Lemo-Opuscar styles**: one house style kept for at least 5 episodes in a row; **Blender** only for set pieces where a scene needs real 3D (robots, objects, a photoreal reveal). No photoreal-everywhere, no Unreal (for now) |
| Characters | robots and avatars (stylised), a recurring cast; never a realistic human face |
| Voices | **ElevenLabs** (paid plan, commercial use): one fixed narrator voice + one stock voice per recurring character, chosen once and reused. VoiceStudio: extra-language dubs (later) |
| Edit | HyperFrames (cuts on the narration, titles, sound, final render), as today |
| Machines | the Windows laptop does everything (on 10-12 h a day); the MacBook Air and Colab are optional helpers for Blender shots |
| Uploads | private, started by the user (unchanged) |

## 2. The week

| When | Step | Who | Gate |
|---|---|---|---|
| Daily 06:00 IST (cloud) | **Research**: 5-6 ideas, each with data, a title and a thumbnail concept, into a ranked idea bank | cloud scheduled task | - |
| Day 1 morning, 45-60 min | **Idea + packaging + script session**: the user picks an idea (or brings one); title and 3 thumbnail concepts are locked first; the story with characters; the full script | user + Claude | ✅ script approved |
| Day 1 | **Hooks pass**: the audience psychologist rewrites the opening and every re-hook | agent | - |
| Day 2-3 | **Scenes**: the director plans every scene and renders a still of each; a private **storyboard web page** (works on the phone) shows them with their lines | director | ✅ scenes approved (loops; the user may send Nano Banana pictures as references only) |
| Day 3 | **Pilot**: the first 30-60 s at final quality | director | ✅ pilot approved |
| Day 3-6 | **Final cut**: all voices (ElevenLabs), every scene rendered, edit, sound, checks, critics | director + kit | - |
| Day 6-7 | **Packaging + Shorts**: 3 thumbnails, title, description; 7 Shorts re-edited from the film | director + psychologist | the user watches, uploads |
| Daily, when the laptop opens | **Analytics report**: what happened, why, what to change | kit + agents | - |

## 3. The steps in detail

### 3.1 Research (daily, 06:00 IST, cloud)
The existing cloud scheduled task (`trig_01CC6c7marUKeUtrHrQ4RweN`, renamed `morning-ideas`, environment
youtube-nightly) runs `.claude/skills/make-video/references/ideas.md`: outliers and search demand (vidIQ when it has
credits; YouTube search otherwise), a crowding check (rival videos in the last 30 days), the channel's lane. Each idea
carries: the story in one line, the find (a true detail others miss), proof with numbers, rivals, **a title and a
thumbnail concept**. It updates `Drive/YouTube Factory/ideas/IDEA-BANK.md` (ranked; stale or crowded ideas drop off)
and writes `ideas/<date>.md`; the run's push notification reaches the phone. The phone control room session can
discuss and add ideas.

### 3.2 Idea, packaging and script (Day 1 morning, the user's session)
Packaging first (`references/packaging.md`): the title and 3 thumbnail concepts are agreed before the story, scored
(vidIQ when it has credits) and checked against what wins in the niche; the script must deliver that promise.
Then `references/story.md`: the story with its recurring cast, real facts as plot (every fact in `FACTS.md` with a
source), the 8-10 minute shape (cold open, acts, a re-hook every 60-90 s, a midpoint turn, the biggest reveal at the
end), written as connected sentences. idea-critic until PASS. The user's opinion or line goes in, in their words.
Gate: `STORY.md` + `script.json` approved.

### 3.3 Hooks pass (the audience psychologist)
Rewrites the first 30 seconds, every re-hook and the ending for retention, and proposes the Shorts' hooks. Changes
go back to the user only if they alter the story.

### 3.4 Scenes and the storyboard (the director)
Writes the shot list (every shot: framing, move, length, why), builds each scene in the house Opuscar style (Blender
only where a set piece needs it), renders **one still per shot**, and publishes a private storyboard page: each still
with its number, its line of narration and its notes. The user approves or asks for changes per scene, with
references if they like (their Nano Banana pictures guide the look; they never appear on screen). Repeat until every
scene is approved. Nothing is rendered in motion before this.

### 3.5 Pilot
The cold open plus the first scene, 30-60 s, at final quality (ElevenLabs voices, sound, edit). film-critic until
PASS, then the user. Gate: `film/pilot/PILOT.md` `Approved:`.

### 3.6 Final cut
Chapter by chapter, as `SKILL.md` step 6 today: voices, renders (Blender shots may go to the Mac or Colab, whole shots
only), edit, `kit film-check`, film-critic per chapter and on the whole film, `kit finish`.

### 3.7 Shorts (7 a week, re-edited, not clipped)
The audience psychologist picks the 7 strongest moments. Each is **rebuilt** for 9:16 from the film's own scenes
(re-rendered vertical, not cropped), with its own hook in the first second, its own ending that loops, at most
20-35 s; captions off-screen (`short.srt`), the long film set as its Related video. One goes out each day.

### 3.8 Daily analytics report
Each morning when the laptop opens (it is on 10-12 h a day; the YouTube sign-in lives there): views, click-through,
average view duration and the retention curve (where viewers leave, with what was on screen and said at that moment),
Shorts viewed vs swiped away, subscribers gained per video. In plain words: what happened, the likely why, and what
to change in the next idea, title, thumbnail, opening or pacing. Lessons go into the agents' knowledge files.
Needs one change: YouTube's read-only analytics permission added to the dashboard's Connect YouTube (the user
reconnects once).

## 4. The agents (permanent, in the repo)

| Agent | File | Job | Knowledge |
|---|---|---|---|
| **Director** | `.claude/agents/director.md` | the shot list, scene design, staging, camera, pacing, the storyboard, the pilot and final cut; checks every render | `docs/knowledge/directing.md` |
| **Audience psychologist** | `.claude/agents/audience-psychologist.md` | ideas' pull, packaging (title, thumbnail), the opening, re-hooks, the ending, the Shorts' hooks, reading the analytics | `docs/knowledge/audience.md` |
| idea-critic (exists) | `.claude/agents/idea-critic.md` | checks ideas, stories and scripts for slop and weak evidence | - |
| film-critic (exists) | `.claude/agents/film-critic.md` | checks pilots, chapters, films, Shorts | - |

**How they get better** (honestly: a growing, curated knowledge file each agent reads every time, not model
training):
1. **Seeded once**: each researches its craft from sources (cinematography and editing grammar, story structure;
   attention, curiosity gaps, retention, packaging, YouTube's own creator guidance) and writes its knowledge file.
2. **After every episode**: a short "what worked, what didn't" entry, tied to the review.
3. **From the numbers**: the daily analytics report adds lessons only when backed by the channel's own data
   ("retention dropped 40% at a 15-second intro: openings start mid-action").
4. **Kept lean**: a monthly pass merges duplicates and removes what the numbers contradicted (each file under
   ~400 lines).

## 5. Machines and rendering
- The laptop (RTX 3060, 6 GB) renders Opuscar scenes (headless Chrome) and Blender shots. Opuscar renders take
  minutes per scene, so an 8-10 minute film renders in hours.
- Blender shots can be shared: a job file per shot in `Drive/YouTube Factory/render/<episode>/jobs/`; a small worker
  script on the laptop, the Mac (Drive for desktop + Blender 5.2.5) or Colab (a notebook the user opens) takes the next
  shot, renders it whole and writes the frames back. Never one shot split across machines.
- Measured 2026-12-13: a photoreal Cycles frame at maximum quality took 2-3 min on the 3060, so photoreal Blender is
  kept to short set pieces (hero stills with movement layered on top where possible).

## 6. Retired
- The nightly Short task becomes the 06:00 research task; `references/night.md`, `docs/nightly-shorts.md` and
  `kit morning` / `kit merge` / `kit timing` are removed (the Short is no longer made at night).
- The phone control room session stays: ideas, status, changes.

## 7. Build order
1. The two agents + their seeded knowledge files (research).
2. `SKILL.md`: the new weekly flow and gates; packaging first; the storyboard step; Shorts re-edited from the film.
3. The storyboard page (a private artifact per episode, published from the shot stills).
4. ElevenLabs in the kit (narrator + character voices, word timings), replacing VoiceStudio narration.
5. The daily analytics report (`kit report`) + the analytics permission.
6. The 06:00 research task (the existing scheduled task, re-pointed) + the idea bank in Drive.
7. Retire the nightly pieces.
8. Later: `kit finish` and the uploader handling all 7 Shorts (today: one, `final/short.mp4`); the shared Blender
   render worker (Mac, Colab); extra-language audio tracks (VoiceStudio dubbing).

## 8. Open decisions (the user's)
- The recurring cast (which robots or avatars, how many) and the house Opuscar style: decided in the first episode's
  morning session, from style stills.
- The ElevenLabs narrator voice (from the tests: Sarah, Matilda, Lily, Chris, George; or another).
- When to add extra-language tracks.
