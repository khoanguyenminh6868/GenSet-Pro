# Cột "Thông số" của danh sách bộ điều khiển — 03/12/2026

- KẾT LUẬN: xong. Danh sách bộ điều khiển (màn Thông số / danh mục, tab Bộ điều khiển) có cột "Thông số" tóm tắt từ bản chuẩn: cổng giao tiếp, tự khởi động / dừng theo lưới, phát hiện mất lưới (AMF), ECU (J1939), hoà đồng bộ. Trường nguồn không ghi: không có chữ (không in "Không"). Model không có dữ liệu bản chuẩn cho các mục này giữ "Dòng nguồn" như trước. Chưa làm ô lọc.
- PR: #1317 (nhánh `cot-thong-so-bdk` từ origin/main e0ba3716, NHÁP, chưa merge), commit f25c527335612203b49bc4b05ee3493157ee6298.
- SỐ LIỆU (MỌI model danh mục dựng từ suppliers/cn, cùng `ctlOf` trang dùng; danh sách từng model ở `cot-thong-so-bdk.tsv`):
  - 256 model: 77 có tóm tắt, 179 giữ dòng nguồn (177 không có trường nào trong bản chuẩn, 2 chỉ có trường điện / cơ).
  - Số model "Có" theo trường: USB 66, CAN 50, RS485 47, tự khởi động 47, ECU 47, mất lưới 31, Ethernet 28, RS232 27, hoà đồng bộ 25, Modbus RTU 15, Modbus TCP 14, SNMP 8.
  - Dòng "nguồn ghi không có …" (mọi nguồn ghi false): 0.
- CÁCH HIỆN: tiêu đề cột là "Thông số" khi ít nhất một dòng đang hiện có tóm tắt; dòng còn lại trong cùng bảng ghi "Dòng nguồn:" trước chữ dòng nguồn (cắt 140 ký tự như cũ). Không dòng nào có tóm tắt (vd. bản chuẩn lỗi / khác dấu) → tiêu đề "Dòng nguồn" như trước. Mobile: nhãn ô (`data-l`) theo cùng luật.
- KIỂM: Playwright `web/test/cot-thong-so-bdk.spec.mjs` desktop 1280 + mobile 375 + bản chuẩn lỗi: 3/3 đạt (không tràn ngang); `spec-std-bdk.spec.mjs` đạt; `web/test/static.test.mjs` + `shim-specstd.test.mjs` 29 đạt; `suppliers/spec-std-ctl.test.mjs` 9 đạt.
- ẢNH (dữ liệu giả của test, không phải dữ liệu thật): `cot-thong-so-bdk/danh-sach-1280.png`, `danh-sach-375.png`, `danh-sach-375-dse7320.png`.
- CÂU CẦN KHOA QUYẾT:
  1. Có làm ô lọc theo các trường này không (vd. lọc "có RS485", "có AMF")? Đề xuất: làm sau khi Khoa xem cột trên web thật; chưa làm trong PR này.
  2. 179 / 256 model vẫn chỉ có dòng nguồn (không có datasheet / bản chuẩn). Đề xuất: giữ như vậy, không suy từ tên model.
- Ghi chú bẫy đã thêm vào `web/CLAUDE.md` của nhánh.
