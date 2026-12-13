# Soát độc lập PR #1633 — Tổ máy hiện ngay (kho bản chuẩn trên máy) (13/12/2026)

**KẾT LUẬN: KHÔNG ĐẠT** — PR #1633, nhánh `to-may-hien-ngay`. Soát đầu **4584aece** (như brief) VÀ đầu mới **6db2e8de** (tác giả đẩy thêm: mỗi model một bản ghi trong kho): cả hai cho cùng kết quả. Chỉ soát phần chênh so với `to-may-bdk` (2d9ead92); #1631 chưa có SHA mới nên chưa soát lại (soat-1631.md giữ KHÔNG ĐẠT).
Lỗi 1 chặn: kho có thể giữ MÃI doc cũ mà vẫn coi là đủ ("đúng dấu"), tức hiện số lỗi thời. Đã tái hiện bằng test (dữ liệu `?sync` dựng như DB thật). Phần quyền, IndexedDB lỗi, thời gian mở, trang chủ đều ĐẠT.

| # | Mức | Lỗi |
|---|-----|-----|
| 1 | **NẶNG, chặn** | Con trỏ `?sync` (since + skip) bỏ sót doc vừa đổi nếu doc đó đang nằm trong nhóm `updated_at` CUỐI của con trỏ cũ → kho giữ doc cũ, gắn dấu mới, hiện số cũ vô thời hạn |
| 2 | NẶNG vừa | Đường kho không đọc lại dấu đầu khi mở: tab đã mở trước một lượt đăng (hoặc lượt đăng chen sau khi vào tab) hiện số bản cũ, KHÔNG câu cảnh báo (đường cũ có "đang đăng") |
| 3 | Vừa | Egress Supabase: 73,2 MB mỗi máy lần đầu (đường cũ ~ vài chục KB mỗi lần mở); 36–356 MB / máy / tháng sau đó |
| 4 | Vừa | Lần đồng bộ đầu chặn luồng chính theo cụm: CPU ÷4: 39 tác vụ dài, dài nhất 152 ms, tổng 3,8 s |
| 5 | Nhẹ | `updated_at` chỉ là quy ước (không trigger): sửa tay SQL / xoá cứng hàng thì kho không biết |
| 6 | Nhẹ | Đăng xuất ở tab A, tab B đang đồng bộ có thể ghi lại kho (không có chốt như `catStore`); API trả 502 cho 403 nên "401 / 403 cũng xoá" thực tế chỉ 401 |

