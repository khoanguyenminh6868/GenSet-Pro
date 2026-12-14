# web-dot-6 (phiên con) — cập nhật 2026-12-14T17:50Z: ĐÃ SỬA THEO SOÁT #1666 / #1667 + W1, đang đo lại top 30
- **SHA cuối để soát lại: #1666 `web-dot-6/p1` 63718cac, #1667 `web-dot-6/p2` a2b9cecc** (cả hai gộp main 9e28380b, có #1685 / #1688).
- Đã sửa (không đổi bộ đọc chung): A bỏ 3 trang weichai-hm n301 / n312 / n316 (tổ máy tàu); B / C / G bỏ bản ghi mã rác, mã đầu phát /
  bộ điều khiển / tên dòng làm động cơ; D bỏ công suất trộn (thêm 33 bản ghi trang danh sách tecgen do tự quét); E 2 ô; F act `setlevel`
  (Standy / 主要功率 / 备用功率); C2 21 ô + W1 1 ô (Khoa duyệt). Đủ 395 dòng soát: 394 sửa, 1 giữ (sunkings n417, Khoa duyệt W2 giữ).
- Kiểm (trước gộp main cuối): spec-diff p1 0 đổi / 0 mất, p2 45 đổi (chỉ thêm trường) / 0 mất, đảo vai 0; verify 0 lỗi; tab-to-may-so 0 lệch;
  quality đạt; CI xanh ở 25498a42 / 5d409793. Ronsun "Series-…" giữ (bản ghi đã có ở main).
- ĐANG: đo top 30 main 9e28380b ↔ p1+p2 (~18:45Z), rồi p1 (~19:45Z); sau đó cập nhật báo cáo + PR body.
- Câu chờ Khoa: không còn (W1–W3 đã duyệt). Bị chặn: send_message tới điều phối bị từ chối → báo qua tệp này.
