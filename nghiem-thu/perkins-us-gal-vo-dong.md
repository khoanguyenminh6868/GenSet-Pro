# perkins-us-gal-vo-dong — PR #1769 (nhãn vỡ dòng perkins n1090 / n1057 → A L) — 2026-12-15T10:15Z

**Kết luận:** PR nháp xong, CI xanh toàn bộ trên SHA chốt, mergeable clean. Không merge. Không còn câu chờ Khoa.

**PR #1769** `feat/perkins-us-gal-vo-dong` (base #1768 `feat/us-gal-nhan-dong` @07ca74b8, chồng #1750 → #1696) — SHA chốt `2218e4b1bbdde3630e4ff262d95d383b155a0ef9`
- Khoa duyệt 15/12/2026 (`cau-hoi/us-gal-tier4i.md` C1: ngoại lệ tường minh; C2: ô khoảng giữ chữ, không làm gì).
- `web/spec-norm.js`: danh sách `US_GAL_SPLIT` (NCC perkins + n 1090 / 1057 + dòng bảng nguyên văn + khoá / nhãn / ô, 4 mục); `normalizeRecord` gắn cờ `usGalSplit`, `capacity()` đọc như luật "litres (US gal)": số đầu + L, số trong ngoặc không đọc. Dòng đổi → hết hiệu lực. `normalize` một ô nhãn chỉ "litres" vẫn missing value (không nới luật chung).
- **Đúng 9 ô đổi** (bản chuẩn 11.523 doc: 9 doc đổi, chỉ oil_capacity / coolant_capacity):
  - dầu 2806A-E18TAG1A / TAG2 / TAG3 "62 (16.4)" (n1090 "| Total lubricating oil capacity, litres | 62 (16.4)") → gộp vào mục 62 L có sẵn;
  - dầu 2806A-E18TTAG4 / 5 / 6 / 7 "68 (18)" (n1090 "… litres | 68 (18)") → gộp vào mục 68 L có sẵn;
  - nước làm mát 403F-15G "6.0 (1.6)" (n1057 "| Total coolant capacity, litres | 6.0 (1.6)") → mục mới 6 L;
  - nước làm mát 403J-07G "2.6 (0.7)" (n1057 "… litres | 2.6 (0.7)") → mục mới 2.6 L.
  - So nội dung từng mục: 9 mục chữ mất, 7 mục A L thêm id perkins (TAG1A đã có), 2 mục mới; 0 doc mất / thêm, 0 mục khác đổi.
- Màn Động cơ (`partSheetVals` trên doc): 9 ô thành "62 L" / "68 L" / "6 L" / "2,6 L"; 2806A-E18TAG1A dầu hai dòng → một.
- normalizeRecord 85.981 bản ghi fromSupplier (271.785 thông số): 0 đổi. spec-diff 07ca74b8 ↔ nhánh: 0 đổi, 0 đảo vai.
- **Top 30** (do-gop.mjs, gốc 07ca74b8 ↔ nhánh 2218e4b1, cùng bidhist 09:27Z + cùng cn, 990 gói / 1.129 lượt / 0 lỗi): giống từng byte.
- verify 0 lỗi; quality --check không xấu đi; test 302 / 302 (spec-norm, so-hang-con-thieu / tiep-a / tiep-d, to-hang-thang-ncc, perkins-us-gal-vo-dong mới).
- Bẫy ghi `suppliers/CLAUDE.md` (mục Lớp chuẩn hoá); câu bẫy cũ `web/CLAUDE.md` cập nhật.

**Câu chờ Khoa:** không có (`cau-hoi/perkins-us-gal-vo-dong.md`).

**Phép kiểm:** tự chạy hết (script ngoài nhánh, scratchpad). CI trên 2218e4b1: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49508086925 , spec-diff …/49508086980 , web + khong-cat-chu …/49508087144 , server …/49508086949 .
Danh sách đủ: `nghiem-thu/perkins-us-gal-vo-dong.tsv`.

---

## Chi tiết
- Bảng 223 (403F-07G, n1057) cũng có đúng dòng "| Total coolant capacity, litres | 2.6 (0.7)" nên cùng ngoại lệ áp nếu sau này có doc động cơ 403F-07G; hôm nay không có doc này (catalog không có model), nên không đổi gì.
- Bảng chung n1057 (bảng 221 "Datasheet: 403J and 403F", dòng nhiều ô) không khớp dòng ngoại lệ → không đổi.
- Thứ tự merge: #1696 → #1750 → #1768 → #1769; khi base merge, #1769 đổi base sang main. `spec-norm.js` thuộc READERS của dấu bản chuẩn → băm đổi, bản chuẩn đăng lại khi merge.
- Mục chữ perkins còn lại trong bản chuẩn sau nhánh: chỉ ô khoảng (C2) — "26-30 (6.9-7.9)", "13-16 (3.4-4.2)", "34-41 (9-11)", "6.0-7.0 (1.6-1.9)", "6.9-8.2 (1.8-2.2)", "13-16 litres".
