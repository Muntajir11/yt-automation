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

## Build order

1. **Kernel** (done)
2. **LLM (`groq`) + Topics** (done)
3. **Research (`wikipedia` / optional `brave`)** (done)
4. **Script (`script.json` + `narration.txt`, `draft` pipeline)** (done)
5. Storyboard
6. Voice (Kokoro)
7. Pictures (FLUX / Pexels)
8. Video assembly (FFmpeg)
9. Shorts
10. Thumbnail
11. Quality check
12. YouTube upload (strictly `private`)
13. Analytics
