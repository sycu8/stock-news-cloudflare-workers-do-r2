import assert from 'node:assert/strict';
import {renderHomePage} from '../.tmp-test/ui/render.js';
import {fixture} from './newsroom-preview.mjs';
const html=renderHomePage({...fixture,selectedSource:'Nguồn minh họa',selectedSentiment:'neutral',q:'ngân hàng',page:2,total:36,pageSize:12});
assert.match(html,/Chưa rõ ngày đăng/);
assert.match(html,/Ghi nhận lúc/);
assert.match(html,/source=Ngu/);
assert.match(html,/sentiment=neutral/);
assert.match(html,/page=3/);
assert.match(html,/name="date"/);
assert.match(html,/href="\/markets"/);
const hostile=renderHomePage({...fixture,q:'"><script>alert(1)</script>',articles:[{...fixture.articles[0],title:'<script>alert(2)</script>',summaryVi:'<img src=x onerror=alert(3)>'}]});
assert.ok(!hostile.includes('<script>alert('));
assert.ok(!hostile.includes('<img src=x'));
assert.match(renderHomePage({...fixture,articles:[]}),/Chưa có tin phù hợp/);
console.log('newsroom UI tests passed (filters, pagination, provenance, escaping, empty state)');

for(const appearance of ['light','dark']){
 const articles=['positive','negative','neutral'].map((sentimentLabel,i)=>({...fixture.articles[i],sentimentLabel}));
 const html=renderHomePage({...fixture,articles,appearance,selectedSource:'Nguồn minh họa',selectedSentiment:'negative',q:'FPT & VNM',page:3});
 for(const [label,name] of [['positive','Tích cực'],['negative','Tiêu cực'],['neutral','Trung lập']]){
  assert.ok(html.includes(`class="news-sentiment ${label}"`));assert.ok(html.includes(name));
 }
 assert.match(html,/aria-label="Lọc tin theo sắc thái"/);
 const nav=html.match(/<nav class="sentiment-filters"[\s\S]*?<\/nav>/)[0];
 assert.ok(!nav.includes('page=3'));
 for(const href of nav.matchAll(/href="([^"]+)"/g)){
  const url=new URL(href[1].replaceAll('&amp;','&'),'https://vietstock.info');
  assert.equal(url.searchParams.get('q'),'FPT & VNM');assert.equal(url.searchParams.get('source'),'Nguồn minh họa');assert.equal(url.searchParams.get('date'),fixture.reportDate);
 }
 assert.match(nav,/sentiment=negative" aria-current="page"/);
 assert.match(html,/không phải dự báo giá/);
}
const fallback=renderHomePage({...fixture,articles:[{...fixture.articles[0],title:'Bứt phá và khởi sắc',summaryVi:'',snippet:'',sentimentLabel:'<script>alert(9)</script>'}]});
assert.match(fallback,/class="news-sentiment positive"/);assert.ok(!fallback.includes('<script>alert(9)'));
console.log('Home sentiment labels, filters, theme markup and classification fallback passed');

