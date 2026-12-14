# web-dot-6-bo-cuc (phiên con) — cập nhật 2026-12-15 UTC
- Khoa duyệt C1–C4 (15/12, qua điều phối). #1701 (nháp, không merge) nhánh `feat/web-dot-6-bo-cuc-moi`, đầu 604adaa2 (base `web-dot-6/p2` 5d409793): C1 xong — bỏ weichai-hm n120 / n121 (12 bản ghi lệch cột), mọi mã có đúng vai ở n334 / n335. C2: giữ astra 300/375.
- #1720 (nháp, mới) nhánh `feat/web-dot-6-supermaly-61`, đầu 6e694176, base #1701: C3 bộ đọc hai cặp nhãn cho 59 / 61 trang supermaly (n181 / n182 chưa: bất biến diesel ↔ khí); C4 tổ máy liên quan không nhận hãng tên trang.
- #1720 so #1701 theo nội dung: 64 bản ghi chỉ đổi hãng ("tên trang" → trống), +28 bản ghi, 0 mất, 0 ô số mất; 869/869 giá trị thêm nguyên văn; bỏ riêng 4 ô mâu thuẫn mọi nguồn + bản ghi n128 tên tổ máy sai. verify 0 lỗi; test suppliers 3.407 / 0 lỗi; quality --check đạt; tab-to-may-so 0 lệch.
- Top 30: chưa đo lại — theo chỉ dẫn, đo MỘT lần cho #1701 (+ #1720) sau khi #1666 / #1667 merge. Lần đo trước (base cũ 1d9b29ce): 0 / 1.129 lượt đổi.
- Báo cáo: nghiem-thu/web-dot-6-bo-cuc.md (+ .tsv), danh sách đổi C1/C3/C4: nghiem-thu/web-dot-6-supermaly-61.tsv. Câu chờ Khoa: cau-hoi/web-dot-6-supermaly-61.md (C5, C6; không chặn).
- Bị chặn: không. Chờ: #1666 / #1667 merge để đo top 30.
