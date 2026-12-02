# man-thong-so-dau-phat (phiên con) — cập nhật 2026-12-02 01:15Z
- Xong mã: PR NHÁP #1309, nhánh `man-thong-so-dau-phat`, đầu aabc7ed7 (gốc origin/main dc9c026c). Không merge. CI XANH (server, suppliers, web).
- Màn Thông số đầu phát: bảng định mức theo điện áp từ bản chuẩn (274 / 3.052 model, 10.725 dòng); nhóm THÊM, số cũ mất 0; điều kiện null = "nguồn không ghi".
- 5 nhóm động cơ main ↔ nhánh: 31.575 cặp, 0 khác. API ~1,90 MB mỗi lần mở màn đầu phát (trước: 0).
- Báo cáo: `nghiem-thu/man-thong-so-dau-phat.md` (+ `.tsv` mọi model đầu phát).
- Chờ Khoa: bảng dài thu gọn theo tần số (giữ?); giữ eff / insul cũ cạnh bảng (giữ?); egress 1,90 MB (chấp nhận?). Đề xuất: giữ / giữ / chấp nhận.
- Bị chặn: không. Chưa kiểm Supabase thật (cấm gọi). Sai quy trình: có dùng heredoc / python thêm test (đã ghi trong báo cáo). Thân PR kết đúng dòng 🤖 Generated with [Claude Code].
