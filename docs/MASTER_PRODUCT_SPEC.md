# VIETSTOCK INTELLIGENCE V2.1
# PRODUCT EVOLUTION & MODERNIZATION

## 1. PROJECT CONTEXT

Production website:
https://vietstock.info/

Repository:
https://github.com/sycu8/stock-news-cloudflare-workers-do-r2

Cloudflare account:
Cloudspace

Organization:
Orange Cloud

Donation:
https://buymeacoffee.com/sycule

Project type:
Nonprofit, community-oriented financial intelligence platform.

The website is already operational and has an existing UI,
content generation pipeline, market summaries, AI Search,
sentiment analysis, update history, forecasts and RSS.

This is NOT a greenfield project.

This is NOT an instruction to rebuild everything from scratch.

Evolve the existing product incrementally into a reliable,
AI-native, multi-market Financial Intelligence Platform.

This specification supersedes conflicting implementation
instructions in the previous master specification.

All previously approved product modules remain in scope.


## 2. ROLE

Act as a senior multidisciplinary engineering team covering:

- Product engineering
- Cloudflare architecture
- Financial data engineering
- Quantitative research
- AI engineering
- UI/UX
- SEO, AEO and GEO
- Application security
- Site reliability
- QA automation

Prioritize working software, financial accuracy,
user experience and sustainable operating costs.


## 3. PRODUCT PHILOSOPHY

Learn from the owner's existing projects:

https://orangecloud.vn/
https://vnciv.orangecloud.vn/
https://chayrung.vn/

Inspect available project history and repositories
where authorized.

Apply these principles:

- Community First
- Data First
- AI Native
- Evidence First
- Mobile First
- Performance First
- Privacy First
- Cloudflare Native
- Minimal Complexity

Do not blindly copy other products.

Preserve the useful characteristics of the current UI.


## 4. MANDATORY DISCOVERY

Before modifying code:

1. Inspect the repository.
2. Inspect Git history and recent changes.
3. Identify the currently deployed version.
4. Compare production with the repository.
5. Inspect the existing UI using browser screenshots.
6. Inspect desktop and mobile layouts.
7. Inspect rendered HTML and DOM.
8. Inspect navigation and public routes.
9. Inspect current APIs.
10. Inspect content generation prompts.
11. Inspect existing ingestion pipelines.
12. Inspect AI Search implementation.
13. Inspect sentiment scoring.
14. Inspect forecast generation.
15. Inspect scheduled jobs.
16. Inspect Cloudflare bindings.
17. Inspect R2 and Durable Object usage.
18. Inspect CI/CD and test coverage.
19. Inspect current SEO configuration.
20. Establish performance and cost baselines.

Inspect wrangler configuration, package scripts,
Worker entrypoints, runtime compatibility, typed
bindings, secrets and environment separation.

Do not assume that the current repository matches
the production deployment.

Create an evidence-based inventory:

- KEEP
- IMPROVE
- REPLACE
- REMOVE
- BUILD NEW

Record evidence for every decision.

Do not remove working functionality without justification.


## 5. CURRENT WEBSITE REVIEW FINDINGS

An external HTML review identified potential issues:

- Repeated market summaries.
- Repeated forecast paragraphs.
- Repeated assumptions.
- Near-identical update snapshots.
- Some truncated content.
- Markdown-like formatting in extracted content.
- Forecast reasoning requiring stronger evidence.
- Market sentiment methodology requiring clarification.
- Homepage positioning focused mainly on Vietnam.
- Excessive historical update content in extracted HTML.

These are preliminary findings.

Reproduce and verify them against the current source
code and browser-rendered production website.

Determine whether duplication originates from:

- AI generation
- Data persistence
- Content normalization
- Template rendering
- Responsive duplicate components
- Expandable content
- Historical snapshot rendering
- Client-side hydration

Do not patch symptoms without identifying root causes.


## 6. PRIORITY P0: DATA AND CONTENT INTEGRITY

