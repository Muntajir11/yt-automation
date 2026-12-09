# YouTube Factory — Project Context

## Positioning

A **side hustle**, tuned for low upkeep and low risk, not maximum volume. A human reviews every video before anything goes public.

## Channel identity

- **Locked direction (decided 2026-12-09):** 100% code-driven Remotion motion graphics & VFX (Dark Minimalist Tech aesthetic — Engineering & High-Stakes Stories, zero AI-image slop).
- **1-click `episode` pipeline:** `topics` → `research` → `script` → `storyboard` (6 procedural VFX components: `kinetic-hook`, `trajectory-hud`, `circuit-flow`, `radial-stat`, `bar-compare`, `timeline-track`) → `voice` (Edge Neural TTS + exact word timings + FFmpeg `-14 LUFS` studio mastering) → `video` (Remotion 1080p + frame-synced procedural SFX + score/ambient drone) → `shorts` (Remotion 1080×1920) → `thumbnail` (Remotion 1280×720) → `qc` → `export` (`./output/`).
- **Optional pipelines kept available:** `episode-reviewed` (with human topic/script review gates) and `cinema` (Google Flow Nano Banana 3 + Veo 3.1 short-film studio).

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
