# ctl-hsmt-c-buoc2 (phiên con cloud, việc C bước 2: nối nguồn bản chuẩn BĐK cho lượt bot)
- 2026-12-07 22:03Z: PR #1346 ĐÃ MERGE (Khoa) → main f259a67a. Cờ GENBID_STD_CTL vẫn TẮT; bật sau khi Vercel deploy (API trả raw) + workflow đăng lại dấu (kiểm bằng thu-cong.mjs: BĐK ra std 256).
- Trước đó 21:05Z: xong, PR nháp #1346 (đầu 02c56e1e, từ main 67ef74bb).
- Cờ GENBID_STD_CTL mặc định TẮT (chỉ "1"); cùng cổng dấu stdOfRun; tệp ctl-std.json cho `check --dir .`; API full=1 chỉ part controller.
- Đo: check lại 21 gói / 24 lượt cờ tắt ↔ bật: 79 lá đổi, 0 hạ, 0 đổi hạng, giống từng cột bước 1. Top 30 không đo (candidates không đổi).
- Thử cổng thật (chỉ đọc): nhánh → khác phiên bản mã (đúng); băm main → API chưa có full → đường cũ. Bật cờ chỉ sau deploy + đăng lại dấu.
- Test: suppliers 2.405/0 lỗi, web/api 222, bot 184. CI trên 02c56e1e: XANH hết (web, api, server, suppliers; 21:15Z), PR không xung đột.
- Báo cáo: nghiem-thu/ctl-hsmt-c-buoc2.md (+ .tsv, script nghiem-thu/ctl-hsmt-c-buoc2/).
- Chờ Khoa: bật cờ khi nào (đề xuất merge với cờ tắt, bật sau deploy + dấu mới).
- Không việc bị chặn.
