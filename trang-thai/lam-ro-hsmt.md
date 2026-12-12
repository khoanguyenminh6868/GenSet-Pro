# lam-ro-hsmt (phần Làm rõ HSMT ở tab Tổng quan)

- 2026-12-12 04:30 UTC: đã soát, CHƯA sửa mã, chưa có PR. main a547f28.
- Kết luận: dữ liệu làm rõ HSMT của muasamcong CHƯA được thu thập ở đâu. Bot chỉ đọc tab "Hồ sơ mời thầu" (`files-extract.js`, `bookmarklet.js`) và danh sách tìm kiếm; web không có collection nào cho làm rõ. Chữ "clarify" hiện có chỉ là câu hỏi làm rõ do phân tích / Gợi ý cấu hình tự đề xuất, không phải làm rõ của bên mời thầu.
- Phải làm mới: (1) bot đọc tab Làm rõ HSMT trên trang gói muasamcong (nội dung hỏi / trả lời, ngày, tệp đính kèm) và tải tệp như tệp HSMT; (2) lưu doc mới, vd. `clarify/<TBMT>`; (3) web hiện ở Tổng quan.
- Chặn: chưa biết cấu trúc tab Làm rõ trên trang (cần một phiên trên KhoaMiniPC mở một gói có làm rõ để đọc dữ liệu Vue). Phiên cloud không vào được muasamcong.
- Câu chờ Khoa: có làm cả bước thu thập (bot + web) không, và mở phiên trên mini PC để em đọc mẫu một gói có làm rõ.
