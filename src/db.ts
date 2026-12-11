import { parsePortfolioSymbols } from "./services/portfolio-watchlist";
import { publisherIdForUrl, type ArticleProvenance } from "./services/article-provenance";
import { NEWS_SOURCES } from "./config/sources";
import type { CrawlRunRecord, DailyReport, MediaItemRecord, NewsSourceRecord, NormalizedArticle, StoredArticle } from "./types";
import { formatCalendarDateVietnam, vietnamReportDayUtcIsoRange } from "./utils/date";
import { resilientD1 } from "./utils/resilience";

interface ProvenanceRow {
  publisher_id?: string | null;
  source_published_at?: string | null;
  observed_at?: string | null;
  timestamp_status?: ArticleProvenance["timestampStatus"];
  raw_published_at?: string | null;
}

function provenanceFromRow(row: ProvenanceRow & { url: string }): ArticleProvenance {
  return {
    publisherId: row.publisher_id ?? publisherIdForUrl(row.url),
    sourcePublishedAt: row.source_published_at ?? null,
    observedAt: row.observed_at ?? null,
    timestampStatus: row.timestamp_status ?? "legacy",
    rawPublishedAt: row.raw_published_at ?? null
  };
}

function provenanceForWrite(item: Partial<ArticleProvenance> & { url: string }): ArticleProvenance {
  return {
    publisherId: publisherIdForUrl(item.url),
    sourcePublishedAt: item.sourcePublishedAt ?? null,
    observedAt: item.observedAt ?? new Date().toISOString(),
    timestampStatus: item.timestampStatus ?? "legacy",
    rawPublishedAt: item.rawPublishedAt ?? null
  };
}

interface D1ResultRow extends ProvenanceRow {
  id: number;
  source_id: string;
  source_name: string;
  title: string;
  url: string;
  published_at: string;
  snippet: string;
  content_limited: number;
  summary_vi: string | null;
  image_url?: string | null;
}

interface DailyReportRow {
  report_date: string;
  overview_vi: string;
  outlook_vi: string;
  assumptions_vi: string | null;
  article_count: number;
}

interface NewsSourceRow {
  id: string;
  name: string;
  type: "rss" | "html_list";
  base_url: string | null;
  feed_url: string | null;
  list_url: string | null;
  enabled: number;
  allow_crawl: number;
  respect_robots: number;
  extractor_key: string | null;
  notes: string | null;
  is_default: number;
  created_at: string;
  updated_at: string;
  last_run_status?: string | null;
  last_run_at?: string | null;
  last_run_message?: string | null;
}

interface CrawlRunRow {
  id: number;
  source_id: string;
  status: "success" | "error";
  message: string | null;
  fetched_count: number;
  created_at: string;
}

interface FeedHealthRow {
  source_id: string;
  source_name: string;
  enabled: number;
  status: "success" | "error" | null;
  message: string | null;
  fetched_count: number | null;
  created_at: string | null;
}

interface MediaItemRow extends ProvenanceRow {
  article_published_at?: string | null;
  id: number;
  kind: "youtube" | "news_image";
  source_id: string;
  source_name: string;
  title: string;
  url: string;
  published_at: string;
  report_date: string;
  summary_vi: string | null;
  image_url: string | null;
}

interface SystemStatusSnapshotRow {
  id: number;
  report_date: string;
  feed_ok_count: number;
  feed_error_count: number;
  feed_total_count: number;
  ai_ok: number;
  article_count: number;
  generated_at: string;
}

