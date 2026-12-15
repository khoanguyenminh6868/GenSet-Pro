# dong-co-loc-gon (phiên con) — cập nhật 2026-12-15 UTC
- Xong: tab Động cơ bỏ ô "Thông số" (máy tính + điện thoại + đường dự phòng; Bộ điều khiển / Đầu phát giữ); máy tính khối lọc 3 dòng ở 1280 / 1440 / 1920 sáng / tối (trước: 4 dòng ô).
- PR #1773 (nháp, base main), đầu nhánh `claude/dong-co-loc-gon` = b98d9b5f5d4011d23d47c5d4bc829b830e0b1548. CI: đang chạy lúc ghi.
- Cách làm: ô tìm rộng theo chữ gợi ý (348 → 282 px, giãn theo chữ đang gõ), ô số 76 → 71 px, ô đơn vị trong khung công suất / tỉ số nén theo chữ đang chọn (Công suất động cơ 484 → 353 px), lề ô chọn 9/9 → 8/4 px; CSS `order`: "Sắp xếp" lên cuối dòng 2, "N model / Xoá lọc" lên cuối dòng 1. DOM + điện thoại giữ thứ tự LK_ORDER. Hàm lọc không đổi.
- Điện thoại (≤ 640 px): ô "Thông số" CÓ ở đó → đã bỏ; ngoài ra bố cục như cũ.
- Test: thêm "3 dòng … không mất chữ" (6 ca) ở loc-dong-co-cs.spec.mjs; sửa loc-dong-co.spec (1280: đúng 3 dòng), spec-std / spec-std-loi (bỏ #catSpec ở tab Động cơ). Cục bộ: liên quan 99/99, toàn bộ 486 qua / 7 hỏng — 7 ca tải tệp / PDF hỏng y hệt trên origin/main sạch (môi trường).
- Thử ép phông DejaVu Sans / FreeSans: vẫn 3 dòng. Chọn lựa chọn dài thì có thể thêm dòng (ô rộng theo chữ, không cắt).
- Ảnh trước / sau: nghiem-thu/dong-co-loc-gon/ (tối 1440, 1920; điện thoại 390; sáng 1440). Chờ Khoa: không (xem cau-hoi/dong-co-loc-gon.md). Bị chặn: không.
