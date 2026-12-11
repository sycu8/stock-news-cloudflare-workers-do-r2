import assert from 'node:assert/strict';
import { fetchAllSourcesFromDb } from '../.tmp-test/services/fetch-news.js';
import { serializeJsonLd } from '../.tmp-test/ui/seo.js';
import { renderHomePage, renderArticleDetailPage } from '../.tmp-test/ui/render.js';

const hostile = 'Tin </script><script>alert(1)</script> & "trích dẫn"';
const serialized = serializeJsonLd({ headline: hostile });
assert.equal(JSON.parse(serialized).headline, hostile);
assert.ok(!serialized.includes('<'));

function schemas(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}
const report = { reportDate: '2026-12-11', overviewVi: hostile, outlookVi: 'Kịch bản hiện tại', assumptionsVi: '', articleCount: 0 };
const home = renderHomePage({ dateLabel: '11/12/2026', report, articles: [], availableSources: [],
  canonicalUrl: 'https://vietstock.info/', reportDate: report.reportDate,
  reportHistory: [{ ...report, updatedAt: '2026-12-11T01:00:00Z', overviewVi: 'Nội dung lịch sử duy nhất', outlookVi: 'Kịch bản cũ' }] });
assert.equal(schemas(home)[0][0]['@type'], 'WebSite');
assert.equal((home.match(/Nội dung lịch sử duy nhất/g) || []).length, 1);
assert.ok(!home.includes('historyTextPreview'));
const article = renderArticleDetailPage({ title: hostile, sourceName: 'Nguồn', publishedAt: '2026-12-11T00:00:00Z',
  summaryVi: 'Tóm tắt', snippet: '', sourceUrl: 'https://example.com/news', sentimentLabel: 'neutral',
  canonicalUrl: 'https://vietstock.info/tin/2026-12-11/test' });
assert.equal(schemas(article)[0].headline, hostile);
assert.ok(!article.includes('<script>alert(1)</script>'));

const originalFetch = globalThis.fetch;
async function ingest(response) {
  const logs = [];
  const source = { id: 'fixture', name: 'Fixture', type: 'rss', enabled: 1, feed_url: 'https://example.com/rss' };
  const DB = { prepare(sql) { return {
    async all() { return { results: [source] }; },
    bind(...args) { return { async run() { assert.match(sql, /INSERT INTO crawl_runs/); logs.push(args); } }; }
  }; } };
  globalThis.fetch = async (_url, options) => {
    assert.ok(options.signal instanceof AbortSignal, 'feed requests must have a deadline');
    if (response instanceof Error) throw response;
    return response;
  };
  const articles = await fetchAllSourcesFromDb({ DB });
  return { articles, log: logs[0] };
}
try {
  for (const response of [new Response('', { status: 503 }), new Response('<rss>'),
    new Response('<html><body>Unavailable</body></html>'), new DOMException('Timed out', 'TimeoutError')]) {
    const { articles, log } = await ingest(response);
    assert.equal(articles.length, 0);
    assert.equal(log[1], 'error', 'upstream failures must not be logged as successful empty feeds');
    assert.equal(log[3], 0);
  }
  for (const body of ['<rss><channel></channel></rss>', '<feed xmlns="http://www.w3.org/2005/Atom"></feed>']) {
    const result = await ingest(new Response(body));
    assert.equal(result.log[1], 'success', 'valid empty feeds are not errors');
  }
  const result = await ingest(new Response('<rss><channel><item><title>Tin mới</title><link>https://example.com/news</link><pubDate>Fri, 11 Dec 2026 01:00:00 GMT</pubDate><description>Nội dung</description></item></channel></rss>'));
  assert.equal(result.articles[0].publishedAt, '2026-12-11T01:00:00.000Z');
  assert.equal(result.log[1], 'success');
  assert.equal(result.log[3], 1);
} finally { globalThis.fetch = originalFetch; }
console.log('trust foundation tests passed');
