---
name: giao-dien-khong-mat-chu
description: "Mọi thay đổi giao diện web phải kiểm không ô nào bị cắt / mất chữ ở các bề rộng màn hình"
metadata:
  type: feedback
---

Thêm ô lọc, nhãn, cột, nút trên web: không ô nào được mất chữ, kể cả các ô cũ cùng hàng (Khoa 15/12/2026: "nhớ tránh việc các ô bị mất chữ").

**Why:** thêm ô mới làm hàng ô lọc chật, chữ của ô cũ bị cắt.

**How to apply:** brief giao việc web luôn ghi yêu cầu này; kiểm bằng Playwright ở 360–1920 px với nhãn và giá trị dài nhất trong dữ liệu thật, trước khi báo xong.

Khoa 15/12/2026: không mất chữ ưu tiên hơn số dòng — vùng lọc tab Động cơ bỏ luật "chỉ 3 dòng", hàng lọc tự xuống dòng (1280 px tối đa 4 dòng, điện thoại tự cuộn).
Khoa 15/12/2026: ô lọc sắp theo nhóm liên quan (ô liên quan để gần nhau); ô nhập (ô tìm) cuộn chữ trong ô là được, khác nhãn / lựa chọn bị cắt. Chữ nhiều điều kiện thì tách sẵn mỗi bộ điều kiện một dòng, không bắt người đọc tự tách.
