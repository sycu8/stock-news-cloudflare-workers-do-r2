import { articleTimeLabel } from "../services/article-provenance";
import { buildArticleDetailHrefFromPublished } from "../services/article-routing";
import { productHeader, productStyles, productFooter, supportingPageStyles } from "./product-shell";
import {briefReadingList,briefReadingStyles,safeNewsUrl} from './brief-reading-list';
import {renderMarketBoard,marketBoardStyles} from './market-board';
import type { DailyReport, StoredArticle } from "../types";
import type { InvestorDailySnapshot } from "../services/investor-intel";
import type { MorningBrief } from "../services/morning-brief";
import type { ClusteredArticle } from "../services/news-cluster";
import { formatVietnamDateDisplay, formatVietnamDateTimeDisplay } from "../utils/date";
import { LOGO_URL } from "./brand";
import { themeAppearanceSwitcher, themeFontLinks, themeSemanticVariablesBlock, type Appearance } from "./theme";
import { LIVE_FEED_BAR_STYLES, renderLiveFeedBarHtml, renderLivePollScript, computeLivePollAnchor } from "./live-strip";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escAttr(s: string): string {
  return esc(s).replace(/'/g, "&#039;");
}

/** Query cho /portfolio — giữ ngày báo cáo + prefill ô mã */
export function portfolioDeskHref(reportDate: string, extras?: Record<string, string>): string {
  const p = new URLSearchParams();
  if (reportDate) p.set("date", reportDate);
  if (extras) {
    for (const [k, v] of Object.entries(extras)) {
      if (v) p.set(k, v);
    }
  }
  const qs = p.toString();
  return qs ? `/portfolio?${qs}` : "/portfolio";
}

type DeskNav = "hub" | "briefing" | "markets" | "portfolio" | "intel";

function deskShell(params: {
  title: string;
  nav: DeskNav;
  inner: string;
  subtitle?: string;
  appearance: Appearance;
  returnPath: string;
}): string {
  const { title, nav, inner, subtitle, appearance, returnPath } = params;
  const productNav = nav === "portfolio" || nav === "briefing" || nav === "markets" ? nav : "other";
  const nextPath = returnPath.startsWith("/") && !returnPath.startsWith("//") ? returnPath : "/desk";
  const sw = themeAppearanceSwitcher(appearance, nextPath);
  const link = (id: DeskNav, href: string, label: string) =>
    `<a class="deskNavItem ${nav === id ? "active" : ""}" href="${href}">${esc(label)}</a>`;
  return `<!DOCTYPE html>
<html lang="vi" data-theme="${appearance}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)} • Tổng quan</title>
  <meta name="description" content="Tổng quan tối ưu di động: điểm tin sáng, thị trường và danh mục theo dõi cá nhân hóa." />
  <link rel="icon" type="image/png" href="${LOGO_URL}" />
  ${themeFontLinks()}
  <style>
    ${themeSemanticVariablesBlock()}
    * { box-sizing: border-box; }
    body.appBody.deskBody {
      min-height: 100vh;
      background: var(--desk-hero-grad);
      -webkit-font-smoothing: antialiased;
    }
    .deskTop {
      position: sticky; top: 0; z-index: 50;
      backdrop-filter: blur(16px);
      background: color-mix(in srgb, var(--bg) 78%, transparent);
      border-bottom: 1px solid var(--border);
    }
    .deskTopInner {
      max-width: 1200px; margin: 0 auto; padding: 14px 20px;
      display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    }
    .deskBrand {
      display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--text);
    }
    .deskBrand img { width: 40px; height: 40px; border-radius: 10px; }
    .deskBrand h1 {
      font-family: Montserrat, Inter, system-ui, sans-serif; font-weight: 700; font-size: 1.35rem; margin: 0; letter-spacing: -0.02em;
    }
    .deskBrand span { font-size: .78rem; color: var(--muted); display: block; margin-top: 2px; }
    .deskNav { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .deskNavItem {
      padding: 8px 14px; border-radius: 999px; font-size: .82rem; font-weight: 600;
      color: var(--muted); text-decoration: none; border: 1px solid transparent;
    }
    button,a,input,select{min-height:var(--control-h);min-width:var(--control-h)}
    .deskNavItem:hover { color: var(--text); border-color: var(--border); }
    html[data-theme="dark"] .deskNavItem.active {
      color: #0a0a0a; background: linear-gradient(135deg, #fff, #e2e8f0); border-color: rgba(255,255,255,.35);
    }
    html[data-theme="light"] .deskNavItem.active {
      color: #0f172a; background: linear-gradient(135deg, #fff, #e2e8f0); border-color: color-mix(in srgb, var(--primary) 35%, var(--border));
    }
    .deskMain { max-width: 1200px; margin: 0 auto; padding: 22px 20px 48px; }
    .deskHero {
      margin-bottom: 22px;
    }
    .deskHero h2 {
      font-family: Montserrat, Inter, system-ui, sans-serif; font-weight: 700; font-size: clamp(1.5rem, 4vw, 2.1rem);
      margin: 0 0 8px; letter-spacing: -0.03em;
    }
    .deskHero p { margin: 0; color: var(--muted); max-width: 62ch; line-height: 1.55; font-size: .95rem; }
    .deskGrid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px;
    }
    .deskCard {
      background: color-mix(in srgb, var(--surface2) 92%, transparent); border: 1px solid var(--border); border-radius: 16px;
      padding: 16px 18px; box-shadow: var(--shadow);
    }
    .deskCard h3 { margin: 0 0 10px; font-size: .72rem; text-transform: uppercase; letter-spacing: .14em; color: var(--muted); font-weight: 600; }
    .deskCard .big { font-size: 2rem; font-weight: 700; font-variant-numeric: tabular-nums; }
    .deskCard .accent { color: var(--accent); }
    .deskCard .cyan { color: var(--cyan); }
    .deskList { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .deskList li { font-size: .88rem; color: color-mix(in srgb, var(--text) 82%, var(--muted)); line-height: 1.4; }
    .deskList a { color: var(--cyan); text-decoration: none; }
    .deskList a:hover { text-decoration: underline; }
    .meter {
      height: 10px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 22%, transparent); overflow: hidden; margin-top: 10px;
    }
    .meter > span {
      display: block; height: 100%;
      background: linear-gradient(90deg, var(--neg), var(--warning), var(--pos));
      border-radius: 999px;
    }
    .sectorRow { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: .86rem; }
    .sectorBar { flex: 1; height: 6px; border-radius: 99px; background: color-mix(in srgb, var(--muted) 18%, transparent); overflow: hidden; }
    .sectorBar > i { display: block; height: 100%; background: linear-gradient(90deg, var(--cyan), var(--accent)); border-radius: 99px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; padding: 10px 18px;
      border-radius: 12px; font-weight: 600; font-size: .88rem; border: 0; cursor: pointer;
      background: linear-gradient(135deg, #fff, #e2e8f0); color: #0f172a; text-decoration: none;
    }
    .btn.secondary { background: transparent; color: var(--text); border: 1px solid var(--border); }
    form.deskForm { display: grid; gap: 10px; margin-top: 12px; }
    form.deskForm input {
      width: 100%; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface2) 88%, var(--bg)); color: var(--text); font: inherit;
    }
    .pill { display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: .72rem; font-weight: 700; background: rgba(34,211,238,.15); color: var(--cyan); }
    .prose { color: color-mix(in srgb, var(--text) 88%, var(--muted)); line-height: 1.65; font-size: .92rem; }
    .prose p { margin: 0 0 12px; }
    ${LIVE_FEED_BAR_STYLES}
    .portfolioOnboarding {
      border: 1px solid color-mix(in srgb, var(--cyan) 40%, var(--border));
      background: color-mix(in srgb, var(--cyan) 10%, var(--surface2));
      margin-bottom: 16px;
    }
    .portfolioOnboarding > h3 {
      text-transform: none; letter-spacing: 0; font-size: 1.08rem; color: var(--text);
      margin: 0 0 12px;
    }
    .onboardingLead { margin: 0 0 12px; color: var(--muted); font-size: .9rem; line-height: 1.5; }
    .onboardingSteps { margin: 0; padding-left: 22px; color: color-mix(in srgb, var(--text) 92%, var(--muted)); line-height: 1.6; font-size: .9rem; }
    .onboardingSteps li { margin: 10px 0; }
    .onboardingSteps strong { color: var(--text); }
    .onboardingQuick { margin-top: 14px; font-size: .84rem; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
    .onboardingQuick span { font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; font-size: .72rem; color: var(--muted); width: 100%; }
    .onboardingChip {
      display: inline-flex; align-items: center; padding: 7px 12px; border-radius: 999px;
      border: 1px solid var(--border); background: color-mix(in srgb, var(--surface2) 94%, var(--bg));
      color: var(--cyan); font-weight: 600; font-size: .82rem; text-decoration: none;
    }
    .onboardingChip:hover { border-color: color-mix(in srgb, var(--cyan) 45%, var(--border)); color: var(--text); text-decoration: none; }
    .onboardingActions { margin-top: 18px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .portfolioFormAccent { outline: 2px solid color-mix(in srgb, var(--cyan) 35%, transparent); outline-offset: 2px; }
    ${productStyles}${nav === "hub" || nav === "intel" ? supportingPageStyles : ""}
  </style>
</head>
<body class="appBody deskBody ${productNav ? `productPage ${productNav}Page ${nav === "hub" || nav === "intel" ? "supportingPage" : ""}` : ""}">
  ${productNav ? productHeader(productNav,appearance) : `<header class="deskTop">
    <div class="deskTopInner">
      <a class="deskBrand" href="/desk">
        <img src="${LOGO_URL}" alt="" width="40" height="40" />
        <div><h1>Tổng quan StockNews</h1><span>${esc(subtitle ?? "Nhịp quyết định cho nhà đầu tư")}</span></div>
      </a>
      <nav class="deskNav" aria-label="Điều hướng bàn đầu tư">
        ${link("hub", "/desk", "Tổng quan")}
        ${link("briefing", "/briefing", "Điểm tin sáng")}
        ${link("markets", "/markets", "Thị trường")}
        ${link("portfolio", "/portfolio", "Danh mục")}
        <a class="deskNavItem" href="/">Bản tin</a>
        ${sw}
      </nav>
    </div>
  </header>`}
  <main class="deskMain" id="main-content">${inner}</main>${productNav ? productFooter() : ""}
</body>
</html>`;
}

export function renderInvestorHub(params: {
  reportDate: string;
  snap: InvestorDailySnapshot;
  report: DailyReport;
  appearance: Appearance;
}): string {
  const { reportDate, snap, report, appearance } = params;
  const fg = snap.fearGreed;
  const inner = `
    <div class="deskHero">
      <h1>Tổng quan thị trường</h1>
      <p>Một nơi để mở nhanh điểm tin sáng, tâm lý thị trường, luân chuyển ngành và tín hiệu dòng tiền ước lượng — trước khi bạn đọc chi tiết từng tin.</p>
    </div>
    <div class="deskGrid">
      <div class="deskCard">
        <h3>Fear &amp; Greed (VN)</h3>
        <div class="big accent">${fg.value}</div>
        <div style="color:var(--muted);font-size:.88rem;">${esc(fg.labelVi)}</div>
        <div class="meter" aria-hidden="true"><span style="width:${fg.value}%"></span></div>
        <p style="margin:12px 0 0;font-size:.8rem;color:var(--muted);">${esc(fg.detailVi)}</p>
        <a class="btn secondary" href="/markets" style="margin-top:14px;display:inline-flex;">Mở bảng thị trường</a>
      </div>
      <div class="deskCard">
        <h3>Tin hôm nay</h3>
        <div class="big cyan">${snap.articleCount}</div>
        <p style="color:var(--muted);font-size:.88rem;margin:8px 0 0;">${esc(formatVietnamDateDisplay(`${reportDate}T12:00:00+07:00`))}</p>
        <ul class="deskList" style="margin-top:14px;">
          ${snap.topHeadlines
            .slice(0, 4)
            .map(
              (h) =>
                `<li><span class="pill">${h.impact}</span> <a href="${escAttr(h.url)}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a></li>`
            )
            .join("")}
        </ul>
      </div>
      <div class="deskCard">
        <h3>Luân chuyển ngành</h3>
        <p style="color:var(--muted);font-size:.82rem;margin:0 0 10px;">Tổng hợp từ tiêu đề/tin (heuristic).</p>
        ${snap.sectors
          .slice(0, 5)
          .map(
            (s) => `<div class="sectorRow"><span style="min-width:108px;">${esc(s.labelVi)}</span><div class="sectorBar"><i style="width:${Math.min(
              100,
              s.sharePct * 3
            )}%"></i></div><span style="width:42px;text-align:right;color:var(--muted);">${s.sharePct}%</span></div>`
          )
          .join("")}
        <a class="btn secondary" href="/markets#sectors" style="margin-top:14px;display:inline-flex;">Chi tiết sector</a>
      </div>
      <div class="deskCard">
        <h3>Dòng tiền lớn (ước lượng)</h3>
        <p style="color:var(--muted);font-size:.82rem;margin:0 0 10px;">Top khối lượng HSX — không phải dữ liệu tick-by-tick.</p>
        <ul class="deskList">
          ${snap.smartMoney
            .slice(0, 6)
            .map((m) => `<li><strong>${esc(m.symbol)}</strong> · KL ${esc(m.volume)} · ${esc(m.ratioPct)}</li>`)
            .join("")}
        </ul>
        <a class="btn secondary" href="/markets#flow" style="margin-top:14px;display:inline-flex;">Mở tracker</a>
      </div>
    </div>
    <div style="margin-top:22px;display:flex;flex-wrap:wrap;gap:10px;">
      <a class="btn" href="/briefing">Xem đầy đủ điểm tin sáng</a>
      <a class="btn secondary" href="${escAttr(portfolioDeskHref(reportDate, { prefill: "VNM,FPT,HPG" }))}">Cá nhân hóa danh mục</a>
    </div>
    <div class="deskCard" style="margin-top:22px;">
      <h3>Tổng quan AI (trích)</h3>
      <div class="prose">${esc(report.overviewVi).slice(0, 520)}${report.overviewVi.length > 520 ? "…" : ""}</div>
    </div>
  `;
  return deskShell({ title: "Tổng quan", nav: "hub", inner, subtitle: formatVietnamDateDisplay(`${reportDate}T12:00:00+07:00`), appearance, returnPath: "/desk" });
}

function snapshotTime(value: string): string {
  return Number.isFinite(Date.parse(value)) ? formatVietnamDateTimeDisplay(value) : "Chưa xác minh thời điểm";
}

function sentimentCard(snap: InvestorDailySnapshot): string {
  if (snap.articleCount <= 0 || !Number.isFinite(snap.fearGreed.value)) return '<p class="emptyData">Chưa đủ dữ liệu để hiển thị chỉ số tâm lý.</p>';
  const value = Math.max(0, Math.min(100, snap.fearGreed.value));
  return `<div class="scoreRow"><div class="scoreValue">${value}<small> / 100</small></div><span class="scoreLabel">${esc(snap.fearGreed.labelVi)}</span></div><div class="scoreTrack" aria-hidden="true"><span style="width:${value}%"></span></div><div class="scoreEnds" aria-hidden="true"><span>Thận trọng</span><span>Tự tin</span></div><p class="dataNote">Ước lượng từ tin tức và biến động chỉ số; không phải tín hiệu mua/bán.</p>`;
}

export function renderMorningBriefing(params: {
  reportDate: string;
  report: DailyReport;
  snap: InvestorDailySnapshot;
  morningBrief?: MorningBrief | null;
  appearance: Appearance;
}): string {
  const {reportDate,report,snap,morningBrief,appearance} = params;
  const paragraphs = (value: string, fallback: string) => value.trim()
    ? value.split(/\n\n+/).filter(p=>p.trim()).map(p=>`<p class="briefParagraph">${esc(p.trim())}</p>`).join("")
    : `<p class="emptyData">${fallback}</p>`;
  const stories = briefReadingList(report.evidence?.length ? report.evidence : morningBrief?.evidence ?? []);
  const headlines = snap.topHeadlines.filter(h=>safeNewsUrl(h.url)&&!stories.urls.has(h.url)).slice(0,3).map(h=>`<li><a href="/article?u=${escAttr(encodeURIComponent(h.url))}">${esc(h.title)} →</a></li>`).join("");
  const publicationTime = report.publicationAt || morningBrief?.generatedAt;
  const leadText = morningBrief?.executiveBriefVi?.trim() || report.overviewVi.trim();
  const inner = `<div class="deskHero"><h1>Điểm tin sáng</h1><p>Những diễn biến cần đọc trước khi bắt đầu ngày mới.</p><p class="dataMeta">Ngày bản tin: ${esc(formatVietnamDateDisplay(`${reportDate}T12:00:00+07:00`))} · ${publicationTime ? `Xuất bản lúc ${esc(snapshotTime(publicationTime))} (UTC+7)` : 'Chưa xác minh thời điểm xuất bản'}</p></div>
  <style>${briefReadingStyles}</style><div class="briefLayout"><div class="briefMain">
    <section class="deskCard briefLead"><h2>Điểm chính hôm nay</h2><p class="briefIntro">${stories.html ? `${stories.urls.size} tin được dẫn nguồn · Chọn tiêu đề để đọc chi tiết.` : 'Tổng hợp nội dung trong ngày.'}</p>${stories.html || paragraphs(leadText,'Chưa có tổng quan cho ngày này.')}${morningBrief?.personalizedNoteVi ? `<p class="dataNote"><strong>Mã bạn theo dõi:</strong> ${esc(morningBrief.personalizedNoteVi)}</p>` : ''}</section>
    ${!stories.html && report.overviewVi.trim() && report.overviewVi.trim() !== leadText ? `<section class="deskCard briefSection"><h2>Bối cảnh trong ngày</h2>${paragraphs(report.overviewVi,'')}</section>` : ''}
  </div><aside class="briefAside"><section class="deskCard briefSection"><h2>Bản tin của bạn</h2><p class="briefIntro">Đọc tin theo ngày và đối chiếu tài liệu gốc trước khi đánh giá thị trường.</p><a class="briefArchive" href="/history">Lịch sử bản tin →</a><a class="briefArchive" href="/portfolio">Tin theo mã bạn theo dõi →</a><details class="dataDisclosure"><summary>Phương pháp &amp; giới hạn</summary><p>Tiêu đề được dẫn lại từ nguồn, không phải xác nhận độc lập hay khuyến nghị đầu tư. Thời gian hiển thị theo giờ Việt Nam (UTC+7).</p>${paragraphs(report.outlookVi,'')}${paragraphs(report.assumptionsVi,'')}<a class="briefArchive" href="/transparency">Xem phương pháp tổng hợp →</a></details></section>
    ${headlines ? `<section class="deskCard briefSection"><h2>Đọc thêm</h2><ul class="headlineList">${headlines}</ul></section>` : ''}
    <section class="deskCard briefSection"><h2>Tâm lý thị trường</h2>${sentimentCard(snap)}<p class="dataNote">Dữ liệu tổng hợp: ${esc(snapshotTime(snap.generatedAt))}</p><a class="btn secondary" href="/markets?date=${encodeURIComponent(reportDate)}" style="margin-top:20px">Xem thị trường →</a></section>
  </aside></div><p class="dataNote">Nội dung tham khảo, không phải khuyến nghị đầu tư.</p>`;
  return deskShell({title:"Điểm tin sáng",nav:"briefing",inner,appearance,returnPath:"/briefing"});
}

export function renderMarketsDesk(params: {reportDate: string; snap: InvestorDailySnapshot; appearance: Appearance; hsx?:import('../types').HSXMarketSnapshot|null; gold?:import('../types').GoldMarketSnapshot|null}): string {
  const {reportDate,snap,appearance}=params;
  const sectors=snap.sectors.map(s=>`<div class="sectorItem"><div class="sectorLabel"><span>${esc(s.labelVi)}</span><span>${s.count} tin · ${s.sharePct.toLocaleString("vi-VN",{maximumFractionDigits:1})}%</span></div><div class="sectorTrack" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,Number.isFinite(s.sharePct)?s.sharePct:0))}%"></span></div></div>`).join('');
  const flow=snap.smartMoney.map(m=>`<li class="flowItem"><strong>${esc(m.symbol)}</strong><span aria-label="Khối lượng ${escAttr(m.volume)}">${esc(m.volume)}</span><span aria-label="Tỷ lệ theo nguồn ${escAttr(m.ratioPct)}">${esc(m.ratioPct)}</span></li>`).join('');
  const inner=`<div class="deskHero"><h2>Bối cảnh thị trường Việt Nam</h2><p>Đọc tâm lý thị trường, mức độ xuất hiện ngành trong tin và hoạt động giao dịch.</p><p class="dataMeta">Ngày dữ liệu: ${esc(formatVietnamDateDisplay(`${reportDate}T12:00:00+07:00`))} · Bản tổng hợp tạo lúc ${esc(snapshotTime(snap.generatedAt))}</p></div>
  <div class="marketLayout"><section class="deskCard marketPanel marketOverview" id="fg"><div><h2>Tâm lý thị trường</h2>${sentimentCard(snap)}</div><div class="marketMethod"><h2>Hiểu chỉ số này</h2><p>${esc(snap.fearGreed.detailVi)}</p><p class="dataNote">Nguồn tính toán: ${snap.articleCount} tin trong bản tổng hợp${snap.fearGreed.inputs?.vn1wChangePct != null ? ' và biến động VN-Index.' : '. Chưa có biến động VN-Index để đối chiếu.'}</p>${snap.fearGreed.inputs ? `<details class="dataDisclosure"><summary>Xem phương pháp tính</summary><p>${esc(snap.fearGreed.inputs.methodology)}</p><p>Biến động VN-Index trong kỳ: ${snap.fearGreed.inputs.vn1wChangePct != null && Number.isFinite(snap.fearGreed.inputs.vn1wChangePct) ? snap.fearGreed.inputs.vn1wChangePct.toFixed(2)+'%' : 'Chưa có dữ liệu'}</p></details>` : ''}</div></section>
  <section class="deskCard marketPanel" id="sectors"><h2>Ngành được chú ý</h2><p class="dataNote">Tỷ trọng số tin theo ngành trong bản tổng hợp; không phản ánh tỷ trọng dòng tiền đầu tư.</p>${sectors || '<p class="emptyData">Chưa có dữ liệu phân nhóm ngành cho ngày này.</p>'}</section>
  <section class="deskCard marketPanel" id="flow"><h2>Mã giao dịch nổi bật</h2><p class="dataNote">Nguồn: HSX · Thời điểm dữ liệu nguồn chưa được xác minh. Không phải dữ liệu lệnh trực tiếp.</p>${flow ? `<div class="flowHead" aria-hidden="true"><span>Mã</span><span>Khối lượng</span><span>Tỷ lệ theo nguồn</span></div><ul class="flowList" aria-label="Mã, khối lượng và tỷ lệ theo nguồn">${flow}</ul>` : '<p class="emptyData">Chưa có dữ liệu khối lượng giao dịch. Không hiển thị số thay thế.</p>'}</section></div><p class="dataNote">Nội dung tham khảo, không phải khuyến nghị đầu tư.</p>`;
  return deskShell({title:"Thị trường",nav:"markets",inner:`<style>${marketBoardStyles}</style>${renderMarketBoard(appearance,params.hsx,params.gold)}${inner}`,appearance,returnPath:"/markets"});
}

