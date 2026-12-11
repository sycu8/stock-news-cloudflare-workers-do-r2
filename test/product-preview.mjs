import {renderApiDocsHtml} from "../.tmp-test/services/agent-discovery.js";
import {renderHistoryPage} from '../.tmp-test/ui/history-page.js';
import {renderTransparencyPage} from '../.tmp-test/ui/transparency.js';
import {historyFixture,stockFixture,statusFixture,adminFixture} from './supporting-fixture.mjs';
import {renderStockPage} from '../.tmp-test/ui/stocks.js';
import {renderStatusPage} from '../.tmp-test/ui/status.js';
import {renderNotifyPage} from '../.tmp-test/ui/notify.js';
import {renderPrivacyPolicyPage,renderTermsPage} from '../.tmp-test/ui/legal.js';
import {renderReleasesPage} from '../.tmp-test/ui/releases.js';
import {renderAdminLoginPage,renderAdminDashboardPage,renderAdminSourcesPage} from '../.tmp-test/ui/admin.js';
import {renderInvestorHub,renderIntelArchive} from '../.tmp-test/ui/investor-desk.js';
import {marketFixture,emptyMarketFixture,reportFixture,briefFixture} from './brief-markets-fixture.mjs';
import http from 'node:http';
import fs from 'node:fs';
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
 if(u.pathname==='/history')html=renderHistoryPage(u.searchParams.has('empty')?[]:historyFixture,u.searchParams.get('date')||'2026-12-11',Number(u.searchParams.get('page'))||1,appearance);
 else if(u.pathname==='/transparency')html=renderTransparencyPage(appearance,u.searchParams.get('lang')==='en'?'en':'vi');
 else if(u.pathname==='/docs/api')html=renderApiDocsHtml(u.origin,appearance);
 else if(u.pathname==='/stocks/FPT')html=renderStockPage(stockFixture,appearance);
 else if(u.pathname==='/status')html=renderStatusPage({...statusFixture,appearance});
 else if(u.pathname==='/notify')html=renderNotifyPage({botUsername:null,configured:false,subscriberCount:0,baseUrl:u.origin,appearance});
 else if(u.pathname==='/privacy')html=renderPrivacyPolicyPage(appearance);
 else if(u.pathname==='/terms')html=renderTermsPage(appearance);
 else if(u.pathname==='/releases')html=renderReleasesPage(appearance);
 else if(u.pathname==='/admin/login')html=renderAdminLoginPage({appearance});
 else if(u.pathname==='/admin')html=renderAdminDashboardPage({...adminFixture,appearance});
 else if(u.pathname==='/admin/sources')html=renderAdminSourcesPage({sources:u.searchParams.has('empty')?[]:[{id:'demo-source',name:'Nguồn dữ liệu minh họa',type:'rss',enabled:true,isDefault:false,feedUrl:'https://example.com/'+ 'long-source-path-'.repeat(8),baseUrl:'https://example.com'}],runs:[],manualArticles:u.searchParams.has('empty')?[]:fixture.articles.slice(0,1),appearance});
 else if(u.pathname==='/desk')html=renderInvestorHub({reportDate:'2026-12-11',snap:marketFixture,report:reportFixture,appearance});
 else if(u.pathname==='/intel')html=renderIntelArchive({dates:['2026-12-11','2026-12-10'],appearance});
 else if(u.pathname==='/article')html=renderArticleDetailPage({...articleFixture,...(u.searchParams.has('u')?{title:marketFixture.topHeadlines.find(h=>h.url===u.searchParams.get('u'))?.title||articleFixture.title,articleUrl:u.searchParams.get('u'),sourceUrl:u.searchParams.get('u')}:{}),appearance});
 else if(u.pathname==='/briefing')html=renderMorningBriefing({reportDate:'2026-12-11',snap:u.searchParams.has('empty')?emptyMarketFixture:marketFixture,report:u.searchParams.has('empty')?{...reportFixture,overviewVi:'',outlookVi:'',assumptionsVi:'',evidence:[]}:reportFixture,morningBrief:u.searchParams.has('empty')?null:briefFixture,appearance});
 else if(u.pathname==='/markets'){
  let hsx=null;
  if(process.argv.includes('--observed-markets')&&!u.searchParams.has('empty'))try{hsx=JSON.parse(fs.readFileSync('../../outputs/market-hsx-observed.json','utf8'));}catch{}
  html=renderMarketsDesk({reportDate:'2026-12-11',snap:u.searchParams.has('empty')?emptyMarketFixture:marketFixture,appearance,hsx});
  if(hsx)html=html.replace('<h2>Bối cảnh thị trường Việt Nam</h2>','<p class="dataNote">PHẦN BÊN DƯỚI LÀ DỮ LIỆU MINH HỌA GIAO DIỆN</p><h2>Bối cảnh thị trường Việt Nam</h2>');
 }
 else if(u.pathname==='/calendar')html=renderCalendarPage(u.searchParams.has('empty')?[]:calendarFixture,'2026-12-11',appearance);
 else if(u.pathname==='/portfolio')html=renderPortfolioDesk({reportDate:'2026-12-11',symbols:['FPT','VNM','HPG'],articles:u.searchParams.has('empty')?[]:fixture.articles,impactFn:()=>3,appearance,formInputValue:'FPT, VNM, HPG',showOnboarding:u.searchParams.has('onboarding')});
 else if(u.pathname==='/'){const q=u.searchParams.get('q')||'';html=renderHomePage({...fixture,appearance,q,reportHistory:u.searchParams.has('empty')?[]:historyFixture,articles:fixture.articles.filter(a=>a.title.toLowerCase().includes(q.toLowerCase()))});}
 else {res.writeHead(404);res.end('Preview route not available');return;}
 html=html.replace('<main ', '<div style="text-align:center;font:12px/1.8 Arial;padding:6px;color:var(--muted);background:var(--bg)">BẢN REVIEW LOCAL · DỮ LIỆU MINH HỌA</div><main ');
 if(u.pathname==='/markets'&&process.argv.includes('--observed-markets'))html=html.replace('BẢN REVIEW LOCAL · DỮ LIỆU MINH HỌA','BẢN REVIEW LOCAL · VN: BẢN GHI HSX · QUỐC TẾ: WIDGET TRADINGVIEW');
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'});res.end(html);
}).listen(8788,'127.0.0.1',()=>console.log('Product renderer preview on http://127.0.0.1:8788'));
