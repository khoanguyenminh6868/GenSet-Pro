# sua-brandsyncof (12/12/2026 16:45 UTC)
- XONG: sửa `brandSyncOf` đúng luật 18/11 (dòng "Nhãn: giá trị" là một vế, chữ chặn chỉ trong câu, ATS là mục danh sách, ";" / "..." / " - ", cùng 01, câu lựa chọn / điều kiện CO, do một hãng). PR #1529 NHÁP, commit 4ac4916e0d2f6579cdc8f779860f86f1c1e20388 (gốc main 6db52814d799aaa0418b8847b5dcece2f6bf4587). Phải merge TRƯỚC #1525.
- Đo trên mọi dữ liệu: 1.556 HSMT (22 đổi), 1.703 lô lịch sử (59 đổi), 12 Phân tích (0 đổi). 27 / 27 gói sai / dư / nghi của #1525 đã xử lý; 0 gói đang đọc đúng bị đổi số bộ phận.
- Top 30 (1.057 lượt, 0 lỗi): 1.014 y hệt, 43 đổi (36 gói), 100 % ở gói có câu đồng bộ đổi; điểm không đổi; hạng 1 đổi 3 lượt. Check trên 22 configmatch đã lưu: 0 đổi.
- Test: 2.796 test, 0 lỗi; test mới đỏ trên main. CI của 4ac4916e: web, suppliers, server xanh.
- Báo cáo: nghiem-thu/sua-brandsyncof.md + .tsv.
- Chờ Khoa: (1) ghép các dòng "mỗi bộ phận một dòng" (16 gói, bảng C); (2) IB2400120387 "máy phát điện và động cơ"; (3) giữ không đòi 3 câu nghi (IB2400446772, IB2400030643, IB2600573539).
- Bị chặn: send_message về phiên cha session_011tAj4PjqoKhorAt48WnvbA bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn phiên chạy trên máy Khoa). Không lách; điều phối đọc tệp này.
