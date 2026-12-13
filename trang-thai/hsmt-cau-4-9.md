# hsmt-cau-4-9 (câu 4 + 9 Khoa 13/12/2026, + việc thêm của điều phối)
- 2026-12-13 ~03:50 UTC: sửa soát #1591 XONG, đang đo lại top 30 trên bản đã gộp. Không merge.
- #1569 nhánh `claude/hsmt-cau-4-9`, đầu `9035218d3745eb5cd12bc207fbb92ae72257d807`: gộp origin/main mới nhất, xung đột chỉ ở `suppliers/CLAUDE.md`, giữ dòng cả hai bên, không đổi gì khác. (Lỗi của tôi: đã đẩy `301ecab0` (gộp main) lúc 02:53, trước khi đọc tin "không đẩy thêm".)
- #1580 đã merge.
- #1591 nhánh `claude/dong-bo-khong-to-may`, đầu `ca6a80250f45d8efedc1ff9866858e48841958b6` (đã gộp #1569 `9035218d`). Sửa B: `of` xét MỌI dòng (`setMakerRow`): dòng bộ phận nêu hãng tổ máy → "genset", `rows` dẫn cả hai dòng. CI `web` hết đỏ sau gộp main (`cb7d0986` xanh cả ba).
- Đo trước gộp (cùng bidhist, cùng cn): 1.127 lượt, 23 đổi = đúng 23 lượt nhóm B của soát, hạng 1 cả 23 về lại hạng 1 #1569; 60 lượt nhóm A không đổi; điểm khác 0. Phân loại toàn kho: 44 chữ đổi (23 parts→genset, 21 unclear→genset), đọc tay cả 44 đúng.
- Nhóm C (lắp ráp tổng thành) KHÔNG đổi: IB2400299108 là mẫu "chỉ bộ phận" Khoa đưa; chờ Khoa.
- Test suppliers 2.979, 0 lỗi; test mới đỏ trên `cb7d0986`.
- Báo cáo: `nghiem-thu/dong-bo-khong-to-may.md` (cập nhật sau khi đo xong).
