# V2.1 local runbook

1. `npm ci`, `npm run check`, `npm run test:article` (19 test scripts including evidence/publication integration).
2. Run `node test/product-preview.mjs --serve` after tests compile `.tmp-test`; open `http://127.0.0.1:8788/history`, `/transparency`, `/`. Preview uses labeled fictional fixtures; it is a real renderer, not a production-data demo. Restart preview after compilation because Node caches imports.
3. For runtime smoke, use an isolated Wrangler config with dummy local D1/KV/R2 identities, no AI/remote bindings and no cron; `wrangler dev --local --config <local-config>`. Do not use `--remote`, trigger scheduled refresh against production, or load production secrets.
4. Bundle with `wrangler deploy --dry-run --outdir <local-output>`; this is not a deployment.

Incident behavior: rejected evidence does not advance checked publication. Inspect structured `publication_decision` reason (`unchanged_evidence`, `changed_evidence`, `rejected_keep_last_checked`, `insufficient_evidence`) and `content_publication` gate/hash/count. Do not paste source credentials or private portfolios into logs. D1 write failure leaves previous checked KV publication; history write failure is retryable. Concurrent global publication remains a documented risk until ARCH-01.

Local output location for this session: workspace `outputs/v21-*`. Do not commit local state, private environment files or exported databases. Production access gap: connector settings reads succeeded, D1/cache reads were denied in discovery and local Wrangler authentication was invalid; do not assume those scopes are available for release.
