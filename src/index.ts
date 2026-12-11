import { fontResponse } from "./ui/font-assets";
import { protectPersonalResponse } from "./services/private-cache";
import { Hono } from "hono";
import type { Context } from "hono";
import {
  createManualArticle,
  createSource,
  deleteManualArticle,
  deleteSource,
  getArticleByUrl,
  getArticlesByDate,
  getMediaItemByUrl,
  listRecentStoredArticles,
  listRecentArticlesForSitemap,
  getTodayDateKey,
  getLatestSystemStatusSnapshot,
  listLatestFeedHealth,
  listRecentManualArticles,
  listRecentCrawlRuns,
  listSources,
  listClustersForReportDate,
  toggleSource,
  updateManualArticle
} from "./db";
import { NEWS_SOURCES } from "./config/sources";
import { getFeedByDate, getTodayFeed, homeHtmlCacheKey, refreshDailyNews } from "./services/refresh";
import { explainNewsImpact } from "./services/summarizer";
import type { Env, NewsSourceRecord, NewsSourceType } from "./types";
import { formatVietnamDateDisplay } from "./utils/date";
import { renderArticleDetailPage, renderHomePage, renderVNIndexChart } from "./ui/render";
import { renderHistoryPage } from "./ui/history-page";
import { renderTransparencyPage } from "./ui/transparency";
import { getReportHistory } from "./services/refresh";
import { renderNotifyPage } from "./ui/notify";
import { renderStatusPage } from "./ui/status";
import { renderCalendarPage } from "./ui/calendar";
import { getHSXMarketSnapshot, getVNIndexChartPoints } from "./services/hsx-market";
import { readR2Object } from "./utils/resilience";
import { buildStockInsight } from "./services/stock-insight";
import {
  broadcastTelegramMessage,
  getTelegramSubscriberCount,
  handleTelegramWebhookUpdate,
  isTelegramNotifyConfigured,
  verifyTelegramWebhookSecret
} from "./services/telegram-bot";
import { buildMarketCalendar, buildMarketCalendarFromArticles } from "./services/market-calendar";
import { generateTodayRssXml } from "./ui/rss";
import { renderAdminDashboardPage, renderAdminLoginPage, renderAdminSourcesPage } from "./ui/admin";
import { renderStockPage } from "./ui/stocks";
import { buildChartsForToday } from "./ui/charts";
import { extractHotKeywords } from "./services/hot-keywords";
import { getViewsMap, incrementView } from "./services/views";
import { LOGO_ASSET_KEY, LOGO_URL } from "./ui/brand";
import { analyzeSentimentForArticles, classifySentimentText } from "./services/sentiment";
import { fetchAndExtractSource } from "./services/source-extract";
import { fetchOptimizedRemoteImage } from "./services/cf-image-fetch";
import {
  getOrCreateCachedExplanation,
  precomputeExplainCacheIfNeeded,
  purgeCachedNewsExplanations,
  purgeNewsExplainRefreshState
} from "./services/news-explain-cache";
import { analyzeArticleMarketImpact } from "./services/article-impact";
import {
  apiCatalogContentType,
  buildApiCatalogHeadLinkHeader,
  buildApiCatalogLinkset,
  appendHomepageAgentLinkHeaders,
  buildJwksDocument,
  buildMcpServerCard,
  buildOAuthAuthorizationServerMetadata,
  buildOpenApiDocument,
  buildOpenIdConnectDiscoveryDocument,
  PUBLIC_API_CATALOG_ENTRIES,
  renderApiDocsHtml
} from "./services/agent-discovery";
import { AGENT_SKILLS_SKILL_MD_BODY, buildAgentSkillsDiscoveryIndex } from "./services/agent-skills-discovery";
import {
  buildArticleDetailPath,
  buildRobotsTxt,
  generateSitemapXml,
  normalizeStockSymbol,
  w3cDateFromIso,
  type SitemapUrlEntry
} from "./services/sitemap";
import {
  buildArticleDetailHrefFromPublished,
  extractArticleUrlHashFromSlug,
  findArticleByUrlHash
} from "./services/article-routing";
import { formatCalendarDateVietnam, reportDayStartIso } from "./utils/date";
import { buildLivePollJson } from "./services/live-poll";
import {
  buildOAuthProtectedResourceMetadata,
  oauthProtectedResourceCacheControl,
  wwwAuthenticateResourceMetadata
} from "./services/oauth-protected-resource";
import { serveHttpMessageSignaturesDirectory } from "./services/web-bot-auth-directory";
import {
  appearanceSetCookieHeader,
  parseAppearanceFromCookie,
  themeAppearanceSwitcher,
  themeFontLinks,
  themeSemanticVariablesBlock,
  type Appearance,
} from "./ui/theme";
import { buildCanonicalUrl } from "./ui/seo";
import { buildWebManifest, renderPrivacyPolicyPage, renderTermsPage } from "./ui/legal";
import { renderReleasesPage } from "./ui/releases";
import { buildAppleAppSiteAssociation, buildAssetLinksJson } from "./ui/mobile-deep-links";
import { hotScore } from "./services/article-heat";
import {
  buildDailyInvestorSnapshot,
  computeNewsImpactScore,
  filterArticlesForPortfolio,
  listIntelArchiveDates,
  loadInvestorSnapshotFromR2,
  parsePortfolioSymbols
} from "./services/investor-intel";
import {
  renderIntelArchive,
  renderInvestorHub,
  renderMarketsDesk,
  renderMorningBriefing,
  renderPortfolioDesk
} from "./ui/investor-desk";
import { searchArticlesWithCloudflareAi } from "./services/ai-search";
import { crawlWebsiteIntoContainer, getWebsiteContainerDocs } from "./services/site-crawl-container";
import { collapseDuplicateNews } from "./services/news-cluster";
import { generateMorningBriefIfNeeded, loadMorningBrief, buildPersonalizedBriefNote } from "./services/morning-brief";
import {
  WATCH_ID_COOKIE,
  WATCH_ID_COOKIE_MAX_AGE,
  loadWatchlist,
  newWatchId,
  parseWatchId,
  parseWatchlistCsv,
  saveWatchlist,
  watchlistToCsv
} from "./services/watchlist";
import { listRumAggregates, parseRumPayload, recordRumSample, rumAverage } from "./services/rum-metrics";
import { handleMcpJsonRpc } from "./services/mcp-handler";
import { issueClientCredentialsToken, isOAuthClientConfigured } from "./services/oauth-token";
import {
  addPushSubscription,
  getPushSubscriberCount,
  isWebPushConfigured,
  removePushSubscription
} from "./services/web-push";
const app = new Hono<{ Bindings: Env }>();
const ADMIN_COOKIE_NAME = "admin_token";
const ADMIN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const IMAGE_PROXY_CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable, stale-while-revalidate=604800, stale-if-error=604800";
const IMAGE_PROXY_CACHE_NAME = "image-proxy-v1";

app.use("*", async (c, next) => {
  await next();
  protectPersonalResponse(c.req.raw, c.res.headers);
  c.res.headers.set("X-Content-Type-Options", "nosniff");
  c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  c.res.headers.set("X-Frame-Options", "SAMEORIGIN");
  c.res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), browsing-topics=()");
  if (new URL(c.req.url).protocol === "https:") {
    c.res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
});

app.use("/admin/*", async (c, next) => {
  if (!isSameOriginMutation(c)) {
    return c.text("Forbidden", 403, { "cache-control": "no-store" });
  }
  await next();
});

function jsonUnauthorizedWithResourceMetadata(c: Context<{ Bindings: Env }>) {
  return c.json(
    { error: "Unauthorized" },
    401,
    { "WWW-Authenticate": wwwAuthenticateResourceMetadata(new URL(c.req.url).origin) }
  );
}

function readAppearance(c: { req: { header(name: string): string | undefined } }): Appearance {
  return parseAppearanceFromCookie(c.req.header("cookie"));
}

app.get("/favicon.ico", (c) => c.redirect("/favicon.svg", 302));
app.get("/favicon.svg", (c) => c.body('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#162133"/><path d="M12 27 26 35 26 24 51 38" fill="none" stroke="#ff9b67" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', 200, {"Content-Type":"image/svg+xml","Cache-Control":"public, max-age=86400"}));

app.get("/fonts/:name", (c) => fontResponse(c.req.param("name")));

app.get("/api/set-appearance", (c) => {
  const q = (c.req.query("theme") ?? "").toLowerCase();
  const appearance: Appearance = q === "dark" ? "dark" : "light";
  let next = c.req.query("next") ?? "/";
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    next = "/";
  }
  c.header("Set-Cookie", appearanceSetCookieHeader(appearance));
  return c.redirect(next, 302);
});

