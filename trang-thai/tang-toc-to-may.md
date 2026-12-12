# tang-toc-to-may (phiên con) — cập nhật 2026-12-12T20:13Z
- Xong: tab Tổ máy gõ ô tìm / công suất không khựng (lister nhớ bản đã sắp + chữ tìm, sortRows tính khoá một lần, debounce 150 ms); đo lần mở đầu từng giai đoạn.
- PR #1545 ĐÃ MERGE (Khoa, 20:11Z; CI 4/4 xanh trên b294a08d), nhánh `tang-toc-to-may`, đầu nhánh b294a08d4b095f760816acdd3efb81ecc44782fb (trên origin/main 58c2405). Chỉ `web/`.
- Số (CPU ÷4): phím gõ 891 / 252–343 / 224–293 ms → 141–183 / 73 / < 50 ms; xoá ô tìm 1.222–1.736 → 109–143 ms; vẽ lần đầu 1.171–1.396 → 410–499 ms. Mở lần đầu 16,6–17,1 s (dựng worker 8,2–8,8 s thật = 52 %) gần như không đổi; F5 6,2 → 5,9 s.
- Kiểm: 7.171 ca trước ↔ sau 0 lệch (Node, đủ 43.423 dòng); Playwright 341 xanh, 5 ca tải tệp hỏng như origin/main (môi trường); ca mới 6/6 máy tính + điện thoại 390.
- Báo cáo: `nghiem-thu/tang-toc-to-may.md` (+ `.tsv` từng ca so).
- Chờ Khoa: Q1 dựng chỉ mục tổ máy trong worker (đề xuất CÓ, ~1 ngày, −1,3 s mỗi lần mở); Q2 thu gọn bản lưu 60 MB (để sau Q1); Q3 giữ nút "Xem thêm" (đề xuất giữ).
- Bị chặn: không. Chưa đo tải trên web thật (tốn egress Supabase); CDP không giảm CPU worker nên số worker là thời gian thật.
