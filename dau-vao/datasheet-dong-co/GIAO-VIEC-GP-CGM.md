# Cào toàn bộ datasheet của green-power-generators và cgm-italia

Khoa 07/12/2026 ("cào tất cả datasheet của green-power và cgm"). Người lập: phiên điều tra IB2600601829 (cloud).
Chạy trên máy Khoa (KhoaMiniPC): cloud bị proxy chặn `www.greenpowergen.it` (403) và không có `pdftotext` của xpdf (`-table`),
mà `crawl-datasheets.mjs` / `maker-datasheets.mjs` bắt buộc dùng bản này (suppliers/CLAUDE.md: xpdf của Git đứng đầu PATH).

## Vì sao cần
- Hồ sơ hai NCC hiện chỉ có trang sản phẩm + 1 catalog chung (`sources/<id>/1001.md`). Bảng tổng của green-power không có dung tích,
  đường kính × hành trình…; cột CIL. gõ sai số xi lanh ở vài dòng (PR #1340: DC09 6 ↔ 5, DC13 02 14 8 ↔ 6).
- Tờ PDF riêng của từng tổ máy ghi đủ phần động cơ: hãng + model, số xi lanh, dung tích (cc), …, đầu phát, BĐK.

## green-power-generators
- Mỗi trang hãng động cơ (`specs/green-power-generators.json`, 39 trang) có cột DOWNLOAD: 4 PDF / tổ máy, ví dụ
  `https://www.greenpowergen.it/wp-content/uploads/2026/08/GP280-SCANIA-ST-0.pdf`. ST / LE / LI / MC = bản đầu phát
  STAMFORD / LEROY SOMER / LINZ / MECC ALTE (phần động cơ giống nhau, phần đầu phát khác) → giữ cả 4.
- Đếm thử: trang Scania 52 PDF, trang Baudouin ~148 PDF (đã kiểm 07/12 bằng Firecrawl). Tổng có thể gần / vượt 999.
- Lệnh: `node suppliers/crawl-datasheets.mjs green-power-generators --max 999` (xpdf đầu PATH, bọc `timeout`).
  BẪY: số tệp 1001–1999 (2001+ là Tìm NCC). Nếu `tried` chạm 999 → DỪNG, báo số link chưa cào, KHÔNG để n vượt 1999
  (cần sửa script: chia dải hoặc giữ một bản / tổ máy — hỏi Khoa).
- Ba tờ đã đọc thử (Firecrawl, chỉ để đối chiếu, không lưu): GP280-SCANIA-ST-0 "SCANIA DC09 072A 0211 | 5 xi lanh | 9300 cc";
  GP560-SCANIA-ST-0 "SCANIA DC13 072A 0214 | 6 | 12700 cc"; GP10006M31-BAUDOUIN-ST-0 "Baudouin 6M31G1000/5 | 12 | 31800 cc".
- Tờ GP10006M31-BAUDOUIN-* (4 bản) ghi 12 xi lanh / 31800 cc, chép của 12M26G1000/5 (Baudouin / Weichai: 6, 149 × 177, 18,52 L):
  Khoa 07/12 đã duyệt bỏ số này → thêm `dropspec` keys ["cyl", "disp"] cho các tờ đó (cùng khối `cil-green-power` trong
  `web/catalog.js` của PR #1340), không ghi số thay.

## cgm-italia
- Trang sản phẩm (`/en/industrial-generating-sets`, `/en/eco-power-generating-sets`) chỉ trỏ catalog chung
  `pdf/download/industrial/it-en-fr-industrial.pdf` (đã có 1001) → `crawl-datasheets.mjs` KHÔNG thấy tờ từng model.
- Tờ từng model có thật theo mẫu `https://www.cgmitalia.it/pdf/industrial/<hãng>/it-en-fr-<model>.pdf`
  (tìm thấy bằng search: `industrial/baudouin/it-en-fr-80B.pdf`, `industrial/baudouin/it-en-fr-800B.pdf`; portable:
  `pdf/portable/super-power-inverter/it-en-fr-3300IE.pdf`).
- Cách làm: lấy danh sách model tổ máy TỪ CHÍNH catalog đã lưu (`cn/cgm-italia.json`, bảng n1001), thư mục `<hãng>` chỉ dùng
  tên đã thấy ở một link thật (search `site:cgmitalia.it/pdf/industrial <hãng>`); không đoán tên model. Tải từng URL,
  404 thì bỏ (ghi vào danh sách "không có tờ"). Đọc bằng `maker-datasheets.mjs cgm-italia <url...>` (cùng cách đọc PDF)
  hoặc mở rộng `crawl-datasheets.mjs` nhận danh sách URL — chọn cách nào thì ghi rõ trong PR.

## Sau khi cào (cả hai)
1. `merge-specs.mjs <id>` → `verify.mjs` → `node suppliers/quality.mjs --check` → spec-diff (CI).
2. Đối chiếu số tờ ↔ bảng tổng (xi lanh, công suất): liệt kê mọi chỗ khác, KHÔNG tự sửa; ngoại lệ mới cần Khoa.
3. PR nháp (đụng `candidates` / `modelFacts`): điều phối đo top 30, giải thích từng dòng ra / vào.
4. Luật chung: chỉ nguồn của chính NCC; gặp đăng nhập / CAPTCHA / 401 / 403 thì dừng nguồn đó và báo; không đổi User-Agent của script.
