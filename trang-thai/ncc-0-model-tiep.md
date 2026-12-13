# ncc-0-model-tiep — Việc 1 bộ đọc 11 NCC + Việc 2 cào lại 8 NCC (Khoa duyệt 13/12/2026)
- 2026-12-13 ~03:37 UTC: #1562 và #1563 ĐÃ MERGE (Khoa merge #1562 ở đầu 728c062f). Việc xong, DỪNG.
- #1562 đầu mới f1ecf30560214f670f1c6177e80efd13ddfe5160 (gộp main 8beac622 #1573, xung đột chỉ ở web/CLAUDE.md, giữ cả hai mục: verify 0, quality đạt, test suppliers 2.976 / 0, web 322 / 0); trước đó 30886fe8 (gộp main có #1563: verify 0, quality đạt, test suppliers 2.959 / 0 hỏng, web 322 / 0); trước đó d6f83b5c: gộp main 3d78af17 (merge, không rebase), đổi tên sheetLabels → gsSheetLabels
  (trùng `function sheetLabels` của #1544); quét mọi tên cấp module của catalog.js: 0 trùng; `node --check` đạt.
  Trên cây đã gộp: verify 0 lỗi; quality --check đạt; test suppliers 2.954 / 0 hỏng; web/test/*.test.mjs 322 / 0 hỏng; spec-diff (gốc 3d78af17)
  fromSupplier 73.417 → 73.417 0 đổi, gensetsOf +287 / 0 đổi / 0 mất, đảo vai 0 → 0; tab-to-may-so mọi lệch 0. Playwright web: để CI.
- Mục 2 (mtu cùng mức khác kW theo nhiệt độ / khí thải), mục 3 (COP / Data center → rated): không sửa, chờ Khoa chọn (đề xuất soát giữ nguyên).
- #1563: đã merge; mục 4–6 của soát không sửa ở phiên này (theo điều phối: không mở việc mới).
- Báo cáo: nghiem-thu/ncc-0-model-tiep.md + .tsv. Chờ Khoa: Q1–Q4 trong báo cáo. Cần xoá tay: nhánh thu-cao/ncc0-g1..g4.
- Tiến trình nền: không còn.
