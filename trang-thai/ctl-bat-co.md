# ctl-bat-co (phiên con cloud: bật mặc định GENBID_STD_CTL + sửa N1–N3 soát #1346)
- 2026-12-08 01:20Z: XONG. PR NHÁP #1351 (nhánh `ctl-bat-co`, đầu c45b7657, từ main e16399fd). CI xanh (server, suppliers, web, bot, api). Không merge.
- Cờ GENBID_STD_CTL mặc định BẬT, chỉ "0" tắt. N1: BĐK chung ngân sách chờ "writing" với động cơ. N2: botEnv + start-bot.sh chuyển cờ. N3: giữ ghi chú (restore-web).
- Test: suppliers 2.433/0 lỗi, web/api 223, bot 184, verify 436 bản ghi 0 lỗi.
- Đo check-all cờ bật ↔ tắt (21 gói / 24 lượt): 79 lá đổi, 0 hạ, 0 đổi hạng, giống từng cột bước 2. Top 30 (995 lượt): giống từng byte trước / sau.
- Báo cáo: nghiem-thu/ctl-bat-co.md (+ .tsv).
- Việc cho điều phối: merge #1351; bật thực sự cần Vercel deploy (API trả raw) + workflow đăng lại dấu; sandbox đang chạy giữ cờ cũ tới lần khởi động sau.
- Chờ Khoa: không. Không việc bị chặn.
- 2026-12-08 01:55Z: K1 (soát #1351) xong: chú thích cờ sửa, đầu nhánh ctl-bat-co = b6c1c87a; K2 ghi vào mô tả PR. Test 75/75 qua. PR vẫn nháp.
