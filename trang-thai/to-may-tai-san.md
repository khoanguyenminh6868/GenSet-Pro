# to-may-tai-san (phiên con) — cập nhật 2026-12-13 UTC
- PR A #1631: sửa soát #1631 xong, đầu 93581d02 (CI xanh); main gộp thêm vào nhánh bởi người khác → 6003e38c, CI đang chạy. Chờ soát lại.
- PR B #1633: sửa soát #1633 (lỗi 1–4, 6) xong, đầu cd9bf652 (gộp to-may-bdk 6003e38c vào 75a43912). CI: đang chạy.
- Ba số PR B (trễ 300 ms / yêu cầu): lần đầu 676 ms · tổ máy chưa từng xem 629 ms · sau F5 đã xem 28 ms; egress lần đầu 73 → 18 MB / máy.
- Test: api 238 / 238, Playwright 168 / 168 (nhánh B), suppliers liên quan 64 / 64.
- Báo cáo: `nghiem-thu/to-may-tai-san.md` (mục "Sửa sau soát").
- Chờ Khoa: trigger `updated_at` của spec_std (SQL ở báo cáo, không tự áp). Bị chặn: không.
