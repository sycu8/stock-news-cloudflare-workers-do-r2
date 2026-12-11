import { persistArticleClusters } from "../.tmp-test/services/news-cluster-persist.js";
import assert from 'node:assert/strict';
import { sqliteFixture } from './sqlite-fixture.mjs';
import { normalizeArticleTime, buildArticleProvenance, publisherIdForUrl, articleTimeLabel } from '../.tmp-test/services/article-provenance.js';
import { upsertArticle, getArticleByUrl, upsertMediaItem, getMediaItemByUrl, listClustersForReportDate } from '../.tmp-test/db.js';
import { collapseDuplicateNews } from '../.tmp-test/services/news-cluster.js';
import { normalizeMediaItem, syncVietstockMediaItemsIntoArticles } from '../.tmp-test/services/daily-media.js';
import { fetchAllSourcesFromDb } from '../.tmp-test/services/fetch-news.js';
import { buildArticleDetailHrefFromPublished } from '../.tmp-test/services/article-routing.js';
import { generateTodayRssXml } from '../.tmp-test/ui/rss.js';
import { renderArticleDetailPage } from '../.tmp-test/ui/render.js';

const observed = '2026-12-11T03:00:00.000Z';
assert.equal(articleTimeLabel({ timestampStatus: 'source', sourcePublishedAt: 'invalid', observedAt: 'invalid' }), 'Chưa xác minh ngày đăng');
for (const [raw, status] of [[null, 'missing'], ['', 'missing'], ['  ', 'missing'], ['garbage', 'invalid'],
  ['2026-12-11', 'ambiguous'], ['2026-12-11T10:00:00', 'ambiguous'], ['2026-02-30T10:00:00Z', 'invalid'],
  ['2026-12-11T24:00:00Z', 'invalid'], ['2026-12-12T03:00:00Z', 'future'], [12345, 'invalid']]) {
  const result = normalizeArticleTime(raw, observed);
  assert.equal(result.timestampStatus, status, String(raw));
  assert.equal(result.sourcePublishedAt, null);
  assert.equal(result.observedAt, observed);
}
assert.equal(normalizeArticleTime('2026-12-11T00:30:00+07:00', observed).sourcePublishedAt, '2026-12-10T17:30:00.000Z');
assert.equal(normalizeArticleTime('Fri, 11 Dec 2026 10:00:00 +0700', observed).sourcePublishedAt, observed);
assert.equal(normalizeArticleTime('Thu, 29 Feb 2024 12:00:00 GMT', observed).timestampStatus, 'source');
assert.equal(publisherIdForUrl('https://finance.vietstock.vn/a'), 'vietstock.vn');
assert.equal(publisherIdForUrl('https://vietstock.vn.attacker.example/a'), 'vietstock.vn.attacker.example');
assert.equal(publisherIdForUrl('https://www.CafeF.vn/a'), 'cafef.vn');
assert.equal(publisherIdForUrl('javascript:alert(1)'), 'unknown');

const fixture = sqliteFixture();
fixture.migrate(fixture.migrations.filter((name) => !name.startsWith('0006')));
fixture.execute("INSERT INTO articles (source_id, source_name, title, url, published_at) VALUES ('old','Old','Legacy','https://cafef.vn/legacy','2026-10-01T01:00:00.000Z')");
fixture.execute("INSERT INTO media_items (kind,source_id,source_name,title,url,published_at,report_date) VALUES ('news_image','old','Old','Legacy media','https://cafef.vn/legacy-media','2026-10-01T01:00:00.000Z','2026-10-01')");
fixture.migrate(['0006_article_provenance.sql']);
const legacy = await getArticleByUrl(fixture.DB, 'https://cafef.vn/legacy');
assert.equal(legacy.timestampStatus, 'legacy');
assert.equal(legacy.sourcePublishedAt, null);
assert.equal(legacy.observedAt, null);
assert.equal(legacy.title, 'Legacy');
assert.equal(legacy.url, 'https://cafef.vn/legacy');
assert.equal(legacy.publishedAt, '2026-10-01T01:00:00.000Z');
assert.equal(articleTimeLabel(legacy), 'Chưa xác minh ngày đăng');
assert.equal((await getMediaItemByUrl(fixture.DB, 'https://cafef.vn/legacy-media')).timestampStatus, 'legacy');

const url = 'https://vietstock.vn/news/example';
const row = { title: 'FPT công bố kết quả kinh doanh', sourceId: 'vietstock-tech', sourceName: 'Vietstock Tech', url,
  publishedAt: observed, snippet: 'Nội dung', contentLimited: false, ...buildArticleProvenance(url, null, observed) };
await upsertArticle(fixture.DB, row);
const first = await getArticleByUrl(fixture.DB, url);
const firstPath = buildArticleDetailHrefFromPublished(first);
await upsertArticle(fixture.DB, { ...row, publishedAt: '2026-12-12T03:00:00.000Z', ...buildArticleProvenance(url, null, '2026-12-12T03:00:00.000Z') });
const second = await getArticleByUrl(fixture.DB, url);
assert.equal(second.id, first.id);
assert.equal(second.observedAt, observed);
assert.equal(second.publishedAt, observed);
assert.equal(buildArticleDetailHrefFromPublished(second), firstPath, 'recrawl must not move the URL date');
await upsertArticle(fixture.DB, { ...row, ...buildArticleProvenance(url, '2026-12-10T18:00:00Z', observed) });
const corrected = await getArticleByUrl(fixture.DB, url);
assert.equal(corrected.sourcePublishedAt, '2026-12-10T18:00:00.000Z');
assert.equal(corrected.publishedAt, observed, 'source correction must not change the routing anchor');
assert.equal(corrected.publisherId, 'vietstock.vn');
assert.equal(fixture.execute('SELECT COUNT(*) AS n FROM articles').results[0].n, 2);

