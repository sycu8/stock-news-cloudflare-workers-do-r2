import type { EvidenceClaim } from '../services/fact-gate';
import { formatVietnamDateTimeDisplay } from '../utils/date';

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeNewsUrl(value: string): boolean {
  try { const u = new URL(value); return /^https?:$/.test(u.protocol) && !u.username && !u.password; } catch { return false; }
}
export function briefReadingList(claims: EvidenceClaim[]): { html: string; urls: Set<string> } {
  const urls = new Set<string>();
  const items = claims.filter(c => {
    const e = c?.evidence;
    if (!e || !safeNewsUrl(e.url) || !e.title?.trim() || urls.has(e.url)) return false;
    urls.add(e.url); return true;
  });
  const time = (s: string) => Number.isFinite(Date.parse(s)) ? escape(formatVietnamDateTimeDisplay(s)) : 'Chưa xác minh';
  return { urls, html: items.length ? `<ol class="briefStories">${items.map(({evidence:e}, i) => `<li class="briefStory">
    <span class="briefNumber" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div class="briefStoryBody">
    <h3><a class="briefStoryLink" href="/article?u=${escape(encodeURIComponent(e.url))}">${escape(e.title)}<span class="briefRead">Đọc tin <span aria-hidden="true">→</span></span></a></h3>
    <div class="briefStoryMeta"><a href="${escape(e.url)}" target="_blank" rel="noopener noreferrer" aria-label="Đọc nguồn gốc: ${escape(e.title)} (mở tab mới)">${escape(e.publisher)} <span aria-hidden="true">↗</span></a><span>Nguồn đăng: ${time(e.sourceAt)}</span></div>
    <details class="briefSource"><summary>Thông tin nguồn</summary><p>Ghi nhận: ${time(e.observedAt)} (UTC+7). Tiêu đề dẫn nguyên văn từ nguồn; chưa được xác nhận độc lập.</p></details>
    </div></li>`).join('')}</ol>` : '' };
}

export const briefReadingStyles = `
.briefStories{list-style:none;margin:0;padding:0}.briefStory{display:grid;grid-template-columns:32px minmax(0,1fr);gap:16px;padding:24px 0;border-top:1px solid var(--border)}.briefStory:last-child{padding-bottom:4px}.briefNumber{color:var(--primary);font-size:14px;font-weight:600;line-height:28px;font-variant-numeric:tabular-nums}.briefStoryBody{min-width:0}.productPage .briefStory h3{margin:0;font-size:19px;line-height:1.6;letter-spacing:-.2px}.briefStoryLink{display:block;color:var(--text);text-decoration:none;overflow-wrap:anywhere}.briefStoryLink:hover{color:var(--primary)}.briefStoryLink:hover .briefRead{text-decoration:underline}.briefRead{display:block;font-size:13px;font-weight:600;color:var(--primary);letter-spacing:0;margin-top:8px}.briefStoryMeta{display:flex;align-items:center;flex-wrap:wrap;gap:0 16px;margin-top:8px;font-size:12px;line-height:1.7;color:var(--muted)}.briefStoryMeta a{display:inline-flex;align-items:center;min-height:44px;color:var(--muted);text-underline-offset:4px;overflow-wrap:anywhere}.briefSource{font-size:12px;color:var(--muted);line-height:1.75}.briefSource summary{display:flex;align-items:center;min-height:44px;cursor:pointer;width:fit-content;text-decoration:underline;text-underline-offset:4px}.briefSource p{margin:0 0 8px}.briefIntro{margin:-8px 0 20px;font-size:14px;line-height:1.75;color:var(--muted)}.briefArchive{display:flex;align-items:center;min-height:44px;color:var(--primary);font-size:14px;font-weight:600}.briefStory a:focus-visible,.briefSource summary:focus-visible{outline:2px solid var(--primary);outline-offset:4px;border-radius:4px}
@media(max-width:700px){.briefStory{grid-template-columns:24px minmax(0,1fr);gap:10px;padding:20px 0}.productPage .briefStory h3{font-size:17px;line-height:1.65}.briefNumber{font-size:12px}.briefStoryMeta{display:block;margin-top:4px}.briefStoryMeta span{display:block}.briefStoryMeta a span{display:inline}.briefIntro{font-size:13px}}
`;