## 1. Số cũ
**Lỗi 1 (chặn).** `api/specstd.js ?sync` sắp `updated_at, id`, trang xin tiếp bằng `updated_at >= since` + bỏ `skip` dòng, `skip` = số dòng ĐÃ NHẬN có `updated_at = since`. `skip` là vị trí trong nhóm cùng thời điểm; khi một doc của nhóm đó được ghi lại (lượt đăng sau) nó RỜI nhóm sang `updated_at` mới, nhóm co lại một dòng, còn `skip` vẫn là số cũ → bỏ qua đúng dòng mới đổi. Nhóm cuối của con trỏ là nhóm hay bị ghi lại nhất (doc tổ máy: 252 doc, chỉ vài nhóm ≤ 200 dòng; mỗi lô đăng một `updated_at`).
Tái hiện (`web/test/soat1633.spec.mjs`, P7; mỗi doc MỘT `updated_at` như DB thật, kho đã đồng bộ lượt 1, lượt 2 đổi một doc rồi đổi dấu): doc đổi ở nhóm cuối → **kho vẫn hash cũ** (1 nhóm, và 2 nhóm ca "cuối"); doc đổi ở nhóm đầu → đổi đúng. Kho đặt `at` = dấu mới nên mọi phép kiểm (`gsStdCheck` / `gsPartCheck`) cho qua. Số cũ ở lại tới khi chính doc đó đổi tiếp.
Test của tác giả không bắt vì dựng lượt 2 bằng cách GIỮ dòng cũ ở `AT1` rồi thêm dòng mới (`[...syncOf(AT1).genset, {…changed}]`), điều DB thật không bao giờ làm.
Sửa đề xuất: không lưu `skip` giữa các lần chạy. Con trỏ lưu bền = `{ since: <updated_at của nhóm cuối>, skip: 0 }`, chỉ ghi SAU khi lượt xong và đọc lại dấu đầu vẫn đúng (`ok`); `skip` chỉ dùng trong một lượt chạy. Lần sau đọc lại cả nhóm cuối (≤ 200 dòng, put idempotent, vài trăm KB). Hoặc con trỏ keyset (`updated_at`, `id`) có trích dấu nháy. Thêm test với dữ liệu dựng như DB (doc rời nhóm).
**Lỗi 2.** Đường kho (`gsStdOf` / `gsPartStdOf` khi `gsCache.at`) đặt `moved:false` và không gọi `genbidSpecStdMeta(true)`; dấu chỉ đọc MỘT lần mỗi trang (`gsStampOf`). Thử: vào tab (đồng bộ xong, kho đủ), đổi dấu máy chủ sang "writing" (hoặc "done" mới), mở model: đường cũ (`genbid:specsync=0`) ghi "Bản chuẩn đang được đăng lại…" và KHÔNG số; đường kho hiện đủ số (7 khối tổ máy + 8 mục BĐK), 0 yêu cầu, không câu cảnh báo (P1; `headCalls` chỉ có "full"). Số hiện là của bản trước (nhất quán với dấu cũ), nhưng người dùng không được báo là có bản mới. Sửa: khi mở, nền gọi đọc dấu đầu (rất nhỏ), lệch thì đánh `moved` và vẽ lại; có thể cache 60 s.
Đã kiểm, ĐẠT: NCC vừa sửa trên web (bản test của tác giả + live `docStamp` vẫn dùng, kho không bỏ qua); đang đăng khi vào tab (không đồng bộ, không dùng kho); lượt đăng xong GIỮA lúc đồng bộ (`head.at ≠ meta.at` → `at:null`, kho không được tin, lần sau đi tiếp); khác mã đọc (`x.readers` lấy theo mã của trang); đồng bộ dở (`at:null` ghi trước, put rồi mới ghi con trỏ: đứt giữa chừng chỉ tải lại, idempotent). Doc bị xoá: `suppliers/spec-standard.mjs` ghi dòng `gone` (không xoá cứng) và mọi lần ghi doc đều có `updated_at` (lô, `spec-standard.mjs:1089`; dấu `spec-stamp.mjs:104`; chỉ hai nơi ghi `spec_std` trong repo); P6b: doc `gone` rời kho (ca không dính lỗi 1). Hai tab: tab đã mở giữ `gsCache` trong bộ nhớ, đọc kho chung, có thể thấy lẫn doc bản mới (đã sửa bởi tab kia) dưới dấu cũ; kiểm NCC vẫn chạy nên hậu quả nhỏ (không chạy thử, chỉ đọc mã).
**Lỗi 5.** `schema.sql` không có trigger `updated_at`; chỉ `post()` đặt. Nên thêm `before update … set updated_at = now()` (chạy tay trên Supabase) hoặc ghi vào `suppliers/CLAUDE.md`; xoá cứng một hàng bằng SQL cũng không rời kho.

## 2. Quyền
`?sync` chuyển nguyên `Authorization` của người dùng cho PostgREST với khoá anon (không dùng khoá dịch vụ), chính sách `spec_std_read` (`is_member()`), thiếu Bearer → 401: GIỐNG các đường cũ. Đăng xuất / không còn quyền lúc tải trang: `shim.js local.wipe` nay xoá cả `genbid-specstd` (test đọc dòng mã). Sync trả 401 → `gsStore.drop()` (test của tác giả, kho biến mất). ĐẠT, ghi chú nhỏ (lỗi 6): (a) Supabase trả 200 `[]` cho người hết quyền giữa phiên (RLS), không phải 401 / 403; kho chỉ xoá ở lần tải trang kế (như kho `docs`); (b) API đổi mọi lỗi khác 401 (kể cả 403) thành 502 nên "403 cũng xoá" trong web/CLAUDE.md không đúng; (c) đăng xuất ở tab khác: `onversionchange` đóng kết nối, nhưng một lượt đồng bộ đang chạy ở tab này có thể mở lại và ghi kho (token truy cập còn hiệu lực tới 1 giờ); `catStore` có chốt "build trước khi wipe không lưu được", `gsStore` chưa.

