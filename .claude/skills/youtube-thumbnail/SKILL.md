---
name: youtube-thumbnail
description: >
  Designs the YouTube thumbnails (3 concepts for Test & Compare) and hands back ready image prompts for Gemini /
  Nano Banana that the user generates and saves; Claude then adds the words and makes the final JPGs. Use for any
  thumbnail or Short cover, inside /make-video step 2 (concepts) and step 8 (images), or when the user says
  "thumbnail", "youtube thumbnail" or "thumbnail prompt".
source: charlie947/social-media-skills (skills/youtube-thumbnail, MIT, see LICENSE); references/ from agricidaniel/claude-youtube (MIT, references/LICENSE-claude-youtube)
---

## This channel (read first; overrides the steps below where they differ)

- **No creator photo.** The channel is faceless: the face in the thumbnail is the episode's robot or avatar
  character (from `studio/episode-N/STORY.md` and the cast reference pictures in `studio/episode-N/references/`),
  with a strong, readable expression. The "face fills 30-50%" rule applies to that character's face; when the story
  has no character moment, the focal subject (a planet, machine, place) fills 40-60%. Never a real person's likeness.
  Skip Step 1's photo question; attach the cast reference picture instead of "a reference photo of me".
- **Inputs come from the episode**, not questions: the locked title and the promise in `PACKAGING.md`, the story,
  `docs/channel.md` (the look) and `docs/knowledge/audience.md`. Tone is chosen from the story, not asked.
- **Three concepts, not one**: follow `references/ab-variants.md` for three genuinely different concepts (subject
  close up, scale, the moment of conflict), the title-thumbnail synergy check and the information split rule
  (`references/thumbnail-ctr-guide.md`: the thumbnail text never repeats the title). The thumbnail's job is to make
  the viewer curious; the title's job is to give that curiosity context.
- **Text**: 0-4 words, generated *without* text in the image ("no text, no letters" in the prompt, top third or one
  side kept clear for the words); Claude adds the words afterwards with Pillow so they are sharp and exact.
- **Output**: one prompt per concept, each in its own code block, plus the folder to save them in
  (`studio/episode-N/thumbs-src/a.png`, `b.png`, `c.png`). When the images arrive, inspect each at full size and at
  320 px wide, add the text, and write `final/thumbnail.jpg`, `thumbnail-b.jpg`, `thumbnail-c.jpg` (1280x720, under
  2 MB). The Short cover is the same, 9:16 (`final/cover.jpg`).
