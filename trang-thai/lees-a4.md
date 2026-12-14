# lees-a4 (PDF đợt 3 phần A, a4: lees bản chứa trọn + leesLS đọc thêm ô)
- 2026-12-14 ~14:30 UTC: XONG. PR nháp **#1688** `pdf-dot-3/a4` (base `pdf-dot-3/a3`), đầu nhánh **61396467** (đã gộp main 580a9176, gồm #1663 a1). CI xanh.
- Việc 1 `SAME_CONTAINS` (chỉ lees): a3 đọc 19 chứa trọn; sau mở rộng bộ đọc còn **7 nạp** (n1666–1672), 12 lộ khác số (điện áp 60 Hz, tiêu hao) không nạp.
- Việc 2: 35 model hai mã động cơ giữ riêng, test chốt. Việc 3: voltage / speed / fuel 100·75·50 % / excit / avr / insul / vreg + công suất LSV715S3-E, LSC90S3-E, LSC100S3 (+5 tờ -E).
- Trước ↔ sau mọi giá trị: 0 đổi số, 2.581 ô + 7 bản ghi thêm, 1 mất (n1203 fuel, luật kiểm chéo 100 > 75 > 50). 299 ô bảng cũ mất ở a3: 179 lấy lại y hệt, 34 khác chữ, 86 chưa.
- Kiểm: CI xanh (test + verify + quality + spec-diff chỉ lees), tab-to-may-so 0 lệch, 2.707 ô thêm có nguyên văn. Top 30: 0 / 1.129 lượt đổi.
- Báo cáo `nghiem-thu/lees-a4.md` + `.tsv`; script `nghiem-thu/pdf-dot-3-script/a4/`.
- Chờ Khoa (3 câu, kèm đề xuất): excit Hán "无刷自励" ↔ tờ mới PMG (5 tờ); trường fuel25; 14 tờ còn thiếu công suất.
- Bị chặn: không.
