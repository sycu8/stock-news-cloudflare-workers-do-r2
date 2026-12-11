# VietStock — Nghiên cứu tính năng bổ trợ & kế hoạch sản phẩm

Ngày nghiên cứu: 11/12/2026. Thiết kế được duyệt: Nhịp Thị Trường, Be Vietnam Pro, sáng/tối, ưu tiên mobile. Domain giữ vietstock.info. Tên VietStock Intelligence trong trao đổi cũ là định hướng trước; không tự đổi lại thiết kế hiện đã chốt.

## Những quyết định đã lấy lại từ lịch sử

Chat “Định hướng VietStock Intelligence” xác nhận: miễn phí cho cộng đồng, không bắt buộc đăng nhập để đọc; Buy Me a Coffee https://buymeacoffee.com/sycule; ưu tiên riêng tư; không tự đặt lệnh; không bịa số liệu trên production. Phạm vi trước gồm Market Pulse, Stock Intelligence, AI Stock Analyst, Portfolio Tracker, Market Radar, Screener, News Intelligence, Heatmap, Economic Calendar, Daily Briefing, Data Transparency, SEO/AEO/GEO. Bao phủ quốc tế, vàng, FX, hàng hóa, crypto là hướng mở rộng, chưa đồng nghĩa nguồn dữ liệu đã sẵn sàng.

Bản đã build hiện tại: trang chủ, chi tiết tin, Theo dõi, Lịch, Điểm tin sáng, Thị trường; nguồn/thời điểm, cache riêng tư, font Việt và dark mode. Bổ sung lại link ủng hộ đúng địa chỉ người dùng đã đưa; không dùng widget theo dõi bên thứ ba.

## Đối chiếu tính năng đã tư vấn với code

| Module | Hiện trạng thực tế | Phần tiếp theo |
|---|---|---|
| Market Pulse / Thị trường | Snapshot tâm lý, phân nhóm tin, top volume HSX; không phải bảng giá realtime | Độ mới theo từng nguồn; tách giá, tin và mô hình ước lượng |
| Stock Intelligence | Có /stocks/:symbol và API insight | Đồng bộ design; timeline công bố, sự kiện, tin và nguồn gốc |
| AI Analyst / Search | Có /api/search/ai và phân tích bài | Evidence pack theo câu; kiểm tra số liệu; từ chối khi thiếu nguồn |
| Portfolio Tracker | Danh sách mã, lọc tin, nhập/xuất CSV, lưu cookie/KV | Lưu giao dịch riêng tư, phí/cổ tức/tách cổ phiếu, P&L sau khi có dữ liệu giá đủ quyền |
| Market Radar | Polling và điểm nổi bật tin đã tồn tại | Cảnh báo có ngưỡng, thời gian im lặng, chống trùng và mức độ tin cậy |
| Screener | Chưa có bộ lọc doanh nghiệp hoàn chỉnh | Chỉ triển khai khi có fundamentals chuẩn hóa và giá điều chỉnh |
| News Intelligence | Phân tích tin, nhóm nguồn đã có nền | Timeline sự kiện, thay đổi nội dung, mâu thuẫn và đính chính |
| Heatmap | Chưa có heatmap giá thật | Không lấy số tin làm biến động giá; cần universe, giá và timestamp thống nhất |
| Lịch | Có sự kiện trích xuất và sự kiện hệ thống | Theo mã, nguồn bằng chứng, trạng thái xác nhận, xuất ICS |
| Daily Briefing | Có briefing AI và bối cảnh/triển vọng | Trước/sau phiên, so sánh hôm trước, citation ở từng mệnh đề |
| Transparency | Có provenance/nhãn thiếu ngày; /status vận hành | Trang nguồn/phương pháp/độ mới dành cho người đọc |
| SEO/AEO/GEO | SSR, RSS, sitemap, JSON-LD đã có | Sitemap archive, canonical/index policy, entity theo mã và bài trả lời có nguồn |

## Nghiên cứu và lựa chọn

Koyfin kết hợp danh sách theo dõi với cấu hình thông tin và cảnh báo theo cả danh sách. Đây là bằng chứng về một luồng sản phẩm có ích, không phải bằng chứng mọi tính năng của họ phù hợp với ngân sách dự án. Với VietStock, nên bắt đầu từ tin/sự kiện theo mã vì đã có pipeline, chưa ưu tiên cảnh báo giá nếu chưa xác minh quyền và độ trễ của feed. Nguồn: https://www.koyfin.com/features/watchlists/ và https://www.koyfin.com/features/alerts/ (đọc 11/12/2026).

Google tiếp tục gắn khả năng xuất hiện trong AI Search với nền tảng tìm kiếm, nội dung hữu ích và khả năng truy cập. Vì vậy ưu tiên nội dung trả lời có chứng cứ, canonical, indexability và sitemap; không coi llms.txt hoặc một endpoint MCP là bảo đảm được trích dẫn. Nguồn: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide (đọc 11/12/2026).

