---
name: giao-dien-khong-mat-chu
description: "Mọi thay đổi giao diện web phải kiểm không ô nào bị cắt / mất chữ ở các bề rộng màn hình"
metadata:
  type: feedback
---

Thêm ô lọc, nhãn, cột, nút trên web: không ô nào được mất chữ, kể cả các ô cũ cùng hàng (Khoa 15/12/2026: "nhớ tránh việc các ô bị mất chữ").

**Why:** thêm ô mới làm hàng ô lọc chật, chữ của ô cũ bị cắt.

**How to apply:** brief giao việc web luôn ghi yêu cầu này; kiểm bằng Playwright ở 360–1920 px với nhãn và giá trị dài nhất trong dữ liệu thật, trước khi báo xong.
