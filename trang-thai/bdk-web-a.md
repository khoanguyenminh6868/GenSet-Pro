# bdk-web-a (phiên con, cloud) — cập nhật 2026-12-03 03:58Z
- XONG việc (A) bdk-bao-ve-de-xuat: khối "Bảo vệ, hiển thị" của mục Thông số BĐK (web/spec-std.js + index.html + api MAX_FIELDS 30 → 44).
- PR NHÁP #1319, nhánh `bdk-web-a`, đầu ce515e1169faf3c116c5dbe65fa91f59b86e297c (gốc origin/main 5b5b185c). KHÔNG merge.
- Đo 256 model: 74 có khối, 533 dòng con (Bảo vệ 385), thiếu 0 / thừa 0, 0 nguyên văn, 0 lỗi tên chuẩn; tên chuẩn = đề xuất 295 / 295; ba khối cũ y main 256 / 256.
- API slim 98.765 → 146.834 byte (+48.069). Trang + API lên CÙNG LÚC; sau merge đăng lại bản chuẩn (dấu readers đổi).
- Test: node 459 + 347 + 15 qua; Playwright spec-std-bdk / cot-thong-so-bdk 10 / 10 (1280 / 375). file-transfer.spec lỗi chập chờn cả trên main (không liên quan).
- Báo cáo: `nghiem-thu/bdk-web-a.md` (+ `.tsv`, `-dong.tsv`, ảnh `bdk-web-a/`).
- Chờ Khoa: 3 câu ở báo cáo (nhãn nhóm "Chức năng, giao tiếp, điện / cơ" chưa đổi; "Dừng khẩn" xếp Động cơ; dòng "tên nguồn"), đều có đề xuất.
- CI XANH trên ce515e11 (suppliers, web, api, server: success; 03:57Z); PR mergeable, vẫn NHÁP.
- Bị chặn: không.
