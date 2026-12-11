import type { DailyReport, Env, StoredArticle } from '../types';
import { collectEvidence, validateClaims, evidenceReportText } from './fact-gate';
import { emptyEvidenceReport } from './content-engine';

const unavailable='Chưa đủ bằng chứng có thời điểm hợp lệ để tạo tóm tắt. Vui lòng đọc tài liệu nguồn.';
/** V2.1 safety baseline: intact attributed excerpts; no unchecked generated financial prose. */
export async function summarizeArticle(article:StoredArticle,_env:Env):Promise<string>{
 const evidence=await collectEvidence([article]);
 const gate=validateClaims(evidence.map(e=>({kind:'UNVERIFIED_INFORMATION',sourceId:e.id,quote:e.quote})),evidence);
 return gate.accepted?evidenceReportText(gate.claims):unavailable;
}
export async function summarizeArticleFromSource(article:StoredArticle,_sourceText:string,env:Env):Promise<string>{
 // Free-form downloaded text has not passed evidence review; it cannot authorize new financial claims.
 return summarizeArticle(article,env);
}
export async function summarizeDailyOverview(reportDate:string,articles:StoredArticle[],_env:Env):Promise<DailyReport>{
 const evidence=(await collectEvidence(articles)).slice(0,8);
 const gate=validateClaims(evidence.map(e=>({kind:'UNVERIFIED_INFORMATION',sourceId:e.id,quote:e.quote})),evidence);
 return gate.accepted?{...emptyEvidenceReport(reportDate),overviewVi:evidenceReportText(gate.claims),articleCount:evidence.length}:emptyEvidenceReport(reportDate);
}
export async function summarizeMorningExecutiveBrief(date:string,_report:DailyReport,articles:StoredArticle[],env:Env):Promise<string>{
 return (await summarizeDailyOverview(date,articles,env)).overviewVi;
}
export async function explainNewsImpact(article:Pick<StoredArticle,'title'|'sourceName'|'snippet'|'summaryVi'|'url'> & Partial<StoredArticle>,env:Env,_context?:string):Promise<string>{
 const text=await summarizeArticle(article as StoredArticle,env);
 return `${text}\n\nGiới hạn diễn giải\nChưa có bằng chứng đã kiểm chứng để kết luận tác động đến giá hoặc dự báo lợi nhuận. Thông tin được dẫn lại từ nguồn; không phải xác nhận độc lập.`;
}
