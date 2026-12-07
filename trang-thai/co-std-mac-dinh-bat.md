# co-std-mac-dinh-bat
- 2026-12-07 ~17:30 UTC: gộp main 2e110d7e (#1330) vào nhánh, gỡ xung đột `config-bot.mjs` đầu `candidates` đúng như `soat-1329.md` (giữ chú thích `// std:` của #1329 + `suppliers = usableSuppliers(suppliers);` của #1330). Đầu nhánh MỚI: **e46e8b31**.
- Test trên e46e8b31: suppliers 2.383 qua / 0 hỏng (2 skip), web/api 221 / 0, bot 184 / 0. CI e46e8b31 XANH (suppliers, api, bot, web, server), PR mergeable_state clean (~17:36 UTC).
- #1329 ĐÃ MERGE 2026-12-07 17:39:01Z (squash 8a74b518, merge do Khoa / điều phối, không phải phiên này). Soát độc lập: ĐẠT (`nghiem-thu/soat-1329.md`). Việc của phiên con xong.
- Đo top 30 tắt (=0) ↔ bật (không đặt) trên 5c8262b9: 61 / 995 lượt, 121 ra / 118 vào, 0 đổi điểm; chưa giải thích 0. Báo cáo: `nghiem-thu/co-std-mac-dinh-bat.md` + `.tsv`.
- Cổng bot thật: 4 NCC incomplete không còn đưa lượt về đường cũ (cổng ok, 6.296 động cơ).
- Sau merge: bot Windows `update-bot` + restart; sandbox nhận ở lần khởi động sau; workflow Supplier publish tự đăng lại dấu (config-bot.mjs đổi).
- Chờ Khoa: không có câu mới.