## 3. IndexedDB lỗi / đầy / chặn
Sáu kiểu (P3, mỗi kiểu một ca): `indexedDB.open` ném lỗi, `indexedDB` không tồn tại, `open` treo (không bao giờ gọi lại), `open` báo `onerror`, `put` ném `QuotaExceededError`, `transaction` ném `InvalidStateError`: cả sáu VẪN mở được chi tiết bằng đường cũ (khối tổ máy + khối BĐK đủ số), ~630 ms (trễ giả 300 ms), 0 lỗi console / pageerror (fixture kiểm). ĐẠT.

## 4. Thời gian mở (tự đo: fake-shim trễ giả mỗi yêu cầu, cùng khung test của tác giả; Playwright, chromium cloud)
| | trễ 300 ms | trễ 1.000 ms |
|---|---|---|
| lần đầu, đồng bộ chưa xong (tải song song) | 629 ms | 2.037 ms |
| đường cũ trong nhánh này (không IndexedDB) | 645 ms | 2.038 ms |
| sau F5, kho đủ, máy tính | 53–97 ms, 0 yêu cầu | 64 ms, 0 yêu cầu |
| sau F5, kho đủ, 390 px | 40–55 ms | 40 ms |
Nên: phần "lần đầu 1.227 → 638 ms" của tác giả đến từ tải song song, KHÔNG từ kho (đường không kho trong nhánh này ngang nhau); kho chỉ giúp từ lần mở thứ hai. Con số gốc 1.227 ms không tái đo được (nhánh gốc chưa có độ trễ giả) nhưng đọc mã: dấu → doc → đọc lại dấu → bộ phận nối tiếp ≥ 4 vòng.
Trang chủ: mở `/` rồi chờ 1,8 s: 0 yêu cầu dấu / đồng bộ bản chuẩn; vào tab Tổ máy mới đồng bộ (P5). KHÔNG làm chậm lúc mở trang chủ. ĐẠT.
Lỗi 4: dữ liệu thật (10.710 doc) chia trang như API (28 trang: 17 tổ máy, 11 bộ phận, mỗi trang ≤ 3 MB) đưa vào trang trắng chromium, `JSON.parse` + `put` y mã `gsStore`: tốc độ thường 2,3 s, 0 tác vụ dài; CPU ÷4: 6,0 s, 39 tác vụ dài, dài nhất 152 ms, tổng 3,8 s; ÷6: 8,2 s, 47 tác vụ, dài nhất 256 ms. Xảy ra một lần mỗi máy khi vào tab Tổ máy (và ít hơn sau các lượt đăng) làm gõ / cuộn giật trên điện thoại. Đề xuất: chỉ bắt đầu đồng bộ sau khi danh sách vẽ xong + rảnh (`requestIdleCallback`), hoặc theo lỗi 3 (đồng bộ ít hơn).

