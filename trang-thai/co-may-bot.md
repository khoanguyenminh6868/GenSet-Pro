# co-may-bot (2026-12-17 04:15 UTC, phiên cloud)
- XONG: sửa đọc cỡ máy của bot theo chữ HSMT (`noTolerance` "8,5 + 0,5KVA" + "(kW/kVA)", `sizesOf` động cơ sau dấu phẩy + vế "ghi \"…\"", `prepCapOf` bỏ tên gói lệch > 12 % cỡ Phân tích một cỡ). Test mới `co-may-bot.test.mjs` 6 / 6.
- PR nháp #1840 (dựng trên #1836), commit đầu e94ceece (mã 8e92f05d). CI suppliers / server xanh trên e94ceece.
- Đo top 30 (do-gop của #1836, chưa merge): kiểu bot 1.005 lượt, 997 y hệt, 8 lượt đổi (154 ra / 184 vào); kiểu cũ 1.129 → 1.128 lượt, 1.127 y hệt, chỉ IB2300153051 (47 ra / 17 vào). Mọi dòng đã giải thích; 10 gói đổi cỡ đều đúng theo chữ HSMT.
- Báo cáo: `nghiem-thu/co-may-bot.md` (+ `.tsv`). Câu hỏi: `cau-hoi/co-may-bot.md` (C1 thứ tự merge, C2 mức dự phòng IB2300111838, C3 số lượng "19 bộ x"), không câu nào chặn.
- Chặn: không. Sync-DieuPhoi.ps1 chỉ chạy trên Windows: phiên cloud đẩy thẳng nhánh `dieu-phoi`.