export async function upsertArticle(db: D1Database, article: NormalizedArticle): Promise<void> {
  db = resilientD1(db);
  const imageUrl = article.imageUrl?.trim() || null;
  const provenance = provenanceForWrite(article);
  await db
    .prepare(
      `INSERT INTO articles (source_id, source_name, title, url, published_at, snippet, content_limited, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
       ON CONFLICT(url) DO UPDATE SET
         source_id = excluded.source_id,
         source_name = excluded.source_name,
         title = excluded.title,
         published_at = articles.published_at,
         snippet = excluded.snippet,
         content_limited = excluded.content_limited,
         publisher_id = excluded.publisher_id,
         source_published_at = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND articles.timestamp_status = 'source') THEN articles.source_published_at ELSE excluded.source_published_at END,
         observed_at = COALESCE(articles.observed_at, excluded.observed_at),
         timestamp_status = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND articles.timestamp_status = 'source') THEN articles.timestamp_status ELSE excluded.timestamp_status END,
         raw_published_at = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND articles.timestamp_status = 'source') THEN articles.raw_published_at ELSE excluded.raw_published_at END,
         image_url = COALESCE(NULLIF(articles.image_url, ''), excluded.image_url),
         updated_at = datetime('now')`
    )
    .bind(
      article.sourceId,
      article.sourceName,
      article.title,
      article.url,
      article.publishedAt,
      article.snippet,
      article.contentLimited ? 1 : 0,
      imageUrl, provenance.publisherId, provenance.sourcePublishedAt, provenance.observedAt, provenance.timestampStatus, provenance.rawPublishedAt
    )
    .run();
}

/** Bài trong ngày báo có `published_at` lớn hơn `afterPublishedExclusive` (so sánh chuỗi ISO). */
export async function listArticlesPublishedAfter(
  db: D1Database,
  reportDate: string,
  afterPublishedExclusive: string,
  limit: number
): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return [];
  const { start, end } = bounds;
  const cap = Math.min(Math.max(1, limit), 80);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE published_at BETWEEN ?1 AND ?2 AND published_at > ?3
       ORDER BY published_at DESC
       LIMIT ?4`
    )
    .bind(start, end, afterPublishedExclusive, cap)
    .all<D1ResultRow>();

  const list = results ?? [];
  return list.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

export async function getArticlesByDate(db: D1Database, reportDate: string): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return [];
  const { start, end } = bounds;
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE published_at BETWEEN ?1 AND ?2
       ORDER BY published_at DESC`
    )
    .bind(start, end)
    .all<D1ResultRow>();

  return results.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

/** Recent articles for sitemap URLs (canonical friendly article links). */
export async function listRecentArticlesForSitemap(db: D1Database, limit: number): Promise<Array<{ url: string; title: string; publishedAt: string }>> {
  db = resilientD1(db);
  const cap = Math.min(Math.max(1, limit), 4000);
  const { results } = await db
    .prepare(
      `SELECT url, title, published_at
       FROM articles
       ORDER BY published_at DESC
       LIMIT ?1`
    )
    .bind(cap)
    .all<{ url: string; title: string; published_at: string }>();
  const rows = results ?? [];
  return rows.map((row) => ({ url: row.url, title: row.title, publishedAt: row.published_at }));
}

/** Full rows for admin / bulk AI jobs (cap 500). */
export async function listRecentStoredArticles(db: D1Database, limit: number): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const cap = Math.min(Math.max(1, limit), 500);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       ORDER BY published_at DESC
       LIMIT ?1`
    )
    .bind(cap)
    .all<D1ResultRow>();
  const rows = results ?? [];
  return rows.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

/** Pagination for bulk jobs / admin exports. Limit ≤ 100 per call. */
export async function listStoredArticlesPaged(db: D1Database, offset: number, limit: number): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const cap = Math.min(Math.max(1, limit), 100);
  const off = Math.max(0, offset);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       ORDER BY published_at DESC
       LIMIT ?1 OFFSET ?2`
    )
    .bind(cap, off)
    .all<D1ResultRow>();
  const rows = results ?? [];
  return rows.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

/** Total rows in articles (cheap COUNT for pagination). */
export async function countAllArticles(db: D1Database): Promise<number> {
  db = resilientD1(db);
  const row = await db.prepare(`SELECT COUNT(*) as cnt FROM articles`).first<{ cnt: number }>();
  return row?.cnt ?? 0;
}

export async function countArticlesForReportDay(db: D1Database, reportDate: string): Promise<number> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return 0;
  const row = await db
    .prepare(`SELECT COUNT(*) as cnt FROM articles WHERE published_at BETWEEN ?1 AND ?2`)
    .bind(bounds.start, bounds.end)
    .first<{ cnt: number }>();
  return row?.cnt ?? 0;
}

