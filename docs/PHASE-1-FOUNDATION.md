# Giai đoạn 1 — cache cá nhân, nguồn và thời điểm

Nhánh: `feat/vietstock-trust-foundation`. Tiếp nối audit ngày 11/12/2026. Phạm vi lượt này: triển khai code và kiểm thử ba hạng mục đã yêu cầu; chưa coi toàn bộ giai đoạn 1 trong roadmap là đã nghiệm thu production.

## Cache cá nhân

- Middleware sau handler buộc `private, no-store`, `CDN-Cache-Control: no-store`, `Cloudflare-CDN-Cache-Control: no-store` và `Vary: Cookie` cho portfolio, briefing, watchlist API/export, live poll, admin, OAuth và notify status. Redirect, lỗi và route con cũng được bảo vệ.
- Phản hồi đặt cookie hoặc request mutation cũng không được cache. Public GET như RSS vẫn giữ policy cũ.
- Briefing dùng KV chỉ lưu bản tin chung. Không đọc lại hoặc ghi phần ghi chú theo danh mục vào shared cache. Ghi chú cá nhân được dựng theo request.
- Test gọi Hono Worker thật với hai cookie FPT/VCB, cùng fixture DB và cache: nội dung riêng không lẫn nhau, header đúng; có case 302/404/500 và cache cũ chứa ghi chú cá nhân.

