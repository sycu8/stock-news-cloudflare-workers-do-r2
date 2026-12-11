import http from 'node:http';
import {renderHomePage} from '../.tmp-test/ui/newsroom.js';
import {fontResponse} from '../.tmp-test/ui/font-assets.js';
import {fixture} from './newsroom-preview.mjs';
import {buildStockIdeas} from '../.tmp-test/services/stock-ideas.js';
const now=Date.now();
const titles=[['FPT công bố kết quả kinh doanh và lợi nhuận quý mới','cafef.vn'],['FPT báo cáo doanh thu và dòng tiền hoạt động','vnexpress.net'],['Nvidia earnings guidance and profit outlook','cnbc.com'],['Nvidia revenue and investment outlook','vietstock.vn']];
const rows=titles.map(([title,host],i)=>({id:i,title,url:`https://${host}/demo/${i}`,publishedAt:new Date(now-3600000).toISOString(),sourcePublishedAt:new Date(now-3600000).toISOString(),observedAt:new Date(now).toISOString(),timestampStatus:'source',snippet:'Dữ liệu minh họa giao diện, không phải tin thực.',sourceId:'demo',sourceName:host,summaryVi:''}));
const stockIdeas=await buildStockIdeas(rows,now);
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:8791');
 if(u.pathname.startsWith('/assets/fonts/')){const r=fontResponse(u.pathname);if(r){res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;}}
 const html=renderHomePage({...fixture,stockIdeas:u.searchParams.has('empty')?null:stockIdeas,appearance:/sn_theme=dark/.test(req.headers.cookie||'')?'dark':'light'});
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end(html);
}).listen(8791,'127.0.0.1');
