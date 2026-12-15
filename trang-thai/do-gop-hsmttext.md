# do-gop-hsmttext (2026-12-15 21:00 UTC, phiên cloud)
- XONG: do-gop dựng chữ HSMT như bot (`hsmt-run-text.mjs`), `--text bidhist` = kiểu cũ, test 14/14. PR nháp #1783, head 0ace4e7f (đã gộp main b998b331). CI suppliers / server xanh.
- Đo cũ ↔ mới trên main 3ef7c636 và b998b331: 811 / 810 trên 1.129 lượt top 30 đổi, toàn do chữ HSMT khác; luật tàu bắt cả hai kiểu, không lượt nào đổi vì tàu.
- Báo cáo: `nghiem-thu/do-gop-hsmttext.md` (+ `.tsv`, `-tau.tsv`). Câu hỏi: `cau-hoi/do-gop-hsmttext.md` (C1 cỡ máy theo Phân tích, C2 mặc định kiểu bot).
- Chặn: không. Sync-DieuPhoi.ps1 chỉ chạy trên Windows: phiên cloud đẩy thẳng nhánh `dieu-phoi`.