export function renderPortfolioDesk(params: {
  reportDate: string;
  symbols: string[];
  total?: number;
  page?: number;
  pages?: number;
  articles: StoredArticle[];
  impactFn: (a: StoredArticle) => number;
  flash?: string;
  appearance: Appearance;
  showOnboarding?: boolean;
  /** Giá trị hiển thị trong ô nhập (đã có mã trong cookie hoặc prefill từ URL) */
  formInputValue: string;
  watchId?: string | null;
  cloudSynced?: boolean;
}): string {
  const { reportDate, symbols, articles, impactFn, flash, appearance, showOnboarding = false, formInputValue, watchId, cloudSynced } =
    params;
  const total = params.total ?? articles.length;
  const page = params.page ?? 1;
  const pages = params.pages ?? 1;
  const rows = articles
    .slice(0, 40)
    .map((a) => {
      const impact = impactFn(a);
      return `<tr><td><span class="pill">${impact}</span></td><td><a href="${escAttr(buildArticleDetailHrefFromPublished(a))}" style="color:var(--cyan);text-decoration:none;">${esc(
        a.title
      )}</a></td><td style="color:var(--muted);font-size:.82rem;">${esc(a.sourceName)}<br><span>${esc(articleTimeLabel(a))}</span></td></tr>`;
    })
    .join("");
  const dismissOnboardingHref = portfolioDeskHref(reportDate, { dismiss_onboarding: "1" });
  const prefillVN = portfolioDeskHref(reportDate, { prefill: "VNM,FPT,HPG" });
  const prefillBank = portfolioDeskHref(reportDate, { prefill: "VCB,CTG,BID" });
  const prefillDnse = portfolioDeskHref(reportDate, { prefill: "SSI,VND,HCM" });

  const onboardingBlock = showOnboarding
    ? `<div class="deskCard portfolioOnboarding">
        <h3>Bắt đầu với danh mục theo dõi</h3>
        <p class="onboardingLead">
          Theo dõi tối đa <strong>18 mã</strong> trong cookie trình duyệt (không đăng nhập). Hệ thống lọc tin khi tiêu đề hoặc tóm tắt có nhắc đến mã (theo từ, không phải khuyến nghị mua/bán).
        </p>
        <ol class="onboardingSteps">
          <li>Nhập mã vào ô bên dưới hoặc chọn một gợi ý nhanh để điền sẵn.</li>
          <li>Bấm <strong>Lưu &amp; lọc tin</strong> để lưu danh sách và cập nhật bảng tin.</li>
          <li>Chưa chọn mã thì trang hiển thị <strong>tất cả</strong> tin đã lưu (mặc định).</li>
        </ol>
        <div class="onboardingQuick">
          <span>Gợi ý nhanh</span>
          <a class="onboardingChip" href="${escAttr(prefillVN)}">VNM, FPT, HPG</a>
          <a class="onboardingChip" href="${escAttr(prefillBank)}">Nhóm NH: VCB, CTG, BID</a>
          <a class="onboardingChip" href="${escAttr(prefillDnse)}">Chứng khoán: SSI, VND, HCM</a>
        </div>
        <div class="onboardingActions">
          <a class="btn secondary" href="${escAttr(dismissOnboardingHref)}">Đã hiểu — ẩn hướng dẫn</a>
        </div>
      </div>`
    : "";

  const exportHref = symbols.length ? `/api/watchlist/export?symbols=${encodeURIComponent(symbols.join(","))}` : "";
  const cloudNote = watchId
    ? `<p style="color:var(--muted);font-size:.82rem;margin-top:8px;">${cloudSynced ? "Danh sách đã được đồng bộ." : "Danh sách đã được lưu trên trình duyệt này."}</p>`
    : "";

  const inner = `
    <div class="deskHero">
      <h1>Mã đang theo dõi</h1>
      <p>Tin tức dành cho những mã bạn quan tâm. Lưu tối đa 18 mã và cập nhật danh sách bất cứ lúc nào.</p>
    </div>
    ${onboardingBlock}
    ${flash ? `<div class="deskCard" style="border-color:rgba(34,211,238,.35);margin-bottom:14px;">${esc(flash)}</div>` : ""}
    <div class="deskGrid">
      <div class="deskCard watchEditor ${showOnboarding ? "portfolioFormAccent" : ""}" style="grid-column:1/-1;">
        <h3>Danh sách theo dõi</h3>
        <form class="deskForm" method="POST" action="/portfolio">
          <label for="watch-symbols" style="color:var(--muted);font-size:.82rem;">Nhập mã, cách nhau bởi dấu phẩy hoặc khoảng trắng (VD: VNM, FPT, HPG)</label>
          <input id="watch-symbols" name="symbols" type="text" value="${escAttr(formInputValue)}" placeholder="VNM, FPT, HPG" autocomplete="off" />
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button class="btn" type="submit">Lưu &amp; lọc tin</button>
            ${exportHref ? `<a class="btn secondary" href="${escAttr(exportHref)}" download="watchlist.csv">Xuất CSV</a>` : ""}
          </div>
        </form>
        <details class="csvImport"><summary>Nhập danh sách từ CSV</summary><form class="deskForm" method="POST" action="/portfolio/import" enctype="multipart/form-data" style="margin-top:8px;">
          <label for="watch-file" style="color:var(--muted);font-size:.82rem;">Nhập từ CSV (cột <code>symbol</code> hoặc một mã mỗi dòng)</label>
          <input id="watch-file" name="file" type="file" accept=".csv,text/csv,text/plain" />
          <button class="btn secondary" type="submit">Nhập CSV</button>
        </form>
        </details>${cloudNote}
      </div>
      <div class="deskCard watchFeed" style="grid-column:1/-1;">
        <h3>Tin phù hợp ${symbols.length ? `(${total} tin)` : "(chưa lọc — toàn bộ)"}</h3>
        <p style="color:var(--muted);font-size:.82rem;">${symbols.length ? `Đang lọc: ${esc(symbols.join(", "))} · ` : ""}Toàn bộ lịch sử tin đã lưu · Mới nhất trước · điểm hiển thị là ước lượng mức độ nổi bật, không phải khuyến nghị.</p>
        <div style="overflow:auto;margin-top:10px;">
          <table style="width:100%;border-collapse:collapse;font-size:.88rem;">
            <thead><tr style="text-align:left;color:var(--muted);font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;"><th style="padding:8px 6px;">Điểm</th><th style="padding:8px 6px;">Tiêu đề</th><th style="padding:8px 6px;">Nguồn</th></tr></thead>
            <tbody>${rows || `<tr><td colspan="3" style="padding:12px;color:var(--muted);">Không có tin nhắc đến mã đã chọn trong dữ liệu đã lưu. Thêm mã để mở rộng kết quả hoặc xóa danh sách để xem toàn bộ tin.</td></tr>`}</tbody>
          </table>
        </div>
        <nav aria-label="Phân trang tin theo dõi" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:20px;">
          ${page > 1 ? `<a class="btn secondary" href="/portfolio?page=${page-1}">← Trang trước</a>` : ""}
          <span>Trang ${page}/${pages} · ${total} tin</span>
          ${page < pages ? `<a class="btn secondary" href="/portfolio?page=${page+1}">Trang sau →</a>` : ""}
        </nav>
      </div>
    </div>
    ${renderLiveFeedBarHtml()}
    ${renderLivePollScript({
      reportDate,
      anchorPublishedAt: computeLivePollAnchor(articles),
      mode: "portfolio"
    })}
  `;
  return deskShell({ title: "Danh mục", nav: "portfolio", inner, appearance, returnPath: "/portfolio" });
}

