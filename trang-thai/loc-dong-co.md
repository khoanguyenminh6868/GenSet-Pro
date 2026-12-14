# loc-dong-co
- Thời điểm: 2026-12-14 (UTC). Xong việc: 7 ô lọc tab Động cơ (tỉ số nén, xi lanh + bố trí, khí thải, tốc độ, điều tốc, làm mát, khởi động).
- PR nháp #1668 `feat/loc-dong-co`, commit đầu nhánh 08da8858 (lượt 2: xi lanh / bố trí / tỉ số nén theo giá trị chính, 220 model đổi kết quả); CI xanh (web, suppliers, server), không xung đột. Không merge.
- Báo cáo: `nghiem-thu/loc-dong-co.md` (+ `.tsv` mọi cách ghi, ảnh `nghiem-thu/loc-dong-co/`).
- So toàn bộ 6.934 động cơ (có bản chuẩn): 0 lệch. Mở màn 11,0 ↔ 11,2 s (nhiễu), lọc 29–56 ms, danh mục lưu +234 KB.
- Ba câu (khởi động "24V", điều tốc "Electrical", spec-norm "TIER IV FINAL"): điều phối chốt giữ như đề xuất 14/12/2026.
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy Khoa); đọc tệp này thay tin báo. Playwright cục bộ: 5 ca tải tệp / PDF đỏ y hệt main trong container (không liên quan).
