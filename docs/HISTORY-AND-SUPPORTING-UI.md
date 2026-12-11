# History and complete interface alignment — 11 December 2026

History now renders chronological, expandable report revisions with Vietnam update time, counts and count changes, overview/outlook/assumptions, a full empty state and the actual retention limit. Consecutive identical versions are collapsed only in the view; no stored history is removed. Malformed timestamps are excluded instead of inventing a date. Additional revisions remain available under a native disclosure without JavaScript.

Aligned the remaining HTML pages with Be Vietnam Pro, shared navigation/footer, light/dark colors, responsive spacing and keyboard focus: desk, intel, stocks, notifications, status, privacy, terms, downloads, admin login/dashboard/sources and API documentation. Archive dates link to the readable daily news, with JSON as a secondary download. Admin POST targets and notification opt-in flows are retained. Added a local brand favicon. Homepage HTML cache namespace advances to v7 so old markup is not served from KV.

No schema migration, backfill, production database restore or third-party configuration change is required. The existing release workflow verifies Cloudspace bindings and migration status before deploying.

Validation artifacts are in the workspace outputs folder: history-tests.log, supporting-browser-results.log, supporting-pa11y-results.log and rebuild-*.png. Local screenshots use conspicuously labeled sample content; no real admin credentials or mutation actions are used in browser tests. Production smoke follows deployment.
