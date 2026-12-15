# dong-co-loc-gon (phiên con) — cập nhật 2026-12-15 UTC
- Xong: tab Động cơ bỏ ô "Thông số" (máy tính + điện thoại + đường dự phòng; Bộ điều khiển / Đầu phát giữ); máy tính khối lọc 3 dòng ở 1280 / 1440 / 1920 sáng / tối (trước: 4 dòng ô).
- PR #1773 (nháp, base main), đầu nhánh `claude/dong-co-loc-gon` = 4d112bb6983afab41b272a1d9f96cf7ec29cb58a. CI xanh: web, khong-cat-chu (gồm 6 ca "3 dòng"), server (lượt 49528600887 / 49528600784).
- Giới hạn: "3 dòng" khi ô chọn ở chữ mặc định; chọn lựa chọn dài thì có thể thêm một dòng (CI, phông DejaVu: "Làm mát: nước (N)" đẩy "Khởi động" xuống dòng 4) — ca đó test "tối đa 4".
- Cách làm: ô tìm rộng theo chữ gợi ý (348 → 282 px, giãn theo chữ đang gõ), ô số 76 → 71 px, ô đơn vị trong khung công suất / tỉ số nén theo chữ đang chọn (Công suất động cơ 484 → 353 px), lề ô chọn 9/9 → 8/4 px; CSS `order`: "Sắp xếp" lên cuối dòng 2, "N model / Xoá lọc" lên cuối dòng 1. DOM + điện thoại giữ thứ tự LK_ORDER. Hàm lọc không đổi.
- Điện thoại (≤ 640 px): ô "Thông số" CÓ ở đó → đã bỏ; ngoài ra bố cục như cũ.
- Test: thêm "3 dòng … không mất chữ" (6 ca) ở loc-dong-co-cs.spec.mjs; sửa loc-dong-co.spec (1280: đúng 3 dòng), spec-std / spec-std-loi (bỏ #catSpec ở tab Động cơ). Cục bộ: liên quan 99/99, toàn bộ 486 qua / 7 hỏng — 7 ca tải tệp / PDF hỏng y hệt trên origin/main sạch (môi trường).
- Thử ép phông DejaVu Sans / FreeSans: vẫn 3 dòng. Chọn lựa chọn dài thì có thể thêm dòng (ô rộng theo chữ, không cắt).
- Ảnh trước / sau: nghiem-thu/dong-co-loc-gon/ (tối 1440, 1920; điện thoại 390; sáng 1440). Chờ Khoa: không (xem cau-hoi/dong-co-loc-gon.md). Bị chặn: không.
