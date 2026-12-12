# pdf-dot-1b (PDF đợt 1b: 5 NCC đợt 1 còn lại + 8 NCC catalogue)
- 2026-12-12T23:45Z. Tải + tách chữ xong cả 13 NCC trên Actions (nhánh `pdf-dot-1b/tai` 0b969ce1 + chữ; max-parallel 4, 2 s / yêu cầu, robots.txt): 0 lần 401 / 403 / 429 / CAPTCHA.
- Nhánh trên #1552 (`pdf-dot-1/kaihua`), chưa mở PR (đang đo top 30): `pdf-dot-1b/sanq` c31dda51 (180 tờ nạp), `pdf-dot-1b/hosem` 77915233 (9 nạp, 38 chờ), `pdf-dot-1b/superwatt` 680d9547 (29 nạp, 35 chờ).
- Cả 3: kiểm chữ bằng mã riêng 0 thiếu; spec-diff 0 đổi (sanq 147 mất = bản ghi rác "CSAC22.2-100, AS1359" của bộ đọc cũ; hosem 2 mất = bản đọc cũ của 1 tờ); verify 0 lỗi; tab 0 lệch (sanq).
- Sửa hạ tầng chung (có ở cả 3 nhánh): `mergeRepeats` không gộp bản ghi của hai tờ `parts` khác nhau (hai tờ cùng tên tổ máy khác động cơ bị gộp đầu phát).
- Tờ chờ luật "model chưa có trên web / khác động cơ" (phiên "PDF đợt 1: bổ sung theo câu 8" chưa vào main): sẽ liệt kê ở `nghiem-thu/pdf-dot-1b.tsv`.
- Tiếp: top 30 sanq / hosem / superwatt → PR nháp; rồi agg-power, powerzoo; đợt 2.
