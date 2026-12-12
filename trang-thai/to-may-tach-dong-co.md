# to-may-tach-dong-co — trạng thái

- 2026-12-12 16:40 UTC: XONG, CI xanh cả hai, sẵn sàng soát; không tự merge. Dừng.
- PR 1 #1528 base `main` (đã gộp origin/main có #1519), nhánh `claude/to-may-tach-dong-co`, đầu faf8bfb1007f38998a6b6346007ebfeeb4c70f83.
- PR 2 #1530 base `claude/to-may-tach-dong-co` (đổi sang main khi #1528 merge), nhánh `claude/to-may-thong-so-bo-phan`, đầu 9c403d0cb328064e05df3baba29321690351da1c.
- Đã làm theo trả lời của điều phối: câu 4 đổi "Nguồn không ghi" → "Chưa có số" (test + ảnh cập nhật); câu 1, 2, 3, 5 giữ.
- Kiểm sau gộp main: node 32 / 70 đạt; Playwright 18 (PR 1) / 40 (PR 2) đạt; tab-to-may-so 0 lệch (43.423 dòng, 344.577 giá trị, bộ phận 65.090 / 65.090).
- Báo cáo: `nghiem-thu/to-may-tach-dong-co.md` (+ 3 .tsv, ảnh `nghiem-thu/to-may-tach-dong-co/`).
- Top 30 Gợi ý: CHƯA đo bằng do-gop.mjs (cloud không bidhist / token); doc bộ phận hash giống hệt trước ↔ sau.
- Bị chặn: không. (send_message về điều phối bị từ chối vì phiên cloud chưa được phép nhắn phiên trên máy Khoa; báo qua tệp này.)
