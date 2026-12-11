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

// Promoted stories remain visible in the redesigned feed, including small daily batches.
for(const count of [8,12]){
 const articles=Array.from({length:count},(_,i)=>({...fixture.articles[0],id:i,url:`https://example.com/story/${i}`,title:`Tin số ${i}`}));
 const page=renderHomePage({...fixture,pinnedArticles:articles.slice(0,3),articles:articles.slice(3)});
 assert.equal((page.match(/<article class="story /g)||[]).length,count);
}
const duplicate=renderHomePage({...fixture,pinnedArticles:[fixture.articles[0]],articles:fixture.articles});
assert.equal((duplicate.match(/<article class="story /g)||[]).length,3);

import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {homeRefreshScript} from '../.tmp-test/ui/home-refresh.js';
const listeners={};let now=0,reloads=0,timer,delay;
const document={visibilityState:'visible',activeElement:null,addEventListener:(name,fn)=>{listeners[name]=fn;}};
vm.runInNewContext(homeRefreshScript.replace(/<script[^>]*>|<\/script>/g,''),{document,Date:{now:()=>now},location:{reload:()=>reloads++},setInterval:(fn,ms)=>{timer=fn;delay=ms;}});
assert.equal(delay,600000);now=599999;timer();assert.equal(reloads,0);
now=600000;timer();assert.equal(reloads,1);
now=1200000;document.visibilityState='hidden';timer();assert.equal(reloads,1);
document.visibilityState='visible';listeners.visibilitychange();assert.equal(reloads,2);
now=1800000;document.activeElement={matches:()=>true};timer();assert.equal(reloads,2);
document.activeElement=null;listeners.input();timer();assert.equal(reloads,2);
assert.match(readFileSync('wrangler.toml','utf8'),/crons = \["\*\/10 \* \* \* \*"\]/);
console.log('Homepage minimum batch visibility and ten-minute safe refresh passed');
