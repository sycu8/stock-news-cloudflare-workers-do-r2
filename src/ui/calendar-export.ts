import type { MarketCalendarEvent } from "../services/market-calendar";

const escapeText = (text: string): string => text.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

// RFC 5545: fold by UTF-8 octets without splitting a Vietnamese character.
function fold(line: string): string {
  let result = "", bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 75) { result += "\r\n "; bytes = 1; }
    result += char; bytes += size;
  }
  return result;
}

export function calendarDates(date: string): { start: string; end: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const value = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== date) return null;
  value.setUTCDate(value.getUTCDate() + 1);
  return { start: date.replace(/-/g, ""), end: value.toISOString().slice(0, 10).replace(/-/g, "") };
}

function description(event: MarketCalendarEvent): string {
  const source = event.sourceUrl && /^https?:\/\//i.test(event.sourceUrl) ? event.sourceUrl : "";
  return `Nguồn: ${event.sourceName || "Hệ thống — lịch ước tính"}${source ? `\n${source}` : ""}\nNgày tham khảo; hãy kiểm tra thông báo chính thức trước khi sử dụng.\nBản lưu một lần, không tự cập nhật.\nhttps://vietstock.info/calendar`;
}

export function calendarIcs(event: MarketCalendarEvent, generatedAt = new Date()): string | null {
  const dates = calendarDates(event.date);
  if (!dates) return null;
  const identity = [event.type, event.date, event.sourceUrl || "", event.title].join("|");
  const uid = Array.from(new TextEncoder().encode(identity), b => b.toString(16).padStart(2, "0")).join("");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VietStock Intelligence//Market Calendar//VI", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${uid}@vietstock.info`, `DTSTAMP:${generatedAt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;VALUE=DATE:${dates.start}`, `DTEND;VALUE=DATE:${dates.end}`,
    `SUMMARY:${escapeText(event.title)}`, `DESCRIPTION:${escapeText(description(event))}`, "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR"
  ].map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(event: MarketCalendarEvent): string | null {
  const dates = calendarDates(event.date);
  if (!dates) return null;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: event.title, dates: `${dates.start}/${dates.end}`, details: description(event), ctz: "Asia/Ho_Chi_Minh" })}`;
}

// Both choices stay available without JavaScript or when detection is wrong.
export const calendarDeviceScript = `<script>(function(){
  var android = /android/i.test(navigator.userAgent);
  var apple = /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(navigator.userAgent);
  document.querySelectorAll('.calendarActions').forEach(function(group){
    var selected = group.querySelector(android ? '.calendarGoogle' : '.calendarIcs');
    if(selected){selected.classList.add('calendarPreferred');group.prepend(selected);}
    var file = group.querySelector('.calendarIcs');
    if(file && apple) file.textContent = 'Tải lịch Apple (.ics)';
  });
})();</script>`;