function getCookieValue(c: Context<{ Bindings: Env }> | any, name: string): string | null {
  const cookieHeader = c.req.header("cookie") ?? "";
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  const prefix = `${name}=`;
  for (const part of parts) {
    const v = part.trim();
    if (v.startsWith(prefix)) {
      const raw = v.slice(prefix.length);
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

function getAdminToken(c: { env: Env; req: { header(name: string): string | undefined; query(name: string): string | undefined } }): string | null {
  const fromCookie = getCookieValue(c as any, ADMIN_COOKIE_NAME);
  if (fromCookie) return fromCookie;
  const fromHeader = c.req.header("x-admin-token");
  if (fromHeader) return fromHeader;
  // Query-string tokens are disabled by default (leak via logs/referrers). Opt-in only for legacy scripts.
  if (c.env.ALLOW_ADMIN_QUERY_TOKEN !== "true") return null;
  return c.req.query("token") ?? null;
}

function isAdminAuthorized(c: { env: Env; req: { header(name: string): string | undefined; query(name: string): string | undefined } }): boolean {
  const token = getAdminToken(c);
  return Boolean(token && constantTimeEqual(token, c.env.ADMIN_REFRESH_TOKEN));
}

function isSameOriginMutation(c: Context<{ Bindings: Env }>): boolean {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(c.req.method.toUpperCase())) return true;
  if (c.req.header("x-admin-token")) return true;
  const requestOrigin = new URL(c.req.url).origin;
  const origin = c.req.header("origin");
  if (origin) return origin === requestOrigin;
  const referer = c.req.header("referer");
  if (!referer) return false;
  try {
    return new URL(referer).origin === requestOrigin;
  } catch {
    return false;
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aa = enc.encode(a);
  const bb = enc.encode(b);
  let diff = aa.length ^ bb.length;
  const len = Math.max(aa.length, bb.length);
  for (let i = 0; i < len; i += 1) {
    diff |= (aa[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

app.on(["GET", "HEAD"], "/", async (c) => {
  if (c.req.method === "HEAD") {
    const headers = new Headers();
    headers.set("cache-control", htmlCacheControl());
    headers.set("content-language", "vi");
    appendHomepageAgentLinkHeaders(headers);
    return new Response(null, { status: 200, headers });
  }

  const source = clampText(c.req.query("source"), 80);
  const sentiment = (c.req.query("sentiment") ?? "").trim().toLowerCase();
  const date = (c.req.query("date") ?? "").trim();
  const q = clampText(c.req.query("q"), 120);
  const page = clampInt(c.req.query("page"), 1, 1, 200);
  const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
  const appearance = readAppearance(c);
  const isDefaultHome = reportDate === getTodayDateKey() && page === 1 && !source && !q && !sentiment;

  const outHeaders = new Headers({
    "cache-control": htmlCacheControl(),
    "content-language": "vi",
    "content-type": "text/html; charset=UTF-8"
  });
  appendHomepageAgentLinkHeaders(outHeaders);

  if (isDefaultHome) {
    const cachedHtml = await c.env.CACHE.get(homeHtmlCacheKey(reportDate, appearance));
    if (cachedHtml) {
      return new Response(cachedHtml, { status: 200, headers: outHeaders });
    }
  }

  // Stream HTML so RFC 8288 `Link` headers are sent immediately; slow DB work runs after
  // the response is returned (avoids scanners aborting before headers on cold GET /).
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      void (async () => {
        const encoder = new TextEncoder();
        try {
          const [feed, views] = await Promise.all([
            getFeedByDate(c.env, reportDate, {
              sourceFilter: source || undefined,
              page,
              pageSize: 30,
              q: q || undefined,
              hsxMode: isDefaultHome ? "light" : "full"
            }),
            getViewsMap(c.env, reportDate)
          ]);
          const availableSources = Array.from(new Set(feed.articles.map((article) => article.sourceName))).sort();
          const previousSentiment = feed.reportHistory?.[1]?.sentiment ?? null;
          const charts = buildChartsForToday(feed.articles, previousSentiment);
          const hsxSymbols = (feed.hsxMarketSnapshot?.topVolume ?? []).map((item) => item.symbol).filter(Boolean);
          const hotKeywords = withPriorityKeywords(extractHotKeywords(feed.articles, 12), hsxSymbols, 12);

          const sentimentCache = new Map<string, string>();
          const sentimentLabelFor = (article: { url: string; title: string; summaryVi: string | null; snippet: string }) => {
            const cachedLabel = sentimentCache.get(article.url);
            if (cachedLabel) return cachedLabel;
            const label = classifySentimentText(`${article.title}\n${article.summaryVi ?? ""}\n${article.snippet}`).label;
            sentimentCache.set(article.url, label);
            return label;
          };

          const withViewsAll = feed.articles.map((a) => ({
            article: a,
            views: views[a.url] ?? 0,
            score: hotScore(a),
            sentiment: sentimentLabelFor(a)
          }));
          const withViews =
            sentiment === "positive" || sentiment === "neutral" || sentiment === "negative"
              ? withViewsAll.filter((x) => x.sentiment === sentiment)
              : withViewsAll;

          withViews.sort((a, b) => b.views - a.views || b.score - a.score || b.article.publishedAt.localeCompare(a.article.publishedAt));
          const pinned = withViews.slice(0, 3).map((x) => x.article);
          const pinnedUrls = new Set(pinned.map((p) => p.url));
          const remaining = withViews.filter((x) => !pinnedUrls.has(x.article.url)).map((x) => x.article);

          const maxVisible = 12;
          const pinnedMax = Math.min(3, pinned.length);
          const restLimit = Math.max(0, maxVisible - pinnedMax);

          const currentPage = Number.isFinite(page) && page > 0 ? page : 1;
          const isFirstPage = currentPage === 1;
          const pageSize = maxVisible;
          const pageOffset = (currentPage - 1) * pageSize;
          const pageSlice = remaining.slice(pageOffset, pageOffset + pageSize);
          const visibleRemaining = isFirstPage ? pageSlice.slice(0, restLimit) : pageSlice.slice(0, maxVisible);

          const detailify = (article: { url: string; title: string; publishedAt: string }) => buildArticleDetailHrefFromPublished(article);
          const withSentiment = <T extends { url: string; title: string; summaryVi: string | null; snippet: string }>(a: T) => ({
            ...a,
            sentimentLabel: sentimentLabelFor(a)
          });
          const pinnedForUi = isFirstPage
            ? pinned.slice(0, pinnedMax).map((a) =>
                withSentiment({
                  ...a,
                  detailUrl: detailify(a)
                })
              )
            : [];
          const remainingForUi = visibleRemaining.map((a) =>
            withSentiment({
              ...a,
              detailUrl: detailify(a)
            })
          );

          const canonicalUrl = buildCanonicalUrl(c.req.url, ["date", "source", "sentiment", "q", "page"]);
          const miniCalendarEvents = buildMarketCalendarFromArticles(feed.articles, reportDate, 30).slice(0, 6);
          const html = renderHomePage({
            dateLabel: formatVietnamDateDisplay(`${feed.reportDate}T12:00:00+07:00`),
            report: feed.report,
            pinnedArticles: pinnedForUi,
            articles: remainingForUi,
            mediaItems: feed.mediaItems,
            marketSnapshot: feed.marketSnapshot,
            hsxMarketSnapshot: feed.hsxMarketSnapshot,
            fxMarketSnapshot: feed.fxMarketSnapshot,
            goldMarketSnapshot: feed.goldMarketSnapshot,
            availableSources,
            selectedSource: source || undefined,
            selectedSentiment: sentiment === "positive" || sentiment === "neutral" || sentiment === "negative" ? sentiment : undefined,
            chartsHtml: charts.html,
            hotKeywords,
            canonicalUrl,
            reportDate,
            q,
            page,
            total: feed.total,
            pageSize: 12,
            updatedAt: feed.cachedAt,
            reportHistory: feed.reportHistory,
            cacheStatus: feed.cacheHit ? "hit" : "miss",
            calendarEvents: miniCalendarEvents,
            appearance
          });
          if (isDefaultHome) {
            c.executionCtx.waitUntil(c.env.CACHE.put(homeHtmlCacheKey(reportDate, appearance), html, { expirationTtl: 120 }));
          }
          controller.enqueue(encoder.encode(html));
          controller.close();
        } catch (error) {
          console.error("GET / failed:", error);
          controller.error(error instanceof Error ? error : new Error(String(error)));
        }
      })();
    }
  });

  return new Response(stream, { status: 200, headers: outHeaders });
});

app.get("/search", (c) => {
  const qp = new URL(c.req.url).searchParams;
  return c.redirect(`/?${qp.toString()}`, 302);
});

app.get("/api/search/ai", async (c) => {
  try {
    const q = clampText(c.req.query("q"), 120) ?? "";
    const date = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
    if (!q.trim()) return c.json({ query: q, results: [] }, 200, { "cache-control": "no-store" });
    const feed = await getFeedByDate(c.env, reportDate, { page: 1, pageSize: 180 });
    const siteDocs = await getWebsiteContainerDocs(c.env);
    const containerArticles = siteDocs.map((doc, idx) => ({
      id: -(idx + 1),
      sourceId: "website-crawl",
      sourceName: "Website",
      title: doc.title || "Trang website",
      url: doc.url,
      publishedAt: doc.crawledAt,
      snippet: doc.text.slice(0, 420),
      contentLimited: false,
      summaryVi: doc.text.slice(0, 360),
      imageUrl: null
    }));
    const merged = [...feed.articles, ...containerArticles];
    const dedup = new Map<string, (typeof merged)[number]>();
    for (const item of merged) {
      if (!dedup.has(item.url)) dedup.set(item.url, item);
    }
    const results = await searchArticlesWithCloudflareAi(c.env, q, Array.from(dedup.values()), 8);
    return c.json({ query: q, reportDate, results }, 200, {
      "cache-control": "public, max-age=20, s-maxage=60, stale-while-revalidate=120"
    });
  } catch (error) {
    console.error("GET /api/search/ai failed:", error);
    return c.json({ error: "ai_search_failed" }, 500);
  }
});

app.post("/admin/ai-search/crawl", async (c) => {
  if (!isAdminAuthorized(c)) return c.text("Unauthorized", 401);
  try {
    const seedCsv = c.env.WEBSITE_CRAWL_SEEDS ?? `${new URL(c.req.url).origin}/`;
    const seeds = seedCsv
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 20);
    const result = await crawlWebsiteIntoContainer(c.env, { seedUrls: seeds, maxPages: 30, perPageTextLimit: 2800 });
    return c.json({ ok: true, ...result }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("POST /admin/ai-search/crawl failed:", error);
    return c.json({ ok: false, error: "crawl_failed" }, 500, { "cache-control": "no-store" });
  }
});

app.post("/admin/ai-search/crawl/run", async (c) => {
  if (!isAdminAuthorized(c)) return c.text("Unauthorized", 401);
  try {
    const seedCsv = c.env.WEBSITE_CRAWL_SEEDS ?? `${new URL(c.req.url).origin}/`;
    const seeds = seedCsv
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 20);
    const result = await crawlWebsiteIntoContainer(c.env, { seedUrls: seeds, maxPages: 30, perPageTextLimit: 2800 });
    return redirectAdmin(c, `Đã rebuild AI Search container: ${result.crawled} trang`);
  } catch (error) {
    console.error("POST /admin/ai-search/crawl/run failed:", error);
    return redirectAdmin(c, "Rebuild AI Search container thất bại");
  }
});

app.get("/l/:slug", (c) => {
  const slug = clampText(c.req.param("slug"), 64) ?? "chien-dich";
  const title = slug
    .split("-")
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
    .join(" ");
  const canonical = `${new URL(c.req.url).origin}/l/${encodeURIComponent(slug)}`;
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${title} | Stock News</title>
  <meta name="description" content="Trang đích dành cho nhà đầu tư dùng điện thoại: cập nhật tin nhanh, bảng điều khiển thị trường và danh mục cá nhân hóa."/>
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="website" /><meta property="og:title" content="${title} | Stock News" />
  <meta property="og:description" content="Theo dõi thị trường chứng khoán Việt Nam real-time, tối ưu cho mobile." />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${LOGO_URL}" />
  ${themeFontLinks()}
  <style>${themeSemanticVariablesBlock()}body.appBody{margin:0}.landing{max-width:760px;margin:0 auto;padding:20px}.hero{border:1px solid var(--border);background:var(--surface);padding:20px;border-radius:16px;box-shadow:var(--shadow)}.cta{display:inline-flex;padding:12px 16px;border-radius:12px;background:var(--primary);color:#fff;text-decoration:none;font-weight:700;margin-top:12px}</style></head>
  <body class="appBody"><main class="landing"><section class="hero"><h1>${title}</h1><p>Nhịp thị trường mỗi 5 phút, tín hiệu ưu tiên cho nhà đầu tư bận rộn, đọc tốt trên điện thoại.</p><a class="cta" href="/?utm_source=landing&utm_medium=cta&utm_campaign=${encodeURIComponent(
    slug
  )}">Mở bảng thị trường</a></section></main>
  <script>try{navigator.sendBeacon("/api/sem/event",JSON.stringify({event:"landing_view",slug:${JSON.stringify(
    slug
  )},path:location.pathname+location.search,at:new Date().toISOString()}));}catch(_){}</script>
  </body></html>`;
  return c.html(html, 200, {
    "cache-control": htmlCacheControl(),
    "content-language": "vi"
  });
});

const PORTFOLIO_COOKIE = "vnwatch";
const PORTFOLIO_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** Đã xem onboarding Portfolio hoặc đã lưu ≥1 mã */
const PORTFOLIO_ONBOARDING_COOKIE = "sn_pf_onboard";

function deskReportDate(c: Context<{ Bindings: Env }>): string {
  const date = (c.req.query("date") ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
}

function portfolioSymbolsFromCookie(c: Context<{ Bindings: Env }>): string[] {
  const raw = getCookieValue(c, PORTFOLIO_COOKIE);
  if (!raw) return [];
  try {
    return parsePortfolioSymbols(decodeURIComponent(raw));
  } catch {
    return parsePortfolioSymbols(raw);
  }
}

function ensureWatchIdOnResponse(c: Context<{ Bindings: Env }>): string {
  const existing = parseWatchId(getCookieValue(c, WATCH_ID_COOKIE));
  if (existing) return existing;
  const id = newWatchId();
  c.header(
    "Set-Cookie",
    `${WATCH_ID_COOKIE}=${id}; Path=/; Max-Age=${WATCH_ID_COOKIE_MAX_AGE}; SameSite=Lax`,
    { append: true }
  );
  return id;
}

async function resolvePortfolioSymbols(
  c: Context<{ Bindings: Env }>
): Promise<{ symbols: string[]; watchId: string | null; cloudSynced: boolean }> {
  const cookieSymbols = portfolioSymbolsFromCookie(c);
  const watchId = parseWatchId(getCookieValue(c, WATCH_ID_COOKIE));
  // The browser selection is authoritative, including an explicitly empty list.
  // KV can return the previous value immediately after a save.
  if (getCookieValue(c, PORTFOLIO_COOKIE) !== null) {
    return { symbols: cookieSymbols, watchId, cloudSynced: false };
  }
  if (!watchId) {
    return { symbols: cookieSymbols, watchId: null, cloudSynced: false };
  }
  const cloud = await loadWatchlist(c.env, watchId);
  if (cloud?.symbols.length) {
    return { symbols: cloud.symbols, watchId, cloudSynced: true };
  }
  return { symbols: cookieSymbols, watchId, cloudSynced: false };
}

function setPortfolioCookies(c: Context<{ Bindings: Env }>, symbols: string[]): void {
  const val = encodeURIComponent(symbols.join(","));
  c.header("Set-Cookie", `${PORTFOLIO_COOKIE}=${val}; Path=/; Max-Age=${PORTFOLIO_COOKIE_MAX_AGE}; SameSite=Lax`);
  if (symbols.length > 0) {
    c.header(
      "Set-Cookie",
      `${PORTFOLIO_ONBOARDING_COOKIE}=1; Path=/; Max-Age=${PORTFOLIO_COOKIE_MAX_AGE}; SameSite=Lax`,
      { append: true }
    );
  }
}

async function buildDeskSnapshotForDate(env: Env, reportDate: string) {
  const feed = await getFeedByDate(env, reportDate, { page: 1, pageSize: 200 });
  const sentiment = analyzeSentimentForArticles(feed.articles);
  const hsx = await getHSXMarketSnapshot(env);
  return {
    feed,
    snap: buildDailyInvestorSnapshot({
      reportDate,
      articles: feed.articles,
      sentiment,
      report: feed.report,
      hsx,
      hotScoreFn: hotScore
    })
  };
}

app.get("/history", async (c) => {
  const date=deskReportDate(c);
  const page=Math.max(1,Math.min(6,Number.parseInt(c.req.query('page')||'1',10)||1));
  const entries=await getReportHistory(c.env,date);
  return c.html(renderHistoryPage(entries,date,page,readAppearance(c)),200,{'cache-control':htmlCacheControl()});
});
app.get("/transparency", (c) => c.html(renderTransparencyPage(readAppearance(c),c.req.query('lang')==='en'?'en':'vi'),200,{'cache-control':htmlCacheControl()}));

app.get("/desk", async (c) => {
  try {
    const reportDate = deskReportDate(c);
    const { feed, snap } = await buildDeskSnapshotForDate(c.env, reportDate);
    return c.html(renderInvestorHub({ reportDate, snap, report: feed.report, appearance: readAppearance(c) }), 200, {
      "cache-control": htmlCacheControl(),
      "content-language": "vi"
    });
  } catch (error) {
    console.error("GET /desk failed:", error);
    return c.text("Internal Server Error", 500);
  }
});

app.get("/briefing", async (c) => {
  try {
    const reportDate = deskReportDate(c);
    const { feed, snap } = await buildDeskSnapshotForDate(c.env, reportDate);
    let morningBrief = await loadMorningBrief(c.env, reportDate);
    if (!morningBrief) {
      morningBrief = await generateMorningBriefIfNeeded(c.env, reportDate, feed.report, feed.articles);
    }
    const { symbols } = await resolvePortfolioSymbols(c);
    const personalizedNoteVi = buildPersonalizedBriefNote(feed.articles, symbols);
    if (morningBrief && personalizedNoteVi) {
      morningBrief = { ...morningBrief, personalizedNoteVi };
    }
    return c.html(
      renderMorningBriefing({ reportDate, report: feed.report, snap, morningBrief, appearance: readAppearance(c) }),
      200,
      {
        "cache-control": htmlCacheControl(),
        "content-language": "vi"
      }
    );
  } catch (error) {
    console.error("GET /briefing failed:", error);
    return c.text("Internal Server Error", 500);
  }
});

app.get("/markets", async (c) => {
  try {
    const reportDate = deskReportDate(c);
    const { snap,feed } = await buildDeskSnapshotForDate(c.env, reportDate);
    return c.html(renderMarketsDesk({ reportDate, snap, appearance: readAppearance(c),hsx:feed.hsxMarketSnapshot,gold:feed.goldMarketSnapshot }), 200, {
      "cache-control": htmlCacheControl(),
      "content-language": "vi"
    });
  } catch (error) {
    console.error("GET /markets failed:", error);
    return c.text("Internal Server Error", 500);
  }
});

app.get("/portfolio", async (c) => {
  try {
    if (c.req.query("dismiss_onboarding") === "1") {
      c.header(
        "Set-Cookie",
        `${PORTFOLIO_ONBOARDING_COOKIE}=1; Path=/; Max-Age=${PORTFOLIO_COOKIE_MAX_AGE}; SameSite=Lax`
      );
      const u = new URL(c.req.url);
      u.searchParams.delete("dismiss_onboarding");
      const dest = `${u.pathname}${u.search}` || "/portfolio";
      return c.redirect(dest, 302);
    }
    const reportDate = deskReportDate(c);
    const { symbols, watchId, cloudSynced } = await resolvePortfolioSymbols(c);
    // Filter before the UI display limit; the homepage feed is capped at 50.
    const articles = await getArticlesByDate(c.env.DB, reportDate);
    const filtered = collapseDuplicateNews(filterArticlesForPortfolio(articles, symbols));
    const flash = c.req.query("saved") === "1" ? "Đã lưu danh sách theo dõi." : undefined;
    const prefillRaw = clampText(c.req.query("prefill"), 200);
    const prefillSymbols = prefillRaw ? parsePortfolioSymbols(prefillRaw) : [];
    const formInputValue = prefillRaw ? prefillSymbols.join(", ") : symbols.join(", ");
    const portfolioOnboardingDone = getCookieValue(c, PORTFOLIO_ONBOARDING_COOKIE) === "1";
    const showOnboarding = !portfolioOnboardingDone && symbols.length === 0;
    return c.html(
      renderPortfolioDesk({
        reportDate,
        symbols,
        articles: filtered,
        impactFn: (a) => computeNewsImpactScore(a, hotScore(a)),
        flash,
        appearance: readAppearance(c),
        showOnboarding,
        formInputValue,
        watchId,
        cloudSynced
      }),
      200,
      { "cache-control": htmlCacheControl(), "content-language": "vi" }
    );
  } catch (error) {
    console.error("GET /portfolio failed:", error);
    return c.text("Internal Server Error", 500);
  }
});

app.post("/portfolio", async (c) => {
  try {
    const fd = await c.req.formData();
    const raw = String(fd.get("symbols") ?? "");
    const symbols = parsePortfolioSymbols(raw);
    setPortfolioCookies(c, symbols);
    const watchId = ensureWatchIdOnResponse(c);
    await saveWatchlist(c.env, watchId, { symbols });
    const date = String(fd.get("date") ?? "").trim();
    const dateQuery = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `&date=${encodeURIComponent(date)}` : "";
    return c.redirect(`/portfolio?saved=1${dateQuery}`, 302);
  } catch (error) {
    console.error("POST /portfolio failed:", error);
    return c.text("Bad Request", 400);
  }
});

app.post("/portfolio/import", async (c) => {
  try {
    const fd = await c.req.formData();
    const file = fd.get("file");
    let text = "";
    if (file && typeof file === "object" && "text" in file && typeof (file as File).text === "function") {
      text = await (file as File).text();
    } else {
      text = String(fd.get("symbols") ?? "");
    }
    const symbols = parseWatchlistCsv(text);
    if (!symbols.length) {
      return c.text("CSV không có mã hợp lệ", 400);
    }
    setPortfolioCookies(c, symbols);
    const watchId = ensureWatchIdOnResponse(c);
    await saveWatchlist(c.env, watchId, { symbols });
    const date = String(fd.get("date") ?? "").trim();
    const dateQuery = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `&date=${encodeURIComponent(date)}` : "";
    return c.redirect(`/portfolio?saved=1${dateQuery}`, 302);
  } catch (error) {
    console.error("POST /portfolio/import failed:", error);
    return c.text("Bad Request", 400);
  }
});

app.get("/api/watchlist", async (c) => {
  const watchId = parseWatchId(getCookieValue(c, WATCH_ID_COOKIE));
  const cookieSymbols = portfolioSymbolsFromCookie(c);
  if (!watchId) {
    return c.json({ watchId: null, symbols: cookieSymbols, source: "cookie" }, 200, {
      "cache-control": "private, no-store"
    });
  }
  const cloud = await loadWatchlist(c.env, watchId);
  const symbols = cloud?.symbols.length ? cloud.symbols : cookieSymbols;
  return c.json(
    {
      watchId,
      symbols,
      name: cloud?.name ?? null,
      updatedAt: cloud?.updatedAt ?? null,
      source: cloud?.symbols.length ? "kv" : "cookie"
    },
    200,
    { "cache-control": "private, no-store" }
  );
});

app.post("/api/watchlist", async (c) => {
  try {
    const body = (await c.req.json()) as { symbols?: unknown; name?: string };
    const symbols = parsePortfolioSymbols(Array.isArray(body.symbols) ? body.symbols.join(",") : String(body.symbols ?? ""));
    const watchId = ensureWatchIdOnResponse(c);
    const record = await saveWatchlist(c.env, watchId, { symbols, name: body.name });
    setPortfolioCookies(c, symbols);
    return c.json({ ok: true, watchId, ...record }, 200, { "cache-control": "private, no-store" });
  } catch (error) {
    console.error("POST /api/watchlist failed:", error);
    return c.json({ error: "invalid_body" }, 400);
  }
});

app.get("/api/watchlist/export", async (c) => {
  const q = (c.req.query("symbols") ?? "").trim();
  const symbols = q ? parsePortfolioSymbols(q) : portfolioSymbolsFromCookie(c);
  const csv = watchlistToCsv(symbols);
  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="watchlist.csv"',
      "cache-control": "private, no-store"
    }
  });
});

app.get("/intel", async (c) => {
  try {
    const reportDate = getTodayDateKey();
    const [dates, dbClusters, feed] = await Promise.all([
      listIntelArchiveDates(c.env),
      listClustersForReportDate(c.env.DB, reportDate, 2, 24),
      getFeedByDate(c.env, reportDate, { page: 1, pageSize: 200 })
    ]);
    const clusters =
      dbClusters.length > 0
        ? dbClusters.map((row) => ({
            id: row.id,
            title: row.canonicalTitle,
            url: row.leadUrl ?? "#",
            sourceName: `${row.sourceCount} nguồn`,
            publishedAt: row.lastSeenAt,
            summaryVi: "",
            sourceCount: row.sourceCount,
            sourceNames: [] as string[],
            confirmationLevel: (row.sourceCount <= 1 ? "single" : "reported") as "single" | "reported",
            confirmationLabel: `${row.sourceCount} nguồn trong nhóm · Chưa kiểm chứng độc lập`,
            sourceId: "",
            snippet: "",
            contentLimited: false,
            imageUrl: null
          }))
        : collapseDuplicateNews(feed.articles);
    return c.html(
      renderIntelArchive({ dates, clusters, reportDate, appearance: readAppearance(c) }),
      200,
      {
        "cache-control": htmlCacheControl(),
        "content-language": "vi"
      }
    );
  } catch (error) {
    console.error("GET /intel failed:", error);
    return c.text("Internal Server Error", 500);
  }
});

app.get("/api/clusters", async (c) => {
  const date = (c.req.query("date") ?? getTodayDateKey()).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: "invalid_date" }, 400);
  }
  const min = Math.max(1, Number(c.req.query("minSources") ?? 2) || 2);
  const rows = await listClustersForReportDate(c.env.DB, date, min, 60);
  return c.json({ reportDate: date, clusters: rows }, 200, { "cache-control": "public, s-maxage=120" });
});

app.get("/api/intel/daily", async (c) => {
  const date = (c.req.query("date") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: "invalid_date" }, 400);
  }
  return loadInvestorSnapshotFromR2(c.env, date).then((snap) => {
    if (!snap) return c.json({ error: "not_found" }, 404);
    return c.json(snap);
  });
});

app.get("/go", async (c) => {
  try {
    const url = c.req.query("u") ?? "";
    const reportDate = c.req.query("d") ?? getTodayDateKey();
    const target = new URL(url);
    if (!isSafePublicHttpUrl(target)) {
      return c.text("Invalid URL", 400);
    }
    if (url.length > 1800) {
      return c.text("URL too long", 400);
    }

    // Fire-and-forget view tracking.
    c.executionCtx.waitUntil(incrementView(c.env, reportDate, url));
    return c.redirect(url, 302);
  } catch {
    return c.text("Invalid URL", 400);
  }
});

app.get("/assets/*", async (c) => {
  const key = (c.req.path.replace(/^\/assets\//, "") ?? "").trim();
  if (!key || key.includes("..") || key.startsWith("/")) {
    return c.text("Not found", 404);
  }
  if (!c.env.ASSETS) {
    return c.text("Assets not configured", 500);
  }

  const obj = await readR2Object(c.env.ASSETS, key);
  if (!obj) {
    // Friendly fallback for brand logo during rollout.
    if (key === LOGO_ASSET_KEY) {
      return c.text("Logo not uploaded", 404);
    }
    return c.text("Not found", 404);
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  const immutable = /\.(?:avif|webp|png|jpg|jpeg|gif|svg|woff2|css|js)$/i.test(key);
  headers.set("cache-control", immutable ? "public, max-age=31536000, immutable" : "public, max-age=86400");
  if (!headers.get("content-type")) {
    if (key.endsWith(".png")) headers.set("content-type", "image/png");
    else if (key.endsWith(".jpg") || key.endsWith(".jpeg")) headers.set("content-type", "image/jpeg");
    else if (key.endsWith(".webp")) headers.set("content-type", "image/webp");
    else if (key.endsWith(".aab")) headers.set("content-type", "application/vnd.android.package-archive");
    else if (key.endsWith(".zip")) headers.set("content-type", "application/zip");
    else headers.set("content-type", "application/octet-stream");
  }
  return new Response(obj.body, { headers });
});

app.get("/img", async (c) => {
  const raw = clampText(c.req.query("u"), 1800);
  if (!raw) return c.text("Missing image URL", 400);
  try {
    const target = new URL(raw);
    if (!isSafePublicHttpUrl(target)) return c.text("Invalid URL", 400);
    const width = clampInt(c.req.query("w"), 1200, 16, 4096);
    const quality = clampInt(c.req.query("q"), 82, 40, 100);
    const format = pickImageCacheFormat(c.req.header("Accept") ?? undefined);
    const cacheKey = buildImageProxyCacheKey(c.req.url, target.toString(), width, quality, format);
    const cache = await caches.open(IMAGE_PROXY_CACHE_NAME);
    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("x-image-cache", "hit");
      return new Response(cached.body, { status: cached.status, headers });
    }

    const resp = await fetchOptimizedRemoteImage(
      target.toString(),
      { width, quality, accept: c.req.header("Accept") ?? undefined },
      c.env
    );

    const contentType = resp.headers.get("content-type") ?? "application/octet-stream";
    if (!resp.ok || !contentType.toLowerCase().startsWith("image/")) {
      return c.text("Image unavailable", 404);
    }
    const out = new Response(resp.body, {
      status: resp.status,
      headers: {
        "content-type": contentType,
        vary: "Accept",
        "cache-control": IMAGE_PROXY_CACHE_CONTROL,
        "x-image-cache": "miss"
      }
    });
    c.executionCtx.waitUntil(cache.put(cacheKey, out.clone()));
    return out;
  } catch {
    return c.text("Image unavailable", 404);
  }
});

app.get("/tin/:date/:slug", async (c) => {
  const reportDate = clampText(c.req.param("date"), 10) ?? "";
  const slugAndHash = clampText(c.req.param("slug"), 140) ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) return c.text("Invalid article date", 400);

  try {
    const articles = await getArticlesByDate(c.env.DB, reportDate);
    const article = findArticleByUrlHash(articles, extractArticleUrlHashFromSlug(slugAndHash));
    if (!article) return c.text("Article not found", 404);

    const canonicalPath = buildArticleDetailPath(reportDate, article.url, article.title);
    const requestedPath = new URL(c.req.url).pathname;
    if (requestedPath !== canonicalPath) return c.redirect(canonicalPath, 301);

    await incrementView(c.env, reportDate, article.url);
    const [aiAnalysis, hsxMarketSnapshot] = await Promise.all([
      getOrCreateCachedExplanation(c.env, article).catch((error) => {
        console.error("article detail AI analysis failed:", error);
        return null;
      }),
      getHSXMarketSnapshot(c.env).catch((error) => {
        console.error("article detail HSX snapshot failed:", error);
        return null;
      })
    ]);
    const sentimentLabel = classifySentimentText(`${article.title}\n${article.summaryVi ?? ""}\n${article.snippet}`).label;
    const canonicalUrl = `${new URL(c.req.url).origin}${canonicalPath}`;

    return c.html(
      renderArticleDetailPage({
        title: article.title,
        sourceName: article.sourceName,
        publishedAt: article.publishedAt,
        sourcePublishedAt: article.sourcePublishedAt,
        observedAt: article.observedAt,
        timestampStatus: article.timestampStatus,
        summaryVi: article.summaryVi ?? "Chưa có tóm tắt.",
        snippet: article.snippet,
        imageUrl: article.imageUrl,
        articleUrl: article.url,
        sourceUrl: `/go?d=${encodeURIComponent(reportDate)}&u=${encodeURIComponent(article.url)}`,
        sentimentLabel,
        aiAnalysis,
        impactedStocks: analyzeArticleMarketImpact(article, hsxMarketSnapshot),
        cacheStatus: "miss",
        appearance: readAppearance(c),
        returnPath: "/",
        canonicalUrl
      }),
      200,
      {
        "cache-control": htmlCacheControl(),
        "content-language": "vi"
      }
    );
  } catch (error) {
    console.error("GET /tin/:date/:slug failed:", error);
    return c.text("Failed to render article", 500);
  }
});

app.get("/article", async (c) => {
  const url = clampText(c.req.query("u"), 1800);
  if (!url) return c.text("Missing article URL", 400);
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return c.text("Invalid URL", 400);
    const article = await getArticleByUrl(c.env.DB, parsed.toString());
    if (article) {
      const queryDate = clampText(c.req.query("d"), 10);
      const reportDate = queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate) ? queryDate : formatCalendarDateVietnam(article.publishedAt);
      return c.redirect(buildArticleDetailPath(reportDate, article.url, article.title), 301);
    }
    const extracted = await fetchAndExtractSource(parsed.toString());
    const title = parsed.toString();
    const summary = extracted?.text?.slice(0, 360) ?? "Chưa có tóm tắt.";
    const snippet = extracted?.text?.slice(0, 800) ?? "";
    const sentimentLabel = classifySentimentText(`${title}\n${summary}\n${snippet}`).label;
    const canonicalUrl = buildCanonicalUrl(c.req.url, ["d", "u"]);
    return c.html(
      renderArticleDetailPage({
        title,
        sourceName: parsed.hostname,
        publishedAt: new Date().toISOString(),
        summaryVi: summary,
        snippet,
        imageUrl: extracted?.imageUrl ?? null,
        articleUrl: parsed.toString(),
        sourceUrl: `/go?d=${encodeURIComponent(getTodayDateKey())}&u=${encodeURIComponent(parsed.toString())}`,
        sentimentLabel,
        cacheStatus: "miss",
        appearance: readAppearance(c),
        returnPath: `/article?u=${encodeURIComponent(url)}`,
        canonicalUrl
      }),
      200,
      {
        "cache-control": htmlCacheControl(),
        "content-language": "vi"
      }
    );
  } catch {
    return c.text("Invalid URL", 400);
  }
});

app.get("/stocks/:symbol", async (c) => {
  try {
    const symbol = clampText(c.req.param("symbol"), 8) ?? "";
    if (!symbol) return c.text("Missing symbol", 400);
    const date = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
    const insight = await buildStockInsight(c.env, symbol, reportDate);
    return c.html(renderStockPage(insight, readAppearance(c)), 200, {
      "cache-control": "public, s-maxage=120, stale-while-revalidate=600, stale-if-error=1800",
      "content-language": "vi"
    });
  } catch (error) {
    console.error("GET /stocks/:symbol failed:", error);
    return c.text("Failed to render stock page", 500);
  }
});

app.get("/api/stocks/:symbol", async (c) => {
  try {
    const symbol = clampText(c.req.param("symbol"), 8) ?? "";
    if (!symbol) return c.json({ error: "Missing symbol" }, 400);
    const date = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
    const insight = await buildStockInsight(c.env, symbol, reportDate);
    return c.json(insight, 200, {
      "cache-control": "public, s-maxage=120, stale-while-revalidate=600, stale-if-error=1800"
    });
  } catch (error) {
    console.error("GET /api/stocks/:symbol failed:", error);
    return c.json({ error: "Failed to build stock insight" }, 500);
  }
});

app.get("/api/news/today", async (c) => {
  try {
    const source = clampText(c.req.query("source"), 80);
    const date = (c.req.query("date") ?? "").trim();
    const page = clampInt(c.req.query("page"), 1, 1, 200);
    const pageSize = clampInt(c.req.query("pageSize"), 50, 1, 200);
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
    const feed = await getFeedByDate(c.env, reportDate, { sourceFilter: source || undefined, page, pageSize });
    return c.json({
      date: feed.reportDate,
      sourceFilter: source || null,
      report: feed.report,
      count: feed.articles.length,
      total: feed.total,
      cacheHit: feed.cacheHit,
      cachedAt: feed.cachedAt,
      articles: feed.articles
    }, 200, {
      "cache-control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300, stale-if-error=3600"
    });
  } catch (error) {
    console.error("GET /api/news/today failed:", error);
    return c.json({ error: "Failed to retrieve today's feed" }, 500);
  }
});

/** Realtime nhẹ cho web: tin có published_at sau mốc client (polling ~48s); mode=portfolio lọc theo cookie vnwatch */
app.get("/api/live/poll", async (c) => {
  try {
    const dateRaw = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : getTodayDateKey();
    let since = (c.req.query("since") ?? "").trim();
    if (since.length < 12 || since.length > 44) since = reportDayStartIso(reportDate);
    const portfolioMode = (c.req.query("mode") ?? "").trim() === "portfolio";
    const symbols = portfolioMode ? portfolioSymbolsFromCookie(c) : [];
    const body = await buildLivePollJson(c.env, reportDate, since, symbols);
    return c.json(body, 200, {
      "cache-control": "no-store"
    });
  } catch (error) {
    console.error("GET /api/live/poll failed:", error);
    return c.json({ error: "poll_failed" }, 500);
  }
});

app.get("/api/news/explain", async (c) => {
  try {
    const url = clampText(c.req.query("u"), 1800);
    if (!url) return c.json({ error: "Missing article URL" }, 400);
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return c.json({ error: "Invalid URL" }, 400);
    const canonicalUrl = parsed.toString();
    const article = await getArticleByUrl(c.env.DB, canonicalUrl);
    const explainPayload = article
      ? article
      : await (async () => {
          const media = await getMediaItemByUrl(c.env.DB, canonicalUrl);
          if (!media) return null;
          return {
            title: media.title,
            sourceName: media.sourceName,
            url: media.url,
            summaryVi: media.summaryVi,
            snippet: media.summaryVi?.trim() ? media.summaryVi : media.title
          };
        })();
    if (!explainPayload) return c.json({ error: "Article not found" }, 404);
    const explanation = await getOrCreateCachedExplanation(c.env, explainPayload);
    return c.json({ ok: true, explanation }, 200, {
      "cache-control": "public, s-maxage=300, stale-while-revalidate=900, stale-if-error=3600"
    });
  } catch (error) {
    console.error("GET /api/news/explain failed:", error);
    return c.json({ error: "Failed to explain news" }, 500);
  }
});

app.get("/api/hsx/vnindex-chart", async (c) => {
  try {
    const range = clampText(c.req.query("range"), 2);
    if (!range || (range !== "1w" && range !== "1m" && range !== "1y")) {
      return c.text("Invalid range", 400);
    }

    const points = await getVNIndexChartPoints(c.env, range);
    if (!points.length) {
      return c.text("No HSX data", 404);
    }
    const label = range === "1w" ? "Tuần" : range === "1m" ? "Tháng" : "Năm";

    const html = renderVNIndexChart(points, label);
    return c.html(html, 200, {
      "cache-control": "public, s-maxage=60, stale-while-revalidate=300, stale-if-error=3600"
    });
  } catch (error) {
    console.error("GET /api/hsx/vnindex-chart failed:", error);
    return c.text("Failed to render chart", 500);
  }
});

app.get("/rss/today", async (c) => {
  try {
    const source = clampText(c.req.query("source"), 80);
    const feed = await getTodayFeed(c.env, source || undefined);
    const url = new URL(c.req.url);
    const xml = generateTodayRssXml({
      baseUrl: url.origin,
      reportDate: feed.reportDate,
      report: feed.report,
      articles: feed.articles,
      sourceFilter: source || undefined
    });
    return c.text(xml, 200, {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=300, stale-while-revalidate=900, stale-if-error=3600"
    });
  } catch (error) {
    console.error("GET /rss/today failed:", error);
    return c.text("RSS generation failed", 500);
  }
});

app.post("/api/rum", async (c) => {
  try {
    const payload = await c.req.json();
    const routeTemplate = clampText(payload?.routeTemplate, 32) ?? "unknown";
    const metric = clampText(payload?.metric, 16) ?? "unknown";
    const value = Number(payload?.value ?? 0);
    const deviceClass = clampText(payload?.deviceClass, 16) ?? "unknown";
    const path = clampText(payload?.path, 200) ?? "";
    const cacheStatus = clampText(payload?.cacheStatus, 16) ?? "unknown";
    console.log(
      "rum_metric",
      JSON.stringify({ routeTemplate, metric, value, deviceClass, path, cacheStatus, at: new Date().toISOString() })
    );
    const sample = parseRumPayload(payload);
    if (sample) {
      await recordRumSample(c.env, sample);
    } else if (metric !== "unknown" && Number.isFinite(value)) {
      await recordRumSample(c.env, {
        metric,
        path: path || routeTemplate,
        value,
        at: new Date().toISOString()
      });
    }
    return c.json({ ok: true }, 202);
  } catch {
    return c.json({ error: "invalid rum payload" }, 400);
  }
});

app.get("/api/rum/summary", async (c) => {
  const rows = await listRumAggregates(c.env, 32);
  return c.json(
    {
      aggregates: rows.map((r) => ({ ...r, avg: rumAverage(r) }))
    },
    200,
    { "cache-control": "public, s-maxage=60" }
  );
});

app.get("/api/push/vapid", (c) => {
  const key = c.env.VAPID_PUBLIC_KEY?.trim() ?? null;
  return c.json({ configured: Boolean(key), publicKey: key }, 200, { "cache-control": "public, s-maxage=3600" });
});

app.post("/api/push/subscribe", async (c) => {
  try {
    const body = (await c.req.json()) as {
      subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    };
    const endpoint = body.subscription?.endpoint?.trim();
    const p256dh = body.subscription?.keys?.p256dh?.trim();
    const auth = body.subscription?.keys?.auth?.trim();
    if (!endpoint || !p256dh || !auth) return c.json({ error: "invalid_subscription" }, 400);
    await addPushSubscription(c.env, {
      endpoint,
      keys: { p256dh, auth },
      subscribedAt: new Date().toISOString()
    });
    return c.json({ ok: true }, 200, { "cache-control": "no-store" });
  } catch (e) {
    console.error("push subscribe:", e);
    return c.json({ error: "subscribe_failed" }, 400);
  }
});

app.post("/api/push/unsubscribe", async (c) => {
  try {
    const body = (await c.req.json()) as { endpoint?: string };
    const endpoint = body.endpoint?.trim();
    if (!endpoint) return c.json({ error: "endpoint_required" }, 400);
    await removePushSubscription(c.env, endpoint);
    return c.json({ ok: true }, 200, { "cache-control": "no-store" });
  } catch {
    return c.json({ error: "unsubscribe_failed" }, 400);
  }
});

app.get("/sw.js", () => {
  const body = `self.addEventListener("push", (e) => {
  let data = { title: "Stock News", body: "Tin mới", url: "/" };
  try { data = { ...data, ...JSON.parse(e.data?.text() || "{}") }; } catch {}
  e.waitUntil(self.registration.showNotification(data.title, { body: data.body, data: { url: data.url } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "/";
  e.waitUntil(clients.openWindow(url));
});`;
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=3600" }
  });
});

app.post("/api/sem/event", async (c) => {
  try {
    const payload = await c.req.json();
    const event = clampText(payload?.event, 64) ?? "unknown";
    const path = clampText(payload?.path, 240) ?? "";
    const slug = clampText(payload?.slug, 64) ?? "";
    console.log("sem_event", JSON.stringify({ event, path, slug, at: new Date().toISOString() }));
    return c.json({ ok: true }, 202, { "cache-control": "no-store" });
  } catch {
    return c.json({ error: "invalid_sem_event" }, 400);
  }
});

app.post("/api/consent", async (c) => {
  try {
    const payload = await c.req.json();
    const marketing = Boolean(payload?.marketing);
    c.header("Set-Cookie", `sn_consent_mkt=${marketing ? "1" : "0"}; Path=/; Max-Age=31536000; SameSite=Lax`);
    return c.json({ ok: true, marketing }, 200, { "cache-control": "no-store" });
  } catch {
    return c.json({ error: "invalid_consent_payload" }, 400);
  }
});

app.get("/health", (c) =>
  c.json(
    {
      ok: true,
      service: "vn-market-daily-worker",
      at: new Date().toISOString()
    },
    200,
    {
      "cache-control": "no-store"
    }
  )
);

app.get("/robots.txt", (c) => {
  const origin = new URL(c.req.url).origin;
  return c.text(buildRobotsTxt(origin), 200, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400"
  });
});

app.get("/privacy", (c) => {
  return c.html(renderPrivacyPolicyPage(readAppearance(c)), 200, {
    "cache-control": htmlCacheControl(),
    "content-language": "vi"
  });
});

app.get("/terms", (c) => {
  return c.html(renderTermsPage(readAppearance(c)), 200, {
    "cache-control": htmlCacheControl(),
    "content-language": "vi"
  });
});

app.get("/releases", (c) => {
  return c.html(renderReleasesPage(readAppearance(c)), 200, {
    "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
    "content-language": "vi"
  });
});

app.get("/manifest.webmanifest", (c) => {
  const origin = new URL(c.req.url).origin;
  const body = JSON.stringify(buildWebManifest({ origin }));
  return c.body(body, 200, {
    "content-type": "application/manifest+json; charset=utf-8",
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800"
  });
});

app.get("/.well-known/assetlinks.json", (c) => {
  return c.json(buildAssetLinksJson(), 200, {
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800"
  });
});

app.get("/.well-known/apple-app-site-association", (c) => {
  return c.json(buildAppleAppSiteAssociation(c.env.APPLE_TEAM_ID), 200, {
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
    "content-type": "application/json"
  });
});

app.get("/docs/api", (c) => {
  const origin = new URL(c.req.url).origin;
  return c.html(renderApiDocsHtml(origin, readAppearance(c)), 200, {
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
    "content-language": "vi"
  });
});

app.get("/openapi.json", (c) => {
  const origin = new URL(c.req.url).origin;
  const body = JSON.stringify(buildOpenApiDocument(origin));
  return c.body(body, 200, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800"
  });
});

app.on(["GET", "HEAD"], "/.well-known/api-catalog", (c) => {
  const origin = new URL(c.req.url).origin;
  const headers: Record<string, string> = {
    "content-type": apiCatalogContentType(),
    "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    Link: buildApiCatalogHeadLinkHeader(origin)
  };
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }
  const payload = buildApiCatalogLinkset(origin, PUBLIC_API_CATALOG_ENTRIES);
  return c.body(JSON.stringify(payload), 200, headers);
});

const oauthDiscoveryCacheHeaders = {
  "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "content-type": "application/json; charset=utf-8"
};

app.on(["GET", "HEAD"], "/.well-known/openid-configuration", (c) => {
  const origin = new URL(c.req.url).origin;
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers: oauthDiscoveryCacheHeaders });
  }
  return c.json(buildOpenIdConnectDiscoveryDocument(origin), 200, oauthDiscoveryCacheHeaders);
});

app.on(["GET", "HEAD"], "/.well-known/oauth-authorization-server", (c) => {
  const origin = new URL(c.req.url).origin;
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers: oauthDiscoveryCacheHeaders });
  }
  return c.json(buildOAuthAuthorizationServerMetadata(origin), 200, oauthDiscoveryCacheHeaders);
});

app.on(["GET", "HEAD"], "/.well-known/jwks.json", (c) => {
  const jwksHeaders = {
    "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
    "content-type": "application/json; charset=utf-8"
  };
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers: jwksHeaders });
  }
  return c.json(buildJwksDocument(), 200, jwksHeaders);
});

/** Web Bot Auth — JWKS directory with HTTP message signatures on the response (Cloudflare / IETF draft). */
app.on(["GET", "HEAD"], "/.well-known/http-message-signatures-directory", async (c) => {
  return serveHttpMessageSignaturesDirectory(c.env, c.req.raw);
});

const agentSkillsDiscoveryHeaders = {
  "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "content-type": "application/json; charset=utf-8"
};

app.on(["GET", "HEAD"], "/.well-known/agent-skills/index.json", async (c) => {
  const origin = new URL(c.req.url).origin;
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers: agentSkillsDiscoveryHeaders });
  }
  const payload = await buildAgentSkillsDiscoveryIndex(origin);
  return c.json(payload, 200, agentSkillsDiscoveryHeaders);
});

const agentSkillsMarkdownHeaders = {
  "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "content-type": "text/markdown; charset=utf-8"
};

app.on(["GET", "HEAD"], "/.well-known/agent-skills/agent-skills/SKILL.md", (c) => {
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers: agentSkillsMarkdownHeaders });
  }
  return c.body(AGENT_SKILLS_SKILL_MD_BODY, 200, agentSkillsMarkdownHeaders);
});

/** RFC 9728 — OAuth 2.0 Protected Resource Metadata (https://www.rfc-editor.org/rfc/rfc9728) */
app.on(["GET", "HEAD"], "/.well-known/oauth-protected-resource", (c) => {
  const origin = new URL(c.req.url).origin;
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": oauthProtectedResourceCacheControl()
  };
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }
  const body = JSON.stringify(buildOAuthProtectedResourceMetadata(origin, c.env));
  return c.body(body, 200, headers);
});

/** SEP-1649 / PR #2127 — MCP Server Card + CORS for agent discovery. */
const mcpServerCardCorsHeaders: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-max-age": "86400"
};

app.on(["GET", "HEAD", "OPTIONS"], "/.well-known/mcp/server-card.json", (c) => {
  const origin = new URL(c.req.url).origin;
  const headers: Record<string, string> = {
    ...mcpServerCardCorsHeaders,
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400"
  };
  if (c.req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }
  if (c.req.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }
  return c.json(buildMcpServerCard(origin), 200, headers);
});

/** JSON-RPC MCP at POST /mcp (initialize, tools/list, tools/call). GET returns transport metadata. */
const mcpTransportCorsHeaders: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization, mcp-protocol-version, mcp-session-id, Accept",
  "access-control-max-age": "86400"
};

app.all("/mcp", async (c) => {
  if (c.req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: mcpTransportCorsHeaders });
  }
  if (c.req.method === "GET") {
    return c.json(
      {
        name: "vn-market-daily-worker",
        transport: "json-rpc-http",
        endpoint: "/mcp",
        methods: ["POST JSON-RPC 2.0: initialize, tools/list, tools/call, ping"]
      },
      200,
      { ...mcpTransportCorsHeaders, "content-type": "application/json; charset=utf-8" }
    );
  }
  if (c.req.method !== "POST") {
    return c.json({ error: "method_not_allowed" }, 405, mcpTransportCorsHeaders);
  }
  try {
    const body = (await c.req.json()) as Record<string, unknown>;
    const origin = new URL(c.req.url).origin;
    const response = await handleMcpJsonRpc(c.env, origin, body, {
      newsToday: async (date, q) => {
        const reportDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
        return getFeedByDate(c.env, reportDate, { page: 1, pageSize: 30, q });
      },
      stockInsight: async (symbol) => buildStockInsight(c.env, symbol, getTodayDateKey()),
      explainArticle: async (url) => {
        const article = await getArticleByUrl(c.env.DB, url);
        if (!article) return { error: "not_found" };
        return explainNewsImpact(article, c.env);
      },
      listClusters: async (date) => listClustersForReportDate(c.env.DB, date, 2, 40)
    });
    return c.json(response, 200, { ...mcpTransportCorsHeaders, "content-type": "application/json; charset=utf-8" });
  } catch (e) {
    console.error("POST /mcp failed:", e);
    return c.json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "Internal error" } }, 500, mcpTransportCorsHeaders);
  }
});

/** Stubs: metadata describes endpoints; this worker does not run a browser OAuth server (public APIs are anonymous; admin uses operator token). */
app.get("/oauth/authorize", (c) =>
  c.json(
    {
      error: "unsupported_operation",
      error_description:
        "OAuth 2.0 authorization is not enabled on this deployment. Public read APIs require no auth; operator JSON routes use the admin token (see /docs/api)."
    },
    501,
    { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  )
);

app.post("/oauth/token", async (c) => {
  let grantType = "";
  let clientId = "";
  let clientSecret = "";
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await c.req.json()) as Record<string, string>;
    grantType = body.grant_type ?? "";
    clientId = body.client_id ?? "";
    clientSecret = body.client_secret ?? "";
  } else {
    const fd = await c.req.parseBody();
    grantType = String(fd.grant_type ?? "");
    clientId = String(fd.client_id ?? "");
    clientSecret = String(fd.client_secret ?? "");
  }
  const auth = c.req.header("authorization");
  if (auth?.startsWith("Basic ")) {
    try {
      const decoded = atob(auth.slice(6));
      const [id, secret] = decoded.split(":", 2);
      clientId = clientId || id || "";
      clientSecret = clientSecret || secret || "";
    } catch {
      /* ignore */
    }
  }
  if (grantType === "client_credentials" && isOAuthClientConfigured(c.env)) {
    const token = await issueClientCredentialsToken(c.env, clientId, clientSecret);
    if (token) {
      return c.json({ access_token: token, token_type: "Bearer", expires_in: 3600 }, 200, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store"
      });
    }
    return c.json({ error: "invalid_client" }, 401, { "cache-control": "no-store" });
  }
  return c.json(
    {
      error: "unsupported_grant_type",
      error_description:
        isOAuthClientConfigured(c.env)
          ? "Supported: client_credentials with OAUTH_CLIENT_ID / OAUTH_CLIENT_SECRET."
          : "Token issuance is not enabled. Set OAUTH_CLIENT_ID and OAUTH_CLIENT_SECRET, or use public endpoints without OAuth."
    },
    400,
    { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  );
});

app.get("/sitemap.xml", async (c) => {
  try {
    const origin = new URL(c.req.url).origin;
    const [articleRows, hsxSnap] = await Promise.all([
      listRecentArticlesForSitemap(c.env.DB, 2000),
      getHSXMarketSnapshot(c.env).catch(() => null)
    ]);

    const entries: SitemapUrlEntry[] = [];

    entries.push({ loc: `${origin}/`, changefreq: "hourly", priority: 1 });
    entries.push({ loc: `${origin}/calendar`, changefreq: "daily", priority: 0.75 });
    entries.push({ loc: `${origin}/desk`, changefreq: "hourly", priority: 0.8 });
    entries.push({ loc: `${origin}/briefing`, changefreq: "hourly", priority: 0.78 });
    entries.push({ loc: `${origin}/markets`, changefreq: "hourly", priority: 0.76 });
    entries.push({ loc: `${origin}/portfolio`, changefreq: "daily", priority: 0.68 });
    entries.push({ loc: `${origin}/intel`, changefreq: "daily", priority: 0.62 });
    entries.push({ loc: `${origin}/docs/api`, changefreq: "weekly", priority: 0.55 });
    entries.push({ loc: `${origin}/notify`, changefreq: "monthly", priority: 0.5 });
    entries.push({ loc: `${origin}/status`, changefreq: "hourly", priority: 0.45 });
    entries.push({ loc: `${origin}/rss/today`, changefreq: "hourly", priority: 0.8 });

    const seenStock = new Set<string>();
    for (const row of hsxSnap?.topVolume ?? []) {
      const sym = normalizeStockSymbol(row.symbol ?? "");
      if (!sym || seenStock.has(sym)) continue;
      seenStock.add(sym);
      entries.push({
        loc: `${origin}/stocks/${encodeURIComponent(sym)}`,
        changefreq: "hourly",
        priority: 0.65
      });
    }

    for (const row of articleRows) {
      const u = row.url?.trim() ?? "";
      if (!u || u.length > 1800) continue;
      const reportDate = formatCalendarDateVietnam(row.publishedAt);
      const path = buildArticleDetailPath(reportDate, u, row.title);
      const loc = `${origin}${path}`;
      if (loc.length > 2048) continue;
      entries.push({
        loc,
        changefreq: "hourly",
        priority: 0.7
      });
    }

    const xml = generateSitemapXml(entries);
    return c.body(xml, 200, {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, s-maxage=300, stale-while-revalidate=1800, stale-if-error=86400"
    });
  } catch (error) {
    console.error("GET /sitemap.xml failed:", error);
    return c.text("Failed to build sitemap", 500);
  }
});

app.get("/notify", async (c) => {
  const url = new URL(c.req.url);
  const configured = isTelegramNotifyConfigured(c.env);
  const subscriberCount = await getTelegramSubscriberCount(c.env);
  return c.html(
    renderNotifyPage({
      botUsername: c.env.TELEGRAM_BOT_USERNAME?.trim() ?? null,
      configured,
      subscriberCount,
      baseUrl: `${url.origin}`,
      appearance: readAppearance(c)
    }),
    200,
    {
      "cache-control": "public, s-maxage=120, stale-while-revalidate=600, stale-if-error=3600",
      "content-language": "vi"
    }
  );
});

app.get("/calendar", async (c) => {
  try {
    const date = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayDateKey();
    const events = await buildMarketCalendar(c.env, reportDate, 45);
    return c.html(renderCalendarPage(events, reportDate, readAppearance(c)), 200, {
      "cache-control": "public, s-maxage=180, stale-while-revalidate=600, stale-if-error=1800",
      "content-language": "vi"
    });
  } catch (error) {
    console.error("GET /calendar failed:", error);
    return c.text("Calendar unavailable", 500);
  }
});

app.get("/api/notify/status", async (c) => {
  try {
    const configured = isTelegramNotifyConfigured(c.env);
    const subscriberCount = await getTelegramSubscriberCount(c.env);
    return c.json(
      {
        telegramConfigured: configured,
        subscriberCount,
        webhookPath: "/webhooks/telegram",
        webPushConfigured: isWebPushConfigured(c.env),
        webPushSubscriberCount: await getPushSubscriberCount(c.env)
      },
      200,
      { "cache-control": "public, s-maxage=60" }
    );
  } catch (e) {
    console.error("GET /api/notify/status failed:", e);
    return c.json({ error: "status failed" }, 500);
  }
});

app.post("/webhooks/telegram", async (c) => {
  if (!c.env.TELEGRAM_WEBHOOK_SECRET?.trim()) {
    return c.text("Webhook secret not configured", 503);
  }
  if (!verifyTelegramWebhookSecret(c.env, c.req.header("X-Telegram-Bot-Api-Secret-Token"))) {
    return c.text("Unauthorized", 401);
  }
  if (!c.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return c.text("Bot token not configured", 503);
  }
  try {
    const body = (await c.req.json()) as unknown;
    await handleTelegramWebhookUpdate(c.env, body);
    return c.json({ ok: true });
  } catch (error) {
    console.error("POST /webhooks/telegram failed:", error);
    return c.json({ ok: false }, 500);
  }
});

app.post("/admin/notify", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  if (!c.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return c.json({ error: "TELEGRAM_BOT_TOKEN not set" }, 503);
  }
  try {
    const payload = await c.req.json();
    const raw = typeof payload?.message === "string" ? payload.message : String(payload?.message ?? "");
    const message = raw.trim().slice(0, 4000);
    if (!message) {
      return c.json({ error: "message required" }, 400);
    }
    const result = await broadcastTelegramMessage(c.env, message);
    return c.json({ ok: true, sent: result.ok, failed: result.fail });
  } catch (error) {
    console.error("POST /admin/notify failed:", error);
    return c.json({ error: "broadcast failed" }, 500);
  }
});

app.get("/status", async (c) => {
  try {
    const [feedHealth, snapshot] = await Promise.all([listLatestFeedHealth(c.env.DB), getLatestSystemStatusSnapshot(c.env.DB)]);
    const latestUpdateAt =
      feedHealth
        .map((x) => x.checkedAt)
        .filter((x): x is string => Boolean(x))
        .sort((a, b) => b.localeCompare(a))[0] ?? null;
    const avgUpdateMinutes = snapshot ? 5 : null;
    const rumAggregates = await listRumAggregates(c.env, 12);
    return c.html(
      renderStatusPage({
        nowIso: new Date().toISOString(),
        workerVersion: c.env.WORKER_VERSION ?? "unknown",
        latestUpdateAt,
        avgUpdateMinutes,
        aiStatus: snapshot?.aiOk ? "ok" : "degraded",
        feedHealth,
        rumAggregates: rumAggregates.map((r) => ({ ...r, avg: rumAverage(r) })),
        pushConfigured: isWebPushConfigured(c.env),
        pushSubscriberCount: await getPushSubscriberCount(c.env),
        appearance: readAppearance(c)
      }),
      200,
      {
        "cache-control": "public, s-maxage=120, stale-while-revalidate=600, stale-if-error=1800",
        "content-language": "vi"
      }
    );
  } catch (error) {
    console.error("GET /status failed:", error);
    return c.text("Status unavailable", 500);
  }
});

app.get("/admin/login", (c) => {
  return c.html(renderAdminLoginPage({ message: c.req.query("message") ?? undefined, appearance: readAppearance(c) }), 200, {
    "cache-control": "no-store"
  });
});

app.post("/admin/login", async (c) => {
  try {
    const form = await c.req.formData();
    const token = String(form.get("token") ?? "").trim();
    if (!token) return c.redirect(`/admin/login?message=${encodeURIComponent("Token không được để trống")}`, 302);
    if (token !== c.env.ADMIN_REFRESH_TOKEN) {
      return c.redirect(`/admin/login?message=${encodeURIComponent("Token không đúng")}`, 302);
    }

    const secure = c.req.url.startsWith("https://");
    const cookie = `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/admin; Max-Age=${ADMIN_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${
      secure ? "; Secure" : ""
    }`;
    c.header("Set-Cookie", cookie);
    return c.redirect(`/admin?message=${encodeURIComponent("Đăng nhập admin thành công")}`, 302);
  } catch (error) {
    console.error("POST /admin/login failed:", error);
    return c.redirect(`/admin/login?message=${encodeURIComponent("Đăng nhập thất bại")}`, 302);
  }
});

app.get("/admin", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.html(renderUnauthorizedAdmin(readAppearance(c)), 200, { "cache-control": "no-store" });
  }

  try {
    const [sources, runs, manualArticles, subscriberCount] = await Promise.all([
      listSources(c.env.DB),
      listRecentCrawlRuns(c.env.DB, 10),
      listRecentManualArticles(c.env.DB, 50),
      getTelegramSubscriberCount(c.env)
    ]);

    return c.html(
      renderAdminDashboardPage({
        sourceCount: sources.length,
        enabledSourceCount: sources.filter((item) => item.enabled).length,
        manualArticleCount: manualArticles.length,
        recentRunCount: runs.length,
        subscriberCount,
        telegramConfigured: isTelegramNotifyConfigured(c.env),
        imagesHostedConfigured: Boolean(c.env.CF_IMAGES_ACCOUNT_HASH?.trim()),
        imagesVariant: c.env.CF_IMAGES_VARIANT?.trim() || "public",
        message: c.req.query("message") ?? undefined,
        appearance: readAppearance(c)
      }),
      200,
      { "cache-control": "no-store" }
    );
  } catch (error) {
    console.error("GET /admin failed:", error);
    return c.text("Failed to load admin dashboard", 500);
  }
});

app.post("/admin/refresh", async (c) => {
  if (!isAdminAuthorized(c)) {
    return jsonUnauthorizedWithResourceMetadata(c);
  }

  try {
    const result = await refreshDailyNews(c.env);
    return c.json({
      ok: true,
      reportDate: result.reportDate,
      fetchedCount: result.fetchedCount,
      storedCount: result.storedCount,
      summarizedCount: result.summarizedCount,
      report: result.report
    });
  } catch (error) {
    console.error("POST /admin/refresh failed:", error);
    return c.json({ error: "Refresh failed" }, 500);
  }
});

/** Xóa cache AI phân tích và tính lại phần precompute cho top bài. `scope=today|all`, `max` = số bài precompute (≤200). */
app.post("/admin/reanalyze-ai", async (c) => {
  if (!isAdminAuthorized(c)) {
    return jsonUnauthorizedWithResourceMetadata(c);
  }

  try {
    const dateRaw = (c.req.query("date") ?? "").trim();
    const reportDate = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : getTodayDateKey();
    const scope = (c.req.query("scope") ?? "today").trim().toLowerCase();
    const maxRaw = Number.parseInt((c.req.query("max") ?? "200").trim(), 10);
    const maxArticles = Number.isFinite(maxRaw) ? Math.min(200, Math.max(1, maxRaw)) : 200;

    const articles =
      scope === "all"
        ? await listRecentStoredArticles(c.env.DB, 500)
        : await getArticlesByDate(c.env.DB, reportDate);

    if (!articles.length) {
      return c.json({ ok: true, message: "no-articles", explainKeysPurged: 0, precompute: null }, 200);
    }

    const urls = articles.map((a) => a.url);
    const explainKeysPurged = await purgeCachedNewsExplanations(c.env, urls);
    await purgeNewsExplainRefreshState(c.env);

    const precompute = await precomputeExplainCacheIfNeeded(c.env, reportDate, articles, {
      force: true,
      maxArticles
    });

    return c.json(
      {
        ok: true,
        reportDate,
        scope,
        articleCount: articles.length,
        explainKeysPurged,
        precompute
      },
      200,
      { "cache-control": "no-store" }
    );
  } catch (error) {
    console.error("POST /admin/reanalyze-ai failed:", error);
    return c.json({ error: "reanalyze-ai failed" }, 500);
  }
});

app.get("/admin/sources", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.html(renderUnauthorizedAdmin(readAppearance(c)), 200, { "cache-control": "no-store" });
  }

  try {
    const [sources, runs, manualArticles] = await Promise.all([
      listSources(c.env.DB),
      listRecentCrawlRuns(c.env.DB, 20),
      listRecentManualArticles(c.env.DB, 12)
    ]);
    return c.html(
      renderAdminSourcesPage({
        sources,
        runs,
        manualArticles,
        message: c.req.query("message") ?? undefined,
        appearance: readAppearance(c)
      }),
      200,
      { "cache-control": "no-store" }
    );
  } catch (error) {
    console.error("GET /admin/sources failed:", error);
    return c.text("Failed to load admin sources", 500);
  }
});

app.post("/admin/sources", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }

  try {
    const form = await c.req.formData();
    const name = String(form.get("name") ?? "").trim();
    const type = normalizeSourceType(String(form.get("type") ?? "rss"));
    const feedUrl = cleanOptional(String(form.get("feedUrl") ?? ""));
    const listUrl = cleanOptional(String(form.get("listUrl") ?? ""));
    const baseUrl = cleanOptional(String(form.get("baseUrl") ?? ""));
    const extractorKey = cleanOptional(String(form.get("extractorKey") ?? ""));
    const notes = cleanOptional(String(form.get("notes") ?? ""));
    const enabled = String(form.get("enabled") ?? "true") === "true";
    const allowCrawl = String(form.get("allowCrawl") ?? "false") === "true";

    if (!name) {
      return redirectAdmin(c, "Tên nguồn là bắt buộc");
    }
    if (type === "rss" && !feedUrl) {
      return redirectAdmin(c, "RSS source cần feed URL");
    }
    if (type === "html_list" && !listUrl) {
      return redirectAdmin(c, "HTML list source cần list URL");
    }

    const sourceId = slugify(name);
    const source: Omit<NewsSourceRecord, "lastRunStatus" | "lastRunAt" | "lastRunMessage" | "createdAt" | "updatedAt"> = {
      id: sourceId,
      name,
      type,
      baseUrl,
      feedUrl,
      listUrl,
      enabled,
      allowCrawl,
      respectRobots: true,
      extractorKey,
      notes,
      isDefault: false
    };

    await createSource(c.env.DB, source);
    return redirectAdmin(c, `Đã lưu source ${name}`);
  } catch (error) {
    console.error("POST /admin/sources failed:", error);
    return redirectAdmin(c, "Không thể lưu source");
  }
});

app.post("/admin/rss", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    const form = await c.req.formData();
    const name = String(form.get("name") ?? "").trim();
    const feedUrl = cleanOptional(String(form.get("feedUrl") ?? ""));
    const baseUrl = cleanOptional(String(form.get("baseUrl") ?? ""));
    const enabled = String(form.get("enabled") ?? "true") === "true";
    if (!name || !feedUrl) {
      return redirectAdmin(c, "Tên nguồn và feed_url là bắt buộc");
    }
    const sourceId = slugify(name);
    await createSource(c.env.DB, {
      id: sourceId,
      name,
      type: "rss",
      baseUrl,
      feedUrl,
      listUrl: null,
      enabled,
      allowCrawl: false,
      respectRobots: true,
      extractorKey: null,
      notes: "Added from CMS RSS form",
      isDefault: false
    });
    return redirectAdmin(c, `Đã thêm RSS feed ${name}`);
  } catch (error) {
    console.error("POST /admin/rss failed:", error);
    return redirectAdmin(c, "Không thể thêm RSS feed");
  }
});

app.post("/admin/articles/manual", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    const form = await c.req.formData();
    const title = String(form.get("title") ?? "").trim();
    const url = String(form.get("url") ?? "").trim();
    const sourceName = String(form.get("sourceName") ?? "CMS Manual").trim() || "CMS Manual";
    const summaryVi = cleanOptional(String(form.get("summaryVi") ?? ""));
    const snippet = String(form.get("snippet") ?? "").trim() || summaryVi || title;
    const imageUrl = cleanOptional(String(form.get("imageUrl") ?? ""));
    const publishedAtRaw = cleanOptional(String(form.get("publishedAt") ?? ""));

    if (!title || !url) {
      return redirectAdmin(c, "Bài viết thủ công cần title và URL");
    }
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) {
      return redirectAdmin(c, "URL bài viết không hợp lệ");
    }

    const publishedAt = publishedAtRaw ? new Date(publishedAtRaw) : new Date();
    if (Number.isNaN(publishedAt.getTime())) {
      return redirectAdmin(c, "Ngày giờ xuất bản không hợp lệ");
    }

    await createManualArticle(c.env.DB, {
      sourceId: "cms-manual",
      sourceName,
      title,
      url: parsed.toString(),
      publishedAt: publishedAt.toISOString(),
      snippet,
      contentLimited: false,
      summaryVi,
      imageUrl
    });
    return redirectAdmin(c, `Đã thêm bài viết thủ công: ${title}`);
  } catch (error) {
    console.error("POST /admin/articles/manual failed:", error);
    return redirectAdmin(c, "Không thể thêm bài viết thủ công");
  }
});

app.post("/admin/articles/manual/:id", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    const articleId = Number(c.req.param("id"));
    if (!Number.isInteger(articleId) || articleId <= 0) {
      return redirectAdmin(c, "ID bài viết không hợp lệ");
    }

    const form = await c.req.formData();
    const title = String(form.get("title") ?? "").trim();
    const url = String(form.get("url") ?? "").trim();
    const sourceName = String(form.get("sourceName") ?? "CMS Manual").trim() || "CMS Manual";
    const snippet = String(form.get("snippet") ?? "").trim();
    const summaryVi = cleanOptional(String(form.get("summaryVi") ?? ""));
    const imageUrl = cleanOptional(String(form.get("imageUrl") ?? ""));
    const publishedAtRaw = String(form.get("publishedAt") ?? "").trim();

    if (!title || !url || !publishedAtRaw) {
      return redirectAdmin(c, "Thiếu dữ liệu để cập nhật bài viết");
    }

    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) {
      return redirectAdmin(c, "URL bài viết không hợp lệ");
    }
    const publishedAt = new Date(publishedAtRaw);
    if (Number.isNaN(publishedAt.getTime())) {
      return redirectAdmin(c, "Ngày giờ xuất bản không hợp lệ");
    }

    await updateManualArticle(c.env.DB, articleId, {
      title,
      url: parsed.toString(),
      publishedAt: publishedAt.toISOString(),
      snippet: snippet || summaryVi || title,
      summaryVi,
      imageUrl,
      sourceName
    });
    return redirectAdmin(c, `Đã cập nhật bài viết #${articleId}`);
  } catch (error) {
    console.error("POST /admin/articles/manual/:id failed:", error);
    return redirectAdmin(c, "Không thể cập nhật bài viết thủ công");
  }
});

app.post("/admin/articles/manual/:id/delete", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    const articleId = Number(c.req.param("id"));
    if (!Number.isInteger(articleId) || articleId <= 0) {
      return redirectAdmin(c, "ID bài viết không hợp lệ");
    }
    await deleteManualArticle(c.env.DB, articleId);
    return redirectAdmin(c, `Đã xóa bài viết #${articleId}`);
  } catch (error) {
    console.error("POST /admin/articles/manual/:id/delete failed:", error);
    return redirectAdmin(c, "Không thể xóa bài viết thủ công");
  }
});

app.post("/admin/sources/:id/toggle", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    await toggleSource(c.env.DB, c.req.param("id"));
    return redirectAdmin(c, "Đã cập nhật trạng thái source");
  } catch (error) {
    console.error("POST /admin/sources/:id/toggle failed:", error);
    return redirectAdmin(c, "Không thể cập nhật trạng thái source");
  }
});

app.post("/admin/sources/:id/delete", async (c) => {
  if (!isAdminAuthorized(c)) {
    return c.text("Unauthorized", 401);
  }
  try {
    await deleteSource(c.env.DB, c.req.param("id"));
    return redirectAdmin(c, "Đã xóa source custom");
  } catch (error) {
    console.error("POST /admin/sources/:id/delete failed:", error);
    return redirectAdmin(c, "Không thể xóa source");
  }
});

export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const dayKey = getTodayDateKey();
    console.log(`Scheduled refresh started for ${dayKey}`);
    ctx.waitUntil(
      refreshDailyNews(env)
        .then((result) => {
          console.log("Scheduled refresh complete:", JSON.stringify(result));
        })
        .catch((error) => {
          console.error("Scheduled refresh failed:", error);
        })
    );
    const minute = new Date(controller.scheduledTime).getUTCMinutes();
    if (minute % 30 === 0) {
      const seedCsv = env.WEBSITE_CRAWL_SEEDS ?? "";
      const seeds = seedCsv
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 20);
      if (seeds.length) {
        ctx.waitUntil(
          crawlWebsiteIntoContainer(env, { seedUrls: seeds, maxPages: 30, perPageTextLimit: 2800 })
            .then((result) => {
              console.log("Scheduled AI crawl container refreshed:", JSON.stringify(result));
            })
            .catch((error) => {
              console.error("Scheduled AI crawl container failed:", error);
            })
        );
      }
    }
  }
};

