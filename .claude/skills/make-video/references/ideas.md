# Ideas backed by data (step 1)

Goal: 5 ideas the user can trust, each one **proven** (people already watch and search for this) and **open** (nobody
has told it this way), and each one **inside the channel's lane** (`docs/channel.md` section 1). Never propose an
idea you have no numbers for. Never propose a subject already in the episode log (`docs/channel.md` section 3).

Read `docs/channel.md` first: the lane, the log, and section 4 (what the channel's own numbers taught us). A lesson
there outranks any outside signal: if viewers left at slow openings, or a kind of title won its test, the ideas
show it. A channel that jumps subjects gives a viewer no reason to subscribe and YouTube no audience to learn, so
an idea outside the lane is shown only when the user asks for one, and marked as such.

## 1. Collect signals (spend about 15-20 minutes, log every number with its source)

Run these in parallel where you can. Note the date of every number. **Free sources first**; follow the `yt-research`
skill's method (every number with its URL and date, sample size stated, observed facts kept apart from guesses) and
the `yt-ideation` skill for the shortlist. vidIQ is an optional extra when it has credits (check `vidiq_balance`,
say what was spent), never required.

| Signal | Free tools (always) | What to record |
|---|---|---|
| **Outliers**: videos beating their own channel's median, small channels included | yt-dlp: list fast with `yt-dlp "ytsearch50:<topic>" --flat-playlist --print "%(view_count)s|%(duration)s|%(title)s|%(url)s"` (and `ytsearchdate50:` for the newest; flat mode has no subscriber counts), then for the top 10-15 `yt-dlp --skip-download --js-runtimes node --print "%(view_count)s|%(channel_follower_count)s|%(upload_date)s|%(title)s" <url>` and views ÷ subscribers; `agent-reach` YouTube search; optional `vidiq_outliers` | title, channel, subscribers, views, views per subscriber, date, length. One outlier is luck; the same subject as an outlier on two or more channels, at least one small, is demand |
| **Trending** | Google Trends (`https://trends.google.com/trending?geo=US` and explore with the YouTube Search filter, via WebSearch / web-fetch), YouTube's own search sorted by date (yt-dlp `ytsearchdate`); optional `vidiq_trending_videos` | what rose this week and why |
| **Search demand** | YouTube autocomplete `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=<seed>` and Google autocomplete (same URL without `&ds=yt`): 5-10 seeds and the "why / what if / how" forms; Google "People also ask" via WebSearch; optional `vidiq_keyword_research` | the exact phrases people type, how many seeds return them |
| **Long-form proof** | yt-dlp on 3-5 channels in the niche: `yt-dlp "<channel URL>/videos" --flat-playlist --playlist-end 60 --print ...` | the 8-15 minute videos with the most views per subscriber |
| **Outside YouTube**: what people argue about this week | `agent-reach` (Reddit threads and comments, X, Hacker News, GitHub), WebSearch (news, Wikipedia most-read `https://en.wikipedia.org/wiki/Wikipedia:Top_25_Report`), YouTube subtitles of the top videos (`agent-reach`) for what they already say | the post, its engagement, the question people keep asking |
| **Saturation check** | yt-dlp search for the idea's own phrasing in 2-3 wordings (`ytsearch30:`), sorted by date for the last 30 days | how many videos already tell it, their views and age |

The lane in `docs/channel.md` decides the subjects. The format is an **8-10 minute story with premium animation**,
so prefer subjects that are visual (scale, motion, places, machines) and that have a person in them.

## 2. Turn signals into ideas

A signal is a topic; an idea is a **story with an angle**. For each strong signal ask:
- What do the top videos on this all do? Do the opposite or go one level deeper (a different character, a
  different point of view, real scale instead of a list, the one detail they all skip).
- What question do commenters keep asking that no video answers? (Read the top comments with
  `yt-dlp --write-comments --skip-download --extractor-args "youtube:max_comments=100" <url>` on 2-3 of the outliers.)
- Can it be told as a journey, a countdown, a mystery or a person's choice? Lists are not ideas.

Any subject works (the lane is "a short film about anything"): space, history, nature, people, mysteries, disasters,
inventions, crimes solved, documentary subjects, odd true stories from any country. Mix the kinds across the week's
ideas: **true stories** (a real person, a conflict, a surprising true outcome) and **imagined stories on real facts**
(a "what if" with a character, where the real facts are the plot). What every idea needs is a movie in it: someone
who wants something, an obstacle, a turn, a payoff. Do not let the ideas cluster in one field: at most 2 of any 6
from the same field (space, history, nature, ...).

## 3. Score every candidate (keep the scores; the critic checks them)

| Score (1-5) | 5 means |
|---|---|
| **Demand** | outliers at 3x+ their channel median and/or real search volume, within the last 12 months |
| **Gap** | the angle is not in the top 20 search results; existing videos are old, low quality or all the same |
| **Visual** | it has at least one set piece nobody has animated (a scale, a journey, a cutaway, a simulation) |
| **Story** | a character who wants something, stakes, a turn in the middle, an ending that lands |
| **Fit** | 8-10 minutes without padding; facts can be verified from primary sources; no realistic likeness of a real person needed |
| **Lane** | inside the channel's lane, and a viewer who liked the best earlier episode would click this one too; a different story kind and title kind from the last 3 in the log |
| **Safety** | not medical, legal or financial advice; no tragedy-bait; no claims that cannot be sourced |

**Channel promise filter** (`shorts.md` Rule 2): a story that plays like a movie, on any subject. Drop advice
(medical, legal, money), tragedy bait, and topics with no story in them (a list, a product, news with no arc)
before scoring.

Keep the 5 with the highest total and no score under 3.

**Crowding check: a hard gate before any idea is shown** (`shorts.md` Rule 1; every episode has a Short on the same
story). Search YouTube for the story in 2-3 wordings (yt-dlp `ytsearch30:` first; YouTube Data API `search.list`
with `videoDuration=short` and `publishedAfter` = 30 days ago as the fallback) and count Shorts on the same story
from the last 30 days: **0-2 green; 3-4 amber**, allowed only with an angle none of them uses (name it in the card);
**5 or more red: drop it, never offer it.** Prefer evergreen "how does this work / what would happen if" over news;
news only in its first 24-48 hours and only when green.

## 4. Independent check before the user sees them

Send the 5 ideas (title, angle, scores, evidence table) to the **idea-critic** agent (`.claude/agents/idea-critic.md`).
Give it the files, not your reasoning. Replace every idea it marks FAIL, then send the new list again (at most 3
rounds; if one still fails, tell the user why next to it).

## 5. Show the user (gate 1)

For each idea, one block:

```
1. <working title>  (Demand 5 · Gap 4 · Visual 5 · Story 4 · Lane 5)
   What happens: <one line>
   The surprise: <the most surprising true fact in it>
   Proof: <the best evidence, with numbers: "Outlier: <title> - 2.1M views on a 40k channel (52x), Mar 2026";
           "Search: 'what if the moon disappeared' ~90k/mo, low competition">
   Gap: <what existing videos miss>
   Rival Shorts in last 30 days: <count> (<green | amber: the angle none of them uses>)
   Best rival: <title>, <views>, <age>
   Set piece: <the shot nobody has seen>
```

Recommend one, say why in one line, and ask which. Loop (new ideas, a different niche, the user's own topic) until
they pick. If the user brings their own topic, still run section 1 on it (2-3 minutes), and say honestly if the
data is weak, with the angle that would make it stronger.