export async function listArticlesForReportDayPaged(
  db: D1Database,
  reportDate: string,
  offset: number,
  limit: number
): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return [];
  const cap = Math.min(Math.max(1, limit), 100);
  const off = Math.max(0, offset);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE published_at BETWEEN ?1 AND ?2
       ORDER BY published_at DESC
       LIMIT ?3 OFFSET ?4`
    )
    .bind(bounds.start, bounds.end, cap, off)
    .all<D1ResultRow>();
  const rows = results ?? [];
  return rows.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

export async function getArticleByUrl(db: D1Database, url: string): Promise<StoredArticle | null> {
  db = resilientD1(db);
  const row = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE url = ?1
       LIMIT 1`
    )
    .bind(url)
    .first<D1ResultRow>();
  if (!row) return null;
  return {
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  };
}

export async function getArticlesByDatePaged(params: {
  db: D1Database;
  reportDate: string;
  limit: number;
  offset: number;
  sourceFilter?: string;
  q?: string;
}): Promise<{ total: number; articles: StoredArticle[] }> {
  const { db: rawDb, reportDate, limit, offset, sourceFilter, q } = params;
  const db = resilientD1(rawDb);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) {
    return { total: 0, articles: [] };
  }
  const { start, end } = bounds;
  const source = sourceFilter?.trim().toLowerCase() ?? "";
  const query = q?.trim().toLowerCase() ?? "";

  const where: string[] = [];
  const binds: unknown[] = [start, end];
  where.push(`published_at BETWEEN ?${binds.length - 1} AND ?${binds.length}`);

  if (source) {
    binds.push(source);
    const idx = binds.length;
    where.push(`(lower(source_id) = ?${idx} OR lower(source_name) = ?${idx})`);
  }
  if (query) {
    binds.push(`%${query}%`);
    const idx = binds.length;
    where.push(`(lower(title) LIKE ?${idx} OR lower(snippet) LIKE ?${idx} OR lower(summary_vi) LIKE ?${idx})`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const countStmt = `SELECT COUNT(*) as cnt FROM articles ${whereSql}`;
  const countRes = await db.prepare(countStmt).bind(...binds).first<{ cnt: number }>();
  const total = countRes?.cnt ?? 0;

  const listStmt = `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
    FROM articles
    ${whereSql}
    ORDER BY published_at DESC
    LIMIT ?${binds.length + 1} OFFSET ?${binds.length + 2}`;

  const { results } = await db
    .prepare(listStmt)
    .bind(...binds, limit, offset)
    .all<D1ResultRow>();

  return {
    total,
    articles: results.map((row) => ({
      id: row.id,
      sourceId: row.source_id,
      sourceName: row.source_name,
      title: row.title,
      url: row.url,
      publishedAt: row.published_at,
      ...provenanceFromRow(row),
      snippet: row.snippet ?? "",
      contentLimited: row.content_limited === 1,
      summaryVi: row.summary_vi,
      imageUrl: row.image_url ?? null
    }))
  };
}

/** Search the complete retained archive before pagination; never use the daily feed cache. */
export async function getPortfolioArticlesPaged(db: D1Database, symbols: string[], requestedPage = 1) {
  db = resilientD1(db);
  const codes = parsePortfolioSymbols(symbols.join(","));
  const text = "(' ' || upper(coalesce(title,'') || ' ' || coalesce(summary_vi,'') || ' ' || coalesce(snippet,'')) || ' ')";
  // SQLite GLOB supplies ASCII token boundaries equivalent to the watchlist matcher.
  const where = codes.length ? `WHERE (${codes.map((_, i) => `${text} GLOB ?${i + 1}`).join(" OR ")})` : "";
  const binds = codes.map(code => `*[^A-Z0-9_]${code}[^A-Z0-9_]*`);
  const count = await db.prepare(`SELECT COUNT(*) AS cnt FROM articles ${where}`).bind(...binds).first<{cnt:number}>();
  const total = count?.cnt ?? 0;
  const pageSize = 40;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pages, Math.max(1, Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1));
  const {results} = await db.prepare(`SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
    FROM articles ${where} ORDER BY published_at DESC, id DESC LIMIT ?${binds.length+1} OFFSET ?${binds.length+2}`)
    .bind(...binds, pageSize, (page-1)*pageSize).all<D1ResultRow>();
  return { total, page, pages,
    articles: results.map((row) => ({
      id: row.id,
      sourceId: row.source_id,
      sourceName: row.source_name,
      title: row.title,
      url: row.url,
      publishedAt: row.published_at,
      ...provenanceFromRow(row),
      snippet: row.snippet ?? "",
      contentLimited: row.content_limited === 1,
      summaryVi: row.summary_vi,
      imageUrl: row.image_url ?? null
    }))
  };
}


