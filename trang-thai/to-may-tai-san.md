# to-may-tai-san (phiên con) — cập nhật 2026-12-13 UTC
- PR A #1631: ĐÃ MERGE vào main (5d05c032, Khoa 13/12/2026 11:14 UTC).
- PR B #1633: ĐÃ MERGE vào main (d30303d0, Khoa 13/12/2026 12:24 UTC). Cả hai PR xong; phiên dừng.
- Ba số PR B (trễ 300 ms / yêu cầu): lần đầu 676 ms · tổ máy chưa từng xem 629 ms · sau F5 đã xem 28 ms; egress lần đầu 73 → 18 MB / máy.
- Test: api 238 / 238, Playwright 168 / 168 (nhánh B), suppliers liên quan 64 / 64.
- Báo cáo: `nghiem-thu/to-may-tai-san.md` (mục "Sửa sau soát").
- Chờ Khoa: trigger `updated_at` của spec_std (SQL ở báo cáo, không tự áp). Bị chặn: gửi tin về phiên điều phối bị từ chối (phiên cloud không được nhắn vào phiên trên máy Khoa: elevated_session_untrusted_device) — điều phối đọc tệp này.
