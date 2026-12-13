# Keypower OCR giai đoạn 2

- 2026-12-13T04:30Z: **DỪNG ở lượt 13, chờ điều phối (câu 5)**. Lượt 13 (49060508499-3): 41 đọc / 39 nhận / 2 loại (4,9 %) / 7 không PDF; 441 ô (82 công suất) → **0 sai**. `_dung.json` GIỮ: `engStandby` đọc 21 / 39 ô có in (thiếu 10,3 > ngưỡng 9,8).
- Nguyên nhân: bỏ phiếu phân biệt hoa / thường phần đơn vị ("kW" / "KW"): trên mọi tờ lượt 1–13 có 282 ô `engPrime` / `engStandby` không đủ phiếu, không phân biệt hoa thường thì nhận thêm 144. Sửa là ĐỔI LUẬT NHẬN SỐ → không tự làm. Đề xuất + lựa chọn: đầu `nghiem-thu/keypower-giai-doan-2.md` (câu 5); 144 ô ở `.tsv`.
- Lượt 10–13: 179 đọc / 170 nhận, 1885 ô soát, 0 sai. Tổng: 13 / ~19 lượt, 600 tờ đọc, 562 nhận.
- PR: #1590 MERGE (`cd0f559a`). **#1603 nháp** (thử lại khi lỗi mạng, `1fd9b4f4`, CI xanh) đã gộp vào nhánh chạy (`b2bba521`); chờ review / merge.
- Lỗi mạng: lượt 13 lần 1, 2 sitemap hết 5 lần thử ConnectTimeout (mã #1603 chạy đúng; lỗi theo runner), chạy lại sau 12 phút, lần 3 qua không cần thử lại.
- Việc 3: 101 trang không ghi Hz = 0 tổ máy (72 tải giả, 9 bồn dầu, 9 bơm, 5 đèn, 4 tích điện, 2 máy xúc); p1146 p1147 máy phát gas. Danh sách cuối `.tsv`.
- `send_message` về điều phối bị từ chối (elevated_session_untrusted_device): chỉ báo qua tệp.
- NỢ (cuối đợt): hàng nước động cơ, nhiệt độ khí xả (hai cách viết), tốc độ piston, công suất đề nhiều máy đề vào khung.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