export function renderIntelArchive(params: {
  dates: string[];
  clusters?: ClusteredArticle[];
  reportDate?: string;
  appearance: Appearance;
}): string {
  const { dates, clusters = [], reportDate, appearance } = params;
  const clusterRows = clusters
    .filter((c) => c.sourceCount >= 2)
    .slice(0, 24)
    .map(
      (c) =>
        `<li><span class="pill">${c.sourceCount} nguồn</span> <a href="${escAttr(c.url)}" target="_blank" rel="noopener noreferrer">${esc(
          c.title
        )}</a> <span style="color:var(--muted);font-size:.82rem;">${esc(c.confirmationLabel)}</span></li>`
    )
    .join("");
  const inner = `
    <div class="deskHero">
      <h1>Kho bản tin</h1>
      <p>Mở lại bản tin theo ngày để đối chiếu thông tin và diễn biến thị trường. Bạn cũng có thể tải dữ liệu phân tích của ngày đã lưu.</p>
    </div>
    ${
      clusterRows
        ? `<div class="deskCard" style="margin-bottom:18px;">
        <h3>Tin đa nguồn hôm nay${reportDate ? ` (${esc(reportDate)})` : ""}</h3>
        <p style="color:var(--muted);font-size:.86rem;">Gom nhóm tin trùng tiêu đề trong cùng giờ — heuristic, không phải xác nhận biên tập.</p>
        <ul class="deskList">${clusterRows}</ul>
      </div>`
        : ""
    }
    <div class="deskCard" style="max-width:720px;">
      <h3>Ngày đã lưu</h3>
      <ul class="deskList">
        ${dates.length
          ? dates
              .map(
                (d) =>
                  `<li><a href="/?date=${escAttr(d)}">Bản tin ${esc(d)}</a> · <a href="/api/intel/daily?date=${escAttr(d)}">Tải dữ liệu JSON</a></li>`
              )
              .join("")
          : `<li style="color:var(--muted);">Chưa có ngày được lưu. Hãy quay lại sau lần cập nhật tiếp theo.</li>`}
      </ul>
    </div>
  `;
  return deskShell({ title: "Kho bản tin", nav: "intel", inner, appearance, returnPath: "/intel" });
}
