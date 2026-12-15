# tach-dieu-kien (phiên con) — cập nhật 2026-12-15 05:15 UTC
- XONG cả hai PR nháp từ origin/main ee30311a, chưa merge.
- PR 1 #1759 `feat/tach-dieu-kien`, đầu nhánh 8f2510a45c25d5382cc4e4761560b66bf6148ee2. CI xanh (web, khong-cat-chu, suppliers, server). Nội dung: ô công suất có từ hai bộ điều kiện in mỗi bộ một dòng, các phần nối " · ". Chỉ chữ hiển thị, không cần đo top 30. Quét: 2.427 ô đổi / 799 động cơ.
- PR 2 #1758 `feat/o-dinh-so`, đầu nhánh 97940f1ab62600c73d69ab8683cdea198ca5d3da. CI xanh (suppliers, server). Hai ô 961500 / 8901500 đọc ĐÚNG qua POWER_CELL_FIX. Quét mọi NCC không có ô dính số mới được đọc. Không đổi dữ liệu, chỉ thêm test chốt.
- Báo cáo: `nghiem-thu/tach-dieu-kien.md` + `.tsv`, ảnh trước / sau ở `nghiem-thu/tach-dieu-kien/`.
- Câu chờ Khoa: `cau-hoi/tach-dieu-kien.md`, gồm C1 (ô một bộ có đổi sang " · " không) và C2 (rút "công suất net" thành "net" không). Cả hai không chặn PR nào.
- Bị chặn: phiên này bị chính sách mạng từ chối `fdkenergy.com` (403 ở proxy) nên không đọc lại được tờ PDF sống. Không lách; căn cứ dùng bản lưu `sources/fdk-energy/1007.md` và `1274.md`.
- Xung đột khi gộp: #1750 sửa cùng dòng `mkVals` (catEngSplit) với PR 1. Cách gộp đã ghi ở body #1759.
