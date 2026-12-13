# keypower-pr-du-lieu — XONG, chờ điều phối (13/12/2026 ~08:50 UTC)
- PR nháp **#1621** (`data/keypower-ocr-to`, đầu `a5b2be9e`, từ main `4f453ac7` có #1610 / #1582), CI xanh, không xung đột. KHÔNG merge.
- 808 tờ cổng nhận → **389 nạp** (n 1001–1389), 419 không nạp (381 không có mã động cơ được nhận, 38 không đọc được model).
- Kiểm: verify 0 lỗi; quality đạt; spec-diff khác 0 / đảo vai 0 / theo nội dung 0 mất (927 / 927); so mọi ô 17.622 / 7.892 giá trị 0 lệch;
  test 3.048 0 đỏ + web 322; tab-to-may-so 0 lệch.
- Top 30: 1.129 lượt, 0 lỗi; 628 y hệt, 172 đổi thứ tự, 329 đổi tập; mọi dòng đổi điểm / mới / mất thuộc động cơ có tờ (0 ca lạ).
- Báo cáo: `nghiem-thu/keypower-pr-du-lieu.md` + `.tsv`.
- Câu chờ quyết: (1) 381 tờ không mã động cơ: đề xuất giữ như PR, soát mắt ảnh 111 ca dễ lẫn / dấu câu là việc riêng; (2) 51 tờ mã khác
  trang: soát mắt cùng việc đó; (3) top 30 đổi rộng do số tờ vào phiếu chung của khoá động cơ: điều phối đo / soát mẫu trước merge.