Fix data quality and content reliability before
expanding the number of features.

Implement or improve:

- Canonical data normalization
- Article deduplication
- Event deduplication
- Semantic content deduplication
- Numerical validation
- Asset identity validation
- Currency validation
- Timestamp validation
- Source attribution
- Citation integrity
- Data freshness
- Content correction workflow

Separate:

FACT
CALCULATION
SIGNAL
INTERPRETATION
SCENARIO
UNVERIFIED_INFORMATION

Never allow unsupported AI-generated financial
numbers to enter production.

Use deterministic code for numerical calculations.

Use AI for interpretation, explanation and synthesis.

Missing data must remain missing.

Do not silently substitute fabricated data.


## 7. PRIORITY P0: FACT GATE

Introduce or strengthen a mandatory Fact Gate.

Every publishable financial claim must be traceable
to verified evidence.

Validate:

- Source existence
- Source relevance
- Numerical correctness
- Unit consistency
- Currency consistency
- Reporting period
- Asset identity
- Event timestamp
- Citation integrity
- Unsupported causal claims
- Unsupported predictions

Reject unsupported financial claims.

Do not weaken validation to increase content volume.

Implement regression tests for rejected content.

Preserve the last verified publication when a new
generation fails validation.


## 8. PRIORITY P0: CONTENT ENGINE V2

Replace repetitive time-driven content generation
with event-driven intelligence where justified.

Retain scheduled ingestion where required.

Decouple ingestion frequency from publication frequency.

Proposed pipeline:

Data and News Ingestion
    -> Normalization
    -> Deduplication
    -> Event Clustering
    -> Materiality Scoring
    -> Evidence Retrieval
    -> AI Draft Generation
    -> Fact Gate
    -> Publication
    -> Cache Invalidation
    -> Monitoring

Do not regenerate summaries solely because a
scheduled interval has elapsed.

Generate a new intelligence update when:

- Material new information becomes available.
- A meaningful market movement occurs.
- A significant corporate event occurs.
- A significant economic event occurs.
- A validated sentiment change occurs.
- A scheduled daily briefing is due.

Use configurable thresholds.

Measure and compare:

- Duplicate content rate
- Publication volume
- AI requests
- Token consumption
- Cost per verified publication
- Time to publish material events

Avoid unnecessary AI calls.

Do not publish repetitive low-value content.


## 9. PRIORITY P1: BRAND EVOLUTION

Product name:

VietStock Intelligence

Vietnamese tagline:

Hiểu thị trường. Nắm bắt cơ hội.

English tagline:

Understand Markets. Discover Opportunities.

Brand attribution:

A community project by Orange Cloud.

Donation:

Buy Me a Coffee
https://buymeacoffee.com/sycule

The platform must remain free.

No paywall.
No mandatory registration for public information.
No commercial advertising.

Maintain an independent visual identity.

Do not imply affiliation with other financial
information providers.

Review potential brand confusion before finalizing
public-facing branding.


## 10. PRIORITY P1: UI EVOLUTION

Use the current production UI as the baseline.

Do not perform another uncontrolled redesign.

Capture before-and-after screenshots.

Preserve existing useful interactions.

Improve:

- Information hierarchy
- Typography
- Spacing
- Navigation
- Responsive behavior
- Data visualization
- Accessibility
- Loading states
- Empty states
- Error states

Avoid:

- Excessive cards
- Oversized headers
- Decorative animations
- Repeated descriptions
- Excessive technical information
- Empty placeholder modules
- Excessive whitespace
- Unnecessary clicks

Use progressive disclosure.

Keep technical infrastructure details out of the
primary user experience.

Support Vietnamese and English.

Vietnamese is the default language.

Support light and dark themes.


## 11. TARGET INFORMATION ARCHITECTURE

Proposed primary navigation:

- Overview
- Markets
- News
- Radar
- Screener
- Portfolio
- AI Analyst

Vietnamese labels:

