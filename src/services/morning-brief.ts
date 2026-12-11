import type { DailyReport, Env, StoredArticle } from "../types";
import { filterArticlesForPortfolio } from "./portfolio-watchlist";
import { summarizeMorningExecutiveBrief } from "./summarizer";
import { loadCheckedPublication } from './content-engine';

const BRIEF_CACHE_PREFIX = "brief:morning:evidence-v1:";

export interface MorningBrief {
  reportDate: string;
  generatedAt: string;
  executiveBriefVi: string;
  personalizedNoteVi?: string;
  publicationId?: string;
  evidence?: import('./fact-gate').EvidenceClaim[];
}

export async function loadMorningBrief(env: Env, reportDate: string): Promise<MorningBrief | null> {
  const raw = await env.CACHE.get(`${BRIEF_CACHE_PREFIX}${reportDate}`, "json");
  if (!raw || typeof raw !== "object") return null;
  const b = raw as MorningBrief;
  if (!b.reportDate || typeof b.executiveBriefVi !== "string") return null;
  const publication=await loadCheckedPublication(env,reportDate);
  if (b.publicationId !== publication?.inputHash) return null;
  return { reportDate: b.reportDate, generatedAt: b.generatedAt, executiveBriefVi: b.executiveBriefVi,publicationId:b.publicationId,evidence:publication?.claims };
}

export async function persistMorningBrief(env: Env, brief: MorningBrief): Promise<void> {
  await env.CACHE.put(`${BRIEF_CACHE_PREFIX}${brief.reportDate}`, JSON.stringify({ reportDate: brief.reportDate, generatedAt: brief.generatedAt, executiveBriefVi: brief.executiveBriefVi,publicationId:brief.publicationId }), {
    expirationTtl: 60 * 60 * 24 * 14
  });
}

export function buildPersonalizedBriefNote(articles: StoredArticle[], watchSymbols: string[]): string | undefined {
  if (!watchSymbols.length) return undefined;
  const matched = filterArticlesForPortfolio(articles, watchSymbols).slice(0, 8);
  if (!matched.length) return undefined;
  const symList = watchSymbols.slice(0, 8).join(", ");
  const lines = matched.map((a) => `- ${a.title}`).join("\n");
  return `Góc nhìn danh mục (${symList}): có ${matched.length} tin nhắc mã theo dõi hôm nay, ví dụ:\n${lines}`;
}

export async function generateMorningBriefIfNeeded(
  env: Env,
  reportDate: string,
  report: DailyReport,
  articles: StoredArticle[],
  watchSymbols: string[] = []
): Promise<MorningBrief | null> {
  const existing = await loadMorningBrief(env, reportDate);
  if (existing) return existing;

  const publication=await loadCheckedPublication(env,reportDate);
  const executiveBriefVi = publication?.report.overviewVi ?? await summarizeMorningExecutiveBrief(reportDate, report, articles, env);
  const personalizedNoteVi = buildPersonalizedBriefNote(articles, watchSymbols);

  const brief: MorningBrief = {
    reportDate,
    generatedAt: new Date().toISOString(),
    executiveBriefVi,
    personalizedNoteVi,
    publicationId:publication?.inputHash,
    evidence:publication?.claims
  };
  if(publication)await persistMorningBrief(env, brief);
  return brief;
}
