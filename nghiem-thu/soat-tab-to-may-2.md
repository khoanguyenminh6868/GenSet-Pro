# Soát độc lập ba PR tab Tổ máy (12/12/2026): #1531 → #1528 → #1530

KẾT LUẬN: cả ba ĐẠT, merge theo thứ tự #1531 → #1528 → #1530 được. Không có lỗi chặn trong mã. Một việc THỦ TỤC bắt buộc trước khi merge #1530 (xem "Lỗi chặn").
- #1531 6609c97a07d698452b8780272ad0afb976495775: ĐẠT. #1528 faf8bfb1007f38998a6b6346007ebfeeb4c70f83: ĐẠT. #1530 9c403d0cb328064e05df3baba29321690351da1c: ĐẠT (sau khi gỡ xung đột, bên dưới).
- Gộp thử cả ba trên main 2ab39785 (#1519 #1520 #1523 đã trong main): #1531 + #1528 KHÔNG xung đột; #1530 xung đột ở `web/to-may.js`
  (cơ học: hai PR cùng thêm khối ở cuối tệp). Gỡ bằng GIỮ CẢ HAI khối (`extra` của #1531 + khối `NO_VALUE` / bộ phận của #1530; dòng
  `Object.assign(api, extra)` ở cuối giữ nguyên). Bản đã gỡ: toàn bộ test dưới đây chạy trên bản này.
- Bản gộp: Node suppliers 2.832 ca, 2.830 qua, 0 hỏng, 2 bỏ qua; web/api 251 / 251; test tĩnh web 54 / 54; Playwright cả bộ 329 ca: 324 qua,
  5 hỏng (file-transfer ×3, lam-ro, web3 PDF) y hệt trên origin/main ở máy cloud (đã chạy riêng trên main: cùng 5 ca, 30 qua) = lỗi môi trường, không do PR.
- `tab-to-may-so.mjs`: 43.423 dòng, 344.632 / 344.632 giá trị tổ máy vẽ đủ, 52.600 lượt bộ phận / 65.136 mục vẽ đủ; 0 lệch mọi loại. `verify.mjs` 440 hồ sơ 0 lỗi.
  `spec-diff` main ↔ bản gộp: 66.139 → 66.139 bản ghi, 0 đổi / mất / thêm, đảo vai 0 → 0.
- Top 30 Gợi ý (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, bidhist 957 gói / 1.107 lượt tải 16:55Z dùng chung): main ↔ bản gộp GIỐNG HỆT TỪNG BYTE (`cmp` out.json 143.774.261 byte, 0 lượt khác). Đo được, không thiếu quyền.
- Số đo bản gộp: tổng dòng bảng 49.007 → 49.007; 33.712 model, 6.000 model tách, 43.423 dòng; từng model: 0 lệch tổng dòng, mỗi dòng nguồn ở đúng một cấu hình.
- Thời gian (Playwright, dữ liệu THẬT 440 NCC, 33.712 model / 43.423 dòng, máy cloud): danh sách hiện 13,4 s (main) → 13,5 s (gộp), gần hết là dựng danh mục;
  gõ ô tìm mỗi ký tự 17–98 ms → 17–97 ms (ký tự đầu "500": 151 → 188 ms, "QSK19-G3": 39 → 40 ms). Không đổi đáng kể.
- Ảnh máy tính + điện thoại 390 ở `nghiem-thu/soat-tab-to-may-2/`; không tràn ngang trang (scrollWidth 375 ≤ 390). MỘT lỗi hiển thị nhỏ ở #1528 (bên dưới).
## Lỗi chặn
- (thủ tục, không phải lỗi mã) #1530 có base là nhánh của #1528. Sau khi #1528 squash-merge, GỘP #1530 vào main bị xung đột ở 4 tệp (`web/to-may.js`, `web/index.html`,
  `web/test/to-may-tach-dong-co.spec.mjs`, `web/CLAUDE.md`) vì commit của #1528 bị nhân đôi. Cách đã thử chạy được: chỉ áp phần RIÊNG của #1530 (`git diff
  claude/to-may-tach-dong-co claude/to-may-thong-so-bo-phan`, hai commit a20d3397 + 9c403d0c) lên main đã có #1531 + #1528: chỉ còn MỘT xung đột ở cuối `web/to-may.js`, gỡ như trên.
  Việc làm: rebase #1530 lên main mới SAU KHI merge #1531 và #1528 (`git rebase --onto origin/main claude/to-may-tach-dong-co`), gỡ xung đột `to-may.js` bằng giữ cả hai khối, chạy lại test của PR.
## Nên sửa (không chặn)
- #1528, điện thoại 390: dòng tóm tắt của nút "Tìm kiếm / lọc" hiện "33712 model · 43423 cấu hình theo…" bị CẮT chữ ở mép (ảnh `danh-sach-dien-thoai.png`); trang không tràn ngang
  (1 phần tử vượt mép, `overflow` cắt). Nên cho chữ xuống dòng hoặc rút gọn ("43423 cấu hình").
- #1530: tên ca test `to-may-tach-dong-co.spec.mjs:134` còn ghi "trường trống 'Nguồn không ghi'" trong khi code và phép kiểm là "Chưa có số" (chỉ tên).
- #1530: PR body ghi egress trung vị 2,5 KB, p95 11,1 KB, tối đa 48,9 KB; tôi đo lại độc lập (mọi dòng, cùng cắt như API, gồm BĐK): trung vị 1,64 KB, p95 10,2, p99 24,7, tối đa 47,7 KB. Cùng bậc; không ảnh hưởng kết luận.
## Câu cần Khoa quyết (đề xuất kèm theo)
1. owner / admin cũng KHÔNG thấy "Bảng gốc từ website" (chỉ vai chữ "superadmin"). Đúng chữ duyệt "chỉ superadmin". Đề xuất: giữ.
2. (Đã có ở báo cáo PR) 45 NCC genset_oem có bảng gốc mà 0 tổ máy: thành viên thường không còn thấy bảng nào của họ. Đề xuất: giữ ẩn như duyệt, việc sau rà 45 NCC.
3. Sau khi merge #1528, bản chuẩn đăng lại: trong lúc web mới chạy mà bản chuẩn cũ (hoặc ngược lại) chi tiết chỉ hiện câu "Bản chuẩn chưa có model này" / "Web và bản chuẩn khác phiên bản mã" + số đọc từ bảng; không hiện số sai. Không cần quyết, chỉ biết.
   RỦI RO CHƯA KIỂM ĐƯỢC: khoá có "@" và "+" qua PostgREST (đường dẫn JSON `data->models->"khoá"`) chưa thử trên Supabase thật (khoá mới chưa có trên máy chủ). Nếu PostgREST từ chối, API tự đọc cả doc NCC (tới 1,59 MB mỗi lần mở một chi tiết ở NCC lớn nhất; vẫn đúng, chỉ tốn egress).
   Đề xuất: sau khi bản chuẩn mới đăng, gọi một lần `/api/specstd?part=genset&sid=<NCC>&key=<khoá có @>` và xem trường `via` ("model" = tốt, "doc" = đang đọc cả doc).

---
## Chi tiết

### #1531 (ĐẠT)
- (1) Tờ riêng, dựng lại độc lập trên bản gộp: mọi dòng nguồn không có `line` của mọi dòng tổ máy = 3.041 tờ khác nhau (PR đếm 3.242 theo lượt dùng), 80.098 dòng:
  0 không tìm thấy tờ, 0 sai `n`, 0 ô thiếu chữ (theo thứ tự), mọi ô có trong tệp nguồn `sources/<NCC>/<n>.md`, 0 thẻ HTML lạ. Dữ liệu độc (`<script>`, `"><svg onload=1>`, `<img onerror>`,
  `&amp;`, `javascript:`) bị escape hết, chữ hiện nguyên văn. Link nguồn qua `safeUrl` (http / https / "#"). Tải thêm 0 KB (test bắt yêu cầu mạng).
