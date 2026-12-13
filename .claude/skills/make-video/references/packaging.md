# Packaging: title, thumbnails, Short cover (step 3 first, step 6 for the images)

The title and thumbnail decide whether anyone watches; the opening must deliver exactly what they promise. Decide
them **before the script**, from the approved story.

## Title (3 candidates, pick one)

Titles are studied, not guessed. Before writing any:
1. **Study what wins on this topic now**: pull the top 30-50 videos for the topic and its neighbours (yt-dlp
   `ytsearch50:` and the outliers from `ideas.md`), sort by views per subscriber, and write down the 10 best titles
   with their numbers. Name the pattern each uses (a number with stakes, a contradiction, "the reason why", a
   person's turn, a "what if" with real scale, an impossible-sounding fact) and which patterns are already
   overused on this topic.
2. **Write 10-15 candidates** across at least 5 patterns from `.claude/skills/youtube-thumbnail/references/thumbnail-ctr-guide.md`
   ("High-CTR Title Formulas"), the `yt-packaging` skill and `docs/knowledge/audience.md` (curiosity gap section),
   then cut to 3 of 3 different kinds.
3. **Score each of the 3**, and show the scores:
   - under 50 characters, with the hook, the most exciting words, in the first 40 (mobile cuts the rest);
   - the search phrase people really type (autocomplete, `ideas.md`) near the front, when the video can be found
     by search; a browse title may trade search words for curiosity;
   - a curiosity gap the video truly pays off, never a reveal it does not deliver (YouTube compares the title with
     the video and suppresses misleading ones);
   - specific beats vague: a number, a name, a place; no "SHOCKING", "INSANE", all caps or emoji;
   - strong words, not soft ones: swap a weak phrase for one hard verb ("exposes", not "breaks the silence on")
     and add a credibility marker that gives a reason to watch ("$2 billion leading peptide company", not
     "peptide company"); only where the film backs it, or it is clickbait;
   - it does not repeat the thumbnail's words (the information split rule): the thumbnail's job is curiosity, the
     title's job is to give that curiosity context (thumbnail "You're Being Scammed" over two look-alike suitcases
     at very different prices; title "How Dupes are Exposing Luxury"); together they say more than either alone;
   - no video already has this exact title (yt-dlp search); vidIQ `vidiq_score_title` too when it has credits.
- The chosen one is not the kind the last two episodes used (`docs/channel.md`); a row of "How..." and "Why..."
  titles reads as one template. The **audience-psychologist** proposes and judges them.

## Thumbnail (3 concepts for YouTube's Test & Compare)
- **One dominant subject** (a character, planet, object or place) showing emotion or scale, filling 40-60% of
  the frame. A moment with tension, not an object on a plain background.
- **Text: 0-4 words** (a number counts as one; no text beats weak text). The title asks the question, the
  picture shows the strange part, the words add what neither says: the conflict ("THEY SAID STOP"), the surprise
  ("INTERNET TOO SLOW") or a number with stakes ("180°C DOWN THERE"). Check each candidate:
  - it does not repeat or paraphrase the title;
  - it does not give the answer away, and it is true to the sources;
  - it is not a bare fact without stakes ("12 KM DOWN" fails); a viewer reading it thinks "wait, what?";
  - it reads at 320 px wide, sits clear of the subject, and points at it when it names it.
- **High contrast**, at most 3 main colours, no YouTube red/white/black as the main colours; leave the bottom-right
  corner empty (the player puts the length there).
- **Never a realistic likeness of a real person.**
- **Made with the `youtube-thumbnail` skill**: it writes three concepts and a ready Gemini / Nano Banana prompt
  for each (the episode's robot or avatar as the face, no text in the image); the user generates them into
  `studio/episode-N/thumbs-src/`, then Claude adds the words with Pillow. The thumbnail must show what the film
  shows (same characters, same world), so the click is paid off. A frame rendered from the film (Blender or
  HyperFrames) is the fallback when the user prefers it.
- **The same three are different ideas**, not three crops of one image: for example the subject close up, the
  scale shot, the moment of conflict.
- **Not the last thumbnail again**: look at the last 3 episodes' thumbnails (`output/episode-*/thumbnail.jpg`)
  next to the new ones. The same layout with a new object is a template; change the composition, not only the
  subject.
- Judge them with the `youtube-thumbnail` skill's synergy check and mobile check (`references/ab-variants.md`), and
  against the niche: put the three next to the top 10 thumbnails for the topic (from the title research; their
  images are at `https://i.ytimg.com/vi/<id>/hqdefault.jpg`) at 320 px wide. Ours must stand out in that grid, not
  blend in. vidIQ `vidiq_score_thumbnail` too when it has credits.
- Output: 1280x720 JPG under 2 MB -> `final/thumbnail.jpg`, `thumbnail-b.jpg`, `thumbnail-c.jpg`. Look at each at
  320 px wide before delivering.

## Short cover, title and hashtags (`shorts.md` Rules 4 and 6)
9:16, 1080x1920, the subject in the middle third (the top and bottom are covered by the app), 2-3 huge words at
most. It cannot be A/B tested, so choose the strongest. **The cover is set separately and is never the Short's
first frame** (frame 1 is already moving, `shorts.md` Rule 4).
- Title: the hook question or claim in plain words, under 60 characters, no hashtags in it.
- **At most 2 hashtags**, both directly about the topic (`#space #mercury`); never unrelated tags. `#shorts` is
  optional.
- Description: one or two sentences plus sources; keep the kit's disclosure text.

## Write `studio/episode-N/PACKAGING.md`
The 3 title + thumbnail pairs, the chosen one and why, the search phrases from the research, and **the promise**:
the one question the title asks, which the cold open must start answering within 5 seconds. The film's first
picture shows the thumbnail's subject, so the viewer knows at once they got what they clicked on. The first spoken
line is about the promise: never a greeting, channel news or a "before we start", or the viewer feels tricked
and leaves.

These title, thumbnail and opening rules were sharpened from Steven Baterina's packaging reel (2026-12-14,
https://www.instagram.com/reel/DgvT8v6yPRT/); the reasons and other sources are in `docs/knowledge/audience.md`
sections 3-4.
