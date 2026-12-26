# Inkshot

Web app for uploading basketball scoresheet **images** (JPEG/PNG/GIF/WebP), extracting structured match data with **Groq vision**, and reviewing or editing the result in the browser.

[Open the sample game](https://scoresheet-analyser.vivantaneja.com/upload.html?demo=1) to use the original Basketball Ireland photo or try an image of your own. The built-in game opens from a transcription. A personal photo requires confirmation before cloud analysis. Sample results and edits stay in the current tab and leave the regular game untouched.

If the session database is unreachable, the editor offers a browser-only game and labels local saves. When storage returns, use **Save to server** on that draft. The app asks before replacing a different game. Export a CSV before clearing browser data or working on another game. The sample always stays separate.

The upload page previews each photo before you send it. An accepted upload replaces the previous game for your session. Export any game you want to keep first.

## Requirements

- [Node.js](https://nodejs.org/) 20+
- An API key for the configured extraction backend (see [SETUP.md](SETUP.md))

## Local setup

See **[SETUP.md](SETUP.md)** for a short checklist.

1. `npm install`
2. On a fresh install, copy `.env.example` to `.env` and set `GROQ_API_KEY`. For an existing installation, follow the [key rotation steps](SETUP.md#rotate-a-groq-key).
3. `npm start` → [http://localhost:3000](http://localhost:3000); review UI at `/review.html`.

(Optional) Install the Git pre-commit hook: `sh scripts/install-git-hooks.sh` (see [SECURITY.md](SECURITY.md)).

## Deployment (Vercel, public multi-user)

1. Connect the repo and deploy.
2. Set environment variables:
   - **`SCORESHEET_GROQ_API_KEY`** as a production secret and optional **`GROQ_MODEL`**. The server uses `GROQ_API_KEY` only when the dedicated secret is absent. The default is [Qwen 3.8 27B](https://console.groq.com/docs/vision).
   - **`SESSION_SECRET`**: a long random string (32+ characters) used to sign the httpOnly session cookie so each browser gets a stable anonymous user id.
   - **`SCORESHEET_REDIS_REST_URL`** and **`SCORESHEET_REDIS_REST_TOKEN`** (or the original `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` pair if both dedicated variables are absent): [Upstash](https://upstash.com/) Redis (REST) so each user’s scoresheet JSON persists across serverless invocations. Without these on Vercel, `/api` returns 503. The same Redis powers **distributed upload rate limits** (optional tuning: `UPLOAD_RATELIMIT_MAX`, `UPLOAD_RATELIMIT_WINDOW`).
   - Optional **`TURNSTILE_SITE_KEY`** and **`TURNSTILE_SECRET_KEY`**: [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)  -  human verification before upload (recommended for a public site).
3. Vercel routes web requests to Express via `api/app.js`. Keep `public/` empty so only the assets and pages served by Express are available to browsers.

### Weekly Redis check

The private Vercel schedule `redis-ping` runs on Mondays at 09:00 UTC, subject to scheduler jitter. It uses the two production `SCORESHEET_REDIS_REST_*` settings to send a Redis `PING`. It requires `PONG` and retries transient failures twice. It never reads or writes match data. Check execution history or run it manually under **Schedules** in the Vercel project. Change the cadence in `vercel.json` and redeploy to update it.

Run `node --test scripts/test-redis-ping.cjs scripts/test-vision.cjs` to test with mock services.

Locally, Redis is optional: data is stored under **`.user-data/<session-id>.json`** (gitignored).

## Limitations

- **Images only** for extraction (no PDF/HEIC in the current vision path). Export or scan as PNG/JPEG.
- **~4MB** effective limit on the base64 payload; use a reasonably sized photo.
- **Quality** depends on scan quality, handwriting, and layout; verify against the paper sheet.
- **Names** from the model may be misread; correct them in the review screen before relying on them.

## Data on disk

- **Per-user match JSON**: one object per anonymous session  -  Upstash when configured, else **`.user-data/`** on the machine running Node.
- **`uploads/`**: temporary uploaded files (removed after extraction).
- **`last-extraction.json`**: written only if **`EXTRACTION_DEBUG=1`** and not on Vercel (debug).

Uploads are **rate-limited** per IP (Express) and, when Redis is configured, by **Upstash Ratelimit** across instances. Optional **Cloudflare Turnstile** can be enabled with `TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`. The extraction provider’s terms apply to API usage.

## Offline upload regression test

Run `node --test scripts/test-vision.cjs`. The test uses a local server, synthetic match data and a mocked Groq response. It checks both layouts, credential precedence, model selection, error handling and retention of the last good result.

## Optional: compare two JSON files

```bash
npm run compare:json -- eval/baseline.json eval/candidate.json
```

(Requires `python3` on PATH; stdlib only.)
