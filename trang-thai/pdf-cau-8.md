# pdf-cau-8 (PDF câu 8, Khoa 13/12/2026)
- 2026-12-13 00:20 UTC: PR 1 XONG mã + dữ liệu, PR nháp #1565 `pdf-cau-8/chung` 0109f584 (trên #1552, đã gộp #1544 + #1546). Không merge.
- Hạ tầng chung dùng được cho NCC PDF sau: `sheetTake` (sheet-datasheets.mjs: model mới / khác động cơ / dòng web hai mã; loại mã cắt), `sheetConfigs` + `cfgRow` (catalog.js), `configsOf` (to-may.js + spec-standard.mjs), `sheetParts` chặn mergeRepeats gộp hai tờ.
- Nạp thêm: pauway 21, voltgent 16, kaihua 116 tờ. spec-diff 0 đổi / 0 mất / 290 thêm; tab-to-may-so 0 lệch; verify 0; test 2.945 / 0 lỗi.
- Đo PR 1 XONG: top 30 485 / 1.126 lượt đổi, 0 dòng chưa giải thích. Báo cáo nghiem-thu/pdf-cau-8.md + .tsv. Đang làm PR 2 (nhánh pdf-cau-8/pr2).
- Câu chờ Khoa: đuôi MTU "…F" / "…S" (8 tờ kaihua) để cấu hình riêng; tên in cắt "PWY2500TF-6" nạp theo tên in.
- Bị chặn: không. (Cloud: không chạy được Sync-DieuPhoi.ps1, đẩy nhánh dieu-phoi bằng git.)
