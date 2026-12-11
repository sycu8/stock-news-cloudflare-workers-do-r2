import { formatVietnamDateTimeDisplay } from "../utils/date";

export type TimestampStatus = "source" | "missing" | "invalid" | "ambiguous" | "future" | "legacy";
export interface ArticleProvenance {
  publisherId: string;
  sourcePublishedAt: string | null;
  observedAt: string | null;
  timestampStatus: TimestampStatus;
  rawPublishedAt: string | null;
}

const PUBLISHERS = ["vietstock.vn", "cafef.vn", "vnexpress.net", "cnbc.com", "youtube.com", "hsx.vn"];

/** Publisher identity comes from URL boundaries, never the feed's display name. */
export function publisherIdForUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol)) return "unknown";
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    if (host === "youtu.be") return "youtube.com";
    return PUBLISHERS.find((domain) => host === domain || host.endsWith(`.${domain}`)) ?? host;
  } catch { return "unknown"; }
}

export function normalizeArticleTime(input: unknown, observedAt = new Date().toISOString()): Omit<ArticleProvenance, "publisherId"> {
  const observed = Date.parse(observedAt);
  if (!Number.isFinite(observed)) throw new Error("Invalid observation time");
  const raw = typeof input === "string" ? input.trim() : "";
  const base = { observedAt: new Date(observed).toISOString(), rawPublishedAt: raw ? raw.slice(0, 200) : null, sourcePublishedAt: null };
  if (!raw) return { ...base, timestampStatus: input == null || (typeof input === "string" && !input.trim()) ? "missing" : "invalid" };
  // Accept full ISO or RSS/RFC dates with an explicit offset; never use the host's timezone.
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(Z|[+-]\d{2}:?\d{2})$/i);
  const rfc = raw.match(/^(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})\s+\d{2}:\d{2}(?::\d{2})?\s+(GMT|UTC|[+-]\d{4})$/i);
  if (!iso && !rfc) return { ...base, timestampStatus: /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(raw) ? "ambiguous" : "invalid" };
  const year = Number(iso?.[1] ?? rfc?.[3]);
  const month = iso ? Number(iso[2]) : "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf(rfc![2]!.toLowerCase()) + 1;
  const day = Number(iso?.[3] ?? rfc?.[1]);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clock = raw.match(/(?:T|\s)(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!clock || Number(clock[1]) > 23 || Number(clock[2]) > 59 || Number(clock[3] ?? 0) > 59) return { ...base, timestampStatus: "invalid" };
  const value = Date.parse(raw);
  if (month < 1 || month > 12 || day < 1 || day > days || !Number.isFinite(value)) return { ...base, timestampStatus: "invalid" };
  if (value > observed + 5 * 60_000) return { ...base, timestampStatus: "future" };
  return { ...base, sourcePublishedAt: new Date(value).toISOString(), timestampStatus: "source" };
}

export function buildArticleProvenance(url: string, rawDate: unknown, observedAt?: string): ArticleProvenance {
  return { publisherId: publisherIdForUrl(url), ...normalizeArticleTime(rawDate, observedAt) };
}

/** Legacy publishedAt remains a routing/sorting anchor, not proof of publication. */
export function sourcePublicationTime(item: Partial<ArticleProvenance>): string | null {
  return item.timestampStatus === "source" && item.sourcePublishedAt && Number.isFinite(Date.parse(item.sourcePublishedAt))
    ? item.sourcePublishedAt : null;
}

export function articleTimeLabel(item: Partial<ArticleProvenance>): string {
  const published = sourcePublicationTime(item);
  if (published) return `Đăng lúc ${formatVietnamDateTimeDisplay(published)}`;
  const observed = item.observedAt && Number.isFinite(Date.parse(item.observedAt)) ? item.observedAt : null;
  return observed ? `Chưa rõ ngày đăng · Ghi nhận lúc ${formatVietnamDateTimeDisplay(observed)}` : "Chưa xác minh ngày đăng";
}
