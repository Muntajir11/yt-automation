# YouTube Automation Factory

A modular YouTube video pipeline built around one small kernel. Every stage and provider is a pluggable module so you can pinpoint failures, swap providers in config, and reroute or rerun from any step without redoing earlier work.

## Architecture

- **One kernel** (`src/kernel/`): owns the database, work queue, artifact storage, retries, timeouts, and episode state machine.
- **Pluggable modules** (`src/modules/`): each module registers stages, providers, and pipelines via `FactoryModule`. Stages never call each other directly — they only declare `needs` and `produces` artifact names.
- **Swappable providers**: stages call `ctx.call("llm", ...)` instead of a specific vendor. Provider order and fallback live in workspace settings (`providers.<capability>`).
- **Reroutable pipelines**: step order is stored as data, supports human approval gates (`{ gate: "..." }`), and can be overridden per workspace (`pipeline.<name>`).
- **Postgres as both record and work list**: uses `FOR UPDATE SKIP LOCKED` with leases and heartbeats (and embedded `pglite` locally so you can develop without Docker).
- **Object storage**: local disk for laptop dev, Cloudflare R2 (`STORAGE_DRIVER=r2`) in production.

## Quick start (local, no Docker needed)

```bash
npm install
npm test
```

Run the included two-stage `demo` pipeline with the CLI:

```bash
npm run cli -- create demo '{"text":"hello factory"}'
npm run cli -- work              # runs demo.seed, pauses at demo.review
npm run cli -- show 1            # inspect steps, runs, and files
npm run cli -- approve 1         # pass the human review gate
npm run cli -- work              # runs demo.transform
npm run cli -- show 1

# Switch provider without changing code, then rerun only from demo.transform:
npm run cli -- set providers.text '["reverse"]'
npm run cli -- rerun 1 demo.transform
npm run cli -- work
npm run cli -- show 1
```

## Production (Oracle VM + Docker Compose)

1. Copy `.env.example` to `.env` and fill in your credentials (including `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and R2 keys).
2. Run:
   ```bash
   docker compose up -d --build
   ```
3. Point your Cloudflare Tunnel at `http://127.0.0.1:3000`.

## Making a video (one click)

Run `npm run dev`, open `http://127.0.0.1:3000`, choose the **`episode`** pipeline and press *Start Episode*. It runs unattended:
trends -> topic -> research -> script -> voice -> scenes -> video + Short + thumbnail -> QC -> `./output/episode-<id>-<title>/`.
Press **Cancel** to stop it at any time, or **Rerun from here** on any stage. Optional start params: `{"topic":"...","targetDurationSec":150,"geo":"GB"}`.
Preview the scene look without running an episode: `node --import tsx scripts/preview-templates.ts` (writes PNGs to `./data/preview-templates/`).

## Web monitoring interface

Start the server + worker locally:

```bash
npm run dev
```

Open `http://127.0.0.1:3000` (Basic Auth with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`). From the dashboard you can:
- See database, storage, queue depth, and missing env keys.
- Start new episodes (`episode`, `draft`, `topics`, or `demo`).
- Track which stage each episode is in, expand per-attempt logs and errors, preview/download artifacts (JSON, text, audio, video, images), approve human review gates, rerun from any stage, or switch providers in workspace settings.

## Build order

1. **Kernel** (done)
2. **LLM (`groq`) + Topics** (done)
3. **Research (`wikipedia` / optional `brave`)** (done)
4. **Script (`script.json` + `narration.txt`, `draft` pipeline)** (done)
5. **Storyboard** (done)
6. **Voice (`kokoro` TTS + `.srt` captions)** (done)
7. **Pictures (`runpod` FLUX / `pexels` stock)** (done)
8. **Video assembly (`ffmpeg` 1920x1080)** (done)
9. **Shorts (`ffmpeg` 1080x1920 standalone Short)** (done)
10. **Thumbnail (1280x720)** (done)
11. **Quality check (automated duration, cliché, and attribution checks)** (done)
12. **YouTube upload (strictly `private`, no public scheduling)** (done)
13. **Analytics (`episode` full pipeline)** (done)
14. **Web monitoring interface (`GET /`)** (done)
