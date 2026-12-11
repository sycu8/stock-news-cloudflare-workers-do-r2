# VietStock: audit và kế hoạch rebuild

Ngày kiểm tra: 11/12/2026, múi giờ Việt Nam. Baseline: `b601007e3d7fb2a11862d4a114e7efd2d66c6634`. Phạm vi phát hành: nhánh `feat/vietstock-trust-foundation`; không merge, deploy, migration hoặc sửa tài nguyên cloud.

## 1. Kết luận và cách xây sản phẩm

Nên phát triển thành **bàn tin thị trường Việt Nam có nguồn và thời điểm rõ ràng**: mở trang để biết điều gì mới, liên quan mã nào, và đọc bằng chứng ở đâu. Giữ nền Workers/Hono, D1, KV, R2 hiện có; chưa có lý do đủ mạnh để viết lại toàn bộ stack.

Ngữ cảnh hội thoại tham chiếu đã được đọc; bản trả về chỉ có yêu cầu rebuild, không có quyết định tên mới hoặc bản thiết kế đã duyệt. Lịch sử sản phẩm liên quan cho thấy ưu tiên giao diện tinh giản, nhãn dễ hiểu, ưu tiên mobile, không trình bày khối trống và đặt bài nguồn cạnh sự kiện. Đây là nguyên tắc được chuyển sang dự án, không phải bằng chứng mọi thiết kế đề xuất dưới đây đã được duyệt. Một lần truy xuất lịch sử khác bị timeout; không suy diễn nội dung bị thiếu. Các chấp thuận deploy ở sản phẩm khác không áp dụng cho dự án này.

README/ROADMAP của repository đã định hướng một terminal tin tức mobile, watchlist, briefing và cảnh báo; dữ liệu dòng tiền/khối lượng chuyên sâu cần nguồn được cấp phép. Rebuild nên tiếp nối hướng này, tránh thêm tính năng chỉ để làm dashboard trông đầy hơn.

## 2. Bằng chứng live và giới hạn kiểm tra