const media = normalizeMediaItem('vietstock-media', 'Vietstock media', 'rss', '2026-12-11', { title: row.title, link: url });
assert.equal(media.sourcePublishedAt, null);
assert.equal(media.timestampStatus, 'missing');
await upsertMediaItem(fixture.DB, { ...media, ...buildArticleProvenance(url, null, observed), publishedAt: observed });
await upsertMediaItem(fixture.DB, { ...media, publishedAt: '2026-12-12T03:00:00.000Z', reportDate: '2026-12-12' });
const storedMedia = await getMediaItemByUrl(fixture.DB, url);
assert.equal(storedMedia.reportDate, '2026-12-11');
assert.equal(storedMedia.publishedAt, observed);
assert.equal(storedMedia.articlePublishedAt, first.publishedAt);
await syncVietstockMediaItemsIntoArticles(fixture.DB, [storedMedia]);
assert.equal((await getArticleByUrl(fixture.DB, url)).sourcePublishedAt, corrected.sourcePublishedAt, 'undated media must not erase a known source date');

const grouped = collapseDuplicateNews([
  { ...first, url: 'https://vietstock.vn/a', sourceName: 'Vietstock' },
  { ...first, url: 'https://finance.vietstock.vn/b', sourceName: 'Vietstock Banking' },
  { ...first, url: 'https://vietstock.vn/c', sourceName: 'Vietstock (tóm tắt)' }
]);
assert.equal(grouped[0].sourceCount, 1);
const multiple = collapseDuplicateNews([first, { ...first, url: 'https://cafef.vn/a' }, { ...first, url: 'https://vnexpress.net/a' }]);
assert.equal(multiple[0].sourceCount, 3);
assert.equal(multiple[0].confirmationLevel, 'reported');
assert.doesNotMatch(multiple[0].confirmationLabel, /confirmed|đã xác nhận/i);

const report = { reportDate: '2026-12-11', overviewVi: '', outlookVi: '', assumptionsVi: '', articleCount: 1 };
assert.doesNotMatch(generateTodayRssXml({ baseUrl: 'https://vietstock.info', reportDate: report.reportDate, report, articles: [first] }), /<pubDate>/);
const detail = renderArticleDetailPage({ ...first, sourceUrl: url, sentimentLabel: 'neutral', summaryVi: '', canonicalUrl: 'https://vietstock.info/test' });
const schema = JSON.parse(detail.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(schema.datePublished, undefined);
assert.match(detail, /Chưa rõ ngày đăng/);

// Exercise the actual RSS adapter + DB log path, not just the date helper.
fixture.execute("INSERT INTO news_sources (id,name,type,feed_url,enabled) VALUES ('test','Test','rss','https://example.com/rss',1)");
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async () => new Response('<rss><channel><item><title>Missing date</title><link>https://cafef.vn/undated</link></item><item><title>Bad date</title><link>https://cafef.vn/bad</link><pubDate>not-a-date</pubDate></item></channel></rss>');
  const items = await fetchAllSourcesFromDb({ DB: fixture.DB });
  assert.deepEqual(items.map((item) => item.timestampStatus), ['missing', 'invalid']);
  assert.ok(items.every((item) => item.sourcePublishedAt === null && item.publisherId === 'cafef.vn'));
  fixture.execute("UPDATE news_sources SET type='html_list', feed_url=NULL, list_url='https://cafef.vn/list', base_url='https://cafef.vn', allow_crawl=1, respect_robots=0 WHERE id='test'");
  globalThis.fetch = async () => new Response('<a href="/news/undated">Bài viết HTML chưa có ngày đăng từ nguồn</a>');
  const htmlItems = await fetchAllSourcesFromDb({ DB: fixture.DB });
  assert.equal(htmlItems.length, 1);
  assert.equal(htmlItems[0].timestampStatus, 'missing');
  assert.equal(htmlItems[0].sourcePublishedAt, null);
} finally { globalThis.fetch = originalFetch; }
const midnightUrl = 'https://cafef.vn/midnight';
await upsertArticle(fixture.DB, { ...row, url: midnightUrl, title: 'Tin lúc nửa đêm Việt Nam', publishedAt: '2026-12-10T17:30:00.000Z', ...buildArticleProvenance(midnightUrl, '2026-12-11T00:30:00+07:00', observed) });
await persistArticleClusters(fixture.DB, [await getArticleByUrl(fixture.DB, midnightUrl)]);
assert.equal((await listClustersForReportDate(fixture.DB, '2026-12-11', 1)).length, 1, 'cluster report days must use Vietnam calendar boundaries');
assert.equal((await listClustersForReportDate(fixture.DB, '2026-12-10', 1)).length, 0);
console.log('data foundation tests passed (SQLite migrations, ingestion, stable URLs, publisher identity, honest dates)');
