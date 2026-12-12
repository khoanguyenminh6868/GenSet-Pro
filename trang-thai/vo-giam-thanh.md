# vo-giam-thanh (phiên con, 3 PR nháp, Khoa duyệt 12/12/2026)
- Cập nhật: 2026-12-12 ~16:50 UTC (giờ máy). Làm xong các mục trước merge theo soát #1519 / #1520, DỪNG.
- PR 1 #1515: đã merge (acfe9a21).
- PR 2 #1519: đầu 73f47d04c8fc9973dd6b20cd9e1551ccdfd3c33c (gộp main 616f0ea3, có #1521 / #1522), CI xanh. Chạy lại trên bản gộp: suppliers 2.811 (0 lỗi), verify 0, quality đạt, spec-diff 0 đảo vai, tab-to-may-so lệch 0, web 317/317; bản chuẩn 1.609 thêm + 40 đổi, 0 mất, truy nguồn 1.649/1.649. Mô tả PR sửa: "1.609 thêm + 40 đổi", nguồn LGCS1250 chuyển sang dòng ô container (bảng 16 dòng 50).
- PR 3 #1520: đầu 12d2c3514da2f8d2985e74cb1476c62ed8987569, CI xanh. ASK_OPEN / ASK_ENCLOSED chỉ khớp cả từ (ranh giới chữ Unicode, cờ u); test "máy trang bị", "máy / Trang bị kèm". Quét 1.630 HSMT bidhist: "máy trần" 62 → 59 chỗ (bỏ 3 chỗ dính sai), máy có vỏ 1.847 không đổi, không còn từ dính. Mô tả PR ghi thêm: đòi máy trần + dòng một số chưa rõ bản cũng không so. Top 30 đo lại main 616f0ea3 ↔ nhánh 12d2c351: 1.016/1.016 lượt giống từng byte.
- Báo cáo: `nghiem-thu/vo-giam-thanh.md`. Không còn câu chờ Khoa.