export async function setArticleImageUrl(db: D1Database, articleId: number, imageUrl: string | null): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(`UPDATE articles SET image_url = ?1, updated_at = datetime('now') WHERE id = ?2`)
    .bind(imageUrl, articleId)
    .run();
}

export async function listArticlesNeedingEnrichment(
  db: D1Database,
  reportDate: string,
  limit = 12
): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return [];
  const { start, end } = bounds;
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE published_at BETWEEN ?1 AND ?2
         AND (
           summary_vi IS NULL OR summary_vi = ''
           OR image_url IS NULL OR image_url = ''
           OR image_url LIKE '%imagedelivery.net/%'
         )
       ORDER BY published_at DESC
       LIMIT ?3`
    )
    .bind(start, end, limit)
    .all<D1ResultRow>();

  return results.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

export async function setArticleSummary(db: D1Database, articleId: number, summaryVi: string): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(`UPDATE articles SET summary_vi = ?1, updated_at = datetime('now') WHERE id = ?2`)
    .bind(summaryVi, articleId)
    .run();
}

export async function createManualArticle(
  db: D1Database,
  article: NormalizedArticle & { summaryVi?: string | null; imageUrl?: string | null }
): Promise<void> {
  db = resilientD1(db);
  await upsertArticle(db, article);
  const saved = await getArticleByUrl(db, article.url);
  if (!saved) return;
  if (article.summaryVi && article.summaryVi.trim()) {
    await setArticleSummary(db, saved.id, article.summaryVi.trim());
  }
  if (article.imageUrl && article.imageUrl.trim()) {
    await setArticleImageUrl(db, saved.id, article.imageUrl.trim());
  }
}

export async function listRecentManualArticles(db: D1Database, limit = 20): Promise<StoredArticle[]> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, source_name, title, url, published_at, snippet, content_limited, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at
       FROM articles
       WHERE source_id = 'cms-manual'
       ORDER BY published_at DESC, id DESC
       LIMIT ?1`
    )
    .bind(limit)
    .all<D1ResultRow>();

  return results.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    snippet: row.snippet ?? "",
    contentLimited: row.content_limited === 1,
    summaryVi: row.summary_vi,
    imageUrl: row.image_url ?? null
  }));
}

export async function updateManualArticle(
  db: D1Database,
  articleId: number,
  article: {
    title: string;
    url: string;
    publishedAt: string;
    snippet: string;
    summaryVi: string | null;
    imageUrl: string | null;
    sourceName: string;
  }
): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(
      `UPDATE articles
       SET title = ?1,
           url = ?2,
           published_at = ?3,
           snippet = ?4,
           summary_vi = ?5,
           image_url = ?6,
           source_name = ?7,
           updated_at = datetime('now')
       WHERE id = ?8
         AND source_id = 'cms-manual'`
    )
    .bind(
      article.title,
      article.url,
      article.publishedAt,
      article.snippet,
      article.summaryVi,
      article.imageUrl,
      article.sourceName,
      articleId
    )
    .run();
}

export async function deleteManualArticle(db: D1Database, articleId: number): Promise<void> {
  db = resilientD1(db);
  await db.prepare(`DELETE FROM articles WHERE id = ?1 AND source_id = 'cms-manual'`).bind(articleId).run();
}

