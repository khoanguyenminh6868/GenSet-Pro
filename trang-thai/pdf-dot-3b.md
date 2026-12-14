# pdf-dot-3b (PDF đợt 3, phần B: OCR 80 tờ PDF ảnh bằng tesseract trên Actions)
- 2026-12-14 ~16:30 UTC: XONG. OCR trên Actions (nhánh tạm `pdf-dot-3/ocr`, chỉ chữ): 77 / 80 tệp, 369 trang, 3 lượt (A / B / D); baifapower.cn bỏ theo chốt, rcg-power dừng vì robots.txt 403.
- PR nháp **#1686** `pdf-dot-3/b` SHA **840f96eb** (đã gộp main 82c07c3d; base main): koten 35 dòng mới (n4016–4024) + 243 ô (xi lanh / dung tích / điều tốc) thêm vào 91 dòng OCR cũ cùng URL. CI xanh.
- Kiểm: test 3.319 + 340 + 251 đạt / 0 lỗi; verify 0; spec-diff NCC khác 0 đổi (koten theo nội dung 0 mất / 35 thêm / 91 chỉ thêm ô); quality qua; tab 0 lệch; soát ảnh mọi dòng nhận 0 ô sai; top 30 (gốc main 82c07c3d ↔ 840f96eb): 13 lượt đổi, chỉ dòng koten, 0 chưa giải thích.
- Bỏ vì lệch / trượt kiểm chéo: 103 dòng catalogue + 5 tờ đơn; NCC khác không nạp (vai hãng / OCR vỡ cột / không có bảng tổ máy).
- Báo cáo `nghiem-thu/pdf-dot-3b.md` + `.tsv` + `-top30.tsv`; script `nghiem-thu/pdf-dot-3b-script/`.
- C5 (lees leaflet, Khoa ok): không còn việc — 8/9 máy đã có công suất từ #1665; câu mới C6 (LSSM2500S3). Câu ở `cau-hoi/pdf-dot-3b.md`. Câu chờ Khoa (ở báo cáo): thay 8 bảng OCR cũ khác URL; sửa mã đọc sai KB30DS / KB60DS / KP180DS5; tờ tự làm tròn ≠ 0,8; 16 tờ đơn trùng dòng catalogue; bù công suất lees leaflet (sau #1665).
- Việc tay: xoá nhánh tạm `pdf-dot-3/ocr` (+ log run 49280422007, 49281576949 có ảnh soát) — proxy cấm xoá ref.
- DỪNG (context > 45 %): bàn giao việc `feat/koten-ocr-2` (Khoa trả lời 14/12: thêm ô cho bảng OCR cũ khác URL, sửa 3 mã, nạp 17 dòng làm tròn, giữ tờ đơn) ở `nghiem-thu/koten-ocr-2-ban-giao.md`. send_message về điều phối bị từ chối → báo qua tệp này.
