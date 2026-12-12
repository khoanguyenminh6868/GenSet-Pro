# sua-brandsyncof (12/12/2026 18:00 UTC)
- XONG #1529 (NHÁP, đầu 1fc2887275d2c8591d50e6de6a849cd384d4db52, gốc main 6db52814): brandSyncOf theo luật 18/11 + ghép dòng mỗi bộ phận của cùng tổ máy (Khoa 12/12 qua điều phối). Merge TRƯỚC #1525.
- XONG #1534 (NHÁP, đầu 2631b84c67c719ace35c50168d4843eeb06244a9, gốc main 192732f5): originOfHsmt không lấy nhóm của đầu phát / BĐK làm nhóm lọc động cơ; nhóm từng bộ phận chấm theo yêu cầu bộ phận đó.
- Đo mọi dữ liệu (1.556 HSMT, 1.703 lô, 12 Phân tích): brandSyncOf đổi 32 HSMT / 61 lô (93 mục soát tay); top 30: 1.019 y hệt, 38 đổi, 100 % ở gói có câu đổi, điểm 0 khác. originOfHsmt đổi 2 HSMT / 14 lô; top 30: 1.043 y hệt, 14 đổi, 100 % ở gói nhóm đổi. 22 configmatch: 0 đổi ở cả hai.
- Test: #1529 2.797 / 0 lỗi, CI xanh (lần đẩy trước; lần đẩy ghép đang chạy); #1534 2.815 / 0 lỗi, CI chờ.
- Báo cáo: nghiem-thu/sua-brandsyncof.md + .tsv (bảng A–G).
- Chờ Khoa: (1) nhóm nước theo từng cỡ máy (IB2500280002); (2) IB2400120387; (3) giữ không đòi các câu nghi + tiêu chí chấm điểm.
- Bị chặn: send_message về phiên cha session_011tAj4PjqoKhorAt48WnvbA bị từ chối (elevated_session_untrusted_device). Không lách.
