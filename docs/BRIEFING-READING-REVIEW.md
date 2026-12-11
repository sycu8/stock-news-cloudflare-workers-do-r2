# Briefing reading fix — 2026-12-11

The main morning briefing previously printed source headlines as plain paragraphs and repeated them in the overview. It now renders an ordered reading list from publication evidence. Each headline opens the existing `/article?u=` resolver; a separate publisher link opens the original source. The resolver preserves the indexed article date even when the evidence source date differs.

Publisher, source publication time and expandable observation details remain attached to each item. The edition timestamp is separate from the market snapshot timestamp. Duplicate sidebar headlines and the repeated overview are removed. Legacy reports without evidence keep escaped text and available reading links. No ingestion, storage, migration or production configuration changes are included.

Validation:

- `npm run check` and the full `npm run test:article` suite passed.
- Added link, unsafe URL, HTML escaping, duplicate, legacy and timestamp tests. A SQLite-backed Worker request confirms the headline resolves to its existing canonical article URL.
- Browser: clicked a headline into its matching local article fixture; checked light/dark, Be Vietnam Pro and widths 360, 390, 768, 1024 and 1440 without horizontal page overflow.
- Pa11y WCAG2AA: four desktop/mobile and light/dark cases passed with zero errors.
- Local mobile Lighthouse: performance 99, accessibility 100. These are local fixture measurements, not production benchmarks.
- Screenshots in workspace outputs: `briefing-desktop-dark.jpg`, `briefing-mobile-light.jpg`, `briefing-mobile-dark.jpg`. Preview uses explicitly labeled illustrative content.

Branch: `fix/briefing-readable-news`. Production is unchanged pending review of this fix.
