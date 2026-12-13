# to-may-tai-san (phiên con) — cập nhật 2026-12-13 UTC
- Xong PR A #1631 (nháp, `to-may-bdk`, đầu 2d9ead9200201853f12cfbf3e996b62d8331903f, CI xanh): BĐK ra doc 69 → 1.105 / 1.296 dòng.
- Xong PR B #1633 (nháp, `to-may-hien-ngay`, đầu 86c737771531edbb74c8196194f69eba2feb7d2c, base `to-may-bdk`): sau F5 1.247 → 62–79 ms, 0 yêu cầu; lần đầu 1.227 → 638 ms (trễ 300 ms / yêu cầu).
- #1623 đã ở main trước khi tách nhánh (5bfa2b9f): không cần gộp lại.
- Báo cáo: `nghiem-thu/to-may-tai-san.md` (+ `.tsv` 1.357 cặp, ảnh + lượt đăng ở `nghiem-thu/to-may-tai-san/`).
- Chờ Khoa: egress PR B (đề xuất merge rồi xem Usage 7 ngày), EMCP4.4, RUIFEN6120 / FG100, nối #1584 sau, thứ tự merge A → B.
- Bị chặn: không đo được egress Supabase thật (API qua proxy trả 401, dừng ở đó).