export async function upsertDailyReport(db: D1Database, report: DailyReport): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(
      `INSERT INTO daily_reports (report_date, overview_vi, outlook_vi, assumptions_vi, article_count)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(report_date) DO UPDATE SET
         overview_vi = excluded.overview_vi,
         outlook_vi = excluded.outlook_vi,
         assumptions_vi = excluded.assumptions_vi,
         article_count = excluded.article_count,
         updated_at = datetime('now')`
    )
    .bind(report.reportDate, report.overviewVi, report.outlookVi, report.assumptionsVi, report.articleCount)
    .run();
}

export async function getDailyReport(db: D1Database, reportDate: string): Promise<DailyReport | null> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT report_date, overview_vi, outlook_vi, assumptions_vi, article_count
       FROM daily_reports
       WHERE report_date = ?1`
    )
    .bind(reportDate)
    .all<DailyReportRow>();

  if (!results.length) {
    return null;
  }

  const row = results[0];
  return {
    reportDate: row.report_date,
    overviewVi: row.overview_vi,
    outlookVi: row.outlook_vi,
    assumptionsVi: row.assumptions_vi ?? "",
    articleCount: row.article_count
  };
}

export function getTodayDateKey(): string {
  return formatCalendarDateVietnam(new Date());
}

export async function ensureDefaultSources(db: D1Database): Promise<void> {
  db = resilientD1(db);
  for (const source of NEWS_SOURCES) {
    await db
      .prepare(
        `INSERT INTO news_sources
          (id, name, type, base_url, feed_url, list_url, enabled, allow_crawl, respect_robots, extractor_key, notes, is_default)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           type = excluded.type,
           base_url = excluded.base_url,
           feed_url = excluded.feed_url,
           list_url = excluded.list_url,
           allow_crawl = excluded.allow_crawl,
           respect_robots = excluded.respect_robots,
           extractor_key = excluded.extractor_key,
           notes = excluded.notes,
           is_default = excluded.is_default,
           updated_at = datetime('now')`
      )
      .bind(
        source.id,
        source.name,
        source.type,
        source.baseUrl ?? null,
        source.feedUrl ?? source.url ?? null,
        source.listUrl ?? null,
        source.enabled ? 1 : 0,
        source.allowCrawl ? 1 : 0,
        source.respectRobots === false ? 0 : 1,
        source.extractorKey ?? null,
        source.notes ?? null,
        source.isDefault ? 1 : 0
      )
      .run();
  }
}

export async function listSources(db: D1Database): Promise<NewsSourceRecord[]> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT
         ns.id, ns.name, ns.type, ns.base_url, ns.feed_url, ns.list_url, ns.enabled,
         ns.allow_crawl, ns.respect_robots, ns.extractor_key, ns.notes, ns.is_default,
         ns.created_at, ns.updated_at,
         cr.status AS last_run_status,
         cr.created_at AS last_run_at,
         cr.message AS last_run_message
       FROM news_sources ns
       LEFT JOIN crawl_runs cr
         ON cr.id = (
           SELECT id FROM crawl_runs
           WHERE source_id = ns.id
           ORDER BY created_at DESC, id DESC
           LIMIT 1
         )
       ORDER BY ns.enabled DESC, ns.name ASC`
    )
    .all<NewsSourceRow>();

  return results.map(mapNewsSourceRow);
}

export async function listEnabledSources(db: D1Database): Promise<NewsSourceRecord[]> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT id, name, type, base_url, feed_url, list_url, enabled, allow_crawl, respect_robots, extractor_key, notes, is_default,
              created_at, updated_at
       FROM news_sources
       WHERE enabled = 1
       ORDER BY name ASC`
    )
    .all<NewsSourceRow>();
  return results.map(mapNewsSourceRow);
}

export async function createSource(
  db: D1Database,
  source: Omit<NewsSourceRecord, "lastRunStatus" | "lastRunAt" | "lastRunMessage" | "createdAt" | "updatedAt">
): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(
      `INSERT INTO news_sources
        (id, name, type, base_url, feed_url, list_url, enabled, allow_crawl, respect_robots, extractor_key, notes, is_default)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
    )
    .bind(
      source.id,
      source.name,
      source.type,
      source.baseUrl,
      source.feedUrl,
      source.listUrl,
      source.enabled ? 1 : 0,
      source.allowCrawl ? 1 : 0,
      source.respectRobots ? 1 : 0,
      source.extractorKey,
      source.notes,
      source.isDefault ? 1 : 0
    )
    .run();
}