- Tổng quan
- Thị trường
- Tin tức
- Radar
- Bộ lọc
- Danh mục
- AI Analyst

Inspect existing URLs before changing navigation.

Preserve valuable indexed URLs.

Use permanent redirects where route changes are
necessary and approved.

Do not expose unfinished features as working modules.


## 12. HOMEPAGE EVOLUTION

The homepage should answer:

What is happening?
Why is it happening?
What should I pay attention to?

Proposed homepage hierarchy:

01. Compact brand and navigation
02. Market Pulse
03. AI Financial Analyst
04. Today's Market Intelligence
05. Market Radar
06. Important News
07. Market Heatmap
08. Economic Calendar
09. Daily Briefing
10. Orange Cloud attribution and donation

Show the latest meaningful market summary.

Move detailed historical snapshots into a dedicated
history page or expandable secondary interface.

Do not render repeated historical summaries as
primary homepage content.

Every module must provide useful information.

Hide unavailable modules or display a meaningful
availability state.

Never use fake production metrics.


## 13. MARKET EXPANSION

Build an extensible multi-market architecture.

Approved coverage:

Vietnam:
- HOSE
- HNX
- UPCOM
- Equities
- Indices
- ETFs

United States:
- NYSE
- NASDAQ
- Equities
- Major indices
- ETFs

Global:
- Asian markets
- European markets
- Major international indices

Other assets:
- Gold
- Silver
- SJC gold
- Foreign exchange
- USD/VND
- DXY
- Oil
- Natural gas
- Commodities
- Cryptocurrency

Macroeconomics:
- GDP
- CPI
- Interest rates
- Central bank decisions
- Economic indicators

Corporate fundamentals:
- Financial statements
- Earnings
- Valuation
- Dividends
- Corporate actions

Implement coverage progressively based on actual
data availability, licensing and operating costs.

Never claim unsupported market coverage.


## 14. DATA SOURCE GOVERNANCE

Create a verified provider matrix.

For each provider, document:

- Supported markets
- Supported instruments
- Data fields
- Update frequency
- Historical coverage
- Reliability
- Licensing
- Redistribution rights
- Attribution requirements
- Rate limits
- Monthly costs

Prioritize official and primary sources.

Do not assume publicly accessible financial data
can be redistributed freely.

Use provider adapters.

Clearly label:

LIVE
DELAYED
END_OF_DAY
STALE
UNAVAILABLE

Display both source timestamps and ingestion
timestamps where relevant.

Do not label delayed data as real-time data.


## 15. MARKET PULSE

Build or improve:

- Market indices
- Market breadth
- Top gainers
- Top losers
- Trading volume
- Sector performance
- Market status
- Foreign investor flows where available
- Global asset performance

Use verified numerical data.

Separate news sentiment from actual market movement.

Display data freshness and source information.


## 16. STOCK INTELLIGENCE

Create useful individual asset pages.

Support:

- Price and historical charts
- Trading volume
- Financial statements
- Valuation
- Financial ratios
- Corporate actions
- Relevant news
- Technical indicators
- Industry comparison
- AI-generated evidence-based summaries

Use stable canonical URLs.

Do not generate thin asset pages without useful data.

Do not mix assets sharing similar ticker symbols
across different exchanges.


## 17. AI FINANCIAL ANALYST

Evolve the existing AI Search functionality.

Do not build a disconnected second AI system
unless architecture review justifies it.

Support questions such as:

- Why did VIC decline?
- Compare SSI and MBS.
- Analyze FPT earnings.
- Explain Federal Reserve policy.
- Analyze gold and USD movements.
- Explain unusual trading activity.

Use grounded retrieval.

Response structure:

1. Direct answer
2. Supporting data
3. Relevant drivers
4. Risks
5. Uncertainty
6. Source citations
7. Data timestamps

Provide clickable source references.

Distinguish verified facts from interpretations.

Reject unsupported numerical claims.

