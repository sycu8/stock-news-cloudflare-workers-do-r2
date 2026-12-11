import assert from 'node:assert/strict';
import worker from '../.tmp-test/index.js';
import { protectPersonalResponse } from '../.tmp-test/services/private-cache.js';
import { persistMorningBrief, loadMorningBrief } from '../.tmp-test/services/morning-brief.js';
import { sqliteFixture } from './sqlite-fixture.mjs';
import { upsertArticle } from '../.tmp-test/db.js';
import { buildArticleProvenance } from '../.tmp-test/services/article-provenance.js';

function assertPrivate(response) {
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('cdn-cache-control'), 'no-store');
  assert.equal(response.headers.get('cloudflare-cdn-cache-control'), 'no-store');
  assert.match(response.headers.get('vary'), /Cookie/);
}
for (const path of ['/portfolio', '/portfolio/import', '/briefing', '/api/watchlist/export', '/admin', '/api/live/poll']) {
  const headers = new Headers({ 'cache-control': 'public, max-age=100', vary: 'Accept-Encoding' });
  protectPersonalResponse(new Request(`https://example.com${path}`), headers);
  assertPrivate({ headers });
  assert.equal(headers.get('vary'), 'Accept-Encoding, Cookie');
}
const publicHeaders = new Headers({ 'cache-control': 'public, max-age=60' });
protectPersonalResponse(new Request('https://example.com/rss/today'), publicHeaders);
assert.equal(publicHeaders.get('cache-control'), 'public, max-age=60');
const cookieHeaders = new Headers({ 'set-cookie': 'test=1' });
protectPersonalResponse(new Request('https://example.com/'), cookieHeaders);
assertPrivate({ headers: cookieHeaders });

const { DB, migrate } = sqliteFixture();
migrate();
const date = '2026-10-01';
for (const symbol of ['FPT', 'VCB']) {
  const url = `https://example.com/${symbol}`;
  await upsertArticle(DB, { title: `${symbol} thông báo kết quả kinh doanh`, sourceId: 'test', sourceName: 'Test', url,
    snippet: '', contentLimited: false, publishedAt: `${date}T01:00:00.000Z`,
    ...buildArticleProvenance(url, `${date}T01:00:00Z`, `${date}T02:00:00Z`) });
}
const hsx = { fetchedAt: `${date}T02:00:00Z`, topVolume: [{ symbol: 'FPT', price: '0', volume: '0', ratioPct: '0', lot: '0' }],
  vnindex1W: [], vnindex1M: [], vnindex1Y: [], statsUrl: '', chartUrl: '' };
const store = new Map([
  ['market-feed-bundle:v1', { marketSnapshot: {}, hsxMarketSnapshot: hsx, fxMarketSnapshot: {}, goldMarketSnapshot: {} }],
  [`brief:morning:${date}`, { reportDate: date, generatedAt: `${date}T02:00:00Z`, executiveBriefVi: 'Bản tin chung', personalizedNoteVi: 'SECRET OLD PERSONAL NOTE' }],
  ['hsx:top-volume', { fetchedAt: hsx.fetchedAt, rows: hsx.topVolume }],
  ...['1w', '1m', '1y'].map((range) => [`hsx:vnindex:${range}`, { fetchedAt: hsx.fetchedAt, rows: [] }])
]);
const CACHE = { async get(key, type) { const value = store.get(key); return value === undefined ? null : type === 'json' ? structuredClone(value) : JSON.stringify(value); },
  async put(key, value) { store.set(key, JSON.parse(value)); } };
const env = { DB, CACHE };
const originalFetch = globalThis.fetch;
let upstreamCalls = 0;
globalThis.fetch = async () => { upstreamCalls++; throw new Error('Unexpected network call in offline tests'); };
try {
  for (const path of ['/portfolio', '/briefing']) {
    const responseA = await worker.fetch(new Request(`https://vietstock.info${path}?date=${date}`, { headers: { cookie: 'vnwatch=FPT' } }), env, {});
    const responseB = await worker.fetch(new Request(`https://vietstock.info${path}?date=${date}`, { headers: { cookie: 'vnwatch=VCB' } }), env, {});
    assert.equal(responseA.status, 200, path);
    assert.equal(responseB.status, 200, path);
    assertPrivate(responseA); assertPrivate(responseB);
    const a = await responseA.text(); const b = await responseB.text();
    if (path === '/portfolio') {
      assert.match(a, /value="FPT"/); assert.doesNotMatch(a, /value="VCB"/);
      assert.match(b, /value="VCB"/); assert.doesNotMatch(b, /value="FPT"/);
    } else {
      assert.match(a, /Góc nhìn danh mục \(FPT\)/); assert.doesNotMatch(a, /Góc nhìn danh mục \(VCB\)/);
      assert.match(b, /Góc nhìn danh mục \(VCB\)/); assert.doesNotMatch(b, /Góc nhìn danh mục \(FPT\)/);
      assert.doesNotMatch(a + b, /SECRET OLD PERSONAL NOTE/);
    }
  }
  assert.equal(upstreamCalls, 0, 'route isolation tests must use only local fixtures');
  const redirect = await worker.fetch(new Request('https://vietstock.info/portfolio?dismiss_onboarding=1'), env, {});
  assert.equal(redirect.status, 302); assertPrivate(redirect);
  const missing = await worker.fetch(new Request('https://vietstock.info/portfolio/not-a-route'), env, {});
  assert.equal(missing.status, 404); assertPrivate(missing);
  const error = await worker.fetch(new Request(`https://vietstock.info/portfolio?date=${date}`), { ...env, DB: { prepare() { throw new Error('Fixture DB unavailable'); } } }, {});
  assert.equal(error.status, 500); assertPrivate(error);
  await persistMorningBrief(env, { reportDate: date, generatedAt: hsx.fetchedAt, executiveBriefVi: 'Shared', personalizedNoteVi: 'PRIVATE' });
  assert.equal(store.get(`brief:morning:evidence-v1:${date}`).personalizedNoteVi, undefined);
  assert.equal((await loadMorningBrief(env, date)).personalizedNoteVi, undefined);
} finally { globalThis.fetch = originalFetch; }
console.log('private cache tests passed (two users, portfolio/briefing, redirects/errors, shared brief isolation)');