## 5. Lượng tải Supabase (tự tính: `standardOf` trên 438 NCC → 10.710 doc, đúng `select` của `syncQueryOf`)
| loại | doc | Supabase → Vercel | sau khi cắt (Vercel → trình duyệt) |
|---|---|---|---|
| tổ máy | 252 | 55,1 MB | 42,0 MB (doc lớn nhất 1.485 KB) |
| đầu phát | 3.431 | 7,0 MB | 4,5 MB |
| động cơ | 6.807 | 10,0 MB | 6,1 MB |
| BĐK | 220 | 1,0 MB | 0,4 MB |
| **cộng** | 10.710 | **73,2 MB** | **53,0 MB** (gzip ~3,4 MB) |
Khớp số tác giả (74 / 53 / 3,5). Mỗi máy lần đầu: 73,2 MB Supabase; sau đó chỉ doc đổi: tác giả đo 30 ngày = 300 lượt đăng, 32.590 doc, 356 MB thô (trần mỗi máy nếu mở tab sau mọi lượt đăng); số này KHÔNG kiểm được (clone chỉ có 53 commit, không có lịch sử Actions). Dùng khoảng 36–356 MB / máy / tháng (tuỳ mở tab bao lâu một lần). Đường cũ: mỗi lần mở tải doc một model (+ dấu), vài KB đến vài chục KB phía Supabase → vài MB / máy / tháng. So: máy ít dùng tốn gấp hàng nghìn lần. Với Supabase Free 5 GB / tháng (ghi trong `api/specstd.js`): chỉ lần đầu = 68 máy; thêm đồng bộ hằng tháng trần 356 MB → ~14 máy.
Cách giảm không đổi Supabase (đề xuất theo thứ tự lợi):
(a) Bỏ doc tổ máy khỏi đồng bộ nền (79 % byte: 42 / 53 MB), chỉ đồng bộ BĐK + động cơ + đầu phát (11 MB cắt, 18 MB Supabase); doc tổ máy tải một model khi mở như cũ (một vòng, song song với kho bộ phận, đã có sẵn). Lần mở đầu một model ~ 1 vòng chờ, các lần sau 0.
(b) Đồng bộ theo nhu cầu: chỉ đồng bộ từng loại khi người dùng mở chi tiết lần đầu (không đồng bộ khi chỉ vào tab xem danh sách), và chỉ NCC / khoá đã xem (đã có `?part=&key=`; thêm lô theo danh sách khoá), không toàn bộ.
(c) Bản CDN có kiểm quyền: bước 1 `GET /api/specstd?syncurl` (kiểm Bearer + thành viên bằng một truy vấn nhỏ, trả đường dẫn có chữ ký HMAC kèm dấu `at`), bước 2 `GET /api/specstd-snap?at=…&kind=…&page=N&sig=…` đọc Supabase bằng khoá dịch vụ, `Cache-Control: public, s-maxage=31536000, immutable` (khoá bộ nhớ theo `at`): nhiều máy dùng chung một lần đọc Supabase cho mỗi lượt đăng. Cần thêm một bí mật môi trường + trang con trỏ cố định theo `at` (không theo con trỏ riêng từng máy); chưa làm thử.
(d) Giảm tần suất: chỉ đồng bộ tối đa một lần / 24 giờ / máy hoặc khi bấm "Làm mới"; mặc định tắt trên điện thoại (`localStorage genbid:specsync` đã có công tắc).

## Việc chạy
- Trên 6db2e8de: Playwright `to-may-hien-ngay`, `to-may-bdk`, `tab-to-may`, `tang-toc-to-may` 32 / 32 qua; `web/api/test` 237 / 237; static + shim + investor 59 / 59. 14 / 14 của `to-may-hien-ngay` cũng qua trên 4584aece. Các test này KHÔNG bắt lỗi 1 và 2 (xem trên).
- Mã đo của phiên soát (không commit vào nhánh PR): `web/test/soat1633.spec.mjs` (P1 dấu đổi sau khi vào tab, P3 IndexedDB lỗi, P5 trang chủ, P6b gone, P7 con trỏ), `m5*.mjs` (kích cỡ), `m6.mjs` (CPU).
- Chưa làm: gộp thử #1633 với origin/main (chờ #1631 sửa xong, nhánh xếp trên nó); hai tab thật chạy đồng thời; Supabase thật (không có quyền, như tác giả).
- Câu cho Khoa: không có. Đề xuất: không bỏ nháp #1633 trước khi sửa lỗi 1 (bắt buộc) và 2; lỗi 3 quyết định theo (a) hoặc (b) trước khi merge, vì egress ảnh hưởng hạn mức Supabase Free.
