# modelfacts-incomplete (phiên con) — cập nhật 2026-12-07 13:15Z
- Xong mã: PR NHÁP #1330, nhánh `modelfacts-incomplete`, đầu e9b7c9e9 (gốc origin/main 04758fe9). Không merge.
- `usableSuppliers` lọc `status === "incomplete"` ở modelFacts, candidates, catalogMd, check, makerAltsOf, keepFound, prep (`use`).
- Test ca 7 / 8 `suppliers/modelfacts-incomplete.test.mjs`: main đỏ 2 ca, nhánh xanh.
- config-bot.mjs thuộc READERS → sau merge phải đăng lại bản chuẩn (supplier-publish tự chạy khi push main đổi tệp này).
- ĐANG LÀM: đo top 30 gốc ↔ nhánh, cờ GENBID_STD_ENGINE 0 / 1 (4 lượt song song, ~1 h); test toàn bộ đang chạy.
- Báo cáo (sau đo): `nghiem-thu/modelfacts-incomplete.md`. Chờ Khoa: không. Bị chặn: không.
