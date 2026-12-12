# man-chu-dau-tu (phiên con cloud: màn Chủ đầu tư, Khoa 12/12/2026)
- 2026-12-12 UTC: ĐÃ SỬA theo soát #1488 (nghiem-thu/soat-1488.md). PR nháp #1488, nhánh claude/man-chu-dau-tu, SHA cuối 9ab7ae73 (đã gộp origin/main); chưa merge. CI XANH (web, suppliers, server; 10:52Z), không xung đột.
- B1: giá trúng / giá gói và đ/kVA chỉ tính phần Hàng hoá mua máy phát (bỏ xây lắp, hỗn hợp, phần có hàng khác; đ/kVA cần số máy ở dòng hàng; '±' bỏ trước khi đọc kVA). Luật riêng investor.js; bidprice.js chỉ thêm export lockSigns, Gợi ý giá không đổi.
- đ/kVA sau sửa: 465 phần, trung vị 7,2 triệu, 5–95 % 2,1–16,5 triệu; 2 phần > 5× (máy phát tàu, Quản lý bay), giá thật theo dòng hàng, giải thích trong báo cáo. Viettel cao nhất 12,5 triệu (trước 6,4 tỷ).
- Không chặn 1, 2, 4, 5, 6, 7 đã sửa; 3 giữ như thiết kế. Đối chiếu độc lập 110/110; test thuần 13/13, Playwright màn 11/11 + Back/mobile/smoke 87/87.
- Bản xem trước Vercel: không có (Ignored Build Step).
- Báo cáo: nghiem-thu/man-chu-dau-tu.md (+ .tsv: đối chiếu, đ/kVA từng phần, phần không tính + lý do; ảnh man-chu-dau-tu-anh/).
- Chờ Khoa: có đọc Phân tích gói đang mở cho mục yêu cầu kỹ thuật không (đề xuất làm sau). Địa chỉ chủ đầu tư: việc riêng sau merge.
- Không việc bị chặn.
