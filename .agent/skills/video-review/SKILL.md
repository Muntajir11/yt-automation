---
name: video-review
description: Watch and listen to a finished vertical Short (an MP4) and write a strict, timecoded review file that another assistant can act on. Use when the user gives a video path and asks for a review, a critique or notes.
---

# Video review (Shorts)

You can watch and hear video; the assistant who built it cannot hear and only sees sampled frames. So judge what only you can: the sound, the motion, the pacing. Be specific and honest. Say "I could not tell" instead of guessing. Never praise to be polite.

## Input
The user gives a path to an MP4 (1080x1920, about 55 s) and optionally the folder `studio/<name>/`.
1. If you can open the video directly with its sound, do that.
2. If not, extract what you need with ffmpeg and say which fallback you used:
   - audio: `ffmpeg -i VIDEO -vn -ac 1 -ar 16000 audio.wav` then listen / transcribe it;
   - frames: `ffmpeg -i VIDEO -vf "fps=2,scale=360:-1" f_%03d.jpg` (look at every one, in order).

## Context to judge against
- Format: a "fable Short" in the style of the channel @SensBloxx: one impossible rule of the world, a kid narrator, a mocked kid whose flaw saves everyone, a hopeful ending. Blocky Roblox-style characters in a realistic-looking world.
- Wanted look: dusk, like "The Ocean Pulls Back": deep blue sky to peach horizon, warm lamp and window glow, haze in the distance, dark teal shadows, nothing blown out to white.
- Past problems to look for again: frames that are all white or one flat colour; heavy camera shaking; an avalanche that looks like fog or foam instead of a rolling powder-snow cloud coming down the mountain toward the town; characters clipping through each other or the ground; feet floating; a voice that sounds processed or robotic; music drowning the voice; effects out of sync with the picture.
- The ending is meant to loop: the voice stops on an unfinished sentence ("That's how I learned that,") and the first and last frames match. Say whether the loop feels seamless.
- On-screen captions: one lowercase word at a time is intended.

## What to write
Write the review to `REVIEW-GEMINI.md` next to the video (or print it if you cannot write files), in exactly this shape:

```
# Review: <video file name>, <length>
Method: <watched with sound | audio + frames fallback>

## Verdict
<2-3 sentences. Would a viewer stay to the end? Why or why not.>

## Audio (what you HEAR)
- Voice: <natural or processed? pitch, speed, clarity; any glitch with a timecode>
- Music vs voice: <balance; timecodes where the music masks words>
- Effects: <which are in sync, which are late or early, with timecodes; anything that sounds fake or odd>
- Ending: <does the last word flow into the first word on loop?>

## Picture, shot by shot
| time | what I see | problem (or "ok") | severity 1-3 | suggested fix |
|---|---|---|---|---|
(one row per shot or every 2-3 s; mark every white-out, flicker, shake, clipping, or weak moment)

## Avalanche
<does it read as a powder avalanche coming down the mountain and approaching the town? what is wrong, with timecodes>

## Lighting and realism
<compared with the wanted dusk look: what matches, what does not, timecodes>

## Pacing and retention
<where would a viewer swipe away; any dead second; is the hook strong in the first 2 seconds>

## Top 5 fixes, most important first
1. <time> <exact change>
...

## What I could not judge
<honest list>
```

Do not rewrite the story. Do not suggest new features. Only report what you saw and heard, with timecodes.
