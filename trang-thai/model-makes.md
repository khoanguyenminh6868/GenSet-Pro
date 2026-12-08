# model-makes (phiên con cloud: sửa #1369 theo soat-1369.md + PR riêng xuất xứ tên hãng mới)
- 2026-12-08 ~17:30 UTC: #1369 (nhánh model-makes) đầu **5b74e5aa** = Q1 Khoa 08/12 (19 mã changsong khoá theo NCC, `MAKE_KEYED_SUPPLIERS`) + gộp main 8f1652dd. Không merge.
- Đo #1369 (cùng bidhist 08/12): verify 439 / 0 lỗi; test 2.491 (0 lỗi), spec-norm 207; quality không xấu đi. check-all 761bb94c ↔ ae6fbf7c (gộp main) ↔ 5b74e5aa giống từng byte.
- Top 30: ae6fbf7c → 5b74e5aa 0 lượt đổi (huatai / xinzhengfa −60 ngoài top 30, 533 dòng-lượt; changsong giữ điểm). 761bb94c → ae6fbf7c (chỉ main #1357): 73 lượt (51 thứ tự), 24 vào / 25 ra, hạng 1 0 — đều do động cơ có tờ hãng mới của #1357.
- Trước đó: 4 lỗi soát sửa ở e82c9e4d (bỏ R-50-4 / C13 / YC6C935N-D30; madeChecks G7/G20 → "cần xác nhận"), đo ở mô tả PR #1369.
- #1377 (xuat-xu-hang-moi) rebase lên 5b74e5aa → đầu **ecdb6bb3**, CI xanh; Khoa giữ 6 hãng chỉ ghi tỉnh / bang. Đo lại: verify 439 / 0, test 2.492 (0 lỗi), quality sạch, check-all giống byte #1369; top 30 17 lượt (22 vào / 11 ra, hạng 1 0), như lần trước trừ IB2300254479 nay chỉ changsong 3012TAG3A vào. Báo cáo nghiem-thu/xuat-xu-hang-moi.md (+ .tsv).
- Không còn câu chờ Khoa. Không việc bị chặn.
