# do-gop-co-may (2026-12-16 19:40 UTC, phiên cloud)
- XONG: do-gop dựng cỡ máy như bot (`--size bot` mặc định: `sizesFor` Phân tích + `partSizesOf`, một cỡ `prepCapOf`); `--size bidhist` = kiểu cũ; meta `coMay`. Test mới `do-gop-co-may.test.mjs`, 22 / 22.
- PR nháp #1836, head 59f82ebf. CI suppliers / server xanh.
- Đo trên main 8a2db8e3: cũ 1.129 lượt ↔ mới 1.005; 362 lượt đổi cỡ, top 30 đổi 202 lượt (dòng ra 4.109 / vào 1.142), 0 lượt không giải thích được. 395 gói cỡ Phân tích ≠ bidhist (kèm lý do).
- Báo cáo: `nghiem-thu/do-gop-co-may.md` (+ `.tsv`, `-dong.tsv`, `-goi.tsv`). Câu hỏi: `cau-hoi/do-gop-co-may.md` (C1 gói không có Phân tích, C2 lỗi đọc cỡ của bot).
- Chặn: không. Sync-DieuPhoi.ps1 chỉ chạy trên Windows: phiên cloud đẩy thẳng nhánh `dieu-phoi`.
