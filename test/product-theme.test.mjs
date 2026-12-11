import assert from 'node:assert/strict';
import {fontResponse,vietnameseFontCss} from '../.tmp-test/ui/font-assets.js';
import {renderArticleDetailPage,renderHomePage} from '../.tmp-test/ui/render.js';
import {renderPortfolioDesk} from '../.tmp-test/ui/investor-desk.js';
import {renderCalendarPage} from '../.tmp-test/ui/calendar.js';
import {fixture} from './newsroom-preview.mjs';
import {articleFixture,calendarFixture} from './product-preview.mjs';
import worker from '../.tmp-test/index.js';
for(const weight of [400,600,700]) for(const subset of ['latin','vietnamese']){
 const name=`be-vietnam-pro-${subset}-${weight}-normal.woff2`;
 const response=await worker.fetch(new Request('https://fixture.test/fonts/'+name),{},{});
 assert.equal(response.status,200);
 assert.equal(response.headers.get('content-type'),'font/woff2');
 assert.match(response.headers.get('cache-control'),/public/);
 assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,4).toString(),'wOF2');
}
for(const name of ['unknown','__proto__','toString'])assert.equal(fontResponse(name).status,404);
assert.match(vietnameseFontCss,/1EA0-1EF9/);
for(const appearance of ['light','dark']){
 const portfolio=renderPortfolioDesk({reportDate:'2026-12-11',symbols:['FPT'],articles:fixture.articles,impactFn:()=>3,appearance,formInputValue:'FPT'});
 for(const html of [portfolio,renderArticleDetailPage({...articleFixture,appearance}),renderCalendarPage(calendarFixture,'2026-12-11',appearance),renderHomePage({...fixture,appearance})]){
  assert.ok(html.includes(`data-theme="${appearance}"`));
  assert.match(html,/Be Vietnam Pro/);
  assert.match(html,/productHeader/);
  assert.match(html,/Chuyển sang chế độ/);
  assert.match(html,/sn_theme=/);
 }
 assert.match(portfolio,/method="POST" action="\/portfolio"/);
 assert.match(portfolio,/method="POST" action="\/portfolio\/import"/);
 assert.match(portfolio,/api\/watchlist\/export/);
 assert.match(portfolio,/Chưa rõ ngày đăng/);
 assert.match(portfolio,/href="\/tin\//);
 assert.match(portfolio,/for="watch-symbols"/);
}
console.log('product theme tests passed (font routes, invalid assets, theme markup, preserved forms, provenance)');
