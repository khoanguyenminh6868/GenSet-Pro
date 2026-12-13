# to-may-tai-san (phiên con) — cập nhật 2026-12-13 UTC
- Sửa soát #1631 (lỗi 1–4) xong, đã gộp origin/main (abe1a07a; #1584 đã ở main) vào `to-may-bdk`, rồi `to-may-bdk` vào `to-may-hien-ngay`.
- PR A #1631 đầu 93581d0202168ef25bd4300164d2b8006390f592; PR B #1633 đầu f9fa44022f5307d3c554b63770875a03845268af. CI: đang chạy (cập nhật dòng này khi xanh).
- Lỗi 1: "DSE7320 / EMCP4.4" → "một trong hai … (Deep Sea DSE7320 hoặc "EMCP4.4" (chưa nhận ra model))" + dòng "EMCP4.4: chưa có datasheet trong hệ thống".
- Lỗi 2: đuôi viết cách / trong ngoặc đọc ở `ctlOf` (`suffix`), `ctlPick` chỉ nhận doc đúng model + đuôi; 10 chữ của báo cáo soát có test (`suppliers/to-may-bdk.test.mjs`, `web/test/to-may-bdk.spec.mjs`). `controllersIn` không đổi.
- Lỗi 3–4: "biến thể" cho N / tên đầy đủ, "đời" chỉ MKII / MKIII; "Hệ thống còn DSE6120 MKII nhưng chưa có số"; "hệ thống đọc là SmartGen HGM6120" khi nguồn không có tiền tố.
- Đo trên main mới (1.346 dòng có BĐK, 1.154 ra doc): cách mới ↔ cũ khác đúng 1 dòng (thêm mục EMCP4.4). Bảng `nghiem-thu/to-may-tai-san.tsv` cập nhật (cột đời / biến thể).
- Test: suppliers liên quan 64 / 64, Playwright 167 / 167 (nhánh B), to-may-bdk 7 / 7. Chờ Khoa: như báo cáo (egress PR B). Bị chặn: không.
