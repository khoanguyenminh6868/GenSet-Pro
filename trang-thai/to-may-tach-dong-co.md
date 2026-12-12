# to-may-tach-dong-co — trạng thái

- 2026-12-12 17:50 UTC: XONG việc sau soát (nghiem-thu/soat-tab-to-may-2.md). CI xanh. Sẵn sàng merge; không tự merge. Dừng.
- PR 1 #1528 ĐÃ MERGE (main 755aa75e).
- PR 2 #1530 base `main`, nhánh `claude/to-may-thong-so-bo-phan`, đầu d232121a1ca29ae8e87728e1435827fab77d636d. Diff so main: chỉ 13 tệp riêng của #1530.
- Đổi so với 9c403d0c:
  1. Gộp origin/main (có #1528, #1531, #1535): xung đột cuối web/to-may.js (khối mã mới của #1531 cạnh khối bộ phận) giữ cả hai; 4 tệp trùng #1528 lấy bản nhánh.
  2. Gợi ý → Tổ máy (#1531 findRow, mã động cơ ứng viên): so cả khoá danh mục lẫn chữ ghi; dòng một động cơ thắng ô hai mã "A + B". Mọi dòng tách × mọi tên động cơ ghi (15.636 lượt): trước 6 sai (victory V220C / V36C / V1200P, kaihua KH320GF / KH400GF…), sau 0. Test node (LG22C, V220C) + Playwright (bấm tổ máy tham chiếu kèm 4B3.9-G1 / G2 mở đúng cấu hình; không mã → bảng cấu hình).
  3. Nit: tóm tắt "Tìm kiếm / lọc" điện thoại 390 không cắt ("2 bộ lọc · 1 model · 2 cấu hình", test kiểm); tên ca test "Chưa có số"; egress trong mô tả PR theo phiên soát (1,64 KB trung vị, p95 10,2).
- Kiểm: node 71 / 71; Playwright to-may-tach-dong-co (8) + ba-viec-man-hinh + tab-to-may + sup-gensets + spec-std + investor: đạt; tab-to-may-so 0 lệch (344.623 giá trị, bộ phận 65.136 / 65.136).
- Bị chặn: không.
