# ten-bdk-dung-may (phiên con, nhánh ten-bdk-dung-may)
- 2026-12-13 03:50 UTC: XONG, chờ soát. PR #1584 (nháp), đầu nhánh 1dbba20b (đã gộp origin/main 76ea02c7). Không merge.
- Làm: tên BĐK chính = model có datasheet (dòng phụ "NCC X ghi …, cần hỏi đời"); "NCC chào" chỉ khi dòng / trang riêng / câu cả dãy của đúng máy (suppliers/ctl-offer.mjs).
- Test: suppliers 2.984 / 2.984 xanh trên bản gộp; web test mới + liên quan xanh. CI web từng đỏ ngẫu nhiên 1 test mobile.spec (không đụng PR).
- Đo: top 30 1.126 lượt, 1.106 đổi, 48.270 dòng đổi, mọi dòng có giải thích; ghép 992 lượt, 3.365 cấu hình đổi; 19.457 / 20.251 cặp chào → câu chung / máy khác.
- Báo cáo: nghiem-thu/ten-bdk-dung-may.md (+ 4 tệp .tsv cùng tên).
- Chờ Khoa: Q1 danh sách lựa chọn trên trang riêng (đề xuất giữ "chào"), Q2 vế 2 thứ tự hãng ghép (đề xuất giữ), Q3 top 30 đổi nhiều (báo trước khi merge).
- Bị chặn: không.
