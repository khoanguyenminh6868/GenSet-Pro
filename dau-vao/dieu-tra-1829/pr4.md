## Tóm tắt
Khoa 07/12/2026 ("làm 4", điều tra IB2600601829 — `nghiem-thu/dieu-tra-IB2600601829.md` nhánh `dieu-phoi`): bảng "MODELLO MODEL | … | MOTORE ENGINE" của green-power-generators có cột "CIL." (số xi lanh, tiêu đề ba tầng "CIL." / "N.") mà đường đọc chung không đọc. Vì vậy 6BTA5.9G5 của GP88 A/C (6 xi lanh) không có số xi lanh nào trong hệ thống và Gợi ý không loại được ở HSMT đòi đúng 4 xi lanh.

- Thêm MỘT mục vào danh sách tường minh `COLUMN_SPECS` (`web/catalog.js`): 15 bảng n105–n114, n116, n118–n121; khớp chữ tiêu đề "MOTORE ENGINE" / "REG" / "CIL."; ô 4 = động cơ, ô 6 = số xi lanh. n115 / n117 / n126 đọc ở `ENGINE_CELL_TABLES` từ trước, không liệt kê. Dòng thiếu ô REG (cột lệch) → ô không có dạng số xi lanh → để trống (thà thiếu).
- Test `suppliers/cil-green-power.test.mjs` (5 ca, dòng thật).

## Đo
- `spec-diff` (main 389a5d2a ↔ nhánh, cùng mã thay đổi): **219 bản ghi đổi, chỉ green-power, chỉ "cyl thêm"**; 0 mất, 0 thêm bản ghi, 0 đảo vai, 0 giá trị khác đổi. `quality --check`: không chỉ số nào xấu đi.
- Đối chiếu từng số với NCC khác cùng khoá (bản chuẩn): 155 khớp, 76 không NCC khác ghi, 12 ở khoá vốn đã mâu thuẫn, **3 khác mọi NCC khác** — 2 là trang green-power ghi khác tecnogen (DC09 072A 02 11: 6 ↔ 5; DC13 072A 02 14: 8 ↔ 6; chữ nguồn đúng như đọc), 1 ở n115 cũ (18V 2000 G26F). Chờ Khoa: có thêm `dropspec` cho 2 dòng DC09 / DC13 không (đề xuất: có, nguồn tự mâu thuẫn với mã Scania).
- Top 30 Gợi ý (do-gop, 875 gói): __TOP30__

PR đụng dữ liệu danh mục → để nháp, chờ điều phối soát số đo top 30.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
