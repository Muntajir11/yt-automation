# Hands-off /make-video: design (draft 2, 2026-12-12)

Draft 1 was reviewed by two independent reviewers (simplicity, implementation readiness); their fixes are folded in.

## Goal

The user spends two short moments on a video and nothing else:

1. **The brief**: a chat (30-60 min for a long video, a few minutes for a Short): idea, feeling, references,
   pictures. Claude asks all its questions here.
2. **The pilot**: watch, then "approved" or "change X". Loops until approved.

Everything else runs in the background over 2-3 days, survives shutdowns, and ends with a notification and a finished
upload folder. The user still watches the result and runs the upload (unchanged project rule).

**Quality is not traded for this.** The critics, `kit check`, `kit film-check` and the approved pilot as the standard
all stay; film-critic now checks **every** chapter (today: every third). What goes away is waiting for the user
between steps.

Non-goals: daily long episodes, automatic uploads, cloud runs (Blender, the 3060, VoiceStudio are local), a second
machine in charge.

## One pipeline, two formats

**One pipeline.** `/make-video` already handles both: `"format": "short"` in `script.json` makes an episode a Short.
Brief, research, facts, voice, critics, resume, notifications and finish are shared; only the step list and lengths
differ. Two pipelines would mean every fix made twice and two drifting rule sets.

| | Long episode | Short |
|---|---|---|
| Brief | 30-60 min chat | a few minutes: the topic, or a picked line from `studio/SHORTS-QUEUE.md`, plus the week's style |
| Pilot | 30-60 s of the real film (the user, 2026-12-12) | first 10-15 s of the Short, one version (the user, 2026-12-12) |
| After pilot approval | full film + its own Short + 3 thumbnails | the rest of the Short |
| Time | pilot ~4-6 h after the brief; film 2-3 days | pilot ~2 h; done same day |

The user says "a video on X" or "a Short on X"; Claude writes the format into the brief.

## The flow

```
brief chat (user) -> BRIEF.md + references/ -> [background] research, find, facts, story, script, critics,
pilot voice, WORLD.md, pilot -> notify "pilot ready" -> user: "/make-video N approved" or "... change ..."
-> [background] rest of voice, sets, shots, renders, edit per chapter, critic per chapter, film joined from
chapters, Short, thumbnails, youtube.json, kit finish -> notify "episode N ready" -> user watches, uploads
```

### 1. Brief (the only Q&A)

"I want a video on ..." / "a Short on ..." / `/make-video brief`. Claude:
- lets the user dump everything, then asks in **one round** what is missing: format, angle, audience, feeling, the
  Opuscar style (recommends one; says at once if it cannot be edited in HyperFrames), what to avoid, examples they
  like, their own opinion or line.
- runs a quick data check (vidIQ search demand, crowding) and says plainly if the topic is weak; the user decides.
- saves pictures to `studio/episode-N/references/` and writes `BRIEF.md`: format, topic, angle, style, must-have,
  must-avoid, the user's own words, reference list (file + what it is for). After the user confirms the summary:
  `Brief approved: <date>`.
- then starts the first background run itself (takes the lock, below), so nothing waits for the hourly task.

This replaces today's gates 1 (idea) and 2 (story and style). The story is not shown for approval: idea-critic is its
gate, and the pilot shows its opening. If the user wants to read the story too, that is an optional third touchpoint.

### 2. Background work (no questions)

Today's steps 2-5 without stopping before the pilot. What Claude would have asked, it decides and writes to
`DECISIONS.md` (decision, why, the alternative), read by the user with the pilot; decisions after the pilot go in its
"After the pilot" section, read with the finished film.

**Critic gates replace user gates**: story, script, pilot and every chapter must PASS their critic. Each verdict is
saved as `critic/<piece>-<n>.md` (PASS/FAIL plus fixes), so a fresh run can count them. The third FAIL on one piece
writes `STUCK.md` (step, reason, what was tried) and notifies the user.

### 3. Pilot (the second touchpoint)

Built as today (`references/pilot.md`), at the length above, one version. When film-critic passes it: SendUserFile
plus PushNotification "Episode N pilot ready". The episode now waits: `pilot.mp4` exists and `PILOT.md` has no
`Approved:` line and no open change request.

**The reply rule.** In any session the user writes `/make-video N approved` or `/make-video N change <what>`
(plain words naming the episode work too). That session writes into `film/pilot/PILOT.md`:
- `Approved: <date>` plus the binding decisions, or
- `Change requested: <date>: <text>`; when the pilot is rebuilt and passes again, `Change done: <date>`.

then takes the lock and starts work at once. A change request with no `Change done` sends resume back to the pilot.
A reply typed into a phone notification does not reach the episode; replies go into a session.

**Un-sticking**: the user reads `STUCK.md`, answers in a session ("try X" / "skip it"); that session deletes
`STUCK.md` and continues.

