import type { StoredArticle } from '../types';
import { publisherIdForUrl, sourcePublicationTime } from './article-provenance';
import { sha256Hex } from '../utils/sha256';
import { stripHtml } from '../utils/text';

export const FACT_GATE_VERSION = 'evidence-v1';
export type ClaimKind = 'FACT' | 'CALCULATION' | 'SIGNAL' | 'INTERPRETATION' | 'SCENARIO' | 'UNVERIFIED_INFORMATION';
export interface EvidenceItem { id: string; articleId: number; url: string; publisher: string; title: string; quote: string; sourceAt: string; observedAt: string; }
export interface EvidenceClaim { kind: 'UNVERIFIED_INFORMATION'; evidence: EvidenceItem; }
export interface GateResult { accepted: boolean; claims: EvidenceClaim[]; reasons: string[]; }
const knownPublishers = new Set(['vietstock.vn','cafef.vn','vnexpress.net','cnbc.com','hsx.vn','federalreserve.gov','sec.gov']);
const unsafeInstruction = /ignore.{0,40}(instructions|prompt)|system\s*(prompt|message)|bỏ qua.{0,30}(chỉ dẫn|hướng dẫn)|<\/?(?:script|iframe)|(?:api[_ -]?key|password|mật khẩu)\s*[:=]/i;
export const normalizedText = (s: string) => stripHtml(s).normalize('NFC').replace(/\s+/g,' ').trim();
export function canonicalEvidenceUrl(raw: string): string | null {
 try { const u=new URL(raw); if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null; u.hash=''; const keys:string[]=[]; u.searchParams.forEach((_,key)=>keys.push(key)); for(const key of keys)if(/^utm_|^(fbclid|gclid)$/i.test(key))u.searchParams.delete(key); u.searchParams.sort(); return u.href; } catch{return null;}
}
/** Conservative dedupe: full title, preserving numbers/currencies/tickers. No fuzzy prefix merging. */
export function uniqueEvidenceArticles(articles: StoredArticle[]): StoredArticle[] {
 const urls=new Set<string>(),titles=new Set<string>();
 return [...articles].sort((a,b)=>(b.sourcePublishedAt??b.publishedAt).localeCompare(a.sourcePublishedAt??a.publishedAt)||a.url.localeCompare(b.url)).filter(a=>{
  const url=canonicalEvidenceUrl(a.url); const title=normalizedText(a.title).toLocaleLowerCase('vi')+'|'+(a.sourcePublishedAt??a.publishedAt).slice(0,10);
  if(!url||urls.has(url)||titles.has(title))return false; urls.add(url);titles.add(title);return true;
 });
}
/** An intact source title is a reported claim, never independent confirmation of the event. */
export async function collectEvidence(articles: StoredArticle[], nowMs=Date.now(), maxAgeHours=48): Promise<EvidenceItem[]> {
 const evidence:EvidenceItem[]=[];
 for(const a of uniqueEvidenceArticles(articles)){
  const sourceAt=sourcePublicationTime(a),url=canonicalEvidenceUrl(a.url),publisher=publisherIdForUrl(a.url);
  const observed=Date.parse(a.observedAt??''),published=Date.parse(sourceAt??'');
  const quote=normalizedText(a.title);
  if(!url||!knownPublishers.has(publisher)||!sourceAt||!Number.isFinite(observed)||published>nowMs+300000||observed>nowMs+300000||published>observed+300000||nowMs-published>maxAgeHours*3600000)continue;
  if(quote.length<16||quote.length>400||/\.{3}|…$/.test(quote)||unsafeInstruction.test(a.title+' '+a.snippet))continue;
  evidence.push({id:await sha256Hex(JSON.stringify([url,quote,sourceAt])),articleId:a.id,url:a.url,publisher,title:quote,quote,sourceAt,observedAt:new Date(observed).toISOString()});
 }
 return evidence;
}
/** Strict extractive gate. Models may select evidence; they cannot write publishable numbers or prose. */
export function validateClaims(draft: unknown, evidence: EvidenceItem[]): GateResult {
 const reasons:string[]=[],claims:EvidenceClaim[]=[];const byId=new Map(evidence.map(e=>[e.id,e]));const seen=new Set<string>();
 if(!Array.isArray(draft)||draft.length===0||draft.length>8)return {accepted:false,claims:[],reasons:['invalid_claim_count']};
 for(const raw of draft){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)){reasons.push('invalid_claim');continue;}
  const r=raw as Record<string,unknown>;const e=typeof r.sourceId==='string'?byId.get(r.sourceId):undefined;
  if(Object.keys(r).some(k=>!['kind','sourceId','quote'].includes(k))){reasons.push('unsupported_claim_field');continue;}
  if(r.kind!=='UNVERIFIED_INFORMATION'){reasons.push('unsupported_claim_kind');continue;}
  if(!e){reasons.push('citation_not_in_evidence');continue;}
  // Exact intact quote binding prevents number, currency, asset, period and negation substitutions.
  if(r.quote!==e.quote){reasons.push('claim_not_identical_to_evidence');continue;}
  if(seen.has(e.id)){reasons.push('duplicate_claim');continue;}
  seen.add(e.id);claims.push({kind:'UNVERIFIED_INFORMATION',evidence:e});
 }
 return {accepted:reasons.length===0,claims:reasons.length?[]:claims,reasons};
}
export interface NumericObservation { value: number; currency: string | null; unit: string; assetId: string; period: string; sourceId: string; }
/** Used only for observations with identical dimensional context; no currency conversion by inference. */
export function checkedCalculation(operation:'difference'|'percent_change',current:NumericObservation,previous:NumericObservation):number|null {
 if(![current.value,previous.value].every(Number.isFinite)||!current.sourceId||!previous.sourceId||!current.assetId||!current.period||!current.unit)return null;
 if(current.currency!==previous.currency||current.unit!==previous.unit||current.assetId!==previous.assetId||current.period!==previous.period)return null;
 if(operation==='percent_change'&&previous.value===0)return null;
 const value=operation==='difference'?current.value-previous.value:(current.value-previous.value)/Math.abs(previous.value)*100;
 return Number.isFinite(value)?value:null;
}
export function evidenceReportText(claims:EvidenceClaim[]):string {return claims.map((c,i)=>`[${i+1}] Theo ${c.evidence.publisher}: “${c.evidence.quote}”`).join('\n\n');}
