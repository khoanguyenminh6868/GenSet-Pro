# do-gop-co-may (2026-12-17 02:50 UTC, phiên cloud)
- XONG (lần 2, C1 Khoa 17/12/2026): gói không có doc Phân tích lấy lại cỡ bidhist (`coMay.goiThay`); gói có Phân tích theo bot. Test 22 / 22.
- PR nháp #1836, head cd7cb9c8 (lần 1: 59f82ebf). CI suppliers / server xanh trên cd7cb9c8.
- Đo lại trên main 8a2db8e3: cũ 1.129 ↔ mới 1.122 lượt, 0 lỗi; 237 lượt đổi cỡ, top 30 đổi 91 lượt (dòng ra 1.319 / vào 1.112), 0 lượt không giải thích được. 336 gói có Phân tích mà cỡ ≠ bidhist (kèm lý do).
- Báo cáo: `nghiem-thu/do-gop-co-may.md` (+ `.tsv`, `-dong.tsv`, `-goi.tsv`). Câu hỏi: C1 / C2 đã đáp, không câu mới. C2 (bot đọc cỡ sai) giao phiên khác.
- Chặn: không. Sync-DieuPhoi.ps1 chỉ chạy trên Windows: phiên cloud đẩy thẳng nhánh `dieu-phoi`.
