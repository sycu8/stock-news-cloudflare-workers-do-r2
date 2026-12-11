# Cost model and limits

Actual Cloudspace invoice and per-product usage were not available. No paid provider/service added, no subscription changed. Do not report project cost as zero.

Configuration-derived old daily-report capacity: 288 cron runs/day × three prompt attempts = 864 attempts/day, or 25,920 per 30 days, excluding retries/fallback, article summary/explanation, embeddings and crawl. This is not observed usage. New extractive report path uses **0 generation calls/tokens**; tests verify no model invocation. Ingestion and existing market fetch frequency remain unchanged, so no claim that all network/storage costs disappeared.

Illustrative Workers-only budget under Standard pricing: $5/month base account fee, 10 million requests and 30 million CPU ms included; overage $0.30/million requests and $0.02/million CPU ms. Formula: `5 + max(0,requests-10m)/1m*0.30 + max(0,cpuMs-30m)/1m*0.02`. Example 1m requests × 7ms = $5 Workers-only; 15m × 7ms = $8 Workers-only. These are assumptions, not a VietStock quote. D1, KV, R2, AI, images, logs, providers and other Workers sharing the account must be added. Source checked 2026-12-11: [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

Current deterministic caps: eight evidence claims, 400-character intact titles, history 48/day with three-day TTL, publication cache 14-day TTL, search shortlist 40 and input query 120 characters. A zero-generation budget is enforced by the code path, not a mutable remote billing limit. Full configurable multi-service budgets need measured invoices, agreed spending ceilings and approved coordinator/storage. Do not activate an account-wide spending cutoff without evaluating other Cloudspace projects.

Next measurement: export 7/30-day requests, CPU, D1 rows, KV operations, R2 operations/storage, AI model tokens/neurons, image usage and provider requests; attribute by module, compare before/after and select ceilings. Production logs/traces configuration must be reconciled: local config top-level observability is disabled despite nested log/trace flags; do not claim logs are persisted until verified.