### 4. Full film (background, as long as it takes)

Today's steps 4 (rest of voice), 6, 7:
- Chapter by chapter (one HyperFrames sub-composition per script section): render, `kit film-check`, film-critic
  against the approved pilot, before the chapter counts as done.
- `final/video.mp4` is **joined from the passed chapter renders** (ffmpeg concat) plus one final audio pass, not one
  10-minute render, so a shutdown never loses the whole film.
- Ends with `kit finish N` and PushNotification "Episode N ready: video, Short, 3 thumbnails". Never `kit upload`.

## Resuming after a shutdown

### The files decide; `kit progress N` reads them

No second copy of state. A new command, `npm run kit -- progress N`, works out from the files which steps are done,
which one is next, and whether the episode is waiting on the user or stuck, and prints it (the user can run it too).
It reuses `checkEpisode`, `findRecordings`, `mediaDurationSec` and `filmCheck` in `src/kit.ts`, with tests in
`test/kit.test.ts`. Step 0 of the skill calls it instead of today's hand-written chain (which looks for `IDEAS.md` /
`STORY.md` approvals that hands-off episodes no longer have).

| Step | Format | Done when | Deleted before a redo |
|---|---|---|---|
| brief | both | `BRIEF.md` has `Brief approved:` | - |
| story | both | `STORY.md` exists and newest `critic/story-*.md` is PASS | - |
| script | both | `kit check N` OK, `FACTS.md`, `VISUALS.md`, newest `critic/script-*.md` PASS | - |
| voice-pilot | both | every pilot section has `voice/section-NN.wav` | `voice/takes/*.tmp` |
| pilot | both | `film/pilot/pilot.mp4`, its `-check.json` has no FAIL, newest `critic/pilot-*.md` PASS, no open change request | - |
| approval | both | `PILOT.md` has `Approved:` (waiting on the user otherwise) | - |
| voice | both | `audio/voice.json` exists (after `kit voice N --recorded`) | `voice/takes/*.tmp` |
| chNN-shots | long | every Blender shot's frames complete (below) | empty or unreadable frames |
| chNN | long | `film/edit/renders/chNN.mp4`, `-check.json` no FAIL, newest `critic/chNN-*.md` PASS | partial `chNN.mp4` |
| film | long | `final/video.mp4`, `-check.json` no FAIL, `critic/film-*.md` PASS | - |
| short | both | `final/short.mp4`, `-check.json` no FAIL, `critic/short-*.md` PASS | - |
| thumbnails | long | `final/thumbnail.jpg`, `-b`, `-c` | - |
| finish | both | `finish.json` | - |

Waiting / stuck: `STUCK.md` exists -> stuck; approval not done but pilot done -> waiting on the user. Both are
skipped by background runs.

### Every step can restart

- **Blender** (`blender/shot_template.py`): `use_overwrite = False`, `use_placeholder = True`; at the start of
  `render()` delete any `frame_*.png` that is empty or will not load (a power cut leaves an empty placeholder or a
  half-written PNG); write `<out>/shot.json` with `{start, end}`. A shot is complete when every frame from start to
  end exists, is non-empty and loads. The ESTIMATE line counts only frames actually rendered.
- **HyperFrames**: one render per chapter (1-2 min of film), written to a temporary name and renamed when done; a
  shutdown loses at most one chapter render.
- **Voice**: takes go to `voice/takes/section-NN-<seed>.wav` (written as `.tmp`, then renamed); only the take that
  passed the word check is copied to `voice/section-NN.wav`. That file existing means the section is done;
  `findRecordings` already lists the missing ones.
- **film-check**: `kit film-check` also writes `<name>-check.json` (its FAIL and LOOK list) beside the contact sheet,
  so a fresh run can trust a past check.
- **Text steps** (story, script, `youtube.json`): redone from the start when not done.

### The lock: one worker at a time

`studio/RUNNING.lock` (episode, step, session started, last heartbeat). **Every** session doing pipeline work takes
it: the hourly run, the brief session, a reply session.
- The working session rewrites the heartbeat every 5 minutes, including while it waits on a background render.
- A lock is stale when its heartbeat is over 20 minutes old **and** no `blender.exe`, `ffmpeg.exe` or HyperFrames
  render process is running (`tasklist`). If such a process is running, the new run waits for it instead of
  starting the same render again.
- Several runnable episodes: the lowest N first.

### The hourly resume task

One local scheduled task in the Claude app, `make-video-resume`, cron `0 * * * *`. App behaviour: it runs while the app
is open and the PC awake; if the app was closed when due, it runs on next launch. Each run starts fresh, so its
prompt is self-contained:

