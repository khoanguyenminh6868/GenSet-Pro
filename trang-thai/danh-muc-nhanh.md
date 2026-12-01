- 2026-12-01 (UTC): XONG. Hai PR nháp, báo cáo `nghiem-thu/danh-muc-nhanh.md`, script `dau-vao/danh-muc-nhanh/`.
- PR #1291 `danh-muc-luu-tung-ncc` (d66e2664, đã gộp main bf96cf2d): bản đọc từng NCC; 1 NCC đổi 27,6–30,1 s → 7,0–9,7 s (Edge).
  md5 8 ca = dựng từ đầu trên main mới; spec-diff 0 / 65.000; cand 120 / 120; verify 0 lỗi.
- Ghi nhớ hàm chuỗi: đo không thấy lợi ngoài nhiễu → đã BỎ khỏi PR 1.
- PR #1292 `danh-muc-cho-dong-bo` (9fbbdc88, đã gộp main): chờ catchUp ≤ 90 s; ca bản mới về sau 15 s: 48,1 / 50,3 s → 38,9 / 45,8 s, 0 bản dựng bỏ.
- Chờ Khoa: hạn 90 s (đề xuất giữ); +~54 MB IndexedDB mỗi máy (đề xuất chấp nhận).
- Chưa kiểm: trang thật đăng nhập, điện thoại. Worktree đã gỡ.
