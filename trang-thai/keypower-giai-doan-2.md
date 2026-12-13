# Keypower OCR giai đoạn 2

- 2026-12-13T03:16Z: **lượt 13 đang chạy** (push `eca7a6b8`), lần đầu dùng mã thử lại #1603. Lượt 12 (49052630757, hỏng 2 lần ConnectTimeout, lần 3 OK 02:50Z): 44 đọc / 42 nhận / 2 loại (4,5 %; p177 oan OCR "KP-D6OP", p686 model không đủ phiếu) / 4 không PDF; 398 ô (88 công suất) → **0 sai**.
- Luật điều phối 13/12 (02:36Z) đã áp: (1) **PR nháp #1603** (`1fd9b4f4`): `get` thử lại khi hết giờ / đứt kết nối 30 → 60 → 120 → 300 s, tối đa 5 lần mỗi địa chỉ; 3 tờ liền hỏng mạng thì kết thúc lượt giữ tờ đã đọc; 401 / 403 / 429 vẫn dừng; 2974 test qua. Thêm mã `UND_ERR_SOCKET` (đứt kết nối giữa chừng). KHÔNG nới được thời gian nối 30 s (cần gói undici). Đã gộp vào nhánh chạy (`b2bba521`, `[skip ci]`, diff ngoài `ocr-data/` rỗng). Chờ review / merge #1603.
- (2) Lượt hỏng từ đầu: chạy lại sau 12 phút, không giới hạn; dừng khi quá 3 giờ không lượt nào đọc được tờ (mốc lần cuối đọc được: 02:50Z).
- (3) 101 trang không ghi Hz, không trong queue: **0 tổ máy phát** (72 tải giả, 9 bồn dầu, 9 máy bơm, 5 đèn chiếu sáng, 4 tích điện, 2 máy xúc; theo tên trang). Ngoài ra p1146, p1147 là máy phát khí gas 50 Hz (không phải diesel, không trong queue). Danh sách: cuối `nghiem-thu/keypower-giai-doan-2.tsv`.
- #1590 (nhãn `maxexhausttemperature`) ĐÃ MERGE (`cd0f559a`). Lượt 10 / 11: 0 sai (xem `.tsv`).
- Tổng: 12 / ~19 lượt, 559 tờ đọc, 523 nhận.
- NỢ (cuối đợt): thêm vào khung các hàng nước động cơ, nhiệt độ khí xả (hai cách viết), tốc độ piston, công suất đề nhiều máy đề.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
