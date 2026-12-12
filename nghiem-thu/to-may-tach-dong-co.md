# Nghiệm thu: tổ máy tách theo động cơ + thông số chuẩn của bộ phận trong chi tiết (to-may-tach-dong-co, 12/12/2026)

KẾT LUẬN: xong cả hai việc, hai PR nháp, chưa merge. PR 1 #1528 (base main, đã gộp main có #1519) đầu faf8bfb1; PR 2 #1530 (base nhánh
#1528) đầu 9c403d0c. SHA đầy đủ ở trang-thai/to-may-tach-dong-co.md.
- Việc 1: một dòng = NCC + model + động cơ. 33.712 model → 43.423 dòng; 6.000 model tách (+9.711 dòng). Tổng dòng bảng 48.996 trước = sau,
  0 mất / 0 nhân đôi, 27.712 model không tách giữ nguyên khoá + nội dung. tab-to-may-so.mjs: 43.423 / 43.423, 0 lệch.
- Việc 2: chi tiết hiện khối "Thông số động cơ / đầu phát / bộ điều khiển <hãng> <model>" của đúng bộ phận đi kèm (doc bản chuẩn, câu
  "không phải số NCC ghi cho tổ máy này"), mọi trường kể cả trống ("Chưa có số", không gập). 65.090 / 65.090 mục bộ phận vẽ đủ.
- Gợi ý cấu hình: 9.661 doc động cơ / đầu phát / BĐK có hash GIỐNG HỆT trước ↔ sau; diff không đụng catalog.js / config-bot.mjs /
  modelFacts. CHƯA đo top 30 bằng do-gop.mjs (máy cloud không có bidhist, không token): điều phối đo trên máy bot nếu cần.
- Egress mở chi tiết: 0,8 → 2,5 KB trung vị (p95 11 KB, tối đa 49 KB). Danh sách 0 byte tải thêm. indexOf (Node): 0,46 → 0,66 s.
- So với số điều phối (main): 33.712 / 33.651 model (#1521 tách 60 khoá), 6.000 / 6.106 model ≥ 2 động cơ (đo theo khoá danh mục; theo
  chữ ghi 6.049), 1.548 / 1.603 model công suất khác (bỏ Hz). Bảng đủ ở phần chi tiết.

