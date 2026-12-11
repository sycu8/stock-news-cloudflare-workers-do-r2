# V2.1 local validation — 2026-12-11

Candidate scope and incomplete work are tracked in IMPLEMENTATION_TRACKER.md. No production release occurred.

| Check | Observed result | Scope |
|---|---|---|
| TypeScript `npm run check` | Passed | Current source |
| `npm run test:article` | 19 scripts passed | Existing routing, resilience, provenance, private cache, UI; new evidence/SQLite/KV/Worker routes |
| Extended publication test | Passed after added morning-brief correction, history-write failure and retry cases | `node test/evidence-publication.test.mjs` |
| Wrangler bundle | `deploy --dry-run` succeeded | Local bundle only; no deployment |
| Real local workerd smoke | 200 for history, methodology VI/EN and Vietnamese font | Isolated local D1/KV/R2, no remote bindings/secrets/cron |
| Browser responsive inspection | 64 cases, no horizontal overflow or viewport mismatch | Eight routes × four widths (320/390/768/1440) × light/dark; Be Vietnam Pro computed family |
| Browser actions | Theme toggles, English methodology switch, history date form navigation worked | Local renderer with explicit fictional-data banner; date form test verifies navigation, not production history contents |
| pa11y WCAG2AA | 16/16 cases, zero reported errors | Home/history/methodology VI/EN × light/dark × 390/1440 |
| History payload benchmark | 43,954 → 1,885 bytes, 95.71% reduction | Identical 48 fictional entries, history HTML fragment only; baseline main commit 5ca0040 |

Adversarial tests cover altered numeric value, currency, asset, period, negation, truncated quote, invented citation, unsupported claim type/field, deceptive publisher host, missing/invalid/future/stale timestamps, instruction-like title, duplicate URLs and distinct numeric headlines. Dimensional calculation tests reject mismatches and zero denominator. Integration tests preserve the checked marker on D1/history failures, retain last checked output on rejected input, suppress unchanged editions, refresh brief after correction, prevent retry from appending another identical latest history entry, and avoid all publication model calls. These do not establish cross-isolate atomicity.

## Lighthouse laboratory results

| Target | Performance | Accessibility | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|
| Existing production home baseline | 98 | 98 | 92 | 1,180 ms | 0 | 60 ms |
| Local history after contrast/heading fixes | 99 | 100 | 50 | 1,665 ms | 0.00081 | 0 ms |

Different routes/data/environments: these numbers are **not** a before/after production speed comparison. History intentionally has `noindex,follow` and no canonical indexing target because retention is three days; its SEO score is not a release ranking metric. A description tag was subsequently added. Earlier history run was accessibility 94 due to orange contrast and skipped heading level; fixes were validated by the 100 score and 16 pa11y cases. Field p75 LCP/INP/CLS and sustained load/cost measurements remain unknown. Initial baseline command emitted no category scores due to argument parsing; only the later complete baseline is used here.

## Artifacts

Artifacts are in this chat workspace's `outputs/` (not production and not committed database exports):

- `v21-history-desktop.jpg`, `v21-history-mobile-dark.jpg`: running local renderer.
- `v21-transparency-mobile-dark.jpg`, `v21-home-desktop.jpg`: running local renderer, fictional-data banner.
- `v21-before-desktop.jpg`: existing production baseline. A second attempted mobile baseline stayed at 1280px; it is not valid mobile evidence and is not presented as such.
- `v21-responsive-checks.json`, `v21-pa11y.log`, `v21-tests-final.log`, `v21-history-payload.json`.
- `v21-production-baseline-final.json`, `v21-history-mobile-final.json`, `v21-worker-build.log`.

Reproduce history payload benchmark after compiling tests with `node test/history-payload-benchmark.mjs`. Real source-bound publication behavior is tested through Worker handlers and SQLite/KV integration; UI fixture screenshots alone are not proof of live data ingestion.

Remaining release gates: transactional publication architecture, rights/coverage and billing evidence, full bilingual/product modules, brand clearance, valid scoped production credentials and specific owner release approval. Rollback procedure is in DEPLOYMENT.md; code rollback does not automatically restore changed D1 report text.
