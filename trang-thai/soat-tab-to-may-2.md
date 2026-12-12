Cập nhật (UTC): 2026-12-12 17:30 — phiên con soát độc lập tab Tổ máy lần 2: XONG.
- #1531 6609c97a ĐẠT; #1528 faf8bfb1 ĐẠT; #1530 9c403d0c ĐẠT (sau khi gỡ xung đột cơ học ở web/to-may.js).
- Merge được theo thứ tự #1531 → #1528 → #1530. Việc thủ tục: rebase #1530 lên main SAU #1531 + #1528 (squash làm nhân đôi commit của #1528 → xung đột 4 tệp; phần riêng của #1530 chỉ xung đột 1 chỗ cuối to-may.js).
- Top 30 do-gop main ↔ bản gộp: giống hệt từng byte (957 gói, 1.107 lượt). tab-to-may-so 0 lệch; verify 0 lỗi; spec-diff 0 đổi; test Node 2.830 / 2.832, web/api 251 / 251; Playwright 324 / 329 (5 hỏng y hệt main, môi trường).
- Báo cáo: nghiem-thu/soat-tab-to-may-2.md (+ ảnh nghiem-thu/soat-tab-to-may-2/). Không sửa PR, không merge.
- Câu chờ Khoa: owner / admin không thấy "Bảng gốc" (giữ?); rủi ro chưa kiểm khoá "@" "+" qua PostgREST (kiểm `via` sau khi đăng bản chuẩn).