CÂU CẦN KHOA QUYẾT (điều phối trả lời 12/12/2026: 1, 3, 5 giữ như đang làm; 2 giữ, sẽ trình Khoa; 4 đổi thành "Chưa có số", đã làm ở #1530):
1. Model CHỈ MỘT động cơ + dòng không có mã động cơ (97 model, 129 dòng; 31 model dòng không mã có công suất khác): đang gộp chung như
   trước. Đề xuất: GIỮ gộp (phần lớn là bảng không ghi mã của cùng NCC cho cùng model); danh sách `to-may-tach-dong-co-mot-dong-co.tsv`.
2. 366 model có hai khoá động cơ chỉ khác 1–2 ký tự cuối (170 cặp: KTA38-G2 / G2A 17 model, 4008TAG2 / TAG2A 14, 6KTAA25-G32 / G32.1 8,
   previa PR550SD 6KTAA25-G33 / G33.1 …): đang TÁCH theo khoá, không tự gộp. Đề xuất: giữ tách; gộp ca nào thì Khoa chỉ danh sách tường
   minh. Danh sách `to-may-tach-dong-co-nghi-cung-ma.tsv`.
3. Dòng ghi hai mã động cơ trong một ô (115 dòng, 42 ở model đã tách): đang là cấu hình riêng "A + B" (không chia dòng cho hai cấu hình).
   Đề xuất: giữ.
4. ĐÃ QUYẾT (điều phối): trường trống ghi "Chưa có số" (trước là "Nguồn không ghi"); chú thích rê chuột giữ cả hai lý do (nguồn không
   ghi / bộ đọc chưa đọc được). Test + ảnh đã cập nhật.
5. Cấu hình `@-` (57 model, 185 dòng) ghi "Không có mã động cơ đọc được", KHÔNG ghi "nguồn không ghi động cơ": 17 cấu hình có dòng ghi
   chữ động cơ mà bộ đọc chưa ra mã (vd. kaichen KCC350GF "Chongqing Cummins NTA855-G2A" ở cột đầu phát). Đề xuất: giữ chữ này.

---

## Chi tiết

### Số đo so với điều phối (điều phối đo trên main; tôi đo trên nhánh #1521 vì PR chồng lên nó)
| | điều phối | đo lại | giải thích |
|---|---|---|---|
| model | 33.651 | 33.712 | #1521 tách 60 khoá tổ máy gộp nhầm (dấu chấm) → +61 |
| có động cơ | 32.708 | 32.768 | cùng lý do |
| model ≥ 2 động cơ | 6.106 | 6.000 | theo khoá danh mục (gộp cách viết); theo chữ ghi (joinKey) ra 6.049; phần còn lại không tái lập được cách đo |
| dòng thêm | ~9.825 | 9.711 | như trên |
| công suất khác giữa động cơ | 1.603 | 1.548 (bỏ Hz) / 2.145 (tính Hz) | so tập mức + kVA + kW của từng cấu hình |

Doc tổ máy của bản chuẩn: 39,1 → 45,8 MB tổng; doc NCC lớn nhất 1,18 → 1,59 MB (chỉ đường dự phòng "đọc cả doc" của API). Giá trị tổ máy
292.334 → 342.821 (cùng một số không còn gộp chung giữa các cấu hình của một model); sau khi gộp main có #1519 (catalog.js đọc thêm):
344.577 / 344.577, vẫn 0 lệch.

### Luật khoá (PR 1)
- Động cơ của MỘT dòng bảng = các khoá bản ghi động cơ của danh mục (`e.key`; cách viết đã gộp: wintpower WTC530 "QSZ13G3" /
  "QSZ13-G3" là một) đọc từ đúng dòng đó, nối "+".
- Model ≥ 2 khoá → `<model>@<động cơ>` mỗi khoá một dòng; dòng không có bản ghi động cơ → `<model>@-`. Model 1 / 0 khoá → khoá cũ.
- Luật ở hai nơi sửa cùng lúc: `configsOf` (web/to-may.js) và đầu phần "Genset rows" (suppliers/spec-standard.mjs).
- api/specstd.js `?part=genset&sid=&key=` không đổi (khoá có "@" / "+" đi qua encodeURIComponent; PostgREST lỗi thì đọc cả doc NCC).
- Link / lịch sử Back mang khoá cũ `<NCC>|<model>` của model đã tách: mở bảng các cấu hình (`gsModelHtml`); model không tách: mở thẳng.
- Đếm: "N model · M cấu hình theo động cơ" ở tab, ô lọc, hồ sơ NCC; ô chọn NCC / hãng đếm model.
- spec-value-check `dupCodes`: cấu hình của một model không bị coi là trùng mã.

### Thông số bộ phận (PR 2)
- `?part=engine|alternator|controller&key=<khoá>` (không `fields`) → một doc, mục cắt như KEEP + `suppliers` của doc.
- Tải chỉ khi mở chi tiết, nhớ trong trang; dấu phiên bản kiểm riêng các NCC của doc; lỗi / chưa có / lệch → câu lý do, không số.
- Hiển thị: công suất cơ (mức là tiêu đề, đơn vị của mục, tốc độ ghi chú), định mức đầu phát theo điện áp, I/O BĐK, khí thải, enum có
  nhãn Việt, "N NCC ghi" mỗi giá trị; không đơn vị mặc định, không quy đổi. Quét mọi doc bộ phận: 0 chữ hỏng.
- BĐK: chỉ khi doc tổ máy ghi `controller_model` và mã có trong danh mục (69 lượt trên toàn bộ).
- Tờ một model (2.485 model không có dòng nguyên văn): CHƯA làm (chờ Khoa duyệt như brief).

### Kiểm
- Node: to-may-tach-dong-co, to-may-thong-so-bo-phan, tab-to-may, to-may-dau-cham, spec-standard, spec-value-check, trung-ma-30-11,
  gia-tri-sai, geo-vote, spec-stamp, api specstd / specstd-loi, static, shim-specstd: đạt.
- Playwright to-may-tach-dong-co.spec.mjs (7 ca: LG22C hai dòng, dòng không mã, link cũ, hồ sơ NCC, điện thoại, khối động cơ đủ mục +
  chỉ tải khi mở + không tải lại, lỗi 503) + tab-to-may / sup-gensets / spec-std: 40 / 40. Cả bộ: 303 / 310; lỗi ở tải tệp / xem PDF
  cũng lỗi trên nhánh #1521 (môi trường cloud), file-transfer:370 + smoke:327 đạt khi chạy lại riêng.
- Ảnh (dữ liệu NCC trong repo: longkai-power, kaichen-jiangsu): thư mục `nghiem-thu/to-may-tach-dong-co/` (máy tính + điện thoại).
- Danh sách mọi model đã tách: `to-may-tach-dong-co.tsv` (6.000 dòng: động cơ, số dòng, công suất khác).

### Hiệu năng
- Lần mở đầu ~40 s trên máy chậm chủ yếu là dựng danh mục (catalog build, không đổi). indexOf thêm một lượt tra khoá động cơ mỗi
  use: Node cloud 0,46 → 0,66 s (6 lượt × 2, xen kẽ). Dữ liệu danh sách không tải thêm (dựng từ danh mục trên máy).
