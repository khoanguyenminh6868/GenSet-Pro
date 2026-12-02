# man-thong-so-dau-phat (phiên con) — cập nhật 2026-12-02 (sau soát #1309)
- PR NHÁP #1309, nhánh `man-thong-so-dau-phat`, đầu d89fc2bd (đã gộp origin/main c989c48c). Không merge. CI XANH trên d89fc2bd (server, suppliers, web: success).
- Đã sửa theo `soat-1309.md`: L1 số xuống dòng, L2 mobile (bảng rộng hết hàng, kVA / kW lên đầu), L3 (ghi chú dòng cùng điều kiện khác kVA / kW: 290 nhóm / 49 model, không gộp, không chọn số).
- Test: Playwright `spec-std` + `spec-std-loi` 47 ca qua (L1, L2 desktop + mobile, L3); node 490 qua. Ảnh trước / sau: `nghiem-thu/man-thong-so-dau-phat-anh/`.
- Báo cáo: `nghiem-thu/man-thong-so-dau-phat.md` (+ `.tsv` mọi model đầu phát, thêm cột nhóm khác số).
- Khoa đã chốt 3 câu (giữ thu gọn / giữ eff, insul / chấp nhận 1,90 MB) và L3 = cách 1. Chờ Khoa: không. Bị chặn: không.
- Sai quy trình (đã ghi trong báo cáo): có dùng heredoc / python khi thêm test; một lệnh `git checkout -- .` thừa tôi gõ nhầm đã bị chặn, không chạy.
