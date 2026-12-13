# pdf-cau-8 (PDF câu 8, Khoa 13/12/2026)
- 2026-12-13 03:00 UTC: ĐÃ SỬA soát #1565 N1 — 11 model pauway "403D-15G" ↔ "403D-15G L" giữ HAI cấu hình như main (cfgRow chỉ khi dòng web có MÃ khác), test khoá. Dừng. Không merge.
- #1565 `pdf-cau-8/chung` đầu 603a7d51 (sửa N1 ở 92c289c1; đã gộp main có #1552, #1581 landtop). #1582 `pdf-cau-8/pr2` đầu 2c6e1b68.
- Đo lại (aaa5d57f ↔ sửa): spec-diff 0 khác; tab-to-may-so 0 lệch; test 3.288 / 0 lỗi; top 30 0 / 1.126 lượt đổi; bản chuẩn 11 model = main.
- Rà cặp mã tờ đầu / đuôi mã web (3 NCC): 29 cặp, liệt kê `nghiem-thu/pdf-cau-8.tsv` phần "cap-dau-duoi"; không cặp nào còn gộp ngoài 14 tờ (d) kaihua (đúng 8d).
- Gộp main 04:50 UTC (#1581 landtop): `sheetParts` áp cả landtop — 11 cặp tờ cùng tên tổ máy hai động cơ (LTP34R ZH490ZD / ZH4102D …) trên main đang gộp bản ghi đầu phát, nay tách (spec-diff main ↔ nhánh: 0 đổi, 0 mất, 301 thêm = 290 PR 1 + 11 landtop). tab-to-may-so 0 lệch; test 3.324 / 0 lỗi; top 30 main ↔ nhánh 447 / 1.126 lượt đổi, 0 chưa giải thích, 0 dòng landtop.
- PR 3 (voltgent Industrial Range + ô nạp khí cắt): CHƯA LÀM → phiên mới, bàn giao `nghiem-thu/pdf-cau-8-ban-giao.md`.
- Câu chờ Khoa: đuôi MTU "…F" / "…S" (8 tờ kaihua) để cấu hình riêng; tên in cắt "PWY2500TF-6"; 4 tờ hai bản cùng model + động cơ không nạp.
- Bị chặn: không.
- 2026-12-13 05:20 UTC (theo tin điều phối 04:51): ĐÃ gộp main mới (#1581 landtop) — #1565 đầu 603a7d51, #1582 đầu 2c6e1b68; verify 0, test suppliers + web 3.324 / 0 lỗi, tab-to-may-so 0 lệch. PHẦN RIÊNG Y HỆT BẢN SOÁT: so diff (main ↔ nhánh) với diff đã soát (3fa6e855 ↔ 755ce67e) theo từng tệp: 167 / 167 tệp giống, khác chỉ 2 dòng NAMING đổi chỗ trong sheet-datasheets.mjs (cùng nội dung) và quality-baseline.json (sinh lại sau gộp). Dữ liệu / luật không đổi; hệ quả duy nhất trên NCC khác: landtop 11 bản ghi đầu phát không còn gộp giữa hai tờ (luật sheetParts đã soát). Không đẩy thêm, không merge.