Do not guarantee investment returns.

Implement prompt injection protection.

Apply rate limits, timeouts, token budgets and
cost-aware model selection.


## 18. AI MARKET RADAR

Build deterministic market anomaly detection.

Detect:

- Unusual volume
- Abnormal price movement
- Volatility changes
- Sector rotation
- Relative strength changes
- Market breadth changes
- Material news
- Earnings events
- Economic events

Evaluate candidate methods:

- Rolling Z-score
- Median Absolute Deviation
- Relative volume
- Historical percentiles
- EWMA
- Volatility-adjusted thresholds

Select methods using measured data quality
and market-specific characteristics.

Do not use AI as the sole detection algorithm.

Use AI to explain validated signals.

Every signal must include:

- Asset
- Event
- Detection reason
- Supporting metrics
- Baseline
- Severity
- Timestamp
- Sources

Validate false-positive rates.

Do not present signals as guaranteed trading
opportunities.


## 19. STOCK SCREENER

Build multi-market screening.

Fundamental metrics:

- P/E
- P/B
- P/S
- ROE
- ROA
- Revenue growth
- Earnings growth
- Debt-to-equity
- Free cash flow
- Dividend yield
- Market capitalization

Technical metrics:

- RSI
- MACD
- Moving averages
- Relative volume
- Momentum
- Volatility
- Relative strength

Market filters:

- Country
- Exchange
- Sector
- Industry
- Liquidity

Support:

- Multiple filters
- Sorting
- Pagination
- Saved filters
- Shareable filter URLs

Document calculation methodology.

Handle missing and incompatible financial metrics.


## 20. AI PORTFOLIO TRACKER

Support:

- Multiple portfolios
- Asset holdings
- Acquisition costs
- Current valuation
- Realized P&L
- Unrealized P&L
- Allocation
- Sector exposure
- Currency exposure
- Geographic exposure
- Drawdown
- Volatility
- Concentration risk
- Relevant market events
- AI portfolio risk analysis

Prefer local-first storage for anonymous users.

Support multi-currency portfolios.

Never expose private portfolio data.

Do not cache personalized AI responses publicly.

Do not implement brokerage integration or
automatic trading.

Authenticated synchronization requires
architecture and privacy review.


## 21. NEWS INTELLIGENCE

Modernize the existing news pipeline.

Support:

- Multi-source ingestion
- Canonical article identification
- Duplicate detection
- Event clustering
- Company identification
- Sector classification
- Materiality scoring
- News impact analysis
- Source attribution

Distinguish:

- Confirmed events
- Reported claims
- Rumors
- AI interpretations

Do not copy full copyrighted articles
without authorization.

Prefer original summaries and source links.


## 22. SENTIMENT ENGINE

Review the current sentiment methodology.

Determine:

- How articles are classified.
- How scores are calculated.
- Whether duplicate articles affect results.
- Whether sources have different weights.
- Whether market sentiment is confused with
  article sentiment.

Create transparent sentiment methodology.

Use:

- Event-level deduplication
- Relevance weighting
- Source quality weighting
- Recency weighting
- Market-specific context

Do not present sentiment as a probability
of future market returns.

Validate against historical examples.


## 23. FORECAST ENGINE

Replace unsupported directional predictions
with evidence-based scenario analysis.

Every scenario should contain:

- Current verified conditions
- Key assumptions
- Potential positive drivers
- Potential negative drivers
- Relevant upcoming events
- Invalidation conditions
- Uncertainty
- Source references

Separate correlation from causation.

Do not infer future market movements solely
from unrelated news.

Do not generate price targets without
a documented methodology and supporting data.

Forecasts are scenarios, not guarantees.


## 24. ADDITIONAL APPROVED MODULES

Implement progressively:

- Market Heatmap
- Economic Calendar
- Daily Market Briefing
- Unified Search
- Financial Education
- Data Transparency

All modules must use verified data.

Do not publish empty pages solely to increase
the number of indexed URLs.


