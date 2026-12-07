# modelfacts-incomplete (phiên con) — cập nhật 2026-12-07 14:20Z
- XONG. PR NHÁP #1330, nhánh `modelfacts-incomplete`, đầu acb685b1 (mã e9b7c9e9 + gộp main 9210f6b1, không xung đột). Không merge.
- `usableSuppliers` lọc `status === "incomplete"` ở modelFacts, candidates, catalogMd, check, makerAltsOf, keepFound, prep (`use`).
- Test ca 7 / 8 `suppliers/modelfacts-incomplete.test.mjs`: main đỏ 2 ca, nhánh xanh. Test toàn bộ 2.350 qua; CI XANH trên acb685b1 (14:20Z), mergeable.
- Đo top 30 gốc 04758fe9 ↔ nhánh: cờ STD_ENGINE 0 và 1 đều 0 lượt đổi (kết quả giống từng byte).
- config-bot.mjs thuộc READERS → SAU MERGE PHẢI ĐĂNG LẠI bản chuẩn (supplier-publish tự chạy khi push main đổi tệp này).
- Báo cáo `nghiem-thu/modelfacts-incomplete.md` (+ `.tsv`). Chờ Khoa: không. Bị chặn: không.
