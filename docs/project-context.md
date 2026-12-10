# YouTube Factory — Project Context

## Positioning

A **side hustle**, tuned for low upkeep and low risk, not maximum volume. A human reviews every video before anything goes public.

## Channel identity

- **Updated 2026-12-10:** a trusted explainer channel on whatever is trending right now (tech, science, engineering, space, infrastructure, economics), told in a plain conversational voice. 2-3 minutes, never longer. Free-tier providers only.
- **Fully automatic `episode` pipeline (no gates, Cancel button stops it any time):** `trends` (Google Trends RSS + Hacker News + Wikipedia top pages) -> `topics` (LLM picks the best explainable trend) -> `research` (Wikipedia) -> `script` (human-voice rules + slop-phrase lint, each beat carries real data) -> `voice` (free TTS + word timings) -> `scenes.template` (deterministic scene templates, no LLM code) -> `video` (Remotion 1080p) -> `shorts` -> `thumbnail` -> `qc` -> `export` (`./output/`, with `description.txt` including sources and photo credits).
- **Scene kinds:** `photo` (real Wikimedia Commons photo, Ken Burns, on-screen credit), `stat`, `compare`, `timeline`, `d3-telemetry`, `3d-map`, `3d-model`, `quote`, `chapter-card`, `headline`. A beat whose data or image is missing degrades to a `headline` card, never a broken scene.
- **Why it avoids "AI slop":** real photographs and real data instead of generated imagery; a script prompt that demands concrete details, contractions, admitted uncertainty and no stock phrases; a lint pass that rewrites machine-sounding phrases and a QC check that flags any that remain; per-episode palette and alternating layouts; every video has a clearly stated question and cited sources. This matches YouTube's "generic or repetitive content" guidance: template-looking, repetitive videos are the monetization risk, AI assistance itself is not.
- **Optional pipelines:** `episode-reviewed` (same, with human gates after topics and script), `local-studio` (pause to hand-author scenes), `cinema` (Flow short-film studio). The old per-scene LLM code generator (`animate` stage) is still registered but no pipeline uses it.

## What it is

A cloud YouTube pipeline that keeps running with the laptop off:

topic → research → original script → storyboard → narration → pictures → video assembly → Shorts → thumbnail → quality check → YouTube upload → analytics.

## Targets

- **First finish:** one private episode (~1:40 is fine; do not pad).
- **Later steady state:** ramp up only after the channel is in the Partner Program with no warnings.

## Architecture

- **One modular kernel** on an Oracle Ampere VM (no Oracle GPU), reached via Cloudflare Tunnel.
- **Postgres** holds both the episode/run/artifact record and the work queue (`FOR UPDATE SKIP LOCKED` with leases).
- **Cloudflare R2** holds artifact bytes; stages only pass job IDs and storage keys.
- **Pluggable providers**: Groq for LLM (no OpenRouter fallback for now), Kokoro on CPU for TTS, FLUX on RunPod for images, Pexels for stock.
- Owner workspace slug: `owner`.

## Build order

1. Kernel
2. Topics
3. Research
4. Script
5. Storyboard
6. Voice
7. Pictures
8. Video
9. Shorts
10. Thumbnail
11. Quality check
12. YouTube
13. Analytics

## YouTube spam / repetitive-content rules (hard requirements)

- YouTube bans high volumes of similar videos, including private ones.
- New files on every video are required, but not enough if episodes feel templated.
- Each episode gets its own subject, structure, pictures, and music.
- A Short makes its own point (not just a raw clip).
- A human watches and approves before anything is published.
- Public scheduling stays off.
- Every upload explicitly sets `privacyStatus: private` and refuses to upload without it.
- An AI label is mandatory where applicable, but does not protect against spam/inauthentic content rules.
