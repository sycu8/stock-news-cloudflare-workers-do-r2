import { publisherIdForUrl } from "./article-provenance";
import type { StoredArticle } from "../types";

export type ConfirmationLevel = "confirmed" | "single" | "breaking" | "reported";

export interface ClusteredArticle extends StoredArticle {
  sourceCount: number;
  sourceNames: string[];
  confirmationLevel: ConfirmationLevel;
  confirmationLabel: string;
}

export function collapseDuplicateNews(articles: StoredArticle[]): ClusteredArticle[] {
  const groups = new Map<string, StoredArticle[]>();
  for (const a of articles) {
    const key = clusterKey(a.title, a.publishedAt);
    const current = groups.get(key) ?? [];
    current.push(a);
    groups.set(key, current);
  }

  const merged: ClusteredArticle[] = [];
  for (const [, list] of groups) {
    list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    const lead = list[0]!;
    const sourceNames = Array.from(new Set(list.map((x) => publisherIdForUrl(x.url)))).sort();
    const sourceCount = sourceNames.length;
    const confirmationLevel = toConfirmationLevel(sourceCount);
    merged.push({
      ...lead,
      sourceCount,
      sourceNames,
      confirmationLevel,
      confirmationLabel: toConfirmationLabel(sourceCount, confirmationLevel)
    });
  }

  return merged.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

function toConfirmationLevel(sourceCount: number): ConfirmationLevel {
  return sourceCount <= 1 ? "single" : "reported";
}

function toConfirmationLabel(sourceCount: number, _level: ConfirmationLevel): string {
  return sourceCount <= 1 ? "Một nhà xuất bản đề cập" : `${sourceCount} nhà xuất bản đề cập · Chưa kiểm chứng độc lập`;
}

export function buildClusterKeyForArticle(title: string, publishedAt: string): string {
  return clusterKey(title, publishedAt);
}

function clusterKey(title: string, publishedAt: string): string {
  const dateHour = publishedAt.slice(0, 13);
  const normalized = normalizeTitle(title)
    .split(" ")
    .filter(Boolean)
    .slice(0, 10)
    .join(" ");
  return `${dateHour}::${normalized}`;
}

function normalizeTitle(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