- Rules from `make-video/references/packaging.md` still hold (no YouTube red/white/black as main colours, bottom-right
  clear, not the last episode's layout again). British English and em-dash rules below do not apply.

# YouTube Thumbnail

## Codex and Claude runtime

- Use this skill in Codex or Claude with the tools actually available in the current task. `AskUserQuestion` examples describe the questions, not a required API: use an available question tool within its limits, or ask in chat. Reuse answers and source material already supplied.
- Work in the user-selected project. Read its `about-me.md`, `voice.md` and relevant brand files before personalised work. Confirm the intended author if files conflict or contain starter defaults. Ask for missing facts or run `voice-builder`; never inherit the maintainer's identity, accounts or private files.
- Resolve bundled `references/` relative to this skill folder. For an explicitly requested profile refresh, read and update the canonical `about-me.md`, `voice.md` or `newsletter-voice.md` in place, preserving unrelated user facts and rules. Consumers must reread those canonical files. Use a new filename only for new deliverables that would collide with unrelated existing files. Installation alone never starts an interview or writes files. Do not write persistent learnings unless requested.
- Use supplied evidence first. Verify external claims through available search/source tools when needed. If a source or integration is unavailable, name the missing capability and offer supplied text/export input. Never invent facts, first-person experience, metrics or a successful tool run.
- Connect only services needed for the chosen route through the user's existing account. Never print credentials or overwrite connections. Drafting, saving and reviewing do not authorise publishing, sending messages or changing accounts.

## Visual completion state

This skill's image prompts are **prompt-ready**, not generated or visually reviewed assets. Keep its named Gemini workflow unless the user requests another generator. A missing image service does not block writing a prompt. When images are supplied or generated, open and inspect each export at full size and feed size (about 360px wide, 320px for thumbnails). Check exact copy, dimensions, clipping, legibility, brand colours, font appearance, logos and reference fidelity. Fix and re-inspect failed exports. Record any unavailable export or inspection as pending. An image prompt or raster export is not an editable design file.

## CRITICAL: Auto-start on load

When this skill triggers, go straight to Step 1.

## Step 1. Gather inputs

Check the project for a reference photo config. Look in this order:

1. `thumbnail-config.md` in the project root
2. `brand-kit.md` — look for a reference image path and brand colours
3. `about-me.md` — for the creator's name and positioning

If a reference photo path is stored, pre-fill it. Otherwise ask:

> Upload or provide the path to the reference photo of yourself you want used in the thumbnail. Ideally a clear headshot with distinctive lighting and expression you plan to reuse across videos for brand consistency.

Then call AskUserQuestion:

```json
[
  {
    "question": "What is the video title?",
    "header": "Title",
    "multiSelect": false,
    "options": [
      {"label": "I will type the title", "description": "Type the full working title"},
      {"label": "Suggest one", "description": "Given the topic, propose 3 click-worthy titles first"}
    ]
  },
  {
    "question": "Emotional tone?",
    "header": "Tone",
    "multiSelect": false,
    "options": [
      {"label": "Shock / surprise", "description": "Wide eyes, open mouth, bold reaction"},
      {"label": "Curious / thinking", "description": "Slight smirk, raised eyebrow, gaze off-frame"},
      {"label": "Confident / direct", "description": "Eye contact, calm, assertive"},
      {"label": "Frustrated / strong take", "description": "Intense gaze, hand gesture, tension"}
    ]
  }
]
```

Confirm the title and promise against the video’s supplied content. Do not invent a result, imply a demonstration exists, or use an unprovided face or brand mark. A missing reference photo leaves photo-based generation pending, while a composition brief can still be drafted.

## Step 2. Apply thumbnail best practices

Every thumbnail must follow these rules:

- **Face fills 30 to 50 percent** of the frame. Readable at small sizes.
- **3 to 5 words maximum** of large text. 6 if absolutely necessary.
- **Two colours dominate**. Brand primary + one high-contrast accent (yellow, red, cyan work well).
- **One clear focal element** besides the face. Tool logo, bold number, arrow, or prop.
- **High contrast** between face, text, and background. Test by squinting.
- **Text is not a sentence**. It is a hook phrase. Examples: "I fired my team", "Claude can now...", "Don't do this".
- **No small text, no logos bottom-right** (watch time icon sits there).

## Step 3. Build the thumbnail brief

Output a concise brief the user can review:

```
THUMBNAIL BRIEF: [video title]

Composition: [face position, % of frame, direction of gaze]
Text: "[hook phrase, 3-5 words]"
Text placement: [left, right, top, wraps around face]
Colour palette: [primary hex], [accent hex], [background hex]
Supporting element: [logo / prop / arrow / number]
Emotional tone: [tone from Step 1]
```

Then ask:

> Here's the brief. Say "generate" to output the image prompt or tell me what to change.

## Step 4. Output the Gemini prompt

Once approved, output the image generation prompt in a code block:

```
Using the attached reference photo of me, generate a YouTube thumbnail at 1280 x 720 pixels (16:9).

Composition:
- Place me [left / right / centre] filling [30-50]% of the frame
- My expression: [tone details — e.g., shocked with wide eyes and open mouth]
- My gaze: [direction — e.g., looking directly at camera / looking off-frame toward the text]

Text:
- Display "[hook phrase]" in large bold sans-serif typography
- Text colour: [hex]
- Text outline: [colour, thickness for readability]
- Text placement: [specific area]

Colour palette:
- Primary: [hex]
- Accent: [hex]
- Background: [hex] — [describe treatment: flat, gradient, blurred scene, etc.]

Supporting element: [specific description of the supporting visual]

Constraints:
- Face must be clear and sharp
- Text must be readable at 320px wide (YouTube mobile size)
- No watermarks, no YouTube UI elements, no bottom-right corner text
- High contrast between face, text, and background
```

Tell the user:

> Paste this into a new Gemini chat, attach your reference photo, enable Create Image, and select Nano Banana. Generate at 1280x720.

## Step 5. Offer the next move

> Want me to outline the video next? Hook, mid, CTA from the thumbnail.

## Rules

- 1280x720 pixels (16:9). YouTube's native thumbnail size.
- Never include the reference photo path in the prompt itself — the user attaches the photo separately.
- Never allow more than 6 words of text, 5 is ideal, 3 is best.
- Face must always be a visible focal point. No face-hidden compositions.
- Never use em dashes.
- British English unless voice.md specifies otherwise.
- If brand-kit.md is in the project, read it and use exact brand colours.
- Recommend the user keep a consistent thumbnail style across videos for channel recognition.
