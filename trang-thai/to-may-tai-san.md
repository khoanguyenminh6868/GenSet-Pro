# to-may-tai-san (phiên con) — cập nhật 2026-12-13 UTC
- PR A #1631: ĐÃ MERGE vào main (5d05c032, Khoa 13/12/2026 11:14 UTC).
- PR B #1633: base đổi về main, gộp main (không còn khác ngoài 9 tệp của PR B), đầu 8bbe2e7dcd455414004b3da3a64e2346e09bda76, không xung đột. CI: đang chạy. Chờ soát lại (soát #1633).
- Ba số PR B (trễ 300 ms / yêu cầu): lần đầu 676 ms · tổ máy chưa từng xem 629 ms · sau F5 đã xem 28 ms; egress lần đầu 73 → 18 MB / máy.
- Test: api 238 / 238, Playwright 168 / 168 (nhánh B), suppliers liên quan 64 / 64.
- Báo cáo: `nghiem-thu/to-may-tai-san.md` (mục "Sửa sau soát").
- Chờ Khoa: trigger `updated_at` của spec_std (SQL ở báo cáo, không tự áp). Bị chặn: không.
