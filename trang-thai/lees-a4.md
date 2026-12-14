# lees-a4 (PDF đợt 3 phần A, a4: lees bản chứa trọn + leesLS đọc thêm ô)
- 2026-12-14 ~18:00 UTC: XONG. PR nháp **#1688** `pdf-dot-3/a4` (base nay là `main`, vì #1680 đã vào main), đầu nhánh **60f855fb** (đã gộp main 82c07c3d). CI xanh.
- Việc 1 `SAME_CONTAINS` (chỉ lees): a3 đọc 19 chứa trọn; sau mở rộng bộ đọc còn **7 nạp** (n1666–1672), 12 lộ khác số (điện áp 60 Hz, tiêu hao) không nạp.
- Việc 2: 35 model hai mã động cơ giữ riêng, test chốt. Việc 3: voltage / speed / fuel 100·75·50 % / excit / avr / insul / vreg + công suất LSV715S3-E, LSC90S3-E, LSC100S3 (+5 tờ -E).
- Trước ↔ sau mọi giá trị: 964 → 971 bản ghi, 0 đổi số, 2.577 ô thêm, 1 mất (n1203 fuel, luật kiểm chéo 100 > 75 > 50). 299 ô bảng cũ mất ở a3: 179 lấy lại y hệt, 34 khác chữ, 86 chưa.
- Kiểm: CI xanh trên 60f855fb (test + verify + quality + spec-diff chỉ lees), tab-to-may-so 0 lệch, 2.703 ô thêm có nguyên văn. Top 30 đo 3 lần (lần cuối main 82c07c3d ↔ 60f855fb): 0 / 1.129 lượt đổi.
- Báo cáo `nghiem-thu/lees-a4.md` + `.tsv`; câu hỏi `cau-hoi/lees-a4.md` (3 câu, không chặn); script `nghiem-thu/pdf-dot-3-script/a4/`.
- Bị chặn: không.
