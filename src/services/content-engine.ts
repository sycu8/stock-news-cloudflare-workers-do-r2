import type { DailyReport, Env, StoredArticle } from '../types';
import { collectEvidence, validateClaims, evidenceReportText, FACT_GATE_VERSION, type EvidenceClaim } from './fact-gate';
import { sha256Hex } from '../utils/sha256';
export const PUBLICATION_PREFIX='publication:evidence-v1:';
export interface CheckedPublication { gateVersion: typeof FACT_GATE_VERSION; inputHash:string; publishedAt:string; report:DailyReport; claims:EvidenceClaim[]; }
export interface PublicationCandidate { changed:boolean; publication:CheckedPublication|null; report:DailyReport; reason:string; }
export const emptyEvidenceReport=(date:string):DailyReport=>({reportDate:date,overviewVi:'Chưa có đủ nguồn tin có thời điểm hợp lệ để xuất bản bản tổng hợp.',outlookVi:'Chưa công bố kịch bản: cần dữ liệu đã đối chiếu và điều kiện kiểm chứng.',assumptionsVi:'Thông tin nguồn là phát biểu được dẫn lại, không phải xác nhận độc lập. Không suy ra giá mục tiêu hoặc quan hệ nhân quả từ tiêu đề.',articleCount:0});
export async function loadCheckedPublication(env:Env,date:string):Promise<CheckedPublication|null>{
 const raw=await env.CACHE.get(PUBLICATION_PREFIX+date,'json') as CheckedPublication|null;
 if(!raw||raw.gateVersion!==FACT_GATE_VERSION||raw.report?.reportDate!==date||!Array.isArray(raw.claims)||!raw.claims.length||!Number.isFinite(Date.parse(raw.publishedAt))||typeof raw.inputHash!=='string')return null;
 if(raw.claims.some(c=>!c||!c.evidence||typeof c.evidence.id!=='string'||typeof c.evidence.quote!=='string'||typeof c.evidence.publisher!=='string'||typeof c.evidence.url!=='string'))return null;
 const gate=validateClaims(raw.claims.map(c=>({kind:c.kind,sourceId:c.evidence?.id,quote:c.evidence?.quote})),raw.claims.map(c=>c.evidence));
 if(!gate.accepted||raw.report.overviewVi!==evidenceReportText(gate.claims))return null;
 return raw;
}
/** Deterministic publication slice: changes in evidence, not a clock tick, trigger a new edition. */
export async function prepareEvidencePublication(env:Env,date:string,articles:StoredArticle[],nowMs=Date.now()):Promise<PublicationCandidate>{
 const previous=await loadCheckedPublication(env,date);
 const all=await collectEvidence(articles,nowMs);
 const evidence=all.slice(0,8);
 const inputHash=await sha256Hex(JSON.stringify([FACT_GATE_VERSION,...evidence.map(e=>e.id)]));
 if(previous?.inputHash===inputHash)return {changed:false,publication:previous,report:previous.report,reason:'unchanged_evidence'};
 const gate=validateClaims(evidence.map(e=>({kind:'UNVERIFIED_INFORMATION',sourceId:e.id,quote:e.quote})),evidence);
 if(!gate.accepted)return {changed:false,publication:previous,report:previous?.report??emptyEvidenceReport(date),reason:previous?'rejected_keep_last_checked':'insufficient_evidence'};
 const publication:CheckedPublication={gateVersion:FACT_GATE_VERSION,inputHash,publishedAt:new Date(nowMs).toISOString(),claims:gate.claims,report:{...emptyEvidenceReport(date),overviewVi:evidenceReportText(gate.claims),articleCount:evidence.length,evidence:gate.claims,publicationAt:new Date(nowMs).toISOString(),verificationStatus:"source-linked"}};
 return {changed:true,publication,report:publication.report,reason:'changed_evidence'};
}
export async function commitCheckedPublication(env:Env,p:CheckedPublication):Promise<void>{
 await env.CACHE.put(PUBLICATION_PREFIX+p.report.reportDate,JSON.stringify(p),{expirationTtl:60*60*24*14});
 console.log('content_publication',JSON.stringify({gate:FACT_GATE_VERSION,id:p.inputHash,claims:p.claims.length,aiRequests:0,reportDate:p.report.reportDate}));
}