export async function toggleSource(db: D1Database, sourceId: string): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(`UPDATE news_sources SET enabled = CASE WHEN enabled = 1 THEN 0 ELSE 1 END, updated_at = datetime('now') WHERE id = ?1`)
    .bind(sourceId)
    .run();
}

export async function deleteSource(db: D1Database, sourceId: string): Promise<void> {
  db = resilientD1(db);
  await db.prepare(`DELETE FROM news_sources WHERE id = ?1 AND is_default = 0`).bind(sourceId).run();
}

export async function logCrawlRun(
  db: D1Database,
  params: { sourceId: string; status: "success" | "error"; message: string; fetchedCount: number }
): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(`INSERT INTO crawl_runs (source_id, status, message, fetched_count) VALUES (?1, ?2, ?3, ?4)`)
    .bind(params.sourceId, params.status, params.message, params.fetchedCount)
    .run();
}

export async function listRecentCrawlRuns(db: D1Database, limit = 20): Promise<CrawlRunRecord[]> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT id, source_id, status, message, fetched_count, created_at
       FROM crawl_runs
       ORDER BY created_at DESC, id DESC
       LIMIT ?1`
    )
    .bind(limit)
    .all<CrawlRunRow>();
  return results.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    status: row.status,
    message: row.message ?? "",
    fetchedCount: row.fetched_count,
    createdAt: row.created_at
  }));
}

export async function listLatestFeedHealth(db: D1Database): Promise<
  Array<{
    sourceId: string;
    sourceName: string;
    enabled: boolean;
    status: "success" | "error" | "unknown";
    message: string;
    fetchedCount: number;
    checkedAt: string | null;
  }>
> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT
         ns.id AS source_id,
         ns.name AS source_name,
         ns.enabled AS enabled,
         cr.status AS status,
         cr.message AS message,
         cr.fetched_count AS fetched_count,
         cr.created_at AS created_at
       FROM news_sources ns
       LEFT JOIN crawl_runs cr
         ON cr.id = (
           SELECT id FROM crawl_runs
           WHERE source_id = ns.id
           ORDER BY created_at DESC, id DESC
           LIMIT 1
         )
       ORDER BY ns.enabled DESC, ns.name ASC`
    )
    .all<FeedHealthRow>();
  return results.map((row) => ({
    sourceId: row.source_id,
    sourceName: row.source_name,
    enabled: row.enabled === 1,
    status: row.status ?? "unknown",
    message: row.message ?? "",
    fetchedCount: row.fetched_count ?? 0,
    checkedAt: row.created_at ?? null
  }));
}

