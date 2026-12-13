# The nightly Short (cloud, unattended)

Design: `docs/nightly-shorts.md`. A Claude cloud scheduled task runs this once a night (one Short a night for now).
The laptop is off: nobody answers questions. Decide, write the decision down, and keep going. The narrator is added
in the morning on the laptop (`npm run kit -- morning`); tonight's voice is only a **guide** to cut the film to.

Never, in a night run: upload to YouTube or post anywhere; commit or push media; use AI video, image or voice
generators for the film; clone a voice; add music or continuous beds (room tone, hum: the user hears them as noise).

## 0. Set up the machine (each run starts clean)

```sh
npm ci
command -v ffmpeg || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg)
command -v rclone || curl -fsSL https://rclone.org/install.sh | sudo bash
git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar.git ~/lemo-opuscar && sh ~/lemo-opuscar/plugin/skills/lemo-opuscar/scripts/setup.sh deps
pip install -q numpy scipy soundfile
```

Google Drive is the remote `gdrive:`, configured by the environment (`RCLONE_CONFIG_GDRIVE_TYPE=drive`,
`RCLONE_CONFIG_GDRIVE_SCOPE=drive`, `RCLONE_CONFIG_GDRIVE_TOKEN`). If `rclone lsd gdrive:` fails, stop: there is
nowhere to deliver to. Never print the token.

```sh
D='gdrive:YouTube Factory'
rclone copy "$D/queue" studio/            # SHORTS-QUEUE.md, approved by the user each week
rclone copy "$D/history" output/          # past episodes' script.json + youtube.json (the originality checks)
```

## 1. The idea

Take the first line of `studio/SHORTS-QUEUE.md` that is not marked done. Its header names the week's Opuscar style
(default: 2.5D Pixel Art, `hd-2d`). Recheck its crowding (`references/shorts.md` Rule 1, yt-dlp search sorted by
date; vidIQ when it has credits): red, mark the line `skipped (crowded <date>)` and take the next. Mark the chosen
line `night <date>` and copy the queue back: `rclone copy studio/SHORTS-QUEUE.md "$D/queue"`.
Queue empty: pick one yourself from data (`references/ideas.md`, Shorts rules) and write `Idea not reviewed by the
user` at the top of `VISUALS.md`.

## 2. Script

`npm run kit -- new`, then as in SKILL.md "A Short on its own" step 2: the find, `FACTS.md` (every claim sourced),
`script.json` (`"format": "short"`, 20-25 s, 50-65 words, the hook pattern named), `VISUALS.md`, `kit check` until
OK, **idea-critic** ("script" mode) until PASS, at most 3 rounds. Also write `voice/short.txt`: the narration with
pacing marks for the morning narrator (`[pause 300ms]`, `[slow]...[/slow]`; never `[emphasis]`).

## 3. Guide voice and timing

`npm run kit -- voice N` (Kokoro, CPU), then `npm run kit -- timing N` -> `film/short/timing.json`. Where a picture
event must land on a word (the reveal), add `"anchor": { "word": "...", "at": <s> }` to that sentence. The morning
places the narrator's sentences at these times, so leave a little room: a sentence may run up to ~30 % longer.

## 4. Film

`references/film.md` and the week's Opuscar style, project in `film/short/` (copy the engine modules from the
style's demo; write your own scene, characters and story). Reuse props from earlier Shorts in Drive history only as
ideas. Cut to the guide timings. Render `film/short/out/video.mp4` (1080x1920, 60 fps; `PLAYWRIGHT_CHROME` if the
library's browser is missing). Write `film/short/mix.py <voice.wav> <out.wav>`: the effects around a voice track,
event times read from the film's timeline file (model: episode 21's). Mux the guide mix for checking only;
`kit film-check --vertical`; **film-critic** (Short mode) until PASS, at most 3 rounds. Also `final/cover.jpg` (a
lit, telling frame, not frame 1) and `final/thumbnail.jpg` (the same image).

## 5. Packaging

`youtube.json` (`references/shorts.md` Rule 6: the hook as the title, under 60 characters; 1-2 sentences; at most 2
hashtags; tags; `madeWith`).

## 6. Deliver

```sh
rclone copy studio/episode-N "$D/night/$(date +%F)" --exclude 'film/short/stills/**' --exclude 'node_modules/**' --exclude 'film/short/out/*.wav'
```

The morning imports it as the next episode number on the laptop. If any step failed its critic 3 times or could
not run, write `NIGHT-STUCK.md` in the episode folder (the step, the reason, what was tried) and deliver anyway.
End with a short summary: the idea, critic verdicts, what is uncertain.
