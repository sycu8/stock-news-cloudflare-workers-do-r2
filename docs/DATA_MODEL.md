# Data model

Existing D1 schema and migrations are unchanged. Article identity and indexed `/tin/:date/:slug` paths remain stable. Provenance fields distinguish `sourcePublishedAt`, `observedAt`, `timestampStatus`, `publisherId` and legacy routing `publishedAt`.

New in-memory/KV contracts: `EvidenceItem` identifies source URL, publisher, article ID, intact title quote, source timestamp and observation timestamp. `EvidenceClaim` currently supports only `UNVERIFIED_INFORMATION`. `CheckedPublication` binds gate version, input hash, publication time, source-linked claims and report. Optional report/history evidence metadata is additive; legacy entries are retained and labeled.

`NumericObservation` requires value, unit, currency (nullable only for genuinely unitless measures), asset ID, period and source ID. Checked difference/percentage calculations refuse non-finite values, zero denominators and differing dimensions. These are tested primitives, not a completed price adapter or portfolio engine.

Proposed next schema (not migrated): `assetId = exchange-qualified stable identifier`, ticker aliases with validity intervals, exchange MIC, asset type, quote currency, trading timezone/calendar; quote observation includes source ID, as-of time, received time, delayed/stale status, value/null and unit; corporate actions are separate versioned source events. Never coerce unknown values to zero or merge identical tickers on different exchanges. Multi-currency portfolio accounting needs transaction currency, settlement time, fees and timestamped authorized FX observations; do not sum unlike currencies.
