# Hourly VN/US research ideas

Implemented on a feature branch; no production deployment or new provider credentials required.

## Product scope

Homepage has four groups: VN and US, each with short term (1–4 weeks) and medium term (1–3 months). These are research candidates triggered by reported company events, not buy recommendations. Each candidate shows intact source headlines, publisher, source time and a route to read the article. No inferred target price, entry price, return probability or made-up market data.

Short-term eligibility: an explicit company mention plus an event term in a source headline from the last 72 hours. Medium-term eligibility: at least two different headlines from two publishers in the last 30 days mentioning business performance/activity. This is source diversity, not independent confirmation or investment quality. Sort by publisher count then recency. Negative events may qualify too; the UI explains this.

Coverage is the explicit 20-VN/12-US universe in `src/config/idea-universe.ts`, not all exchange listings. Missing matches or insufficient sources produce an empty group. Original headline language is preserved. Existing sentiment classification is unchanged; English-only stories may be neutral under the current Vietnamese heuristic.

## Data and cadence

- CNBC U.S. Markets RSS moves into the main news pipeline (it previously appeared only in media).
- Add Federal Reserve and SEC press-release RSS as official US policy/regulatory context.
- Same ten-minute ingestion cron; no paid API or account expansion.
- After RSS storage, calculate at most one published snapshot per UTC hour, scanning up to 3,000 retained articles from 30 days. No AI calls for idea generation.
- Existing D1 stores articles; existing KV holds `stock-ideas:hourly:v1` for 48 hours. No migration. Startup waits for the next ingestion cycle, not a public request-triggered fetch.
- Failed updates preserve the previous snapshot. After 75 minutes the UI hides candidates and explicitly labels staleness. KV is eventually consistent: simultaneous executions could duplicate a calculation; this does not provide a global transactional exactly-once guarantee.
- New US feeds use RSS titles/excerpts and skip full-page enrichment. Respect administrator source disable choices through the existing insert/update behavior.

## Verified sources

- CNBC feed: https://www.cnbc.com/id/15837362/device/rss/rss.html
- Fed directory: https://www.federalreserve.gov/feeds/feeds.htm ; feed: https://www.federalreserve.gov/feeds/press_all.xml
- SEC directory: https://www.sec.gov/newsroom/press-releases ; feed: https://www.sec.gov/news/pressreleases.rss

Observed on 2026-12-11: HTTP 200 and the project's parser produced 30 CNBC, 20 Fed and 25 SEC articles, all with valid source timestamps. Availability from the Cloudflare runtime remains to be checked after an approved release. Feed availability does not grant full-text republishing rights.

## Validation

TypeScript and full article suite passed. New SQLite/KV tests cover evidence provenance, AI-summary exclusion, stale/future/unknown-source rejection, ticker ambiguity, duplicate publishers, horizon windows, hourly idempotency, failed DB writes, registered feeds and RSS normalization. Browser checks: desktop dark, mobile dark/light, no horizontal overflow. Pa11y: four desktop/mobile light/dark cases passed with zero errors. Local Lighthouse measured performance 89 and accessibility 100 (LCP 3.2s, zero blocking time and zero layout shift); these are local fixture measurements, not production benchmarks. Local review uses explicit illustrative content; FPT/NVDA examples are not live recommendations.

Before presenting actionable trade ideas, add licensed/reliable VN and US price/volume history and fundamentals, exchange-qualified security identity, a validated ranking method and performance evaluation. Current implementation deliberately labels the output as research candidates.
