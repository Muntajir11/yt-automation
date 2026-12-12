# Packaging: title, thumbnails, Short cover (step 3 first, step 6 for the images)

The title and thumbnail decide whether anyone watches; the opening must deliver exactly what they promise. Decide
them **before the script**, from the approved story.

## Title (3 candidates, pick one)
- Under 60 characters; the search phrase people actually type (from `ideas.md` research) near the front.
- A curiosity gap the video truly pays off. Never a reveal the video does not deliver.
- Specific beats vague: a number, a name, a place. No clickbait words with nothing behind them ("SHOCKING",
  "INSANE"), no all caps, no emoji.
- Check a candidate's competition with `vidiq_score_title` and `vidiq_youtube_search` (is there already a video
  with this exact title?).
- The 3 candidates are 3 different kinds of title (`docs/channel.md` section 2), and the chosen one is not the
  kind the last two episodes used. A row of "How..." and "Why..." titles reads as one template.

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
- **Made from the film**: rendered from the film's own world (the Blender scene in Cycles, or the HyperFrames
  scene), so the thumbnail and the video match. No AI images.
- **The same three are different ideas**, not three crops of one image: for example the subject close up, the
  scale shot, the moment of conflict.
- **Not the last thumbnail again**: look at the last 3 episodes' thumbnails (`output/episode-*/thumbnail.jpg`)
  next to the new ones. The same layout with a new object is a template; change the composition, not only the
  subject.
- Judge them with the `unslop` skill (spacing, colour, type, no generated-look tells) and `vidiq_score_thumbnail`.
  Compare against the niche with `vidiq_similar_thumbnails`: ours must stand out in that grid, not blend in.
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
picture shows the thumbnail's subject, so the viewer knows at once they got what they clicked on.
