# VietStock Intelligence

[**Đọc tin thị trường**](https://stocknews.orangecloud.vn/) &nbsp; · &nbsp; [Current Features](#current-features) · [Architecture](#architecture) · [Local Setup](#local-setup)

Vietnamese market news on Cloudflare Workers. Browse curated headlines, check publication times and follow links to the source articles.

Theo dõi tin thị trường Việt Nam theo thời điểm đăng và mở bài gốc để đối chiếu thông tin.

> **Try it** · Pick a headline, compare the publication time with the feed update and open the original report for context.

The news feed runs on TypeScript and Hono on Cloudflare Workers. The refresh job runs every five minutes.

## Current Features

- Automatically crawls news from `RSS` and approved `html_list` sources (with `robots.txt` checks where applicable).
- Dynamic source management in D1 (`news_sources`) via admin UI (create/toggle/delete).
- Scheduled refresh via Cloudflare Cron every 5 minutes (`*/5 * * * *`).
- Stores articles, daily reports, media briefs, and crawl run logs in D1.
- Caches homepage/API payloads in KV for faster responses.
- Serves assets from R2 (`/assets/*`) and stores AI-generated thumbnails.
- Article enrichment pipeline:
  - extracts source image (`og:image`) when available,
  - summarizes content with Workers AI (OpenAI fallback),
  - generates representative images when needed.
- Unified UI:
  - featured/hot articles and hot keywords,
  - filter by date/keyword/source/sentiment,
  - pagination,
  - daily briefs & media section,
  - market board from CafeF data,
  - smart intraday history timeline with sentiment/change highlights.
- SEO/UX:
  - metadata, Open Graph, JSON-LD,
  - logo + favicon,
  - Google Font Montserrat,
  - mobile navigation, back-to-top, and client auto-refresh every 5 minutes when data changes.
- UX & reliability (recent):
  - Sticky nav with logo shortlink to `/` (refresh home); header logo also links home.
  - **Tin vắn**: tab **Trong nước** (default) vs **Nước ngoài**; international finance sources (e.g. CNBC) appear under the foreign tab; sentiment badges on brief lines.
  - Image proxy **`/img`** with **Cloudflare Images** binding (`env.IMAGES`) when available, else `cf.image` transforms; `Accept`-aware AVIF/WebP; `onerror` fallback to brand logo.
  - Performance & a11y baseline: skip link, landmarks, cache headers on HTML/JSON/RSS, optional RUM `POST /api/rum`, CI workflow (Lighthouse + Pa11y smoke tests).

## Architecture

- Runtime: Cloudflare Workers
- Framework: Hono
- Storage:
  - D1: articles, reports, media items, source config, crawl runs
  - KV: cached payload, view counters, report history snapshots
  - R2: logo/fallback assets/AI-generated thumbnails
- AI:
  - Workers AI (`env.AI`) for summarization, explain, and image generation; optional **AI Gateway** on `AI.run` when `AI_GATEWAY_ID` is set
  - OpenAI for fallback text and translations; optional routing via **AI Gateway** when `AI_GATEWAY_ACCOUNT_ID` + `AI_GATEWAY_ID` + `CF_AIG_TOKEN` are configured (`src/services/ai-config.ts`)
  - Per-task model env vars (Workers + OpenAI) — see Environment Variables

## Image delivery (Cloudflare)

### Remote RSS / article thumbnails (this repo)

External HTTPS image URLs are rewritten to same-origin proxy URLs. The Worker implements:

`GET /img?u=<url-encoded-https-url>&w=<16-4096>&q=<40-100>`

Uses the incoming request’s **`Accept`** header (forwarded internally) so responses can be **AVIF** or **WebP** when the browser supports them (smaller bytes, faster LCP).

- **Primary:** **Cloudflare Images** Worker binding [`env.IMAGES`](https://developers.cloudflare.com/images/transform-images/bindings/) — configured in `[images] binding = "IMAGES"` in `wrangler.toml`. Implementation: fetch upstream bytes, then `ImagesBinding.input(...).transform({ width, fit: "scale-down" }).output({ format: image/avif|webp|jpeg, ... })` in `src/services/cf-image-fetch.ts`.
- **Fallback:** `fetch(upstream, { cf: { image: { … format from Accept, anim: false, metadata: "none", … } } })` when the binding path is unavailable or fails (still edge-resized).
- **Fallback (last resort):** plain upstream fetch without transforms if resizing does not yield a raster image (e.g. some edge cases).
- **Responsive images:** `srcset` uses multiple `w` values (e.g. 320, 640, 960, 1200) on `/img` for the same `u`.
- **Same-origin assets** under `/assets/*` are **not** passed through `/img` in the markup; they are served from R2 as before.

**Account / zone requirements**

- The **Images binding** uses the **Cloudflare Images** transform pipeline (billing per documented transformation quotas).
- The **`cf.image`** fallback relies on **Image Resizing / Images** entitlements on your zone/account.
- Local `wrangler dev` may use a reduced local Images mock; validate real output on a deployed Worker or use `wrangler dev --remote` for full fidelity.

### Cloudflare Images library (`imagedelivery.net`)

For assets you **upload** via the Cloudflare Images dashboard or API, use delivery URLs:

`https://imagedelivery.net/<account_hash>/<image_id>/<variant_name>`

Store `image_id` + variant in D1 if you migrate logos/thumbnails off R2. Those URLs can be used **directly** in `<img src>` without `/img`.

### Product roadmap (terminal vision)

Phased feature backlog: **[ROADMAP.md](ROADMAP.md)** (watchlists, briefings, personalized alerts, licensed market data). Data-heavy features (volume, foreign flow) need explicit licensed feeds before UI promises go live.

## Mobile apps (iOS & Android)

Capacitor native shells live in **`mobile/`** — see [mobile/README.md](mobile/README.md) for build and store submission steps.

- **App ID:** `vn.orangecloud.stocknews`
- **Privacy:** https://stocknews.orangecloud.vn/privacy
- **Terms:** https://stocknews.orangecloud.vn/terms
- **Store guides:** `mobile/store/SUBMISSION_CHECKLIST.md`

## Main Project Structure

```text
.
├─ migrations/
│  ├─ 0001_init.sql
│  ├─ 0002_sources.sql
│  ├─ 0003_media_items.sql
│  └─ 0004_articles_image_url.sql
├─ src/
│  ├─ config/sources.ts
│  ├─ services/
│  │  ├─ fetch-news.ts
│  │  ├─ refresh.ts
│  │  ├─ summarizer.ts
│  │  ├─ source-extract.ts
│  │  ├─ image-gen.ts
│  │  ├─ daily-media.ts
│  │  ├─ cafef-market.ts
│  │  ├─ cf-image-fetch.ts
│  │  └─ sentiment.ts
│  ├─ ui/
│  │  ├─ render.ts
│  │  ├─ admin.ts
│  │  └─ rss.ts
│  ├─ db.ts
│  ├─ index.ts
│  └─ types.ts
├─ .env.example
├─ package.json
└─ wrangler.toml
```

## System Requirements

- Node.js 20+
- Wrangler 4+
- Cloudflare account with D1, KV, R2, and Workers AI access

## Local Setup

1. Install dependencies:
   - `npm install`
2. Create local environment file:
   - copy `.env.example` to `.dev.vars`
3. Authenticate Cloudflare:
   - `npx wrangler login`
4. Create resources (if not created yet):
   - D1: `npx wrangler d1 create vn_market_news`
   - KV: `npx wrangler kv namespace create CACHE`
   - KV preview: `npx wrangler kv namespace create CACHE --preview`
   - R2: `npx wrangler r2 bucket create vn-market-assets`
5. Put generated IDs into `wrangler.toml` (D1/KV/R2/account).
6. Apply migrations:
   - local: `npm run migrate:local`
   - remote: `npm run migrate:remote`
7. Run locally:
   - `npm run dev`

## Environment Variables and Secrets

In `.dev.vars`:

- `ADMIN_REFRESH_TOKEN` (required)
- `OPENAI_API_KEY` (optional)
- `OPENAI_MODEL` (default: `gpt-5.5`) — base model when task-specific overrides are unset
- **Optional per-task OpenAI models**: `OPENAI_MODEL_SUMMARY` (article + daily report text), `OPENAI_MODEL_EXPLAIN` (`/api/news/explain`)
- **Optional AI Gateway** (analytics, caching, rate limits): set `AI_GATEWAY_ID` + `AI_GATEWAY_ACCOUNT_ID` (same hex as `account_id` in `wrangler.toml`) in `[vars]`, then `CF_AIG_TOKEN` in secrets. OpenAI `fetch` targets `https://gateway.ai.cloudflare.com/v1/{account}/{gateway}/openai/chat/completions` per [OpenAI provider routing](https://developers.cloudflare.com/ai-gateway/usage/providers/openai/). Workers `AI.run` also receives `gateway: { id }` when `AI_GATEWAY_ID` is set.
- **Optional Workers AI overrides**: `WORKERS_AI_MODEL_SUMMARY`, `WORKERS_AI_MODEL_EXPLAIN` (defaults to summary model if unset), `WORKERS_AI_MODEL_IMAGE` (thumbnail generation; default SDXL Lightning)
- `AI_GATEWAY_SKIP_CACHE`: set to `false` to allow gateway-side cache on Workers AI runs (default skips cache)
- `ALLOW_ADMIN_QUERY_TOKEN`: optional emergency compatibility flag. Keep unset/`false`; admin should use `/admin/login` cookie auth or the `x-admin-token` header so secrets do not leak into URLs/logs.
- Optional machine OAuth: `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` enable `client_credentials` on `POST /oauth/token`. Authorization-code login stays disabled.
- Optional Web Push: `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (base64url). Without them, subscribe stays unavailable.

Set production secrets:

- `npx wrangler secret put ADMIN_REFRESH_TOKEN`
- `npx wrangler secret put OPENAI_API_KEY`
- `npx wrangler secret put CF_AIG_TOKEN` (optional; AI Gateway authenticated requests)

Current key bindings in `wrangler.toml`:

- `DB` (D1 binding)
- `CACHE` (KV binding)
- `ASSETS` (R2 binding)
- `AI` (Workers AI binding)
- `crons = ["*/5 * * * *"]`

## Key Routes and API

- `GET /`: homepage dashboard (SSR); query params include `source`, `sentiment`, `date`, `q`, `page` (bounded).
- `GET /search`: redirects to `/` preserving query string (alias for “ticker/search” style URLs).
- `GET /article?u=<encoded_url>`: article detail page (`d` optional for consistency with redirects).
- `GET /img?u=<encoded_https_url>&w=<px>&q=<quality>`: optimized remote image proxy (see Image delivery). Public/private/local hosts and credential-bearing URLs are rejected.
- Image proxy responses are cached at the Cloudflare edge and in browsers for one year with `immutable`; cache keys include source URL, width, quality, and negotiated output format.
- `GET /api/news/today`: JSON feed for current day (`date`, `source`, `page`, `pageSize` bounded).
- `POST /api/rum`: accepts JSON beacon from the homepage (structured logs); used for metrics experiments.
- `GET /rss/today`: RSS 2.0 feed for today (cache-friendly headers).
- `GET /health`: JSON liveness probe for uptime monitors.
- `GET /robots.txt`: crawl policy; references the sitemap URL for the current host.
- `GET /sitemap.xml`: XML sitemap ([Sitemaps.org protocol](https://www.sitemaps.org/protocol.html)) with canonical public URLs (homepage, key pages, recent articles, HSX top-volume symbols); regenerated on each request from D1 + live market snapshot so new articles appear after crawl.
- `GET /`: homepage includes a [`Link` header (RFC 8288)](https://www.rfc-editor.org/rfc/rfc8288) for agent discovery (`api-catalog`, `service-doc`, `service-desc`, `describedby`).
- `GET /.well-known/api-catalog`: [RFC 9727](https://www.rfc-editor.org/rfc/rfc9727) API catalog as `application/linkset+json` (profile `https://www.rfc-editor.org/info/rfc9727`). The top-level `linkset` array has **one object per public API**; each object sets `anchor` to that API’s URL and includes `service-desc` (shared `openapi.json`), `service-doc` (`/docs/api#…`), and `status` (`/health`). `HEAD` uses the same `Content-Type` and `Link` header (Section 2).
- `GET /.well-known/oauth-protected-resource`: [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728) OAuth protected resource metadata (`application/json`). Includes `resource` (this host’s HTTPS origin), `authorization_servers` (defaults to the same origin so it pairs with `/.well-known/oauth-authorization-server`; override with Worker var `OAUTH_AUTHORIZATION_SERVERS` as comma-separated issuer URLs), `scopes_supported`, and `bearer_methods_supported`. Some JSON `401` admin responses include `WWW-Authenticate: Bearer resource_metadata="…"` (RFC 9728 §5).
- `GET /.well-known/openid-configuration` / `GET /.well-known/oauth-authorization-server` / `GET /.well-known/jwks.json`: discovery for the same-host issuer. `GET /oauth/authorize` stays `501`. `POST /oauth/token` issues `client_credentials` tokens only when `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` are set; otherwise it returns `400`.
- `POST /mcp`: JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`). `GET /api/clusters`, `GET /api/rum/summary`, and `GET /api/push/vapid` are public reads.
- `GET /docs/api`: short human-readable list of public APIs.
- **WebMCP** ([spec](https://webmachinelearning.github.io/webmcp/)): the home page registers `navigator.modelContext.registerTool()` tools at the end of the document (with retries for late `modelContext`), including navigation, `/api/news/today` fetch, scroll targets, and AI Explain.
- `GET /openapi.json`: minimal OpenAPI 3.1 document for public read endpoints.
- `POST /admin/refresh`: manually trigger refresh (`x-admin-token` header).
- `GET /admin/login`: admin cookie login. API-style admin calls can use `x-admin-token`; query-string tokens are disabled unless `ALLOW_ADMIN_QUERY_TOKEN=true`.
- `POST /admin/sources`: add source (`rss` or `html_list`).
- `POST /admin/sources/:id/toggle`: enable/disable source.
- `POST /admin/sources/:id/delete`: delete custom source.
- `GET /assets/*`: serves static assets/thumbnails from R2.

## Operations

- Cron runs every 5 minutes to fetch new content and update reports/media/sentiment.
- Frontend polls every 5 minutes and auto-reloads when fresh data is detected.
- Manual trigger:
  - `curl -X POST http://127.0.0.1:8787/admin/refresh -H "x-admin-token: <token>"`

## Production Deployment

Pushes to `main` deploy `vn-market-daily-worker` with [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The workflow uses repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (Workers edit token for account `4c15704ef706b9c8954cd6f9feb678d8`). It does not apply D1 migrations. There is no Cloudflare Workers Builds or Pages project for this site; the custom domain stays attached in the dashboard.

1. Verify `wrangler.toml` account and all bindings.
2. Ensure remote migrations are applied:
   - `npm run migrate:remote`
3. Deploy:
   - `npm run deploy` (runs TypeScript check first via `predeploy`)
   - or `npm run deploy:safe`
4. Smoke test:
   - `/`
   - `/api/news/today`
   - `/img?u=<encoded-https-url-of-a-tiny-test-image>&w=64&q=80` (expect `image/*` response)
   - `/health`
   - `/robots.txt` and `/sitemap.xml` (expect 200)
   - `/rss/today`
   - `/admin/login`

### Rollback / Revoke Bad Deploy

Cloudflare Workers supports immediate rollback to a previous Worker version with Wrangler. Rollback creates a new active deployment pointing traffic back to the selected previous version; it does not change local files or roll back D1/KV/R2 data/resources.

1. List recent deployments:
   - `npm run deploy:history`
2. Roll back to the previous deployed version:
   - `npm run deploy:rollback:latest`
3. Roll back to a specific version ID:
   - `npm run deploy:rollback -- <VERSION_ID> --message "Rollback bad deploy"`
4. Smoke test after rollback:
   - `/health`
   - `/`
   - `/api/news/today`
   - `/rss/today`

If the bad release included a D1 migration, treat rollback as code-only first, then apply a forward-compatible corrective migration. Do not delete or manually rewrite production D1/KV/R2 data as part of a blind rollback.

### Crawling / SEO

- After deploy, confirm `https://<your-domain>/sitemap.xml` returns XML (HTTP 200) and lists public URLs.
- **`/robots.txt` must point at that sitemap** (`Sitemap: https://<your-domain>/sitemap.xml`). If `/robots.txt` on a custom domain shows unrelated boilerplate and not the `Sitemap:` line above, another Cloudflare setting or route may be serving `robots.txt` before this Worker; route the hostname to this Worker or remove the conflicting `robots.txt` source so crawlers see our file.

## CI (GitHub Actions)

Workflow `.github/workflows/perf-a11y-ci.yml` runs on push/PR to `main`: installs deps, boots `wrangler dev` locally, runs smoke curls, Lighthouse CI (`.lighthouserc.json`), and Pa11y CI (`.pa11yci.json`).

Scripts:

- `npm run ci:lighthouse`
- `npm run ci:a11y`

## Changelog (high level)

| Area | Summary |
|------|---------|
| Images | `/img` + `env.IMAGES` transforms + `cf.image` fallback; `Accept`-aware formats; responsive srcset; README for `imagedelivery.net` library URLs |
| Tin vắn | Domestic / foreign tabs; CNBC-class sources in foreign tab where topic matches |
| Navigation | Logo links to `/`; sticky nav includes logo button |
| Performance | Cached HTML/API/RSS headers; bounded query params |
| Repo | Lighthouse + Pa11y gates, RUM endpoint hooks in UI |

## Business Notes

- "Market scenario (heuristic)" content is informational only.
- This service is not investment advice.
- Respect source robots/terms before enabling HTML crawling.
