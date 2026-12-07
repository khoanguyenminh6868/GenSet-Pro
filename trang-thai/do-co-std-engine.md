# do-co-std-engine — 2026-12-07 UTC (XONG)
- Đo cờ GENBID_STD_ENGINE tắt ↔ bật trên CÙNG main 077717e5, bidhist 03/12 03:46Z (877 gói / 996 lượt / 436 NCC), 0 lượt lỗi.
- all: 140 lượt, 973 ra / 55 vào / 0 đổi điểm; top 30: 61 lượt, 121 ra / 118 vào. Chưa giải thích: 0.
- Cơ chế: C7 454, D1 351, D5 50, C6 31 vào (đã chấp nhận); MỚI N1 tỉ số nén bảng cột 118 ra, N2 mâu thuẫn giữ dòng 24 vào.
- Bản chuẩn đo = dựng tại chỗ; so bản đăng Supabase (done 03:46:27Z, 077717e5): 0 khác ở khoá luật dùng.
- CHẶN: cổng bot thật về đường cũ MỌI lượt (4 NCC incomplete chỉ trên web → "ahead", K4), còn đúng trên main a6a01959 07/12.
- Báo cáo: nghiem-thu/do-co-std-engine.md (+ -all.tsv, -pr.tsv). Không PR, không sửa code.
- Chờ Khoa: Q1 cách gỡ 4 NCC incomplete (đề xuất PR riêng: cổng bỏ NCC incomplete); Q2 chấp nhận N1 (đề xuất có).