- (2) `findRow` trên MỌI dòng động cơ có tên tổ máy: 47.031 / 47.031 ra đúng cấu hình chứa dòng nguồn (cả trên bản gộp #1528, chọn theo động cơ); Back / Escape về Gợi ý, đường dự phòng: test PR qua.
- (3) Vai trò: superadmin thấy; member / owner / admin không có `#supRawTables`, `data-spect`, `data-supline`. PR nói đúng "ẩn trên màn, không phải chặn quyền".
- Test nhánh riêng (ba-viec-man-hinh, sup-spec-table, tab-to-may, sup-gensets, spec-std): 84 / 84.
### #1528 (ĐẠT)
- Từng model (so dòng main ↔ gộp, key = NCC + model): tổng dòng bảng 49.007 = 49.007, 0 model mất / thêm, 0 lệch tổng, mỗi dòng nguồn ở đúng một cấu hình, 0 dòng nhân đôi;
  hợp công suất / tần số / động cơ / đầu phát của các cấu hình = của model trước, từng cấu hình ⊆ của model trước; 27.712 model không tách: nội dung y hệt. (Đo riêng nhánh #1528 cho 48.996 vì
  nhánh chưa có #1523; trên main hôm nay 49.007.)
- Công suất / đầu phát của dòng chỉ từ dòng bảng của động cơ đó: mã `indexOf` chỉ gom vào cấu hình các use mà `configsOf` gán cho nó (power / freq / role lấy từ chính use); hai bên đo ở trên khớp.
- Khoá giống hệt ở ba nơi: `tab-to-may-so` so 43.423 khoá của `web/to-may.js` với doc `spec-standard.mjs`: 0 chỉ có ở một bên, 0 lệch tên. Khoá lớn nhất 53 ký tự (giới hạn API 200). `gensetQueryOf` / `partQueryOf` đưa khoá qua
  `encodeURIComponent` ("@" → %40, "+" → %2B; đã in chuỗi truy vấn); lỗi PostgREST thì đọc cả doc (xem rủi ro ở trên). Trước PR không khoá nào chứa "@" hay "+" (nên `dupCodes` cắt `@.*` an toàn).
- Link `#to-may` cũ vẫn mở màn Tổ máy; khoá cũ `<NCC>|<model>` của model đã tách → bảng các cấu hình (test PR qua). Bộ đếm: "33712 model · 43423 cấu hình theo động cơ"; ô NCC và hãng (54 hãng) đếm model, 0 lệch so đếm tay.
- Web mới + bản chuẩn cũ (thử bằng Playwright: doc tổ máy khoá cũ `LG22C`, chưa có khoá `@`): chi tiết hiện "Bản chuẩn chưa có model này …" + dòng bảng đọc từ NCC, khối động cơ vẫn hiện; không số sai. Ngược lại (web cũ + bản chuẩn mới): web cũ hỏi khoá `<model>` mà doc mới chỉ có `<model>@<động cơ>` → cũng "chưa có model này" (suy từ mã, không chạy).
### #1530 (ĐẠT)
- Khối "Thông số động cơ / đầu phát / bộ điều khiển <hãng> <model>" của đúng bộ phận của DÒNG (cấu hình đã tách: động cơ của chính dòng); BĐK chỉ khi doc tổ máy ghi `controller_model` và mã có trong danh mục.
  8.063 doc bộ phận, 65.136 / 65.136 mục vẽ đủ, 0 dòng thiếu doc, 0 lệch.
- Câu phân biệt có mặt ở mọi khối: "Số của model <bộ phận> trong bản chuẩn, gộp từ mọi nhà cung cấp và tờ của hãng; không phải số nhà cung cấp ghi cho tổ máy này." + link sang trang bộ phận (ảnh thong-so-dong-co-*.png).
- Trường trống ghi "Chưa có số" (cả khối tổ máy lẫn bộ phận); không còn chuỗi "Nguồn không ghi" nào trong khối (chỉ còn "Nguồn không ghi hãng" ở danh sách / Danh mục, việc khác). Cấu hình `@-`: "Không có mã động cơ đọc được".
- Tải thêm khi mở chi tiết: 1–4 doc nhỏ; đo lại 1,64 KB trung vị, p95 10,2 KB, tối đa 47,7 KB; danh sách 0 byte. Chỉ tải khi mở, nhớ trong trang.
- Lỗi tải: doc bộ phận lỗi 5xx → "Không tải được bản chuẩn từ máy chủ (máy chủ trả 503). Tải lại trang để thử lại." (test 503 qua); quá hạn → "quá N giây"; không có doc → "Bản chuẩn chưa có model động cơ này"; lệch dấu → câu lý do, không hiện số. Doc tổ máy lỗi → bảng NCC + câu lý do (ảnh trên điện thoại).
- Test nhánh riêng cộng bản gộp: to-may-tach-dong-co 7 ca + ba-viec-man-hinh qua; API `specstd` 251 / 251 (web/api).