1. `kit progress` for every unfinished episode; skip waiting and stuck ones; if none, end.
2. Take the lock (rules above); if it is held, end.
3. **Re-read before any work**: `docs/channel.md`, `BRIEF.md`, `DECISIONS.md`, `WORLD.md`, `PILOT.md`'s binding
   decisions, the next step's guide in `references/`, and the newest critic file for the piece. A fresh run has no
   memory, so the look and the decisions come from these files.
4. Keep the PC awake (`request_keep_awake`, session_idle) and continue from the next step.
5. On finish, stuck or pilot ready: notify, delete the lock.

A crash or power cut leaves the lock, which goes stale; Claude's usage limits end the run the same way, and a later
hourly run continues.

**Safety net for prompts**: a scheduled run cannot see that a permission prompt is about to appear, and a prompt
nobody answers just hangs. So the next run treats a step whose lock has a fresh heartbeat but no progress for 2 hours
as stuck: it writes `STUCK.md` and notifies. Which permission mode a scheduled task runs in is checked when it is set
up (change 4).

### What the user does

Shut down whenever. Open the app after boot; work restarts within the hour. A closed lid sleeps the laptop, so keep it
open while it should work.

## Permissions: no prompts at 3 a.m.

Merged into the existing `.claude/settings.json` (it has only `enabledPlugins` today). Literal rules, not blanket
bypass:
- allow: `Bash(npm run kit:*)`, `Bash(npx hyperframes:*)`, `Bash("C:\Program Files\Blender Foundation\Blender 5.2\blender.exe":*)`,
  `Bash(ffmpeg:*)`, `Bash(ffprobe:*)`, `Bash(python studio/episode-*/film/main/narrate.py)`, `Bash(tasklist:*)`,
  `Write(studio/**)`, `Edit(studio/**)`, `mcp__voicestudio__*`, `mcp__earshot__*`, the named vidIQ research and
  scoring tools (`vidiq_keyword_research`, `vidiq_outliers`, `vidiq_youtube_search`, `vidiq_video_transcript`,
  `vidiq_score_title`, `vidiq_score_thumbnail`, ...), `Agent`, `SendUserFile`, `PushNotification`,
  `mcp__ccd_host__request_keep_awake`.
- deny: `Bash(npm run kit -- upload:*)`, the vidIQ `generate_*`, `image_generate`, `voiceover_generate` tools, any
  publish/post tool.

The exact list is finalised by running one hands-off Short and adding only what it actually needed.

## Changes to make (in order)

1. **Skill and rule text** (pilot lengths and gates change in many places):
   - `SKILL.md`: frontmatter description; step 0 (calls `kit progress`); new brief step replacing steps 1-2 and the
     style question; `DECISIONS.md`; critic files and `STUCK.md`; the reply rule; pilot lengths per format; every
     chapter to film-critic; film joined from chapters; the Short section (brief from the queue, pilot = first
     10-15 s); "Rules that always hold" (three gates -> two; style asked in the brief).
   - `references/pilot.md`, `references/qc.md` (render budget: pilot), `references/story.md` (pilot length).
   - `CLAUDE.md`: "Three gates" paragraph and "approves the story" -> two touchpoints.
2. **Code**: `kit progress N` (+ tests); `kit film-check` writes `-check.json`; `shot_template.py` restart settings,
   broken-frame cleanup and `shot.json`; narrate takes to `voice/takes/` with tmp-rename. `npm test` and
   `npx tsc --noEmit` clean.
3. **Permissions** in `.claude/settings.json`.
4. **The scheduled task** `make-video-resume`; check its permission mode and keep-awake on a real run.
5. **Test**: one Short end to end hands-off, including pulling the plug mid-render and mid-voice, and a pilot change
   request.
6. Then the first long episode, with the user checking `kit progress` once a day.

## Separate, after the Windows-only test passes

Discussed in the same conversation but not needed for hands-off resume; each gets decided on its own:
- **The Mac (MacBook Air M5)** as render helper: about a third of the shots, the shorter ones, whole shots only, its
  assignment in `film/RENDER-PLAN.md`; unreachable Mac -> its shots go to the 3060. Setup:
  `reports/MacBook setup guide.md`.
- **The speed plan**: 3-4 sets per episode shot many times, `house_style.blend`, three.js in HyperFrames for most
  shots and Blender for 5-10 hero shots. This changes the look, so it is a quality decision, tried on a pilot first.
- **The user's Nano Banana pictures: references only (the user, 2026-12-12).** Given in the brief and saved in
  `references/` as style, mood and concept references for the sets. Nothing from them appears in the film, the Short
  or the thumbnails; the skill's rule "no AI image generators for the film" stays as it is.

## Not verified

- Which permission mode a desktop scheduled task runs in, and whether a run can hold keep-awake for many hours.
- Whether two scheduled runs can overlap in the app (the lock covers it either way).
- How HyperFrames writes a partial render (the tmp-rename covers it either way).
