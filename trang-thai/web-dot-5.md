# web-dot-5 (phiên con, đợt 5 khảo sát datasheet) — cập nhật 2026-12-13T00:05Z — DỪNG, cần phiên mới (bộ nhớ ≥ 45 %)
- #1561 ĐÃ GỘP (Khoa, 13/12 01:45Z). walter-yangzhou + ettes-power, nhánh `web-dot-5/walter-ettes-hz` = 0cf466fd. CI xanh. Top 30 đo xong (63 lượt đổi, có lý do).
- Xong #1568 (nháp) minsun-motor + rise-power + acepow-fuan, nhánh `web-dot-5/hz-awt-minsun-acepow-rise` = 31dd0816 (gộp main sau #1561: nối hai khối TABLE_CAPTIONS, spec-diff vẫn 634 chỉ freq, test 15/15). Top 30 đo xong (58 lượt, trên 794534ad).
  CI `web` vẫn đỏ trên 9cc3a5c0 sau khi gộp main: requests.spec.mjs:46 (Xuất xứ điện thoại) đỏ cả ở #1576 và 5 PR khác → lỗi của main, đã bình luận trên #1568; cần PR riêng sửa test / CSS bộ chọn Xuất xứ.
- Xung đột TABLE_CAPTIONS với #1561 đã gỡ (giữ cả hai khối).
- Đã cào chưa dùng: nhánh `thu-cao/dot5-{comappower,victory-generator,jet-power,agestar}` (không bị chặn).
- Còn lại: comappower (bộ đọc tờ dọc trang chi tiết + ghép bản cào giữ n), victory, jet, agestar, camda / shunfeng (chú thích), 20 NCC khác — xem `nghiem-thu/web-dot-5-ban-giao.md`.
- Báo cáo `nghiem-thu/web-dot-5.md` + `.tsv` + `-top30.tsv`. Câu chờ Khoa: 3 câu ở đầu báo cáo (khối chung / câu dưới bảng, điện áp ở tiêu đề cột, chú thích thắng tên trang).
- Soát #1561 mục 4 (top 30): đã giải thích IB2400475109#0 và IB2500291421#0 (tái hiện trên main 9d60dd9c, vết từng bước) ở `nghiem-thu/web-dot-5.md` mục "Top 30 #1561": luật B `least` (config-bot.mjs:2998–3004, :3061) — dòng ettes 60 Hz rời `rows` mở chỗ. Không sửa mã. Dừng.
- Bị chặn: không. send_message bị chặn theo brief: chỉ báo qua tệp.
