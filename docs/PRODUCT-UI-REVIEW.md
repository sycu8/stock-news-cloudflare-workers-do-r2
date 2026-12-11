# Product UI review — 11/12/2026

Implemented on feat/vietstock-trust-foundation. No merge, deployment, cloud migration, production data modification or remote cache purge.

## Delivered

- Shared header/navigation, mobile bottom bar, semantic colors and spacing for homepage, article detail, portfolio and calendar.
- Be Vietnam Pro self-hosted through /fonts/:name, with Latin/Vietnamese subsets at real weights 400/600/700. Fontsource 5.2.8; OFL license retained. Approximately 102 KB raw font assets in total, loaded by required subset/weight. No browser requests to Google Fonts or a font CDN.
- Light/dark toggle persists the existing sn_theme cookie and updates immediately without losing unsaved form input. Explicit choice persists across page navigation and reload. Home HTML cache version bumped to v5; existing per-theme keys preserved.
- Article: bounded reading width, 34/27px title, 16px body, generous line height, accessible sharing controls and honest publication-time label.
- Portfolio: editor/sidebar on desktop, stacked cards on mobile, CSV import disclosure, labeled inputs, local article links and provenance in results. Existing POST endpoints, export URLs and private-cache middleware retained.
- Calendar: two columns on desktop, one on mobile, readable event/source/date cards and explicit confidence labels.

## Validation

- TypeScript check and all 16 test scripts pass, including new font route/asset, theme and preserved form regressions.
- Browser: 42 checks = 3 routes × 2 themes × widths 360/390/700/768/1024/1440/1920. No horizontal overflow; Vietnamese font loaded.
- Theme persists across reload; unsaved watchlist input survives toggle. Empty states/onboarding checked at mobile width. Homepage search/filter/keyboard checks also pass after shared shell integration.
- Pa11y WCAG2AA: 12 combinations (3 routes × 2 themes × mobile/desktop), zero automated issues. This is not a claim of complete accessibility certification.
- Twelve actual browser screenshots supplied: each route in light/dark, desktop 1440×1100 and mobile 390×844. Fonts awaited before capture. Screenshots visually inspected.

## Reproduce

1. npm run test:article
2. node test/product-preview.mjs --serve
3. Open http://127.0.0.1:8788/article, /portfolio, /calendar or /.
4. npx --package @playwright/cli playwright-cli -s=vietstock open http://127.0.0.1:8788/article
5. npx --package @playwright/cli playwright-cli -s=vietstock run-code --filename=test/product-browser.cjs
6. node test/product-a11y.mjs

The local harness runs the compiled production renderers using clearly labeled fixtures; it rejects mutations and does not connect to Cloudflare data. Backend privacy/route regressions run separately against local fixtures. Native Safari/iOS/Android devices and authenticated production data were not tested. Cloudspace access is still unverified; no credentials or deployment configuration were guessed.

Font regeneration: python scripts/bundle-vietnamese-fonts.py. Font source: https://fontsource.org/fonts/be-vietnam-pro
