# Keeping the channel monetizable

YouTube's monetization rules (renamed "Generic or Repetitive Content" in July 2026) do not ban AI tools. They refuse
to pay channels whose videos look **made from a template** or feel **repetitive when watched side by side**, and
content that is low-effort or unsatisfying. Coverage of the policy says the signal is "little creative input between
uploads", not the use of AI or a faceless format. Sources: TechCrunch, Tubefilter, Engadget (July 2026).

## What the pipeline does automatically

| Risk | Safeguard |
|---|---|
| Same subject twice | `topics` reads every past episode in `./output` and refuses to repeat or closely resemble one. |
| Same story shape every time | `topics` rotates away from the last two narrative structures. |
| Scripts that read alike | `script` compares the new narration with every past episode (3-word overlap); above 12% it is rewritten. QC fails the episode above 25%. |
| Filler, stock phrases, repetition | Slop-phrase list, repeated-phrase/identifier lint, an editor pass, and the same checks in QC. |
| Generic facts | Research reads the actual news article behind the trend first; only cited sources appear in the description. |
| Same-looking videos | Palette, accent colours, layouts and transitions vary by episode; illustrations are generated per episode. |
| Unclear AI use | The description says how the video was made (researched, written, synthetic voice, AI-assisted artwork). |

## What only you can add (do this for every upload)

1. **Watch it once before publishing.** Fix anything wrong, flat or repeated. That review is the human creative input
   the policy looks for.
2. **Change something by hand**: pick or edit the title, tweak the description, choose the thumbnail.
3. **Post and pin the suggested comment yourself, and reply to comments.**
4. **Keep the files** (`script.json`, `UPLOAD.md`, research) for every episode. They show your process if you ever
   need to appeal.
5. **Pace uploads**: quality over volume; a few strong videos a week beat a daily flood of similar ones.
6. **Avoid** medical, legal or financial advice, tragedies of named people and rage bait (higher-risk categories).
