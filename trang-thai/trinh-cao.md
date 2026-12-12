# trinh-cao (phiên trình cào; #1478 đã merge bca5fcea, lần 3 = PR #1489)
- 2026-12-12 ~10:05 UTC: xong lần 3 (N1–N3 của soat-1478-lan-2). PR nháp #1489, nhánh `fix/crawl-trang-may`, đầu nhánh 3e11b0c65e87e44111020ba7f929bd860d41aee4. CI xanh (suppliers, server). 10:31 UTC: Khoa merge (bc8dbfe2). Phiên xong việc.
- Đã làm: trang máy đọc trước trang danh sách; bỏ trang DANH SÁCH trùng dòng (cùng tiêu đề cột + tên trang + Hz / nhiên liệu trong địa chỉ); crawl-datasheets giữ tờ cũ chưa đọc lại; chỉ dừng site khi mọi trang bắt đầu treo; bước kiểm báo NCC không có tệp kết quả.
- Không đổi dữ liệu: spec-diff 65.301 → 65.301, 0 đổi. Nội dung bản ghi fromSupplier khi áp luật bỏ trùng: 0 mất / 0 thêm (mọi specs/ và keypower lượt 2). Test suppliers 2.694 pass / 0 fail, bot 237, web 33, verify 0 lỗi.
- Run 48957963487 (nhánh thử `crawl/thu-trinh-cao-lan-3`, commit 77432608, không PR): trang máy 981 / 1.071 bàn giao (lượt 2: 933), 90 thiếu đều là load bank / bơm / bồn dầu; bỏ 281 trang trùng; 18.370 dòng, 3.881 dòng khác nhau (lượt 2: 20.599 / 3.778); vẫn chạm chốt 5.000.
- Báo cáo: `nghiem-thu/trinh-cao-lan-3.md` (+ `trinh-cao-lan-3-thieu.tsv`).
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn tới phiên trên máy Khoa); không lách, báo qua tệp này.
- Chờ Khoa: (1) giữ chốt 5.000; (2) PR dữ liệu keypower từ 77432608 ở phiên riêng; (3) bỏ thêm danh sách khi catalog đọc ra cùng hãng / Hz (việc riêng).
