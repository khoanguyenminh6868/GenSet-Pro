# soat-nhom-a (phiên con soát độc lập nhóm A)
- 2026-12-09T04:25Z: xong soát #1425 (fix/a-web2-doc, f52d3837, R316 + R317 cột Công Suất): ĐẠT, không lỗi chặn.
- Báo cáo: nghiem-thu/soat-1425.md. Nên sửa (không chặn, PR bot riêng): genbid-sync.js ~1140 thay chữ "chỉ Chương V" giữ updatedAt cũ.
- Test mới đỏ 2/2 trên main, xanh trên nhánh; CI xanh; Playwright liên quan xanh (file-transfer "Xem PDF" đỏ cả main, môi trường).
- 2026-12-09T05:00Z: xong soát #1432 (fix/a-web2-gia, 61321ab9, R331 + R334 + R337): ĐẠT, không lỗi chặn. Báo cáo nghiem-thu/soat-1432.md.
- #1432 nên sửa (không chặn): test R334 chưa kiểm chỗ lưu (handler change); xoá cấu hình không tự gửi lại Gợi ý giá (chữ "chưa tính lại" đúng).
- #1432: test mới đỏ 3/3 ca lỗi trên main, 5/5 xanh trên nhánh; CI xanh; Playwright liên quan 44/44.
- Chờ: PR nhóm A tiếp theo nếu điều phối gửi. Không bị chặn.