export async function insertSystemStatusSnapshot(
  db: D1Database,
  snapshot: {
    reportDate: string;
    feedOkCount: number;
    feedErrorCount: number;
    feedTotalCount: number;
    aiOk: boolean;
    articleCount: number;
  }
): Promise<void> {
  db = resilientD1(db);
  await db
    .prepare(
      `INSERT INTO system_status_snapshots
        (report_date, feed_ok_count, feed_error_count, feed_total_count, ai_ok, article_count)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    )
    .bind(
      snapshot.reportDate,
      snapshot.feedOkCount,
      snapshot.feedErrorCount,
      snapshot.feedTotalCount,
      snapshot.aiOk ? 1 : 0,
      snapshot.articleCount
    )
    .run();
}

export async function getLatestSystemStatusSnapshot(db: D1Database): Promise<{
  reportDate: string;
  feedOkCount: number;
  feedErrorCount: number;
  feedTotalCount: number;
  aiOk: boolean;
  articleCount: number;
  generatedAt: string;
} | null> {
  db = resilientD1(db);
  const row = await db
    .prepare(
      `SELECT id, report_date, feed_ok_count, feed_error_count, feed_total_count, ai_ok, article_count, generated_at
       FROM system_status_snapshots
       ORDER BY generated_at DESC, id DESC
       LIMIT 1`
    )
    .first<SystemStatusSnapshotRow>();
  if (!row) return null;
  return {
    reportDate: row.report_date,
    feedOkCount: row.feed_ok_count,
    feedErrorCount: row.feed_error_count,
    feedTotalCount: row.feed_total_count,
    aiOk: row.ai_ok === 1,
    articleCount: row.article_count,
    generatedAt: row.generated_at
  };
}

export async function upsertMediaItem(db: D1Database, item: MediaItemRecord): Promise<void> {
  db = resilientD1(db);
  const provenance = provenanceForWrite(item);
  await db
    .prepare(
      `INSERT INTO media_items (kind, source_id, source_name, title, url, published_at, report_date, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
       ON CONFLICT(url) DO UPDATE SET
         title = excluded.title,
         published_at = media_items.published_at,
         report_date = media_items.report_date,
         publisher_id = excluded.publisher_id,
         source_published_at = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND media_items.timestamp_status = 'source') THEN media_items.source_published_at ELSE excluded.source_published_at END,
         observed_at = COALESCE(media_items.observed_at, excluded.observed_at),
         timestamp_status = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND media_items.timestamp_status = 'source') THEN media_items.timestamp_status ELSE excluded.timestamp_status END,
         raw_published_at = CASE WHEN excluded.timestamp_status = 'legacy' OR (excluded.timestamp_status != 'source' AND media_items.timestamp_status = 'source') THEN media_items.raw_published_at ELSE excluded.raw_published_at END,
         summary_vi = excluded.summary_vi,
         image_url = excluded.image_url,
         updated_at = datetime('now')`
    )
    .bind(
      item.kind,
      item.sourceId,
      item.sourceName,
      item.title,
      item.url,
      item.publishedAt,
      item.reportDate,
      item.summaryVi,
      item.imageUrl, provenance.publisherId, provenance.sourcePublishedAt, provenance.observedAt, provenance.timestampStatus, provenance.rawPublishedAt
    )
    .run();
}

export async function getMediaItemsByDate(db: D1Database, reportDate: string, limit = 12): Promise<MediaItemRecord[]> {
  db = resilientD1(db);
  const { results } = await db
    .prepare(
      `SELECT id, kind, source_id, source_name, title, url, published_at, report_date, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at,
              (SELECT published_at FROM articles WHERE articles.url = media_items.url) AS article_published_at
       FROM media_items
       WHERE report_date = ?1
       ORDER BY published_at DESC, id DESC
       LIMIT ?2`
    )
    .bind(reportDate, limit)
    .all<MediaItemRow>();

  return results.map((row) => ({
    id: row.id,
    kind: row.kind,
    articlePublishedAt: row.article_published_at ?? null,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    reportDate: row.report_date,
    summaryVi: row.summary_vi ?? "",
    imageUrl: row.image_url
  }));
}

/** Single media row by canonical URL (for AI Explain on brief/media cards). */
export async function getMediaItemByUrl(db: D1Database, url: string): Promise<MediaItemRecord | null> {
  db = resilientD1(db);
  const row = await db
    .prepare(
      `SELECT id, kind, source_id, source_name, title, url, published_at, report_date, summary_vi, image_url, publisher_id, source_published_at, observed_at, timestamp_status, raw_published_at,
              (SELECT published_at FROM articles WHERE articles.url = media_items.url) AS article_published_at
       FROM media_items
       WHERE url = ?1
       LIMIT 1`
    )
    .bind(url)
    .first<MediaItemRow>();
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    articlePublishedAt: row.article_published_at ?? null,
    sourceId: row.source_id,
    sourceName: row.source_name,
    title: row.title,
    url: row.url,
    publishedAt: row.published_at,
    ...provenanceFromRow(row),
    reportDate: row.report_date,
    summaryVi: row.summary_vi ?? "",
    imageUrl: row.image_url
  };
}

function mapNewsSourceRow(row: NewsSourceRow): NewsSourceRecord {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    baseUrl: row.base_url,
    feedUrl: row.feed_url,
    listUrl: row.list_url,
    enabled: row.enabled === 1,
    allowCrawl: row.allow_crawl === 1,
    respectRobots: row.respect_robots === 1,
    extractorKey: row.extractor_key,
    notes: row.notes,
    isDefault: row.is_default === 1,
    lastRunStatus: row.last_run_status ?? null,
    lastRunAt: row.last_run_at ?? null,
    lastRunMessage: row.last_run_message ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export interface NewsClusterRow {
  id: number;
  cluster_key: string;
  canonical_title: string;
  first_seen_at: string;
  last_seen_at: string;
  source_count: number;
  confidence_label: string;
}

export async function upsertNewsCluster(
  db: D1Database,
  input: {
    clusterKey: string;
    canonicalTitle: string;
    firstSeenAt: string;
    lastSeenAt: string;
    sourceCount: number;
    confidenceLabel: string;
  }
): Promise<number> {
  db = resilientD1(db);
  await db
    .prepare(
      `INSERT INTO news_clusters (cluster_key, canonical_title, first_seen_at, last_seen_at, source_count, confidence_label)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(cluster_key) DO UPDATE SET
         canonical_title = excluded.canonical_title,
         last_seen_at = excluded.last_seen_at,
         source_count = MAX(news_clusters.source_count, excluded.source_count),
         confidence_label = excluded.confidence_label`
    )
    .bind(
      input.clusterKey,
      input.canonicalTitle,
      input.firstSeenAt,
      input.lastSeenAt,
      input.sourceCount,
      input.confidenceLabel
    )
    .run();
  const row = await db
    .prepare(`SELECT id FROM news_clusters WHERE cluster_key = ?1 LIMIT 1`)
    .bind(input.clusterKey)
    .first<{ id: number }>();
  return row?.id ?? 0;
}

export async function linkArticleToCluster(db: D1Database, articleId: number, clusterId: number): Promise<void> {
  db = resilientD1(db);
  if (!articleId || !clusterId) return;
  await db
    .prepare(
      `INSERT INTO article_cluster_map (article_id, cluster_id) VALUES (?1, ?2)
       ON CONFLICT(article_id) DO UPDATE SET cluster_id = excluded.cluster_id`
    )
    .bind(articleId, clusterId)
    .run();
}

export async function listClustersForReportDate(
  db: D1Database,
  reportDate: string,
  minSourceCount = 2,
  limit = 40
): Promise<
  Array<{
    id: number;
    clusterKey: string;
    canonicalTitle: string;
    sourceCount: number;
    confidenceLabel: string;
    lastSeenAt: string;
    leadUrl: string | null;
  }>
> {
  db = resilientD1(db);
  const bounds = vietnamReportDayUtcIsoRange(reportDate);
  if (!bounds) return [];
  const { results } = await db
    .prepare(
      `SELECT nc.id, nc.cluster_key, nc.canonical_title, nc.source_count, nc.confidence_label, nc.last_seen_at,
              (
                SELECT a.url FROM article_cluster_map acm
                JOIN articles a ON a.id = acm.article_id
                WHERE acm.cluster_id = nc.id AND a.published_at BETWEEN ?1 AND ?2
                ORDER BY a.published_at DESC LIMIT 1
              ) AS lead_url
       FROM news_clusters nc
       WHERE nc.source_count >= ?3
         AND EXISTS (
           SELECT 1 FROM article_cluster_map acm
           JOIN articles a ON a.id = acm.article_id
           WHERE acm.cluster_id = nc.id AND a.published_at BETWEEN ?1 AND ?2
         )
       ORDER BY nc.last_seen_at DESC
       LIMIT ?4`
    )
    .bind(bounds.start, bounds.end, minSourceCount, limit)
    .all<NewsClusterRow & { lead_url: string | null }>();
  return results.map((r) => ({
    id: r.id,
    clusterKey: r.cluster_key,
    canonicalTitle: r.canonical_title,
    sourceCount: r.source_count,
    confidenceLabel: ["single", "reported"].includes(r.confidence_label) ? r.confidence_label : "legacy",
    lastSeenAt: r.last_seen_at,
    leadUrl: r.lead_url
  }));
}