Đã đọc HTTP và HTML của [trang chủ](https://vietstock.info/), [briefing](https://vietstock.info/briefing), [robots](https://vietstock.info/robots.txt), [sitemap](https://vietstock.info/sitemap.xml), [health](https://vietstock.info/health); cả năm trả 200 trong phiên kiểm tra. Đã xem giao diện desktop bằng trình duyệt.

- Homepage khoảng 221 KB HTML trong snapshot, chưa tính tài nguyên phụ. Header cao, nhiều nút pill, ô AI Search và đoạn tổng quan dài xuất hiện trước tin cụ thể; cookie banner che một phần màn hình đầu. Đây là quan sát bố cục, không phải kết quả đo Core Web Vitals.
- Tiêu đề chung chung, logo/footer dùng Stock News by Orange Cloud, domain là vietstock.info. Nhãn tiếng Việt trộn với Outlook, Single source only và Latest available update.
- JSON-LD homepage chứa `&quot;` trong script raw-text; không parse được thành JSON. Renderer bài viết dùng cùng cách escape sai.
- HTML lịch sử chứa cả preview và body với cùng nội dung. CSS chỉ hiện một bản, nhưng trình trích xuất nội dung vẫn có thể đọc cả hai; không kết luận hai bản cùng hiện trên màn hình.
- Sitemap XML parse được, có 2.021 URL không trùng trong snapshot. Code giới hạn 2.000 bài gần nhất: đây chưa phải chiến lược sitemap toàn bộ kho lưu trữ.
- Robots live có phần Cloudflare Managed Content ngoài nội dung do Worker tạo: cho phép search, chặn một số crawler huấn luyện. Không đồng nhất bot huấn luyện với bot tìm kiếm/truy xuất câu trả lời; không tự bỏ các rule này.
- `/health` chỉ báo process đang trả lời, không chứng minh pipeline hoặc từng nguồn còn mới.

Chưa đo mobile thực tế, Lighthouse/Pa11y trên bản build này, dữ liệu Search Console, tỷ lệ lỗi nguồn trong D1, độ chính xác của từng tin, giấy phép nguồn, chi phí cloud, hay version đang deploy. Không dùng báo cáo này như chứng nhận production hoặc kiểm toán bảo mật toàn diện.

## 3. Kiến trúc và lịch sử thực tế

```text
RSS / HTML list / media feeds      CafeF / HSX / FX / gold
              |                           |
      Cron */5 -> refreshDailyNews <-------+
              |
      D1 articles + reports + sources + crawl logs + clusters
              |
      extraction / summaries / sentiment / briefing
              |
      KV feed + last-good + HTML + snapshots
              |
      Hono SSR / API / RSS / sitemap / mobile shell
              +--> R2 assets + investor snapshots
              +--> Telegram / Web Push
```

Code: `src/index.ts`, `src/services/refresh.ts`, `fetch-news.ts`, `summarizer.ts`, `src/db.ts`, `wrangler.toml`. Có Workers AI, OpenAI fallback tùy cấu hình, AI Search instance `vn-market`; cron còn crawl website mỗi 30 phút theo seed cấu hình. Cron Cloudflare dùng UTC; ngày báo cáo cần tiếp tục dùng múi giờ Việt Nam ([tài liệu](https://developers.cloudflare.com/workers/configuration/cron-triggers/)).

Tên repo nhắc DO nhưng Worker chính không khai báo Durable Object binding. `OneManCompany/` là ứng dụng thử nghiệm riêng có DO, không được gộp vào kiến trúc VietStock mặc định. Không có bước chuyển dữ liệu sang DO trong foundation.

Các mốc lịch sử quan trọng: `095ac39`/`9bed2d6` thêm preview lịch sử; `7ae0b91` thêm SSR/performance/a11y; `8c925fe` thêm health và badge đa nguồn; `1e95722` thêm deploy khi main đổi; `de90a69` tăng độ bền HSX/D1/R2; `84ad04c` bỏ Reuters RSS chết; `b601007` bỏ image transforms. README vẫn mô tả image transforms như đang dùng: tài liệu cần cập nhật theo code, không dùng README làm bằng chứng cấu hình live.

## 4. Audit theo mức ưu tiên

| Ưu tiên | Phát hiện và căn cứ | Hướng xử lý |
|---|---|---|
| P0 trước release | `/portfolio` render theo cookie/watchlist nhưng trả `public` qua `htmlCacheControl()` trong `src/index.ts`; API watchlist lại private. Chưa xác nhận edge thực sự cache trang cá nhân. | Dùng private/no-store cho HTML cá nhân, test hai người dùng và kiểm tra cache rules. Không coi đây là sự cố lộ dữ liệu đã được chứng minh. |
| P1 dữ liệu | `fetchRssSource` nuốt HTTP/parse errors rồi trả `[]`; caller ghi success. | Foundation sửa lỗi này; feed rỗng hợp lệ vẫn success, lỗi upstream được log error. |
| P1 dữ liệu | `toIsoOrNow` thay ngày RSS thiếu/sai bằng hiện tại; HTML crawler luôn dùng hiện tại; upsert ghi đè published_at. | Thêm published_at nullable, observed_at, timestamp provenance qua migration cộng thêm; shadow run trước backfill. Giữ URL và ngày cũ cho tới khi có redirect map. |
| P1 độ tin cậy | `news-cluster.ts` đếm sourceName; từ ba tên trở lên thành confirmed. Các mục của cùng nhà xuất bản có thể bị đếm độc lập. | Chuẩn hóa publisher ID, nhóm nguồn đăng lại; dùng “Được N nguồn đề cập”. Chỉ xác nhận sự kiện khi có tiêu chí bằng chứng. |
| P1 SEO | JSON-LD homepage/bài viết bị HTML-escape. | Đã sửa serializer và test parse trực tiếp nội dung script, gồm chuỗi đóng script độc hại. |
| P1 nội dung | Tổng quan, giả định và outlook sinh độc lập từ tối đa 30 bài; chưa có provenance ở cấp mệnh đề. AI binding tồn tại được tính là aiOk trong refresh. | Tách sự kiện/diễn giải, citation tới article ID + URL; không gọi model configured là model healthy; lưu model/prompt version và kiểm định đầu ra. |
| P1 vận hành | Deploy workflow active: push main hoặc workflow_dispatch, chỉ chạy typecheck trước deploy, không phụ thuộc toàn bộ perf/a11y CI. | Trước release cần gate đúng SHA và approval; không sửa hoặc kích hoạt workflow trong foundation này. |
| P2 ingestion | RSS chưa giới hạn kích thước body; HTML crawl/robots còn đơn giản; dedupe theo URL/title/day chưa giải quyết bài đăng lại. | Giới hạn byte, timeout cho mọi adapter, backoff có jitter, publisher identity, canonical candidate, quarantine và log lý do. |
| P2 cron | Refresh gom nhiều tác vụ, chưa thấy lease chống chồng cron trong luồng chính đã đọc. | Đo duration/cost, dùng lease/idempotency và outbox; chỉ thêm Queue/DO nếu workload chứng minh cần. |
| P2 UX | Trang chủ nhiều khối tổng quan, lịch sử, dữ liệu, tin vắn, dự báo, FX/gold; có nhãn kỹ thuật và tiếng Anh. | Ưu tiên điều mới và mã theo dõi; đưa công cụ phụ ra trang riêng; foundation bỏ HTML lịch sử trùng lặp. |
| P2 SEO | Canonical theo request origin; domain cũ còn trong seed, docs, mobile; sitemap chỉ lấy 2.000 bài, lastmod dùng publishedAt. | Chốt primary origin, kiểm kê redirect, sitemap phân trang theo ngày, lastmod từ sửa đổi nội dung thực; không đổi domain ngay. |
| P2 dependency | npm ci báo 43 advisories (3 low, 12 moderate, 27 high, 1 critical), gồm dependency trực tiếp/gián tiếp và dev tooling. | Phân loại khả năng ảnh hưởng runtime bằng audit riêng; không suy ra 43 lỗ hổng production, không chạy audit fix --force. |

## 5. Định vị thương hiệu và UX đề xuất

Lời hứa sản phẩm: **“Biết điều gì mới. Hiểu vì sao đáng chú ý. Kiểm tra được nguồn.”** Đối tượng đầu tiên: người theo dõi cổ phiếu Việt Nam muốn đọc nhanh theo mã và sự kiện. Không hứa giao dịch realtime hoặc dự báo xác suất nếu chưa có nguồn và mô hình được kiểm định.

Tên làm việc đề xuất: **Nhịp Thị Trường — by Orange Cloud**. Đây chỉ là phương án để duyệt, chưa kiểm tra khả năng đăng ký tên/domain. Trước khi chọn VietStock làm tên chính cần làm rõ cách phân biệt với nhà xuất bản vietstock.vn vốn cũng là nguồn tin. Giữ domain hiện tại trong giai đoạn ổn định; không tự thay logo, entity schema hay app identity.

Trang chủ đề xuất: header ngắn → 3–5 diễn biến mới có nguồn/thời điểm → mã đang theo dõi → dòng tin theo sự kiện. Điều hướng chính: Hôm nay / Theo dõi / Lịch; tìm kiếm mã hoặc sự kiện bằng tiếng Việt. Một card gồm tiêu đề, tóm tắt hai câu, mã liên quan, thời điểm nguồn, trạng thái cập nhật và link bằng chứng. Phần phân tích mở theo nhu cầu; lịch sử chỉ hiển thị thay đổi có ý nghĩa. Không hiển thị chart/điểm số thay thế dữ liệu thật.

Nghiệm thu UX: prototype desktop và mobile 390 px để duyệt trước thay đổi lớn; không tràn ngang; điều hướng bàn phím và nút xem thêm hoạt động; trạng thái thiếu/cũ có ý nghĩa; người dùng tìm được tin của một mã và mở nguồn trong tối đa ba thao tác.

## 6. Dữ liệu và biên tập mục tiêu

Hợp đồng dữ liệu mới cần source_id, publisher_id, source_url, canonical_url, source_published_at, observed_at, updated_at, timezone, extraction_status, rights_basis, content_hash và raw-object reference. Article ID/URL hiện có được giữ. Lưu raw payload chỉ khi quyền nguồn cho phép; đặt retention và không sao chép nguyên bài theo mặc định.

Pipeline: fetch có deadline/size cap → lưu provenance → validate ngày/URL/cấu trúc → dedupe → entity mapping → tóm tắt có dẫn nguồn → kiểm tra mệnh đề/số liệu → publish hoặc quarantine. Không biến “không có dữ liệu” thành số 0 hoặc ngày hôm nay. Theo dõi lag theo publisher, tỷ lệ reject, lỗi HTTP, tỷ lệ bài thiếu ngày và chi phí mỗi bài; phân biệt fresh, stale, unavailable.

Ba sản phẩm nội dung ưu tiên: bản tin trước/sau phiên, trang mã với timeline sự kiện, hồ sơ sự kiện (cổ tức, kết quả kinh doanh, thay đổi quản trị). Mỗi bản có người/phương thức tạo, thời điểm, nguồn, thay đổi và cơ chế đính chính. AI chỉ hỗ trợ; nội dung có ảnh hưởng quyết định cần kiểm tra số liệu và nguồn. Phân tích là kịch bản có điều kiện, không biến sentiment của tiêu đề thành xác suất giá.

Chỉ nghiệm thu khi fixture thiếu ngày, sai timezone, feed lỗi, cùng bài nhiều publisher, số liệu mâu thuẫn và source withdrawal đều có hành vi xác định; chạy shadow ít nhất bảy ngày trước thay pipeline live. Mục tiêu đề xuất: 100% nội dung mới có provenance; không có mệnh đề số liệu không truy được nguồn trong mẫu kiểm tra biên tập. Baseline thực chưa được đo.

## 7. SEO và AEO

SEO: giữ SSR; schema là JSON hợp lệ và phản ánh nội dung thật; thống nhất publisher/website entity sau khi duyệt brand; author/editor chỉ khai báo người thật. Dùng canonical tuyệt đối cho trang indexable; kiểm soát filter/search và trang cá nhân bằng chính sách index rõ ràng. Sitemap index bao phủ archive, chỉ đưa URL canonical có nội dung; 404 đúng cho bài không tồn tại, 301 một bước khi URL đổi. Duy trì RSS, internal link theo mã/sự kiện, tiếng Việt và ngày giờ nhất quán.

AEO: ưu tiên câu trả lời hữu ích, có bằng chứng, ngày hiệu lực và cách đính chính. Thử bộ câu hỏi cố định về doanh nghiệp/sự kiện và kiểm tra nguồn, độ mới, câu trả lời sai; đo referral/citation khi có công cụ, không hứa thứ hạng. Đánh giá crawler tìm kiếm, truy xuất và huấn luyện riêng với owner. Các endpoint MCP/API đang có không tự bảo đảm khả năng xuất hiện trong câu trả lời AI.

[Google hướng dẫn](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) tiếp tục coi SEO nền tảng, nội dung hữu ích và khả năng crawl/index là trọng tâm; không cần thêm llms.txt hoặc schema đặc biệt để được hiện trong generative search. [Structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) phải mô tả nội dung của chính trang. Foundation chỉ sửa tính hợp lệ, chưa chứng nhận rich-result eligibility.

## 8. Cloudspace: đã biết và còn thiếu

Connector Cloudflare trả `UNAUTHORIZED`, yêu cầu reconnect; chưa xác minh account name hoặc deployed bindings. GitHub đọc được repo và workflow deploy đang active. Các giá trị sau chỉ là cấu hình trong repo, không phải inventory live:

| Hạng mục | Cấu hình dự kiến | Cần xác minh trước release |
|---|---|---|
| Account/Worker | account ID trong wrangler; `vn-market-daily-worker` | ID có đúng Cloudspace; deployed version và bindings |
| D1 | `vn_market_news`, binding DB | schema version, row counts, backup/restore, retention |
| KV | CACHE + preview namespace | cache keys, TTL, stale behavior, isolation |
| R2 | `vn-market-assets`, preview bucket | object inventory, access/retention, restore strategy |
| AI | AI, AI_SEARCH `vn-market`, optional Gateway/OpenAI | quyền, cấu hình model, rate/cost, corpus provenance |
| Domains | không có routes trong wrangler; seed vẫn stocknews.orangecloud.vn | custom domains/DNS/redirects/TLS, primary origin |
| Logs | top-level observability=false, nested logs/traces=true | trạng thái effective; sampling, retention và ngân sách |
| Secrets | tên được khai báo trong types/docs | chỉ xác minh sự tồn tại/quyền, không trích xuất giá trị |
| Release | main auto-deploy active | CI gate, environment approval, rollback version |

Cần reconnect Cloudflare và quyền đọc đủ cho Workers/D1/KV/R2/zone để hoàn thiện inventory. Chưa cần cấp quyền ghi để audit. Không đoán secrets, không tạo tài nguyên thay thế, không chạy local dev ở chế độ remote.

## 9. Lộ trình theo cổng nghiệm thu

| Giai đoạn | Công việc | Điều kiện kết thúc |
|---|---|---|
| 0 — foundation hiện tại | Sửa RSS failure reporting/deadline/XML validation; JSON-LD an toàn; một bản nội dung lịch sử; regression tests | Typecheck + tất cả test cũ/mới đạt, diff nhỏ, không migration/config/deploy |
| 1 — dữ liệu đáng tin | Xác minh Cloudspace; private cache; source registry/provenance; timestamp contract; dedupe/quality; dependency triage; deployment gate | Backup/restore thử được trên môi trường riêng, fixture đạt, shadow 7 ngày, không mất record/URL |
| 2 — brand và UX | Duyệt tên/positioning; prototype mobile/desktop; Hôm nay/Theo dõi/Lịch; bỏ khối rỗng; entity/news cards | Owner duyệt prototype; user tasks đạt; a11y/performance kiểm tra; không đổi domain trước redirect inventory |
| 3 — editorial, SEO/AEO | Mẫu bản tin/trang mã/sự kiện; attribution/corrections; schema; sitemap archive; canonical/index policy | Mẫu biên tập kiểm nguồn đạt; schema parse; route/redirect tests; Search Console kiểm tra; corpus không stale giả |
| 4 — staging và release | Staging riêng, tắt notifications/cron ngoài ý muốn; kiểm thử smoke/a11y/perf; rehearsal rollback | Full CI đúng SHA, diff/config được review, owner cho phép merge/deploy rõ ràng |

Không áp lịch cố định khi chưa biết quyền nguồn và account. Owner quyết định brand và release; engineering chịu trách nhiệm data/route/test; biên tập xác nhận số liệu, quyền nguồn và đính chính. Đo baseline trước khi đặt SLA/cost budget cuối cùng.

## 10. Foundation đã thực hiện và rollback

Commit `192bd7f`: RSS HTTP/timeout/XML sai được ghi error qua đường log sẵn có; RSS/Atom rỗng hợp lệ vẫn success. Thêm deadline 15 giây. JSON-LD homepage và bài viết dùng serializer JSON chống đóng script thay HTML entities. Lịch sử giữ một body, clamp bằng CSS khi dài và giữ nút mở rộng; đổi nhãn Outlook trong lịch sử thành Kịch bản. Không sửa stored content hay timestamp cũ.

Validation: `npm run check` và `npm run test:article` đạt trước/sau; 12 test scripts sau sửa, gồm test mới kiểm parse schema từ HTML thực, chuỗi `</script>`, nội dung lịch sử chỉ có một bản, RSS 503/timeout/XML sai/HTML giả/empty RSS/empty Atom/feed hợp lệ. Dependency install dùng `npm ci --ignore-scripts`; lockfile không đổi. Các log retry trong test resilience là tình huống lỗi được mô phỏng. Chưa chạy full browser E2E hoặc Lighthouse/Pa11y; phải chạy trước release, đặc biệt kiểm tra clamp lịch sử trên mobile.

Rollback code bằng revert commit foundation trên nhánh review. Nếu một release tương lai được duyệt, cần ghi lại deployed version, backup D1 và kế hoạch cache invalidation trước khi deploy; hiện chưa xác minh những dữ liệu đó. Không yêu cầu rollback DB vì foundation không có migration. Không push main, không workflow_dispatch, không notify subscribers và không truy cập dữ liệu production qua mutation.
