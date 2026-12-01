# dung-tich-285 — XONG phần mã, chờ CI (2026-12-01 UTC)
- PR #1293 NHÁP, nhánh dung-tich-285, đầu 1beb0fe8 (trên main bf96cf2d). Không merge.
- 285 dòng: N1 54 + N1b 15 + N2 61 (+39 dòng ngoài 285 cùng khối) = 169 ngoại lệ dropspec `DISP_285`; N1k 25, N1z 10, N3 120, N4 0 không đổi.
- spec-diff: khác 245 = 169 bản ghi động cơ (khớp 169/169 mục) + 76 đầu phát cùng dòng; đảo vai 0 → 0. Giá trị thắng dung tích / xi lanh không đổi ở 114 khoá chạm; 31 khoá mất hẳn dung tích → cần đo top 30.
- Test mới 8/8, dung-tich-cot-nham + cand-* 127/127, verify 0 lỗi, quality --check đạt. CI: đang chạy (cập nhật dòng này khi xong).
- Báo cáo: nghiem-thu/dung-tich-285.md + .tsv (325 dòng).
- Chờ Khoa: (1) 39 dòng N3 chưa có giá trị thắng (wintpower MTU1600, sanq WD, YC6TD840L): đề xuất giữ; (2) giữ 39 dòng N2 ngoài 285: đề xuất giữ; (3) lượt riêng bỏ ô xi lanh sai (N1z, yunding); (4) lượt riêng cho cột xi lanh / đường kính của victory và đầu phát / kích thước / khối lượng của agestar.
