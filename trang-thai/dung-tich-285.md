# dung-tich-285 — XONG (2026-12-01 UTC), chờ điều phối đo top 30
- PR #1293 NHÁP, nhánh dung-tich-285, đầu d5836673 (trên main bf96cf2d). Không merge. CI xanh (suppliers, web, server, spec-diff).
- 285 dòng: N1 54 + N1b 10 + N2 61 (+39 dòng ngoài 285 cùng khối) = 164 ngoại lệ dropspec `DISP_285`; N1k 30 (gồm 5 dòng 6LTAA9.5 Khoa để nguyên 24/11), N1z 10, N3 120, N4 0 không đổi.
- spec-diff: khác 240 = 164 bản ghi động cơ (khớp 164/164 mục) + 76 đầu phát cùng dòng; đảo vai 0 → 0. Giá trị thắng dung tích / xi lanh không đổi; 31 khoá mất hẳn dung tích → cần đo top 30.
- Bản đầu bỏ đường kính của 6LTAA9.5-G1/G3 (trái quyết định Khoa 24/11), CI bắt, đã rút. Sửa test cũ: bang-doc-powerpack, geo-vote.
- Báo cáo: nghiem-thu/dung-tich-285.md + .tsv (325 dòng).
- Chờ Khoa: (1) 39 dòng N3 chưa có giá trị thắng: đề xuất giữ; (2) giữ 39 dòng N2 ngoài 285: đề xuất giữ; (3) lượt riêng bỏ ô xi lanh sai (N1z, yunding); (4) lượt riêng cho cột xi lanh / đường kính victory và đầu phát / kích thước / khối lượng agestar.
