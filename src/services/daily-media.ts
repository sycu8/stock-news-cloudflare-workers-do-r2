import { buildArticleProvenance } from "./article-provenance";
import { XMLParser } from "fast-xml-parser";
import { MEDIA_SOURCES } from "../config/sources";
import { getArticleByUrl, getMediaItemsByDate, setArticleImageUrl, setArticleSummary, upsertArticle, upsertMediaItem } from "../db";
import type { Env, MediaItemRecord, NormalizedArticle, StoredArticle } from "../types";
import { formatCalendarDateVietnam } from "../utils/date";
import { stripHtml, truncate } from "../utils/text";
import { fetchAndExtractSource } from "./source-extract";
import { ensureOptimizedImageAsset } from "./image-cache";
import { pickRssItemImage } from "./rss-image";
import { isBrokenHostedImageUrl, persistArticleImageFromSource } from "./article-image";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true
});

interface FeedItem {
  title?: string;
  link?: string | { "@_href"?: string };
  pubDate?: string;
  published?: string;
  description?: string;
  summary?: string;
  "media:thumbnail"?: { "@_url"?: string } | Array<{ "@_url"?: string }>;
  thumbnail?: { "@_url"?: string };
}

export async function refreshDailyMedia(env: Env, reportDate: string, articles: StoredArticle[]): Promise<void> {
  const collected = await fetchMediaSourcesForDate(reportDate);

  // Fallback briefs from hot articles only if the dedicated brief feeds do not provide enough items.
  const derivedBriefs = articles.slice(0, 6).map<MediaItemRecord>((article) => ({
    kind: "news_image",
    sourceId: `derived-brief-${article.sourceId}`,
    sourceName: `${article.sourceName} (tóm tắt)`,
    title: article.title,
    url: article.url,
    publishedAt: article.publishedAt,
    publisherId: article.publisherId,
    sourcePublishedAt: article.sourcePublishedAt,
    observedAt: article.observedAt,
    timestampStatus: article.timestampStatus,
    rawPublishedAt: article.rawPublishedAt,
    reportDate,
    summaryVi: article.summaryVi ?? article.snippet,
    imageUrl: article.imageUrl ?? null
  }));

  const dedicatedBriefs = collected.filter((item) => item.sourceId.startsWith("vietstock-brief-"));
  const finalItems = dedicatedBriefs.length >= 4 ? collected : [...collected, ...derivedBriefs];

  // Enrich images for brief/media cards by crawling the source article page.
  for (const item of finalItems) {
    const needsImage = !item.imageUrl || isBrokenHostedImageUrl(item.imageUrl);
    if (needsImage) {
      const extracted = await fetchAndExtractSource(item.url);
      if (extracted?.imageUrl) {
        item.imageUrl =
          (await ensureOptimizedImageAsset({
            env,
            sourceUrl: extracted.imageUrl,
            namespace: "media-thumb"
          })) ?? extracted.imageUrl;
      }
    } else {
      const existingUrl = item.imageUrl;
      if (existingUrl && /^https?:\/\//i.test(existingUrl) && !existingUrl.startsWith("/assets/")) {
        item.imageUrl =
          (await ensureOptimizedImageAsset({
            env,
            sourceUrl: existingUrl,
            namespace: "media-thumb"
          })) ?? existingUrl;
      }
    }
    await upsertMediaItem(env.DB, item);
  }

  await syncVietstockMediaItemsIntoArticles(env.DB, finalItems);
  await syncMediaImagesIntoArticles(env, finalItems);
}

/** Copy crawled media thumbnails onto matching rows in articles (e.g. CNBC RSS → article card). */
export async function syncMediaImagesIntoArticles(env: Env, items: MediaItemRecord[]): Promise<number> {
  let updated = 0;
  for (const item of items) {
    const saved = await getArticleByUrl(env.DB, item.url);
    if (!saved) continue;
    const needsImage =
      !saved.imageUrl || saved.imageUrl.trim().length === 0 || isBrokenHostedImageUrl(saved.imageUrl);
    if (!needsImage) continue;

    if (item.imageUrl?.trim() && !isBrokenHostedImageUrl(item.imageUrl)) {
      await setArticleImageUrl(env.DB, saved.id, item.imageUrl.trim());
      updated += 1;
      continue;
    }

    const crawled = await persistArticleImageFromSource({
      env,
      articleId: saved.id,
      articleUrl: saved.url,
      currentImageUrl: saved.imageUrl,
      namespace: "article-thumb"
    });
    if (crawled) updated += 1;
  }
  return updated;
}

