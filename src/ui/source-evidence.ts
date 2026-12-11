import type { EvidenceClaim } from '../services/fact-gate';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function renderEvidenceLinks(claims:EvidenceClaim[]):string {
 const valid=claims.filter(c=>c?.evidence&&/^https?:\/\//i.test(c.evidence.url)&&Number.isFinite(Date.parse(c.evidence.sourceAt))&&Number.isFinite(Date.parse(c.evidence.observedAt)));
 const time=(s:string)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(s));
 return valid.length?`<ol class="evidenceLinks" aria-label="Nguồn bằng chứng">${valid.map(c=>`<li><a href="${esc(c.evidence.url)}" target="_blank" rel="noopener noreferrer">${esc(c.evidence.publisher)} ↗</a><span>Nguồn đăng: ${time(c.evidence.sourceAt)} · Ghi nhận: ${time(c.evidence.observedAt)} (UTC+7)</span></li>`).join('')}</ol>`:'';
}
export const evidenceStyles='.evidenceLinks{padding:16px 16px 16px 36px;background:var(--surface2);border-radius:8px;font-size:13px;line-height:1.75}.evidenceLinks li{margin:8px 0}.evidenceLinks a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--primary)}.evidenceLinks span{display:block;color:var(--muted);overflow-wrap:anywhere}';
