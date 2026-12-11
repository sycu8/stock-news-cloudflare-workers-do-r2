import { productHeader, productStyles, productFooter } from "./product-shell";
import { calendarIcs, googleCalendarUrl, calendarDeviceScript } from "./calendar-export";
import type { CalendarEventType, MarketCalendarEvent } from "../services/market-calendar";
import { formatVietnamDateDisplay } from "../utils/date";
import { themeAppearanceSwitcher, themeFontLinks, themeSemanticVariablesBlock, type Appearance } from "./theme";

const TYPE_LABEL: Record<CalendarEventType, string> = {
  dividend: "Chia cổ tức",
  agm: "Họp ĐHCĐ",
  earnings: "Ngày công bố KQKD",
  etf_review: "Rà soát danh mục ETF",
  derivatives_expiry: "Đáo hạn phái sinh"
};

export function renderCalendarPage(events: MarketCalendarEvent[], reportDate: string, appearance: Appearance = "light"): string {
  const items = events
    .map((ev) => {
      const badge = TYPE_LABEL[ev.type] ?? ev.type;
      const ics = calendarIcs(ev);
      const google = googleCalendarUrl(ev);
      const saveActions = ics && google ? `<div class="calendarSave"><p class="calendarSaveLabel">Lưu vào lịch · Cả ngày</p><div class="calendarActions" role="group" aria-label="Lưu sự kiện: ${escapeAttr(ev.title)}"><a class="calendarIcs" download="vietstock-${escapeAttr(ev.date)}-${escapeAttr(ev.type)}.ics" href="data:text/calendar;charset=utf-8,${escapeAttr(encodeURIComponent(ics))}">Tải lịch (.ics)</a><a class="calendarGoogle" href="${escapeAttr(google)}" target="_blank" rel="noopener noreferrer">Google Calendar ↗</a></div></div>` : '<p class="meta">Chưa có ngày hợp lệ để lưu lịch.</p>';
      const source = ev.sourceUrl
        ? `<a href="${escapeAttr(ev.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ev.sourceName ?? "Nguồn tin")}</a>`
        : '<span class="muted">Hệ thống</span>';
      return `<article class="eventCard">
        <div class="eventTop">
          <span class="typeBadge">${escapeHtml(badge)}</span>
          <span class="conf ${ev.confidence}">${ev.confidence === "high" ? "Độ tin cậy: Cao" : "Độ tin cậy: Vừa"}</span>
        </div>
        <h3>${escapeHtml(ev.title)}</h3>
        <p class="meta">${escapeHtml(formatVietnamDateDisplay(`${ev.date}T00:00:00.000Z`))}</p>
        <p class="meta">Nguồn: ${source}</p>
        ${saveActions}
      </article>`;
    })
    .join("");
  const calNext = `/calendar?date=${encodeURIComponent(reportDate)}`;
  const sw = themeAppearanceSwitcher(appearance, calNext);

  return `<!doctype html><html lang="vi" data-theme="${appearance}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Lịch thị trường</title>
  <meta name="description" content="Lịch sự kiện thị trường chứng khoán: cổ tức, ĐHCĐ, KQKD, ETF review và đáo hạn phái sinh." />
  ${themeFontLinks()}
  <style>
    ${themeSemanticVariablesBlock()}
    .calTop{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:10px}
    .wrap{max-width:980px;margin:0 auto;padding:16px}
    .card,.eventCard{background:var(--surface);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow)}
    .card{padding:14px;margin-bottom:12px}
    .list{display:grid;gap:10px}
    .eventCard{padding:12px}
    .eventTop{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .typeBadge{display:inline-flex;padding:4px 9px;border-radius:999px;background:rgba(21,94,239,.1);border:1px solid rgba(21,94,239,.25);font-size:.8rem;font-weight:700}
    .conf{font-size:.76rem;padding:3px 8px;border-radius:999px;border:1px solid var(--border);color:var(--muted)}
    .conf.high{background:#ecfdf3;color:#027a48;border-color:#abefc6}
    .meta{color:var(--muted);font-size:.9rem}
    a{color:var(--primary);text-decoration:none}
    a:hover{text-decoration:underline}
    button,a,input,select{min-height:var(--control-h);min-width:var(--control-h)}
    h3{margin:8px 0}
  ${productStyles}
    .calendarSave{margin-top:auto;padding-top:20px;border-top:1px solid var(--border)}
    .calendarSaveLabel{font-size:13px;color:var(--muted);margin:0 0 10px}
    .calendarActions{display:flex;flex-wrap:wrap;gap:10px}
    .calendarActions a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 14px;border:1px solid var(--border);border-radius:10px;font-size:14px;font-weight:600;line-height:1.5;text-align:center;box-sizing:border-box;color:var(--text);background:var(--surface2)}
    .calendarActions a:hover{border-color:var(--primary)}
    .calendarActions a:focus-visible{outline:2px solid var(--primary);outline-offset:3px}
    .calendarActions .calendarPreferred{border-color:var(--primary);color:var(--primary)}
    .calendarPage .eventCard{display:flex;flex-direction:column;min-width:0}
    .calendarHelp{max-width:75ch;line-height:1.7}
    @media(max-width:480px){.calendarActions{flex-direction:column}.calendarActions a{width:100%}.calendarPage .eventTop{flex-wrap:wrap}}
  </style></head><body class="appBody productPage calendarPage">${productHeader("calendar",appearance)}<main class="wrap" id="main-content">
    <section class="card">
      <div class="calTop"><p style="margin:0"><a href="/">← Trang chủ</a></p>${sw}</div>
      <h1>Lịch sự kiện thị trường</h1>
      <p class="meta">Sắp xếp theo thời gian diễn biến. Mốc tham chiếu ngày dữ liệu: ${escapeHtml(reportDate)}.</p>
      <p class="meta">Bao gồm: Chia cổ tức, Họp ĐHCĐ, Ngày công bố KQKD, Rà soát danh mục ETF, Đáo hạn phái sinh.</p>
      <details class="meta calendarHelp"><summary>Cách lưu lịch trên thiết bị của bạn</summary><p>Chọn Google Calendar hoặc tải file .ics cho Apple Calendar, Outlook và ứng dụng hỗ trợ. Thiết bị gợi ý lựa chọn mặc định; bạn vẫn có thể đổi. Bản lưu không tự cập nhật.</p><p>Trên iPhone/iPad, nếu file chỉ hiện bản xem trước, hãy mở file đính kèm qua Mail để thêm vào Lịch.</p></details>
    </section>
    <section class="list">${items || '<div class="card"><p class="meta">Chưa có sự kiện phù hợp trong khung thời gian này.</p></div>'}</section>
  </main>${productFooter()}${calendarDeviceScript}</body></html>`;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(input: string): string {
  return escapeHtml(input);
}