/** Đưa tin từ RSS media (URL gốc .vn) vào bảng articles để có trang /tin/... và AI phân tích giống bài RSS chính. */
export async function syncVietstockMediaItemsIntoArticles(db: D1Database, items: MediaItemRecord[]): Promise<number> {
  let insertedOrUpdated = 0;
  for (const item of items) {
    if (!isVietnameseNewsOriginUrl(item.url)) continue;
    const snippet = item.summaryVi?.trim() ? item.summaryVi.trim() : item.title;
    const row: NormalizedArticle = {
      sourceId: item.sourceId,
      sourceName: item.sourceName,
      title: item.title,
      url: item.url,
      publishedAt: item.publishedAt,
      publisherId: item.publisherId,
      sourcePublishedAt: item.sourcePublishedAt,
      observedAt: item.observedAt,
      timestampStatus: item.timestampStatus,
      rawPublishedAt: item.rawPublishedAt,
      snippet,
      contentLimited: false
    };
    await upsertArticle(db, row);
    insertedOrUpdated += 1;
    const saved = await getArticleByUrl(db, item.url);
    if (!saved) continue;
    if (item.summaryVi?.trim() && (!saved.summaryVi || saved.summaryVi.trim().length === 0)) {
      await setArticleSummary(db, saved.id, item.summaryVi.trim());
    }
    if (item.imageUrl?.trim() && (!saved.imageUrl || saved.imageUrl.trim().length === 0)) {
      await setArticleImageUrl(db, saved.id, item.imageUrl.trim());
    }
  }
  return insertedOrUpdated;
}

function isVietnameseNewsOriginUrl(url: string): boolean {
  try {
    const u = url.trim().replace(/^\/\//u, "https:");
    const host = new URL(u).hostname.replace(/^www\./i, "").toLowerCase();
    if (host.includes("youtube.com") || host.includes("youtu.be")) return false;
    return host.endsWith(".vn") || host === "vietnam.vn";
  } catch {
    return false;
  }
}

export async function loadDailyMedia(env: Env, reportDate: string): Promise<MediaItemRecord[]> {
  return getMediaItemsByDate(env.DB, reportDate, 12);
}

async function fetchMediaSourcesForDate(reportDate: string): Promise<MediaItemRecord[]> {
  const results = await Promise.all(
    MEDIA_SOURCES.map(async (source) => {
      try {
        const resp = await fetch(source.url, {
          headers: {
            "User-Agent": "vn-market-daily-worker/1.0 (+Cloudflare Worker)",
            Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8"
          }
        });
        if (!resp.ok) {
          return [];
        }
        const xml = await resp.text();
        const parsed = parser.parse(xml);
        const items = normalizeFeedItems(parsed);
        return items
          .map((item) => normalizeMediaItem(source.id, source.name, source.type, reportDate, item))
          .filter((item): item is MediaItemRecord => item !== null)
          .filter((item) => formatCalendarDateVietnam(item.publishedAt) === reportDate)
          .slice(0, 8);
      } catch {
        return [];
      }
    })
  );
  return results.flat();
}

function normalizeFeedItems(parsed: unknown): FeedItem[] {
  const anyParsed = parsed as Record<string, unknown>;
  const rssChannel = (anyParsed?.rss as Record<string, unknown> | undefined)?.channel as
    | Record<string, unknown>
    | undefined;
  const atomFeed = anyParsed?.feed as Record<string, unknown> | undefined;
  const items = (rssChannel?.item ?? atomFeed?.entry) as FeedItem[] | FeedItem | undefined;
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

export function normalizeMediaItem(
  sourceId: string,
  sourceName: string,
  type: "rss" | "youtube",
  reportDate: string,
  item: FeedItem
): MediaItemRecord | null {
  const title = truncate(stripHtml(item.title ?? ""), 220);
  const url = pickLink(item);
  if (!title || !url) return null;
  const provenance = buildArticleProvenance(url, item.pubDate ?? item.published);
  const summary = truncate(stripHtml(item.description ?? item.summary ?? title), 300);
  return {
    kind: type === "youtube" ? "youtube" : "news_image",
    sourceId,
    sourceName,
    title,
    url,
    publishedAt: provenance.sourcePublishedAt ?? provenance.observedAt!,
    ...provenance,
    reportDate,
    summaryVi: summary,
    imageUrl: pickRssItemImage(item, item.description ?? item.summary ?? "")
  };
}

function pickLink(item: FeedItem): string {
  if (typeof item.link === "string") return item.link.trim();
  if (typeof item.link === "object" && item.link?.["@_href"]) return item.link["@_href"].trim();
  return "";
}
