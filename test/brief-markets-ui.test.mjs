import assert from 'node:assert/strict';
import {renderMorningBriefing,renderMarketsDesk} from '../.tmp-test/ui/investor-desk.js';
import {marketFixture,emptyMarketFixture,reportFixture,briefFixture} from './brief-markets-fixture.mjs';
for(const appearance of ['light','dark']){
 const common={reportDate:'2026-12-11',snap:marketFixture,appearance};
 const brief=renderMorningBriefing({...common,report:reportFixture,morningBrief:briefFixture});
 const markets=renderMarketsDesk(common);
 for(const html of [brief,markets]){
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
  assert.match(html,/Be Vietnam Pro/);
  assert.match(html,/Bản tổng hợp tạo lúc 08:15 11\/12\/2026/);
  assert.match(html,/href="\/briefing"/);assert.match(html,/href="\/markets"/);
  assert.ok(html.includes(`data-theme="${appearance}"`));
 }
 assert.match(markets,/width:33\.3%/);
 assert.match(markets,/33,3%/);
 assert.match(markets,/không phản ánh tỷ trọng dòng tiền/);
 assert.match(markets,/Thời điểm dữ liệu nguồn chưa được xác minh/);
 const empty=renderMarketsDesk({...common,snap:emptyMarketFixture});
 assert.match(empty,/Chưa đủ dữ liệu/);assert.match(empty,/Chưa có dữ liệu khối lượng/);assert.ok(!empty.includes('class="scoreValue"'));
 const emptyBrief=renderMorningBriefing({...common,snap:emptyMarketFixture,report:{...reportFixture,overviewVi:'',outlookVi:'',assumptionsVi:''}});
 assert.match(emptyBrief,/Chưa có tổng quan/);assert.match(emptyBrief,/Chưa có tin ưu tiên/);
 const escaped=renderMorningBriefing({...common,report:reportFixture,morningBrief:{...briefFixture,executiveBriefVi:'<script>alert(1)</script>',personalizedNoteVi:'<img src=x onerror=alert(1)>'}});
 assert.ok(!escaped.includes('<script>alert(1)'));assert.ok(!escaped.includes('<img src=x'));
}
console.log('briefing and markets UI tests passed (themes, honest data, empty states, escaping, navigation)');
