# bang-to-may-hang-dong-co (phiên con) — cập nhật 2026-12-16T07:58Z
- XONG: C1 soat-googol-dong-co. PR #1817 (nháp, base main, KHÔNG merge), nhánh fix/bang-to-may-hang-dong-co, đầu 4b4e819ffee900a34c44eec944c2518dc3ca61c2; CI 7/7 xanh.
- Sửa web/catalog.js engineTable (setHeader: tiêu đề có cột động cơ + cột đầu phát ngoài ô đầu). fromSupplier 88.118 → 88.170: googol −10/+20, wudong-wuxi −42/+84, 437 NCC 0 đổi.
- build engines 7.341 → 7.302, alternators 3.949 → 3.973, gensets / controllers 0 đổi; modelFacts 0 đổi; tab Tổ máy 0 lệch (54.041 → 54.093 dòng).
- Top 30 tự đo (cùng bidhist): 33/1.129 lượt đổi, 82 vào (81 dòng mới của bảng sửa + 1 đổi chỗ cùng NCC), 82 ra đều còn ứng viên.
- Sau merge: đăng lại bản chuẩn (catalog.js trong READERS; 11.765 → 11.751 doc).
- Báo cáo: nghiem-thu/bang-to-may-hang-dong-co.md + .tsv. Câu chờ Khoa: không.
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn phiên chạy trên máy Khoa); không lách, báo qua tệp này.
