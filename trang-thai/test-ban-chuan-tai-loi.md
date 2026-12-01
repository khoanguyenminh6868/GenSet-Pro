# test-ban-chuan-tai-loi
- Thời điểm: 2026-12-01 (UTC), XONG phần việc được giao.
- Đã xong: 38 test mới cho ca tải lỗi bản chuẩn (Playwright + node vm + API); CI xanh cục bộ (static, 446 node, 112 Playwright).
- PR NHÁP #1296, nhánh `test-ban-chuan-tai-loi`, commit 30dddfb1. Không merge.
- Lỗi thật sửa trong PR (2, ~6 dòng index.html): tải nhóm lỗi không có dòng lý do; dấu không phải object bị nói "đang đăng lại".
- Báo cáo: `nghiem-thu/test-ban-chuan-tai-loi.md`.
- Câu chờ Khoa: thêm timeout 30 s cho fetch bản chuẩn (hiện treo = đường cũ vô thời hạn, không dòng)? Đề xuất: làm.
- Bị chặn: không.
