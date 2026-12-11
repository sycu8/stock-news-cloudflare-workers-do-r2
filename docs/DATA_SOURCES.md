# Source register

| Source | Current use | Provenance | Rights / limitation |
|---|---|---|---|
| Vietstock.vn | Existing RSS/HTML news/media | Publisher derived from exact host boundary; source and observation times separate | Existing integration, not evidence of licensed redistribution; no affiliation |
| CafeF.vn | Existing news and market widgets | Same provenance rules for news; market widgets retain existing source metadata | Redistribution and market-data SLA unverified |
| VnExpress.net | Existing business RSS | Same provenance rules | Full article republication rights unverified |
| CNBC.com | Existing international news support | Same host/time gate | Coverage and redistribution rights unverified |
| HSX.vn | Existing market snapshot integration | Existing fetchedAt/source URL; not an exchange-wide licensed quote contract | Availability, permitted downstream use and freshness SLA need review |

Known publisher is an attribution allowlist, not an assertion of accuracy or a license. The original V2.1 foundation introduced no new provider. The later owner-requested VN/US/gold/oil display adds official branded TradingView widgets for international display only; see MARKET-BOARD-REVIEW.md for coverage, delays and limitations. It does not introduce a new ingestion/redistribution API. Do not claim real-time prices, global coverage, official partnerships or financial verification from successful HTTP fetches.

New-provider acceptance record must include: legal entity/contact, dataset and universe, exchange, currency/unit, timezone/calendar, refresh frequency and delay, adjustment policy, corporate-action treatment, authentication method, provenance field mapping, retention/redistribution/attribution terms, monthly request and monetary budget, outage fallback, correction process, sample validation results. Keep credentials outside repository. Begin with a single owner-approved VN equities provider. US/crypto/FX expansion is contingent on separate rights and currency-safe contracts.

Existing news observations with absent, ambiguous or future source dates remain in storage/routing but are excluded from new source-linked editions. Source time is never replaced by fetch time. New publication evidence age cap: 48 hours at edition creation; old accepted editions retain their original timestamps rather than being presented as fresh.
