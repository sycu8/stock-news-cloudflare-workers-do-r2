import {marketFixture,emptyMarketFixture,reportFixture,briefFixture} from './brief-markets-fixture.mjs';
import http from 'node:http';
import {renderHomePage,renderArticleDetailPage} from '../.tmp-test/ui/render.js';
import {renderPortfolioDesk,renderMorningBriefing,renderMarketsDesk} from '../.tmp-test/ui/investor-desk.js';
import {renderCalendarPage} from '../.tmp-test/ui/calendar.js';
import {fontResponse} from '../.tmp-test/ui/font-assets.js';
import {fixture} from './newsroom-preview.mjs';
export const articleFixture={...fixture.articles[0],title:'Dòng tiền và triển vọng doanh nghiệp: những tín hiệu cần theo dõi',sourceUrl:'https://example.com/news/0',snippet:'Bản minh họa để kiểm tra khả năng đọc tiếng Việt: tăng trưởng, chuyển đổi, triển vọng và diễn biến thị trường. Nội dung này không phải tin tức hay dữ liệu giao dịch thực tế.',aiAnalysis:'Điểm đáng chú ý\n- Theo dõi chất lượng tăng trưởng và kế hoạch kinh doanh.\n- Đối chiếu dữ liệu trong tài liệu nguồn trước khi đưa ra quyết định.',canonicalUrl:'http://127.0.0.1:8788/article',impactedStocks:[]};
export const calendarFixture=[{type:'agm',title:'FPT — Lịch họp đại hội đồng cổ đông (minh họa)',date:'2026-12-14',confidence:'high',sourceName:'Nguồn minh họa',sourceUrl:'https://example.com/calendar/1'},{type:'dividend',title:'VNM — Ngày đăng ký cuối cùng nhận cổ tức (minh họa)',date:'2026-12-16',confidence:'medium',sourceName:'Nguồn minh họa',sourceUrl:'https://example.com/calendar/2'},{type:'derivatives_expiry',title:'Đáo hạn hợp đồng phái sinh (minh họa)',date:'2026-12-17',confidence:'high'},{type:'earnings',title:'Công bố kết quả kinh doanh quý (minh họa)',date:'2026-12-21',confidence:'medium',sourceName:'Nguồn minh họa',sourceUrl:'https://example.com/calendar/4'}];
if(process.argv.includes('--serve')) http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:8788');
 if(u.pathname.startsWith('/fonts/')){const r=fontResponse(u.pathname.slice(7));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;}
 if(u.pathname==='/assets/brand/logo.png'||u.pathname==='/favicon.ico'||u.pathname==='/api/rum'){res.writeHead(204);res.end();return;}
 if(u.pathname==='/api/live/poll'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({items:[],count:0}));return;}
 if(req.method!=='GET'){res.writeHead(405);res.end('Preview only; no data mutations');return;}
 const appearance=/sn_theme=dark/.test(req.headers.cookie||'')?'dark':'light';
 let html;
 if(u.pathname==='/article')html=renderArticleDetailPage({...articleFixture,appearance});
 else if(u.pathname==='/briefing')html=renderMorningBriefing({reportDate:'2026-12-11',snap:u.searchParams.has('empty')?emptyMarketFixture:marketFixture,report:u.searchParams.has('empty')?{...reportFixture,overviewVi:'',outlookVi:'',assumptionsVi:''}:reportFixture,morningBrief:u.searchParams.has('empty')?null:briefFixture,appearance});
 else if(u.pathname==='/markets')html=renderMarketsDesk({reportDate:'2026-12-11',snap:u.searchParams.has('empty')?emptyMarketFixture:marketFixture,appearance});
 else if(u.pathname==='/calendar')html=renderCalendarPage(u.searchParams.has('empty')?[]:calendarFixture,'2026-12-11',appearance);
 else if(u.pathname==='/portfolio')html=renderPortfolioDesk({reportDate:'2026-12-11',symbols:['FPT','VNM','HPG'],articles:u.searchParams.has('empty')?[]:fixture.articles,impactFn:()=>3,appearance,formInputValue:'FPT, VNM, HPG',showOnboarding:u.searchParams.has('onboarding')});
 else if(u.pathname==='/'){const q=u.searchParams.get('q')||'';html=renderHomePage({...fixture,appearance,q,articles:fixture.articles.filter(a=>a.title.toLowerCase().includes(q.toLowerCase()))});}
 else {res.writeHead(404);res.end('Preview route not available');return;}
 html=html.replace('<main ', '<div style="text-align:center;font:12px/1.8 Arial;padding:6px;color:var(--muted);background:var(--bg)">BẢN REVIEW LOCAL · DỮ LIỆU MINH HỌA</div><main ');
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'});res.end(html);
}).listen(8788,'127.0.0.1',()=>console.log('Product renderer preview on http://127.0.0.1:8788'));
