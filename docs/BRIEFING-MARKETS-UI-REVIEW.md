# Briefing and markets UI — 11/12/2026

Branch: feat/vietstock-trust-foundation. No merge, deploy, cloud configuration, data migration or production write.

## Changes

- Morning briefing and markets now use the shared Be Vietnam Pro shell and persisted light/dark theme. Desktop navigation includes both routes; mobile exposes them in a compact secondary navigation while keeping the three bottom navigation destinations.
- Briefing: readable primary column, separate context/outlook/assumptions, sentiment and priority-reading sidebar, single column on mobile. AI generation time and snapshot generation time are explicitly separate labels. Private personalized note remains in the existing protected briefing response.
- Markets: sentiment/methodology overview, sector news distribution and HSX volume panels. Bars use actual percentages (previous UI exaggerated widths by 2.5); labels use Vietnamese decimal commas. News share is not described as investment flow. Unknown HSX source time is explicitly labeled rather than substituted with snapshot generation time.
- Missing news does not render the fallback neutral score as an observed value. Missing brief, headlines, sectors and volumes have explicit empty states.
- Home cache version v6 reflects navigation changes. No backend ingestion or calculation changed.

## Validation

- TypeScript and all 17 repository test scripts pass. New regression tests cover themes, time labels, escaping, navigation, actual percentage widths, missing data and no fabricated neutral score.
- 36 viewport checks: 2 routes × 2 themes × widths 360/390/700/768/901/1024/1051/1440/1920. No horizontal overflow; Vietnamese font loaded.
- Persisted dark theme, mobile cross-navigation, method disclosure and empty states pass.
- Shared navigation: additional 12 width/route regression checks on homepage, article, portfolio and calendar.
- Pa11y WCAG2AA: 8 combinations (2 routes × 2 themes × 390/1440px), zero automated issues. This is not a complete accessibility certification.
- Eight viewport screenshots plus two mobile scrolled screenshots visually reviewed. Actual production renderers run in the local fixture harness. No production dataset connected. Physical Safari/iOS/Android devices were not tested.

## Reproduce

npm run test:article
node test/product-preview.mjs --serve

Preview: http://127.0.0.1:8788/briefing and /markets. Append ?empty to inspect missing-data states.

npx --package @playwright/cli playwright-cli -s=vietstock open http://127.0.0.1:8788/briefing
npx --package @playwright/cli playwright-cli -s=vietstock run-code --filename=test/brief-markets-browser.cjs
node test/brief-markets-a11y.mjs

All screenshot content is explicitly labeled illustrative. Cloudspace access remains unverified; no deployment assumptions were introduced.
