# Production audit — V2.1, 11 December 2026

Baseline main 5ca0040 / PR19. Cloudflare read-only API verified live Worker version 626837c3-1e8b-4aaf-935d-127a6b5c7e63 at 100%, deployed 13:30 UTC, same release as repository. Compatibility 2026-04-28; cron */5 * * * *. Bindings DB/D1, CACHE/KV, ASSETS/R2, AI, AI_SEARCH, IMAGES. Secret names inspected only. No Durable Object binding in this Worker; OneManCompany is a separate application. No staging environment declared. Existing identifiers are inherited configuration, not newly introduced credentials.

## Evidence inventory

| Action | Priority | Evidence / root cause | Decision |
|---|---|---|---|
| KEEP | P0 | PR18 private-cache tests; live private,no-store for portfolio/briefing | Preserve middleware and cache bypass rules |
| KEEP | P1 | PR19 Be Vietnam Pro, dark mode, 44 production viewport checks | Evolve current design, no wholesale rewrite |
| REPLACE | P0 | refreshDailyNews calls summarizeDailyOverview on every run; summarizer runs three prompts concurrently | Gate publication by evidence content hash; scheduled ingestion remains |
| REPLACE | P0 | summarizer takes generated summaryVi as input; output saved without claim validation; fixed fabricated outlook fallback | Use original evidence only; bounded extractive claims; no unsupported fallback scenario |
| IMPROVE | P0 | runSummarizationPrompt truncates all model output to 1200 chars | Reject incomplete/oversized drafts instead of cutting financial statements |
| IMPROVE | P0 | current news cluster uses first ten normalized title words + hour | Preserve numeric and asset differences; do not collapse distinct events sharing a prefix |
| IMPROVE | P0 | analyzeSentimentForArticles loops raw articles and generated text | Dedupe original evidence and document article sentiment separately |
| REPLACE | P1 | Live DOM: 169836 HTML characters, 48 revision details, 98811 history text characters | Dedicated paged history; brief homepage preview only |
| BUILD NEW | P0 | No publication evidence schema / fact gate | Strict source-linked claim validation, failure tests, last accepted publication |
| BUILD NEW | P1 | No public data methodology page | Useful transparency view with source freshness and limitations |
| IMPROVE | P2 | AI search lexical + English embedding model; no matched terms returns first unrelated articles | Refuse unrelated fallback; retain existing search architecture |
| KEEP | P1 | Existing stable /tin/:date/:slug routes, SSR/RSS/JSON-LD | Preserve paths, add history canonical; no mass redirects |
| REMOVE | P0 | Every cron appends near-identical snapshots | Suppress unchanged publication writes; do not delete old snapshots |

## Discovery coverage

Reviewed Worker routes/APIs, cron, RSS/HTML ingestion, provenance parsing, summarizer prompts, morning brief, explain cache, news clustering, keyword sentiment, heuristic Fear/Greed, R2 intel snapshots, AI Search, typed Env, scripts, workflow and tests. API search currently returns ranked documents, not a fully grounded financial analyst. AI_SEARCH binding is also used by a separate website crawl/container integration. R2 investor daily object is overwritten per date, not an immutable publication history. Cron crawl runs each 30 minutes.

Live screenshots and DOM confirm expanded latest history and collapsed older text remain in HTML; there is no hydration duplicate framework. Repetition originates in time-driven regeneration plus storing every generation, then rendering all history. Fixed string slicing causes possible truncation. Browser shows repeated leading/concluding summary wording and unsupported causal wording in assumptions; no independent financial truth verification was performed.

Owner project review: orangecloud.vn uses explicit community/demo disclaimers and compact disclosure; vnciv.orangecloud.vn exposes VI/EN and source-first positioning. chayrung.vn was unavailable through web fetch, not treated as reviewed. No unrelated project source changed.

## Baselines and gaps

Lighthouse mobile laboratory report: outputs/v21-production-baseline-mobile.json. Field p75 LCP/INP/CLS and actual monthly bills are not established by lab runs. Billing access/provider redistribution rights are not verified; these are release/expansion blockers, not assumed zero costs. Existing CI performance threshold is 80, below new target 95. Existing AI upper bound is 288 scheduled runs/day × 3 daily report prompts = 864 daily report prompt attempts/day, excluding fallback, article enrichment, explanations, embeddings and crawl. This is configuration-derived capacity, not measured invoices or actual usage.

No production write, refresh trigger, subscription, migration or resource deletion performed during V2.1 discovery.
