# Deployment checkpoint — not authorized

This candidate is local on `feature/vietstock-intelligence-v2`. No merge/deploy/remote migration/DNS or production resource changes. Master spec §33 explicitly requires approval for architecture and production-sensitive changes. Existing main workflow deploys automatically; do not merge as a way to bypass this checkpoint.

Baseline observed Worker: `vn-market-daily-worker`, Cloudspace account `4c15704ef706b9c8954cd6f9feb678d8`, version `626837c3-1e8b-4aaf-935d-127a6b5c7e63` at 100%; repository main `5ca0040fb9b362955de3bc2fb0e9bf39c5c70533`. Re-read immediately before any future release; it may have changed.

Before approval: close global publication atomicity decision, source rights and brand confusion review; reconcile configured/deployed binding IDs without exposing secrets; obtain measured budget and valid deployment scopes; inspect screenshots and test/performance evidence; decide whether conservative extraction is the desired interim editorial behavior. Full semantic Fact Gate, licensed multi-market data and full bilingual product are not complete.

After specific approval only: backup the current D1 and relevant KV/R2 publication state, record live version, run CI on exact reviewed commit, apply only reviewed migrations (none in current candidate), deploy through the established workflow, verify health/private cache/source attribution/stable article routes/themes, and monitor publication/log costs. Do not operate unrelated Cloudspace resources.

Rollback proposal: restore the recorded previous Worker version through the established workflow or Wrangler rollback with verified credentials. Current candidate adds only namespaced KV values and optional metadata, with no schema deletion. Old code ignores new namespaces and optional history fields; retained old data remains available. D1 daily report text may already have changed after a future run, so rolling back Worker code does not restore previous report text—use the approved backup if necessary. Do not delete new keys or restore production data automatically. No rollback action was executed in this task.
