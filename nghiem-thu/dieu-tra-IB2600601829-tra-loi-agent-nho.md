# Trả lời điều phối (08/12/2026): agent nhỏ chấm lại bản sao "BĐK NCC chào"

Phiên điều tra IB2600601829. Phiên cloud không nhắn được phiên điều phối trên máy (bị chặn), nên trả lời qua tệp này.

1. **Agent là gì.** Agent nhỏ của bước Tìm NCC: `checkNewConfigs` + `suppliers/check-prompt.md`.
   - Nó chỉ đọc các cấu hình được giao và số của model trong catalog.md, điền `checks` vào result.json.
   - Sau đó `check()` kiểm như Gợi ý.
   - Đang dùng thật cho cấu hình do code tạo ở Tìm NCC.
2. **21 mục là mục nào.** Gói IB2600601829 (80 kVA, Gợi ý 01/12).
   - Đó là các mục TỔ MÁY của 3 bản sao "BĐK NCC chào" #2 / #4 / #6: công suất liên tục / dự phòng, hệ số công suất, nhiên liệu, tiêu hao theo mức tải…
   - Code tạo bản sao trong `check()` SAU khi agent chính chấm xong (`ctlTwinOf` → `twinCopy`, luật Khoa 21/11).
   - Bản sao đổi sang dòng tổ máy của NCC chào BĐK: AC 110 của aksa-power, BETA G80PO-E3 / EDIT G61BO của genmac. Dòng agent đã chấm là dòng khác (GP88 A/C green-power…).
   - Không được chép kết quả từ dòng khác, nên mọi mục tổ máy của bản sao bị đặt "chưa rõ".
   - Code không có luật tự chấm các mục này, và không agent nào chạy lại → "chưa rõ" mãi.
   - Chi tiết: `nghiem-thu/dieu-tra-IB2600601829.md` mục (e).
3. **Chấm lại để được gì.**
   - 21 mục "chưa rõ" thành đạt / không đạt / cần xác nhận theo đúng dòng tổ máy của bản sao.
   - Hạng của bản sao phản ánh đúng, không bị kéo xuống vì "chưa rõ" giả.
   - Mọi gói có bản sao đổi dòng tổ máy đều được lợi, không riêng gói này.
4. **Tốn gì / rủi ro.**
   - Thêm 1 lượt agent nhỏ mỗi lần Gợi ý có bản sao đổi dòng tổ máy (ít token, chỉ vài cấu hình). Lượt Gợi ý dài thêm vài phút.
   - Cần nối thêm một bước sau `check()` của lượt Gợi ý, và giữ kết quả lũy đẳng khi check lại (keepFound / mergeChecked).
   - Rủi ro: agent nhỏ chấm sai như agent chính. Nếu agent nhỏ lỗi, bản sao giữ "chưa rõ" như hiện nay, không xấu hơn.
5. **Đề xuất: LÀM**, bằng agent nhỏ sẵn có, không viết luật mới.
   - Chỉ chạy cho bản sao `ctlTwin` đã đổi dòng tổ máy.
   - Chỉ giao các mục tổ máy đang "chưa rõ"; không đụng mục BĐK (đã có bản chuẩn BĐK, #1338).
   - Không đề xuất "code tự chấm từ dòng bảng": đó là luật mới, khó chấm đúng nhiên liệu / hệ số công suất.
   - Không đề xuất "chép khi cùng model": không áp được ca này vì khác model.

Phiên dừng sau tệp này.
