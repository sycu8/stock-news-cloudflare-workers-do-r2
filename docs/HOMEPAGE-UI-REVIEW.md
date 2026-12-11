# Homepage UI review — 2026-12-11

Implemented the approved draft direction in the production homepage renderer: warm paper background, navy typography, restrained orange accents, bounded desktop reading column, sidebar and mobile bottom navigation. The other product routes retain their existing interface in this phase.

Typography: Arial / Helvetica Neue / sans-serif; no remote font dependency. Body 16px with 1.65 line height. Lead title 29px desktop / 25px mobile. Main heading 34px / 28px. Mobile horizontal gutters 20px. Search input 16px to avoid iOS auto-zoom. Navigation and primary controls have at least 44px targets. Source/time labels use the phase-1 provenance helper, including unknown publication dates.

Kept search, date/source/sentiment filters, filter-preserving pagination, history, and links to portfolio, calendar, briefing, market data, privacy, terms and RSS. Personalized data is not embedded in shared homepage HTML. Bumped home HTML cache version to v4. Legacy renderer retained temporarily for comparison; homepage export points to newsroom renderer.

## Validation

- TypeScript check and existing 14 test scripts passed.
- Added newsroom regression checks: filter-preserving pagination, source timestamps, unsafe content escaping and empty state.
- Chromium browser checks at widths 360, 390, 700, 768, 1024, 1440 and 1920: document width equals viewport width; body copy remains 16px.
- Mobile expanded filters: no horizontal overflow.
- Search form submission to empty result state passed in local preview.
- Keyboard skip link passed. Browser console: no errors or warnings.
- Desktop and mobile screenshots visually inspected; corrected source/action collision on mobile.

## Reproduce

Run `npm run test:article`, then `node test/newsroom-preview.mjs --serve`.
Open http://127.0.0.1:8787. The preview uses the actual compiled production renderer with explicitly labeled fixture content, not the production database. It is a homepage-only harness, not an end-to-end Worker environment; destination routes are not tested by this harness.
Browser checks: `npx --package @playwright/cli playwright-cli -s=vietstock open http://127.0.0.1:8787`, then `npx --package @playwright/cli playwright-cli -s=vietstock run-code --filename=test/newsroom-browser.cjs`.

Screenshots use Chromium desktop viewport emulation; physical iOS/Android and Safari still need review before release. No merge, deployment, cloud migrations, production data changes or remote cache purges performed. Cloudspace access remains unverified because the connector previously returned UNAUTHORIZED.