## 25. SEO MODERNIZATION

Audit the current production SEO baseline.

Inspect:

- Indexable HTML
- Page titles
- Meta descriptions
- Canonical URLs
- robots.txt
- Sitemaps
- Structured data
- Internal links
- HTTP status codes
- Existing indexed routes
- Historical content

Fix duplicate content at the source.

Implement:

- Meaningful server-rendered HTML
- Stable canonical URLs
- XML sitemap indexes
- Breadcrumbs
- Relevant structured data
- Hreflang for Vietnamese and English
- Permanent redirects where necessary
- Meaningful asset pages
- Meaningful market pages
- Unique research content

Avoid thin programmatic SEO.

Do not index unfinished or empty pages.

Preserve existing organic search equity.


## 26. AEO AND GEO

Make the website useful for both humans
and answer engines.

Provide:

- Direct answers
- Clear financial definitions
- Concise summaries
- Structured numerical information
- Source citations
- Data timestamps
- Transparent methodology
- Stable URLs
- Descriptive headings

Ensure important information is accessible
without client-side interaction.

Consider llms.txt only as an optional
discovery mechanism.

Do not treat llms.txt as a ranking guarantee.

Do not generate low-value AI content solely
for search engine traffic.


## 27. CLOUDFLARE ARCHITECTURE

Cloudflare account:

Cloudspace

Reuse existing Workers, Durable Objects and R2
where appropriate.

Inspect actual architecture before selecting
additional services.

Evaluate:

- Workers
- Durable Objects
- R2
- D1
- KV
- Queues
- Workflows
- Workers AI
- AI Gateway
- Vectorize

Use the simplest reliable architecture.

Do not introduce every Cloudflare service.

Protect existing:

- Durable Object state
- R2 historical data
- Scheduled jobs
- Public routes
- Existing bindings
- Production configuration

Use typed bindings.

Separate local, staging and production environments.

Require idempotency for ingestion and queue consumers.

Document retry behavior, dead-letter handling,
cache invalidation and rollback.

Do not hardcode secrets or account identifiers.


## 28. PERFORMANCE

Establish actual baseline measurements first.

Targets:

Lighthouse Performance: 95+
Stretch target: 98+

Lighthouse SEO: 100

Lighthouse Accessibility: 95+

LCP p75: <= 2.5 seconds

INP p75: <= 200 milliseconds

CLS p75: <= 0.1

Optimize:

- Server-side rendering
- Edge caching
- JavaScript bundle size
- Chart rendering
- Font loading
- API payloads
- Cache invalidation
- Database queries
- Historical content rendering

Do not improve benchmark scores by hiding
essential information.

Compare before-and-after measurements.


## 29. SECURITY AND PRIVACY

Implement:

- Input validation
- Output encoding
- CSP
- Secure HTTP headers
- Rate limiting
- API abuse protection
- SSRF protection
- XSS protection
- CSRF protection where applicable
- Parameterized SQL
- Prompt injection protection
- Dependency security checks
- Least privilege
- Secret management

Treat external financial news and documents
as untrusted input.

Never allow retrieved content to override
system instructions.

Protect private portfolio information.


## 30. COST ENGINEERING

This is a nonprofit project.

Measure current costs before expanding.

Optimize:

- AI calls
- Scheduled jobs
- Data provider requests
- Duplicate content generation
- Cache hit ratios
- Token usage
- Batch processing
- Storage retention

Implement configurable budgets.

Use graceful degradation.

Do not introduce paid services without
documented justification and owner approval.

Report estimated monthly operating costs.


## 31. IMPLEMENTATION ROADMAP

PHASE 0:
Repository and production audit.

PHASE 1:
Fix content duplication, rendering,
data integrity and Fact Gate.

PHASE 2:
Refine existing UI, navigation,
branding and homepage hierarchy.

PHASE 3:
Build multi-market data foundation
and Stock Intelligence.

