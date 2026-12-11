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

  assert.match(html,/href="\/briefing"/);assert.match(html,/href="\/markets"/);
  assert.ok(html.includes(`data-theme="${appearance}"`));
 }
 assert.match(brief,/Xuất bản lúc 08:05 11\/12\/2026/);
 assert.match(markets,/Bản tổng hợp tạo lúc 08:15 11\/12\/2026/);
 assert.match(markets,/width:33\.3%/);
 assert.match(markets,/33,3%/);
 assert.match(markets,/không phản ánh tỷ trọng dòng tiền/);
 assert.match(markets,/Thời điểm dữ liệu nguồn chưa được xác minh/);
 const empty=renderMarketsDesk({...common,snap:emptyMarketFixture});
 assert.match(empty,/Chưa đủ dữ liệu/);assert.match(empty,/Chưa có dữ liệu khối lượng/);assert.ok(!empty.includes('class="scoreValue"'));
 const emptyBrief=renderMorningBriefing({...common,snap:emptyMarketFixture,report:{...reportFixture,overviewVi:'',outlookVi:'',assumptionsVi:'',evidence:[]}});
 assert.match(emptyBrief,/Chưa có tổng quan/);assert.ok(!emptyBrief.includes('class="briefStory"'));
 const escaped=renderMorningBriefing({...common,report:reportFixture,morningBrief:{...briefFixture,executiveBriefVi:'<script>alert(1)</script>',personalizedNoteVi:'<img src=x onerror=alert(1)>'}});
 assert.ok(!escaped.includes('<script>alert(1)'));assert.ok(!escaped.includes('<img src=x'));
}
console.log('briefing and markets UI tests passed (themes, honest data, empty states, escaping, navigation)');

import {briefReadingList} from '../.tmp-test/ui/brief-reading-list.js';
import {briefEvidenceFixture} from './brief-markets-fixture.mjs';
const rendered=renderMorningBriefing({reportDate:'2026-12-11',snap:marketFixture,report:reportFixture,morningBrief:briefFixture,appearance:'dark'});
for(const {evidence:e} of briefEvidenceFixture){
 assert.ok(rendered.includes(`href="/article?u=${encodeURIComponent(e.url)}"`));
 assert.ok(rendered.includes(`href="${e.url}" target="_blank"`));
}
assert.equal((rendered.match(/class="briefStory"/g)||[]).length,3);
assert.ok(!rendered.includes('Bối cảnh &amp; triển vọng'));
assert.ok(!rendered.includes('<h2>Đọc thêm</h2>')); // no repeated headlines
const bad={...briefEvidenceFixture[0],evidence:{...briefEvidenceFixture[0].evidence,url:'javascript:alert(1)'}};
assert.equal(briefReadingList([bad]).html,'');
assert.equal(briefReadingList([briefEvidenceFixture[0],briefEvidenceFixture[0]]).urls.size,1);
const escapedEvidence={...briefEvidenceFixture[0],evidence:{...briefEvidenceFixture[0].evidence,title:'<img src=x onerror=alert(1)>',publisher:'<script>',sourceAt:'bad',observedAt:'bad'}};
const safe=briefReadingList([escapedEvidence]).html;
assert.ok(!safe.includes('<img'));assert.ok(!safe.includes('<script>'));assert.match(safe,/Chưa xác minh/);
const legacy=renderMorningBriefing({reportDate:'2026-12-11',snap:marketFixture,report:{...reportFixture,evidence:[],publicationAt:undefined},morningBrief:{...briefFixture,evidence:[],executiveBriefVi:reportFixture.overviewVi},appearance:'light'});
assert.equal(legacy.split(reportFixture.overviewVi).length-1,1);
assert.match(legacy,/Xuất bản lúc 08:10/);
console.log('Brief reading links, evidence provenance, deduplication and legacy fallback passed');

// Exercise the actual Worker resolver with SQLite: source timestamps must not change indexed URL dates.
import worker from '../.tmp-test/index.js';
import {sqliteFixture} from './sqlite-fixture.mjs';
import {buildArticleDetailPath} from '../.tmp-test/services/article-routing.js';
const db=sqliteFixture();db.migrate();
const e=briefEvidenceFixture[0].evidence;
const indexedAt='2026-12-10T01:00:00Z';
await db.DB.prepare('INSERT INTO articles (source_id,source_name,title,url,published_at,source_published_at) VALUES (?1,?2,?3,?4,?5,?6)').bind('demo',e.publisher,e.title,e.url,indexedAt,e.sourceAt).run();
const href=briefReadingList([briefEvidenceFixture[0]]).html.match(/href="([^"]+)"/)[1];
const response=await worker.fetch(new Request('https://vietstock.info'+href),{DB:db.DB},{});
assert.equal(response.status,301);
assert.equal(response.headers.get('location'),buildArticleDetailPath('2026-12-10',e.url,e.title));
console.log('Brief headline resolves to the existing canonical article date');
