# ncc-0-model-tiep — Việc 1 bộ đọc 11 NCC + Việc 2 cào lại 8 NCC (Khoa duyệt 13/12/2026)
- 2026-12-13 ~01:20 UTC: SỬA THEO SOÁT xong (soat-1562-1563 mục 1), DỪNG. Không merge.
- #1562 đầu mới d6f83b5c0d0b653668c2638b5e46426d41dbbf9a: gộp main 3d78af17 (merge, không rebase), đổi tên sheetLabels → gsSheetLabels
  (trùng `function sheetLabels` của #1544); quét mọi tên cấp module của catalog.js: 0 trùng; `node --check` đạt.
  Trên cây đã gộp: verify 0 lỗi; quality --check đạt; test suppliers 2.954 / 0 hỏng; web/test/*.test.mjs 322 / 0 hỏng; spec-diff (gốc 3d78af17)
  fromSupplier 73.417 → 73.417 0 đổi, gensetsOf +287 / 0 đổi / 0 mất, đảo vai 0 → 0; tab-to-may-so mọi lệch 0. Playwright web: để CI.
- Mục 2 (mtu cùng mức khác kW theo nhiệt độ / khí thải), mục 3 (COP / Data center → rated): không sửa, chờ Khoa chọn (đề xuất soát giữ nguyên).
- #1563 (bd570bd9): điều phối báo ĐẠT, đang merge; mục 4–6 của soát không sửa ở phiên này (theo điều phối: không mở việc mới).
- Báo cáo: nghiem-thu/ncc-0-model-tiep.md + .tsv. Chờ Khoa: Q1–Q4 trong báo cáo. Cần xoá tay: nhánh thu-cao/ncc0-g1..g4.
- Tiến trình nền: không còn.