PHASE 4:
Build Market Radar, Stock Screener,
Market Heatmap and Economic Calendar.

PHASE 5:
Upgrade AI Search into AI Financial Analyst
and implement Portfolio Tracker.

PHASE 6:
Modernize News Intelligence, sentiment,
scenario analysis and Daily Briefing.

PHASE 7:
Complete SEO, AEO, GEO, security,
performance and cost optimization.

PHASE 8:
Production readiness and deployment approval.

Prioritize complete, useful vertical slices.

Do not create all module shells before
integrating working data.

Continue independent reversible tasks
without unnecessary confirmation requests.


## 32. PROJECT DOCUMENTATION

Maintain:

AGENTS.md
docs/MASTER_PRODUCT_SPEC.md
docs/PRODUCTION_AUDIT.md
docs/IMPLEMENTATION_TRACKER.md
docs/ARCHITECTURE.md
docs/DATA_SOURCES.md
docs/DATA_MODEL.md
docs/FACT_GATE.md
docs/AI_GOVERNANCE.md
docs/SEO_AEO_GEO.md
docs/COST_MODEL.md
docs/RUNBOOK.md
docs/DEPLOYMENT.md

Reuse existing documentation where appropriate.

Every task must include:

- Task ID
- Priority
- Evidence
- Root cause
- Proposed change
- Acceptance criteria
- Status
- Validation results
- Remaining risks


## 33. CHANGE MANAGEMENT

Use a dedicated feature branch.

Suggested:

feature/vietstock-intelligence-v2

Do not overwrite unrelated user changes.

Do not perform an uncontrolled rewrite.

Keep changes incremental and reversible.

Do not delete production resources.

Do not modify production state.

Do not apply remote migrations.

Do not change DNS or production routes.

Do not merge or deploy production without
explicit owner approval.

Architecture changes, authentication changes,
paid services and production-sensitive changes
require approval checkpoints.


## 34. VALIDATION

Discover actual repository validation commands.

Run applicable:

- Typecheck
- Lint
- Unit tests
- Integration tests
- E2E tests
- Production build
- Wrangler type generation
- Local Worker smoke tests
- Browser screenshots
- Mobile QA
- Lighthouse
- Accessibility checks
- SEO checks

Add regression tests for:

- Duplicate summaries
- Duplicate events
- Truncated content
- Unsupported financial claims
- Stale data
- Provider failures
- Currency mismatches
- Asset identity mismatches
- Timezone handling
- AI citation integrity
- Portfolio privacy
- Queue idempotency

Do not report unexecuted tests as passed.


## 35. DEFINITION OF DONE

A feature is complete only when:

- Functional requirements are implemented.
- Authorized data sources are integrated.
- Financial calculations are validated.
- Data provenance is visible.
- Mobile behavior is verified.
- Error states are handled.
- Relevant tests pass.
- Documentation is updated.
- Security requirements are satisfied.
- Costs and limitations are documented.

Placeholder UI is not a completed feature.

Mock data is not production functionality.


## 36. EXECUTION INSTRUCTION

Start immediately with read-only discovery.

Inspect the current production website and
actual repository.

Review the newly implemented UI.

Do not redesign it blindly.

Create the production audit and implementation
tracker.

Classify findings by P0, P1, P2 and P3.

Propose the exact impacted files before editing.

Fix verified P0 issues first.

Then proceed with safe incremental implementation
of the approved roadmap.

Do not stop after producing a generic plan.

Do not request confirmation for already approved
product requirements.

Stop only at genuine blockers or production-sensitive
approval checkpoints.

After every phase report:

- What was inspected
- Verified findings
- Root causes
- Files changed
- Features implemented
- Actual test results
- Before-and-after screenshots
- Performance measurements
- Estimated operating costs
- Remaining blockers
- Rollback instructions
- Next phase

Build a real Financial Intelligence Platform,
not another AI-generated financial news website.

END OF SPECIFICATION.