## Thứ tự triển khai đề xuất

| Ưu tiên | Tính năng bổ trợ | Lợi ích / phụ thuộc | Điều kiện nghiệm thu |
|---|---|---|---|
| P1 | Trung tâm dữ liệu & nguồn | Giải thích nguồn, ngày nguồn/ngày thu thập, fresh/stale/unavailable; tận dụng provenance hiện có | Không dùng thời gian render làm thời gian nguồn; mỗi feed có trạng thái và nguyên nhân |
| P1 | Lưu tin + ghi chú riêng | Người đọc quay lại nghiên cứu; lưu local trước, không cần tài khoản | Export/import, xóa được, không rò vào cache chung; cảnh báo giới hạn lưu trên thiết bị |
| P1 | Lịch theo mã + ICS | Kết nối Theo dõi với Lịch; tận dụng sự kiện sẵn có | Asia/Ho_Chi_Minh, UID ổn định, đổi/hủy sự kiện cập nhật được; không gửi nhắc tự động khi chưa opt-in |
| P1 | Thay đổi kể từ lần đọc trước | Giảm đọc lại; nhóm tin theo sự kiện | Dedupe theo publisher/canonical; đánh dấu phần sửa và nguồn bổ sung |
| P1 | Đính chính / báo lỗi dữ liệu | Tăng độ tin cậy, có lịch sử sửa | Biểu mẫu có rate limit; duyệt biên tập; không tự sửa nguồn vì một báo cáo |
| P2 | Cảnh báo theo mã/sự kiện | Có notify/Telegram nền tảng | Opt-in, unsubscribe, quiet hours, cooldown, dedupe; không gửi dữ liệu thử cho subscriber thật |
| P2 | Trang mã + timeline | Nối news, lịch, tài liệu công bố | Mã + sàn rõ ràng; nguồn gốc, ngày hiệu lực, empty state; internal links từ tin |
| P2 | AI Analyst có evidence pack | Trả lời tiếng Việt, nêu dữ kiện/nhận định/thiếu dữ liệu | Mỗi con số trỏ nguồn; corpus có ngày; bộ eval cố định về số, nguồn, thông tin cũ, prompt injection |
| P2 | So sánh 2–4 doanh nghiệp | Rút ngắn nghiên cứu | Chỉ tiêu cùng kỳ, tiền tệ/đơn vị rõ, dữ liệu thiếu để trống; không tự xếp hạng mua/bán |
| P3 | Screener + heatmap thật | Mở rộng khám phá thị trường | Hợp đồng dữ liệu, universe, split/dividend adjustments, timestamp đồng bộ trước UX |
| P3 | P&L và phân bổ danh mục | Giá trị dùng lâu dài | Giao dịch/giá vốn/phí/cổ tức/split, quyền riêng tư, backup/xóa; phân biệt lãi thực hiện/chưa thực hiện |
| P3 | Market Pulse đa tài sản | Theo định hướng cũ: Mỹ/quốc tế/FX/vàng/hàng hóa/crypto | Từng adapter có quyền sử dụng, timezone, lịch nghỉ, đơn vị, hạn mức/chi phí và cảnh báo độ trễ |

## Kiến trúc và giới hạn chi phí

Giữ Workers/D1/KV/R2 hiện hữu. D1 lưu metadata, trạng thái biên tập và liên kết bằng chứng; KV chỉ cache dữ liệu chung; dữ liệu riêng không đi vào shared HTML. Raw payload vào R2 chỉ khi quyền nguồn cho phép và có retention. Dùng Queue/DO khi có số liệu chứng minh cần backpressure/điều phối; không thêm dịch vụ chỉ vì có sẵn.

AI: cache theo content hash + model/prompt version, hạn mức mỗi tác vụ và theo ngày, không gọi lại model khi chỉ đổi theme/filter. Số liệu phải được tính bằng code từ nguồn định danh; model diễn giải, không tạo giá. Không đăng ký API trả phí hay mua feed trong release này.

## Các đợt build

1. Phát hành design + trust foundation đã được duyệt; verify schema, backup/recovery, cache và smoke production.
2. Data Transparency, lưu tin, lịch theo mã/ICS, đính chính. Đánh giá qua tỷ lệ mở nguồn, quay lại tin lưu, lỗi nguồn và stale rate.
3. Trang mã/timeline, cảnh báo có kiểm soát, AI Analyst có citations và eval. Đo citation coverage, sai số số liệu, reject rate và chi phí/câu trả lời.
4. Screener, heatmap, P&L và đa tài sản sau khi có nguồn được phép dùng. Không hẹn thời gian cố định trước khi xác minh hợp đồng dữ liệu.

Các mục P1–P3 là backlog nghiên cứu đã cụ thể hóa, không được mô tả là đã build/deploy. Release hiện tại không tự gửi thông báo đến người dùng và không thực hiện giao dịch.
