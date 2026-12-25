# Setup checklist

## 1. Install

```bash
npm install
```

**Node.js 20+** required.

## 2. Environment

Copy the example only when creating a new local configuration. Preserve any existing session, storage and verification settings.

```bash
cp .env.example .env
```

In `.env`:

1. **`GROQ_API_KEY`**: vision extraction API key (required for uploads to work).
2. Optional **`GROQ_MODEL`**: leave this unset to use the supported vision model. The commented Scout example is obsolete.
3. Optional **`CHAT_VISION_MAX_TOKENS`**: default `8192`. Large scoresheets need headroom for valid JSON with `json_object` mode; if the API rejects max output, try `4096`.
4. Optional **`SESSION_SECRET`**: 32+ random characters. Required when `NODE_ENV=production`; omitted locally uses a dev-only default.
5. Optional **`UPSTASH_REDIS_REST_URL`** / **`UPSTASH_REDIS_REST_TOKEN`**: omit locally (uses **`.user-data/`**); required on Vercel for persistence.

### Rotate a Groq key

1. Create a replacement key in the [Groq console](https://console.groq.com/keys). Store it only in the server environment.
2. Set `SCORESHEET_GROQ_API_KEY` as a server-only production secret. It takes precedence over `GROQ_API_KEY`. Use a separate `GROQ_API_KEY` for local testing. Local process variables take precedence over `.env`. Restart the local server. On Vercel, update the project variable for the intended environment and redeploy.
3. Leave `GROQ_MODEL` unset for the [current default vision model](https://console.groq.com/docs/model/qwen/qwen3.8-27b), `qwen/qwen3.8-27b`. The old Llama 4 Scout setting automatically maps to this default after [Groq retired Scout](https://console.groq.com/docs/deprecations). Other model overrides must support image input and JSON mode.
4. Verify a real upload with synthetic data in a fresh browser session. A successful upload replaces that session’s previous match. Retire the old credential once all environments using it have migrated.

A startup message confirming a key is set checks only its presence. `EXTRACTION_AUTH` indicates an absent key, rejected credential or denied access. `EXTRACTION_MODEL` indicates an unavailable model. `EXTRACTION_RATE_LIMIT` means you should wait before retrying.

## 3. Run

```bash
npm start
```

Open the app; the terminal should show that the extraction API key is set.

## Images only

Use **JPEG, PNG, GIF, or WebP**. Size limits: **`UPLOAD_MAX_FILE_MB`** (multipart; default **20** locally, **~4** on Vercel because the **whole request body is ~4.5MB max** on Vercel) and **`VISION_MAX_DATA_URL_MB`** (base64 sent to the vision API; default **3.5**). Base64 is ~33% larger than the raw file; for bigger images use self-hosting/Docker or a direct-to-storage upload flow.

## Docker

Node-only image: see `Dockerfile`. Build: `docker build -t scoresheet-analyser .`, then pass the server environment at runtime with `--env-file .env`.

## Vercel

Set **`SCORESHEET_GROQ_API_KEY`**, **`SESSION_SECRET`**, **`SCORESHEET_REDIS_REST_URL`** and **`SCORESHEET_REDIS_REST_TOKEN`** in production and redeploy. Keep **`SESSION_SECRET`** unchanged when restoring Redis so previous browsers can access their saved games. The server reads the original `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` pair only if both dedicated Redis variables are absent. Use separate storage for local development and previews.

Create a Redis database in the [Upstash console](https://console.upstash.com/), copy the REST URL and token into Vercel.

Optional **upload limits** (same Redis): defaults are **20 uploads per hour** per IP+session (`UPLOAD_RATELIMIT_MAX`, `UPLOAD_RATELIMIT_WINDOW`).

Optional **Cloudflare Turnstile** (bot friction): create a widget in [Cloudflare Turnstile](https://dash.cloudflare.com/), set **`TURNSTILE_SITE_KEY`** and **`TURNSTILE_SECRET_KEY`** on the host (both required for verification to succeed).

## Compare two extraction JSON files

```bash
npm run compare:json -- path/to/a.json path/to/b.json
```
