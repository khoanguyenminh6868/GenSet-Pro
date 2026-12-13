# pdf-cau-8 (PDF câu 8, Khoa 13/12/2026)
- 2026-12-13 01:55 UTC: đã gộp main (#1544, #1546, #1583) → #1565 đầu aaa5d57f, #1582 đầu 461e2e07 (CI #1582 xanh ở đầu trước); test 3.288 / 0 lỗi; CI web đỏ trước đó do test bộ chọn Xuất xứ của main (sửa ở #1585). PR 1 + PR 2 XONG, dừng vì bộ nhớ phiên > 45 %. Không merge.
- PR 1 #1565 `pdf-cau-8/chung` 0109f584 (trên #1552, đã gộp #1544 + #1546): hạ tầng chung `sheetTake` / `sheetConfigs` + `cfgRow` / `configsOf` / `sheetParts`; +21 / +16 / +116 tờ. spec-diff 0 đổi / 0 mất / 290 thêm; tab-to-may-so 0; test 2.945 / 0 lỗi; top 30 485 / 1.126 lượt đổi, 0 chưa giải thích.
- PR 2 #1582 `pdf-cau-8/pr2` a49c2b26 (base pdf-cau-8/chung): genset_type (3 NCC) + iso8528_class (pauway); thương hiệu / nơi SX / bước tải: tờ không ghi. Top 30 0 đổi; test 3.272 / 0 lỗi.
- PR 3 (voltgent Industrial Range + ô nạp khí cắt): CHƯA LÀM → cần phiên mới, bàn giao `nghiem-thu/pdf-cau-8-ban-giao.md`.
- Báo cáo: `nghiem-thu/pdf-cau-8.md` + `.tsv`.
- Câu chờ Khoa: đuôi MTU "…F" / "…S" (8 tờ kaihua) để cấu hình riêng; tên in cắt "PWY2500TF-6"; 4 tờ hai bản cùng model + động cơ không nạp.
- Bị chặn: không.
