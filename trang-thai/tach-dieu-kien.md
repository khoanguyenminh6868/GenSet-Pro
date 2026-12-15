# tach-dieu-kien (phiên con) — cập nhật 2026-12-15 06:15 UTC
- XONG cả hai PR nháp, chưa merge.
- PR 1 #1759 `feat/tach-dieu-kien`, đầu nhánh 9a9b755f6b744cdeb3017336b2905bce1128a1e3. Đã gộp main a9da1744 (có #1742). CI xanh (web, khong-cat-chu, suppliers, server), merge sạch. Nội dung: ô công suất có từ hai bộ điều kiện in mỗi bộ một dòng, các phần nối " · ". Chỉ chữ hiển thị, không cần đo top 30. Quét: 2.156 ô đổi / 799 động cơ. Đã sửa chữ mong đợi trong `so-hang-tiep-e.spec.mjs` của #1742.
- PR 2 #1758 `feat/o-dinh-so`, đầu nhánh 97940f1ab62600c73d69ab8683cdea198ca5d3da. CI xanh, test vẫn 3 / 3 trên main mới. Hai ô 961500 / 8901500 đọc ĐÚNG qua POWER_CELL_FIX. Không đổi dữ liệu, chỉ thêm test chốt.
- Báo cáo: `nghiem-thu/tach-dieu-kien.md` + `.tsv`, ảnh ở `nghiem-thu/tach-dieu-kien/`.
- Câu chờ Khoa: `cau-hoi/tach-dieu-kien.md`, gồm C1 và C2, cả hai không chặn PR nào.
- Không gửi được tin báo về điều phối: `send_message` từ phiên cloud này vào phiên trên máy Khoa bị từ chối (elevated_session_untrusted_device). Không lách; tệp này thay cho tin báo.
- Bị chặn: `fdkenergy.com` bị chính sách mạng chặn (403 ở proxy), không đọc lại được PDF sống. Không lách; căn cứ dùng bản lưu `sources/`.
- Xung đột khi gộp: #1750 sửa cùng dòng `mkVals` với PR 1 (cách gộp ghi ở body #1759).