console.log(
  `Active sources: ${NEWS_SOURCES.filter((item) => item.enabled)
    .map((item) => item.name)
    .join(", ")}`
);

function redirectAdmin(c: Context<{ Bindings: Env }>, message: string) {
  const qs = new URLSearchParams();
  qs.set("message", message);
  return c.redirect(`/admin/sources?${qs.toString()}`, 302);
}

function normalizeSourceType(input: string): NewsSourceType {
  return input === "html_list" ? "html_list" : "rss";
}

function cleanOptional(input: string): string | null {
  const trimmed = input.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function renderUnauthorizedAdmin(appearance: Appearance): string {
  const sw = themeAppearanceSwitcher(appearance, "/admin/login");
  return `<!doctype html>
  <html lang="vi" data-theme="${appearance}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Đăng nhập quản trị</title>
  ${themeFontLinks()}
  <style>${themeSemanticVariablesBlock()}
  body.appBody{font-family:var(--font-body);background:var(--bg);margin:0;padding:16px;color:var(--text)}
  .topNavRow{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}
  .card{max-width:520px;margin:48px auto;background:var(--surface);border-radius:16px;padding:18px;box-shadow:var(--shadow);border:1px solid var(--border)}input,button{width:100%;padding:12px;border-radius:12px;font:inherit}input{border:1px solid var(--border);margin:10px 0 12px;background:var(--surface);color:var(--text)}button{border:0;background:var(--primary);color:#fff;font-weight:700}</style></head>
  <body class="appBody"><div class="topNavRow">${sw}</div><main class="card"><h1>Cần token quản trị</h1><p>Nhập token để truy cập trang quản trị.</p><form method="POST" action="/admin/login"><input name="token" type="password" placeholder="ADMIN_REFRESH_TOKEN" required /><button type="submit">Mở đăng nhập</button></form></main></body></html>`;
}

function clampText(input: string | undefined, maxLen: number): string | undefined {
  if (!input) return undefined;
  const v = input.trim();
  if (!v) return undefined;
  return v.slice(0, maxLen);
}

function clampInt(input: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt((input ?? "").trim(), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function htmlCacheControl(): string {
  return "public, max-age=60, s-maxage=300, stale-while-revalidate=900, stale-if-error=3600";
}

function withPriorityKeywords(base: string[], priority: string[], max: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (item: string) => {
    const v = item.trim();
    if (!v) return;
    const k = v.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(v);
  };
  for (const p of priority) push(p);
  for (const b of base) push(b);
  return out.slice(0, max);
}

function isSafePublicHttpUrl(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (!host || host === "localhost" || host === "::1" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
  if (isBlockedIpv6Host(host)) return false;
  if (host === "metadata.google.internal") return false;
  const ipv4 = parseIpv4(host);
  if (!ipv4) return true;
  const [a, b] = ipv4;
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 0 || b === 168)) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a >= 224) return false;
  return true;
}

function pickImageCacheFormat(acceptHeader: string | undefined): "avif" | "webp" | "jpeg" {
  const accept = (acceptHeader ?? "").toLowerCase();
  if (accept.includes("image/avif")) return "avif";
  if (accept.includes("image/webp")) return "webp";
  return "jpeg";
}

function buildImageProxyCacheKey(requestUrl: string, sourceUrl: string, width: number, quality: number, format: string): Request {
  const url = new URL(requestUrl);
  url.search = "";
  url.searchParams.set("u", sourceUrl);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality));
  url.searchParams.set("fmt", format);
  return new Request(url.toString(), { method: "GET" });
}

function isBlockedIpv6Host(host: string): boolean {
  const h = host.replace(/^\[/, "").replace(/\]$/, "");
  if (!h.includes(":")) return false;
  return (
    h === "::1" ||
    h === "::" ||
    h.startsWith("fc") ||
    h.startsWith("fd") ||
    h.startsWith("fe80:") ||
    h.startsWith("::ffff:7f") ||
    h.startsWith("::ffff:0a") ||
    h.startsWith("::ffff:a9fe")
  );
}

function parseIpv4(host: string): [number, number, number, number] | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => {
    if (!/^\d{1,3}$/.test(part)) return Number.NaN;
    return Number.parseInt(part, 10);
  });
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums as [number, number, number, number];
}