Đây là sửa policy trong code. [Cloudflare Cache Rules có thể override header](https://developers.cloudflare.com/cache/concepts/cache-control/), nên phải kiểm tra rule và purge bản HTML cá nhân cũ khi một release được cho phép. Chưa thực hiện thao tác này trên production.

## Hợp đồng dữ liệu

Migration cộng thêm `0006_article_provenance.sql` áp dụng cho cả articles và media_items:

| Trường | Ý nghĩa |
|---|---|
| `publisher_id` | Tên miền nhà xuất bản chuẩn hóa; các subdomain của nhà xuất bản đã biết được gom chung. Tên feed không quyết định tính độc lập. |
| `source_published_at` | Ngày đăng do nguồn cung cấp, UTC ISO; nullable nếu thiếu/không hợp lệ. |
| `observed_at` | Thời điểm đầu tiên ghi nhận qua pipeline mới; không tăng lên sau mỗi lần crawl. Bản ghi legacy không được backfill bằng ngày giả. |
| `timestamp_status` | source / missing / invalid / ambiguous / future / legacy. `source` có nghĩa parse được ngày nguồn, không phải sự kiện đã được kiểm chứng. |
| `raw_published_at` | Chuỗi ngày nguồn dùng cho metadata hiện tại, giới hạn 200 ký tự; không phải lịch sử mọi lần crawl. |
| `published_at` hiện có | Giữ làm anchor tương thích cho URL, phân trang và polling; không còn được dùng như bằng chứng ngày đăng ở các renderer đã chuyển đổi. |

RSS, Atom và media dùng chung chuẩn ngày: cần timezone/offset rõ ràng; ngày không tồn tại, 24:00, chuỗi lỗi không được chấp nhận; ngày vượt thời điểm thu thập hơn năm phút bị đánh dấu future. HTML list không có bằng chứng ngày đăng sẽ có source_published_at=null. Không tự coi thời điểm crawl là ngày đăng.

Upsert tự động giữ ID và ngày anchor cũ. Khi nguồn cung cấp ngày hợp lệ sau đó, metadata được cập nhật nhưng URL không đổi. Feed mất ngày hoặc media tóm tắt không được xóa ngày nguồn hợp lệ đã biết. Media trỏ tới ngày anchor của article cùng URL khi dựng liên kết. Nội dung, source ID và URL gốc không được hàng loạt canonicalize hoặc backfill.

Homepage, bài viết, trang mã và Telegram dùng nhãn ngày đăng từ nguồn hoặc “Chưa rõ ngày đăng · Ghi nhận lúc…”. Bản ghi legacy ghi “Chưa xác minh ngày đăng”. RSS bỏ pubDate và JSON-LD bỏ datePublished khi không có ngày nguồn hợp lệ. Bỏ dateModified/lastmod giả suy ra từ ngày anchor. API live poll bổ sung trạng thái ngày; field publishedAt vẫn giữ tương thích.

Giới hạn có chủ ý: chưa đổi toàn bộ hợp đồng API legacy/sắp xếp/scoring sang source_published_at; chưa backfill lịch sử; chưa có nhật ký từng lần source sửa ngày. Luồng chỉnh tay CMS, AI Search và dữ liệu thị trường ngoài bài viết cần vòng kiểm tra riêng trước rollout toàn bộ hợp đồng thời gian. Mốc ngày của nhóm tin đã sửa sang khoảng UTC tương ứng ngày Việt Nam, có test lúc 00:30 giờ Việt Nam.

## Chuẩn hóa nguồn và nhãn

Nhà xuất bản nhận diện theo URL, có kiểm tra ranh giới hostname; `vietstock.vn.attacker.example` không được nhận là vietstock.vn. Các feed ngành và bản tóm tắt của cùng publisher chỉ tính một nguồn trong nhóm tin. Publisher lạ giữ nguyên hostname, chưa tự suy ra mọi subdomain cùng chủ sở hữu.

Nhóm đa nguồn mới có trạng thái `reported`, không tự chuyển sang `confirmed`. UI ghi số nhà xuất bản đề cập và chưa kiểm chứng độc lập. Nhãn confirmed cũ trong cluster storage được trả là legacy, không coi là bằng chứng xác nhận. Số nguồn lịch sử chưa được backfill; tài liệu này không khẳng định các publisher khác miền là nguồn độc lập về mặt biên tập. Subscription lọc confirmed/breaking không tự nhận reported là tin đã xác nhận.

Home HTML cache đổi namespace v3. Nhóm tin đọc từ feed cache được tính lại thay vì giữ badge confirmed cũ. Cache không có metadata mới vẫn hiển thị thận trọng, không đoán ngày nguồn.

## Kiểm thử và yêu cầu môi trường

Chạy `npm run check` và `npm run test:article`. Suite có 14 scripts, bao gồm 12 scripts cũ và hai scripts mới:

- `data-foundation`: parser ngày/timezone, RSS và HTML adapter, publisher identity, migration bảo toàn legacy, recrawl không đổi ID/URL, media sync không làm mất ngày nguồn, RSS/schema không khai ngày giả, cluster theo ngày Việt Nam.
- `private-cache`: hai người dùng trên portfolio/briefing, cache chung sạch dữ liệu cá nhân, response redirect/error, không phát sinh request upstream.

Test SQL dùng SQLite thật qua Python 3 standard library, chạy SQL do `src/db.ts` tạo. Cần Python 3 (`python` trên Windows, `python3` trên Linux/macOS); fixture nằm trong `.tmp-test/`, không sử dụng DB thật. [D1 dùng SQLite](https://developers.cloudflare.com/d1/sql-api/sql-statements/), nhưng test này không thay cho kiểm thử trên D1 staging. Không chạy migration remote, cron, notification hoặc deploy trong lượt này.

Chưa chạy full Lighthouse/Pa11y, mobile E2E, shadow bảy ngày hoặc đo số liệu production. Test fault injection có log lỗi chủ ý; kết quả cuối suite phải thành công.

## Cổng phát hành và rollback

1. Reconnect và xác minh đúng account Cloudspace; kiểm kê schema, bindings, cache rules và version đang chạy. Chưa xác minh được từ lượt audit trước.
2. Lưu backup và thử restore ở môi trường riêng. Review migration 0006; không copy ngày cũ sang source_published_at tự động.
3. Chỉ trên staging được cho phép: áp migration cộng thêm trước code mới (SELECT mới cần cột mới). Tắt notification thật; shadow và kiểm tra legacy/new records, thiếu ngày, sửa ngày, timezone và cache hai người dùng.
4. Chạy CI đầy đủ đúng SHA, kiểm tra UI ngày dài trên mobile. Chỉ merge/deploy khi người dùng cho phép rõ ràng; workflow main hiện vẫn auto-deploy.
5. Khi được duyệt phát hành: xử lý cache cũ có kiểm soát, xác minh các response private và nguồn mới. Rollback code về version trước nếu cần; để các cột nullable mới tồn tại. Không DROP bảng/cột hoặc xóa dữ liệu để rollback.

Các phần khác của giai đoạn 1 (quyền nguồn, source rights registry, byte cap/quarantine đầy đủ, dependency triage, CI deployment gate, SLA và theo dõi bảy ngày) còn trong roadmap; không tuyên bố hoàn tất chúng qua thay đổi này.

## Product draft

Đã tạo một board desktop/mobile để review hướng Hôm nay / Theo dõi / Lịch, nguồn cạnh tin và nhãn thiếu ngày dễ hiểu. Tên “Nhịp Thị Trường” là đề xuất; dữ liệu và ảnh trong board là minh họa. Đây là mockup hình ảnh, chưa phải screenshot của code giao diện đã build hoặc bản đã deploy. Không thay logo, domain hay branding production trong commit này.
