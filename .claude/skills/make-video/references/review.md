# The daily review: why videos win or fail, and what changes next

Runs every morning on the laptop (a scheduled task, after `npm run report`), and on request ("review episode N",
"why is this failing"). Its job is a **diagnosis the user cannot get from YouTube Studio**, and rules the next
episode follows automatically. Never a table of numbers the user can already see.

## Inputs
- `reports/daily/<today>.json` (from `npm run report`): live views, likes, comments, published date, length, title
  and tags per video; views per day from `reports/daily/stats.json`; retention, average view % and the steepest drop
  when YouTube's analytics have caught up (they lag 2-3 days).
- Per episode: `studio/episode-N/` (`script.json`, `VISUALS.md`, `audio/voice.json`, `youtube.json`,
  `film/storyboard/shots.json`), `output/episode-N-*/` (the uploaded files), the episode log in `docs/channel.md`.

## Steps
1. **Rank.** Views per day since publish, and views in the first 48 hours, against the channel's own median.
   Winner: at least 1.5x the median. Failing: at most 0.5x. Under 48 hours old: "too early", no verdict.
   Under a few hundred views in total: say the numbers are too small to conclude from.
2. **Find the cause, by comparison.** Put winners and failing videos side by side on what we control: topic and
   lane, title kind and length, hook pattern and the first spoken line, the first second's picture, length, style,
   hashtags, publish time and day. A cause is what the winners share and the failing ones lack (or the reverse),
   not a guess about one video.
3. **Find the exact point.** When retention is in: at the steepest drop, open `audio/voice.json` and `VISUALS.md` at
   that second, extract the frame from the uploaded video (`ffmpeg -ss <s> -frames:v 1`), and say what was said and
   shown and why a viewer left (a slow line, a still picture, a promise not kept, a confusing jump).
4. **Check against the market.** For each failing video: search YouTube for the same topic (yt-dlp, sorted by views
   and by date; vidIQ when it has credits). What did the rivals that beat it do differently (title, first second,
   length, angle)? Was the topic simply crowded?
5. **Write the review**: `reports/daily/<today>-review.md`, short:
   - one sentence: the most important thing the numbers say today;
   - **working**: which videos and why (the shared cause);
   - **failing**: which videos, the exact second and line where viewers leave, and why;
   - **change next**: at most 3 concrete changes for the next episode (a title rule, an opening rule, a topic to
     avoid or repeat, a length), each tied to its evidence;
   - **ask the user**: what only YouTube Studio shows (thumbnail click-through rate, Shorts viewed vs swiped away,
     the Test & Compare winner), when it would settle a question.
6. **Apply it.** A change backed by at least two videos (or one clear retention drop) becomes a dated rule in
   `docs/channel.md` section 4, "Rules from the numbers" (rule, evidence, date). `/make-video` and the 06:00 idea
   research read that section first and follow it. Keep at most about 15 active rules; when new numbers contradict a
   rule, remove it and say so. Add the same lesson, one line, to "Lessons from our episodes" in
   `docs/knowledge/audience.md` (and `docs/knowledge/directing.md` when it is about pacing or pictures).
   Then copy the whole "Rules from the numbers" list to `G:\My Drive\YouTube Factory\rules\RULES.md` (create the
   folder if needed): the 06:00 idea research runs in the cloud and reads the rules from there.
7. **End** with a 5-line summary: the headline, the best and worst video with the reason, the rules added or removed.

Never upload, publish, post or commit. Never print the YouTube token.
