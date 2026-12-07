# Soát PR #1340 lần 2 (cil-green-power, cd4ec0bc → 02a3437d) — dropspec cyl 8M21G660/5 (07/12/2026, chỉ đọc)

**KẾT LUẬN: ĐẠT** — không có lỗi chặn.

- `git diff cd4ec0bc 02a3437d`: đúng một commit, 2 tệp — `web/catalog.js` (+1 mục `dropspec` `cyl` n110 "g:GP610 A/B", thêm tham số
  `khoa` mặc định giữ nguyên chữ của 3 mục cũ) và `suppliers/cil-green-power.test.mjs` (thêm ca GP610 A/B → 8M21G660/5 vào test
  dropspec). Không phần nào khác.
- Dòng nguồn trong mục khớp nguyên văn `sources/green-power-generators/110.md` dòng 102: "| GP610 A/B | O | 550 | 600 | 8M21G660/5 | E | 6
  | 92,8 | …" (ô CIL. = 6).
- Số đối chứng đúng là tờ hãng: `cn/baudouin.json` role engine_maker, nguồn n117 = https://baudouin.com/engine_product/8m21/;
  `sources/baudouin/117.md` dòng 103–105 "Cylinders: 8", "Bore & Stroke (mm): 127x165", "Total Displacement (L): 16.72"; dòng 122 có
  đúng mã "8M21G660/5". Đúng luật Khoa "tờ hãng đủ để dropspec" (pr4.md dòng 9). Chỉ bỏ `cyl` (bảng không có cột dung tích), không ghi số thay.
- **Không đụng bản ghi khác** — so MỌI bản ghi `C.fromSupplier` của mọi NCC (64.970 bản ghi) cd4ec0bc ↔ 02a3437d: **1 bản ghi đổi**
  (green-power n110 dòng 38 GP610 A/B / 8M21G660/5: `specs` mất `cyl`, bản ghi vẫn còn), 0 thêm, 0 mất.
  Bản chuẩn `spec-standard --out` (9.830 doc), `diff -r`: **1 doc đổi** (engine 8M21G660/5: mất `cylinders` = 6 của green-power n110).
- **Test**: `cil-green-power.test.mjs` 6/6 đạt trên bản gộp 02a3437d + origin/main 67ef74bb (gộp sạch, không xung đột);
  toàn bộ `suppliers/*.test.mjs` trên bản gộp: **2.404 đạt / 0 lỗi / 2 bỏ qua**. `verify.mjs` 0 lỗi. CI trên 02a3437d: web, suppliers, server, spec-diff đạt.
- Câu cần Khoa: không.

Ghi nhận (không chặn): sau dropspec, bản chuẩn 8M21G660/5 không còn `cylinders` (số 8 của Baudouin n117 không vào bản chuẩn từ tờ đó).
Đúng tinh thần "thà thiếu"; muốn có 8 thì là việc riêng (bộ đọc tờ hãng Baudouin), không thuộc PR này.
Top 30 trên 02a3437d: tác giả ghi đang đo lại (kỳ vọng 23 lượt) — điều phối đọc kết quả của tác giả.
