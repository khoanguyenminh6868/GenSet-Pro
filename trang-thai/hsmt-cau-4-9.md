# hsmt-cau-4-9 (câu 4 + 9 Khoa 13/12/2026, + việc thêm của điều phối)
- 2026-12-13 ~04:30 UTC: sửa soát #1591 XONG, chờ soát lại. Không merge. Dừng.
- #1569 nhánh `claude/hsmt-cau-4-9`, đầu `9035218d3745eb5cd12bc207fbb92ae72257d807`: gộp origin/main mới nhất, xung đột chỉ ở `suppliers/CLAUDE.md`, giữ dòng cả hai bên, không đổi gì khác. CI xanh, mergeable clean. Sau đó chủ repo gộp main thành `e92cad6572939807c7d15fc1f52e4f51d0c35efe` (không đụng tệp của PR). CI `web` đỏ 1 lần ở `mobile.spec.mjs:21` (thẻ danh sách gói). Chạy tại chỗ 3 lần đều qua. Chạy lại 1 lần trên CI thì xanh: test chập chờn, không phải do PR. (Lỗi của tôi: đã đẩy `301ecab0` lúc 02:53, trước khi đọc tin "không đẩy thêm".)
- #1580 đã merge.
- #1591 nhánh `claude/dong-bo-khong-to-may`, đầu `d8e419e1af51407515ea05b3fa7cb9a12e7bbded` (đã gộp #1569 `9035218d`). CI xanh cả ba (CI `web` hết đỏ sau gộp main).
- Sửa B: `of` xét MỌI dòng (`setMakerRow`, chặt nhất). Top 30 trước gộp: 23 lượt đổi = đúng 23 lượt nhóm B, hạng 1 về lại hạng 1 #1569. Top 30 cuối (#1569 ↔ #1591): 61 lượt đổi = 60 lượt nhóm A + IB2400564384 (đọc được nhờ #1580). Hạng 1 mới 11 đạt / 50 cần xác nhận / 0 trái. Điểm khác 0.
- Nhóm C không đổi (IB2400299108 là mẫu "chỉ bộ phận" Khoa đưa): câu hỏi 1 cho Khoa.
- Test suppliers 2.987, 0 lỗi.
- Báo cáo: `nghiem-thu/dong-bo-khong-to-may.md` (lần 2 ở đầu) + `.tsv` P3, P4.
