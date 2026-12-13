# powerco (PDF đợt 4d)
- 2026-12-13 21:05 UTC (XONG): PR nháp **#1659** `pdf-dot-4d/powerco`, đầu nhánh **b94b3218** (đã gộp main 36491f64), CI xanh trên 1a2fb574, b94b3218 đang chạy CI.
- 13 tờ Data-Sheet-PCS → n1001–1013, xoá n2001–2012 cùng URL; bộ đọc nhiều cột `powercoPCS` (281 bản ghi: 71 động cơ theo tổ máy × tần số + 210 đầu phát).
- So ô cũ ↔ mới: 606 ô, 9 ô cũ không còn (3 đầu phát cột "PCS12P", PCS30P 60 Hz prime 24/27, PCS910P 60 Hz prime > standby), có chữ tờ.
- Kiểm: test mới, suppliers 3.261 đạt, web/test 322, verify 0 lỗi, quality --check qua, tab-to-may-so 0 lệch, spec-diff chỉ powerco (0 đổi), top 30 65 / 1.129 lượt, 0 dòng không giải thích.
- Báo cáo `nghiem-thu/powerco.md` + `powerco.tsv` + `powerco-top30.tsv`.
- Chờ Khoa: (1) PCS13P / cột "PCS12P" — đề xuất giữ không gán; (2) 1103A-33TG2 "4 In line" — đề xuất giữ bỏ riêng ô.
- Còn #1655 / #1657 / #1658 / #1656 chưa vào main: khi vào có thể cần gộp main lại (giữ cả hai khối).
