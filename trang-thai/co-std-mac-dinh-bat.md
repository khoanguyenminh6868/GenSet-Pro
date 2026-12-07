# co-std-mac-dinh-bat
- 2026-12-07 ~15:35 UTC: XONG. PR NHÁP #1329 (nhánh `co-std-mac-dinh-bat`, đầu 5c8262b9 = main 9210f6b1 + PR), CI xanh. KHÔNG merge.
- Cờ `GENBID_STD_ENGINE` mặc định BẬT (chỉ "0" tắt); start-bot.sh không ép 0; test sửa theo nghĩa mới.
- Đo top 30 tắt (=0) ↔ bật (không đặt) trên 5c8262b9: 61 / 995 lượt, 121 ra / 118 vào, 0 đổi điểm; chưa giải thích 0 (trùng 239/239 dòng lần đo 03/12).
- Cổng bot thật: 4 NCC incomplete trên web không còn đưa lượt về đường cũ (cổng ok, 6.296 động cơ).
- Báo cáo: `nghiem-thu/co-std-mac-dinh-bat.md` + `.tsv`.
- Sau merge: bot Windows `update-bot` + restart; sandbox nhận ở lần khởi động sau; workflow Supplier publish tự đăng lại dấu (config-bot.mjs đổi).
- Chờ Khoa: không có câu mới.
