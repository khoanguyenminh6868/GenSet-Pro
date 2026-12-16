# ncc-5-bdk (cập nhật 2026-12-16 17:50Z) — ĐÃ MERGE (#1827, Khoa merge 17:47Z)
- PR nháp #1827, nhánh `claude/ncc-5-bdk`, SHA đầu `3141a3be727074b07ecd6f75b847bd8c531113d4` (đã gộp main mới nhất, merge f93efd53). Không merge.
- CI trên SHA đó: suppliers, web, khong-cat-chu, server, to-may-loc xanh.
- Sửa theo soát (`nghiem-thu/soat-1827-1828.md` mục 1): `ctlOnLine` CHỈ so khoá (`CM.ctlKey`, bỏ đời MK) của model `ctlNames` đọc từ dòng; bỏ nhánh chuỗi con. 160 dòng `.tsv` của soát: 155 → false; 5 còn true vì dòng ghi ĐÚNG model (HGM6110N, HGM6110U, IG-NTC-BB ×2, InteliDrive DCU Marine). Test: 15 ca nhầm của soát → false, 4 ca đúng → true. Sửa chú thích fromFind của test.
- Báo cáo: `nghiem-thu/ncc-5-bdk.md` (+ `.tsv`). Câu chờ Khoa: `cau-hoi/ncc-5-bdk.md` C1 (không chặn).
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy Khoa); tin báo nằm ở tệp này.
