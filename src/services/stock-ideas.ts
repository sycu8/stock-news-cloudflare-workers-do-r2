import type {Env,StoredArticle} from '../types';
import {IDEA_UNIVERSE} from '../config/idea-universe';
import {collectEvidence,type EvidenceItem} from './fact-gate';
export const IDEAS_KEY='stock-ideas:hourly:v1';
export interface StockIdea {market:'VN'|'US';symbol:string;horizon:'short'|'medium';evidence:EvidenceItem[];publisherCount:number;}
export interface StockIdeasSnapshot {version:1;generatedAt:string;hour:string;scanned:number;ideas:StockIdea[];usNews:EvidenceItem[];}
const escaped=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const shortEvent=/cổ tức|kết quả kinh doanh|báo cáo|hợp đồng|phát hành|mua lại|earnings|dividend|buyback|guidance|contract|launch|forecast/i;
const mediumEvent=/doanh thu|lợi nhuận|dòng tiền|đầu tư|mở rộng|nợ|revenue|profit|margin|cash flow|investment|expansion|debt|guidance/i;
function mentioned(e:EvidenceItem,u:typeof IDEA_UNIVERSE[number]):boolean {
  const vn=['vietstock.vn','cafef.vn','vnexpress.net','hsx.vn'].includes(e.publisher);
  // A standalone ticker is unambiguous only in Vietnamese feeds for the VN universe.
  const ticker=u.market==='VN'&&vn ? new RegExp(`(^|[^A-Z0-9])${u.symbol}(?=$|[^A-Z0-9])`) : new RegExp(`(?:NASDAQ|NYSE|HOSE|HNX)\\s*:\\s*${u.symbol}\\b|\\$${u.symbol}\\b`,'i');
  return ticker.test(e.title)||u.names.some(name=>new RegExp(`\\b${escaped(name)}\\b`,'i').test(e.title));
}
export async function buildStockIdeas(articles:StoredArticle[],now=Date.now()):Promise<StockIdeasSnapshot>{
  const evidence=await collectEvidence(articles,now,30*24);
  const ideas:StockIdea[]=[];
  for(const u of IDEA_UNIVERSE){
    const related=evidence.filter(e=>mentioned(e,u));
    for(const horizon of ['short','medium'] as const){
      const matches=related.filter(e=>now-Date.parse(e.sourceAt)<=(horizon==='short'?72:30*24)*3600000&&(horizon==='short'?shortEvent:mediumEvent).test(e.title));
      const publishers=new Set(matches.map(e=>e.publisher));
      if(!matches.length||(horizon==='medium'&&(matches.length<2||publishers.size<2)))continue;
      ideas.push({market:u.market,symbol:u.symbol,horizon,evidence:matches.slice(0,3),publisherCount:publishers.size});
    }
  }
  ideas.sort((a,b)=>b.publisherCount-a.publisherCount||b.evidence[0]!.sourceAt.localeCompare(a.evidence[0]!.sourceAt)||a.symbol.localeCompare(b.symbol));
  return {version:1,generatedAt:new Date(now).toISOString(),hour:new Date(now).toISOString().slice(0,13),scanned:articles.length,ideas:ideas.filter((x,i,all)=>all.slice(0,i).filter(y=>y.market===x.market&&y.horizon===x.horizon).length<3),usNews:evidence.filter(e=>['cnbc.com','federalreserve.gov','sec.gov'].includes(e.publisher)&&now-Date.parse(e.sourceAt)<=7*86400000).slice(0,4)};
}
export async function loadStockIdeas(env:Env):Promise<StockIdeasSnapshot|null>{
  try{const p=await env.CACHE.get(IDEAS_KEY,'json') as StockIdeasSnapshot|null;return p?.version===1&&Number.isFinite(Date.parse(p.generatedAt))&&Array.isArray(p.ideas)&&Array.isArray(p.usNews)?p:null;}catch{return null;}
}
/** Called by the ten-minute refresh; one published snapshot per UTC hour, retries after failure. */
export async function refreshStockIdeas(env:Env,now=Date.now()):Promise<boolean>{
  const current=await loadStockIdeas(env);
  if(current?.hour===new Date(now).toISOString().slice(0,13))return false;
  const {results}=await env.DB.prepare(`SELECT id,title,url,source_id AS sourceId,source_name AS sourceName,published_at AS publishedAt,snippet,summary_vi AS summaryVi,source_published_at AS sourcePublishedAt,observed_at AS observedAt,timestamp_status AS timestampStatus FROM articles WHERE published_at >= ?1 AND published_at <= ?2 ORDER BY published_at DESC LIMIT 3000`).bind(new Date(now-30*86400000).toISOString(),new Date(now).toISOString()).all<StoredArticle>();
  const snapshot=await buildStockIdeas(results,now);
  await env.CACHE.put(IDEAS_KEY,JSON.stringify(snapshot),{expirationTtl:48*3600});
  return true;
}
