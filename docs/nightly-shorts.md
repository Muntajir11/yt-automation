# Nightly Shorts: design (draft 1, 2026-12-13)

The user's plan (2026-12-13): the cloud makes **one Short a night** (the first week; two later if usage allows)
while the laptop is off; the narrator is added on the laptop in the morning, then the user watches and uploads.
Replaces nothing: `/make-video` by hand still works and still has its gates.

## The split

| | Night (Claude cloud scheduled task, ~01:00) | Morning (the laptop, `npm run kit -- morning`) |
|---|---|---|
| Idea | next line of `studio/SHORTS-QUEUE.md` the user approved that week; queue empty: picks from data, marks it "idea not reviewed" | - |
| Script | script, FACTS.md, idea-critic (3 rounds max), `kit check` | - |
| Voice | **guide voice** only: `kit voice N` (Kokoro, CPU), then `kit timing N` writes `film/short/timing.json` | **the narrator**: VoiceStudio profile 71a4ba00 (locked, OmniVoice), 3 takes, the take whose words match the script |
| Film | Opuscar 2.5D film cut to the guide timings, rendered headless; film-check; film-critic (3 rounds max) | no picture work |
| Sound | effects mixed by `film/short/mix.py <voice.wav> <out.wav>` (no music, no beds: the user's rules) | `mix.py` run again with the narrator |
| Out | the episode folder (without render frames) to Google Drive `YouTube Factory/night/<date>/` | imported as the next `studio/episode-N/`, voice placed sentence by sentence on `timing.json`, mixed, muxed, film-check, `kit finish` |

The user then watches in the dashboard Library and presses Upload (unchanged rule: the user starts every upload).

## Contracts between night and morning

- `film/short/out/video.mp4`: the finished picture (9:16, 60 fps, silent or with the guide mix).
- `film/short/timing.json`: `{ "sentences": [{ "text", "start", "anchor"?: { "word", "at" } }] }`. One entry per
  sentence of the Short's narration, in order. `start` is where the picture wants the sentence; `anchor` pins a word
  to a picture event instead (the bulb lighting on "light").
- `film/short/mix.py <voice.wav> <out.wav>`: the effects mix around a voice track (numpy, soundfile, scipy).
- A night that cannot finish a Short writes `NIGHT-STUCK.md` (step, reason, what was tried) in the folder and still
  uploads it; the morning command lists it and skips it.

## The morning command (`kit morning`)

For every night folder in the inbox not yet imported (inbox: `NIGHT_INBOX`, the Google Drive desktop folder):
1. import as the next free `studio/episode-N/` (numbers are given on the laptop, so cloud and laptop never clash);
2. 3 takes from the locked narrator (`scripts/narrate-short.py`, `engine=omnivoice` per request);
3. transcribe each (VoiceStudio, local) and keep the first take whose words match the script exactly; none: stop
   and report;
4. `kit voice N --recorded` (master to -14 LUFS, word timings);
5. place each sentence: at its `start`, or so its anchor word lands on `at`; never before the end of the previous
   sentence plus 0.08 s (reports any sentence that lands late);
6. `mix.py`, loudness, mux onto `video.mp4` -> `final/short.mp4`; `kit film-check --vertical`; `kit finish N`.

## Not in this draft

Two Shorts a night (one line in the schedule after a week of usage numbers); uploading from the cloud (never);
long episodes at night.
