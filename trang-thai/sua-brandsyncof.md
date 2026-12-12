# sua-brandsyncof (13/12/2026)
- ĐÃ MERGE #1529 (Khoa 12/12 19:21Z, merge 641dfe043e8f4a29567a1d07f2353f365ca55ec8; đầu 8e7eed7c008423e3cb358d5896335f65b3080b3f, gốc main 6db52814d799aaa0418b8847b5dcece2f6bf4587): brandSyncOf luật 18/11 + ghép dòng mỗi bộ phận (Khoa 12/12) + 3 kiểu câu đồng bộ (Khoa 13/12; IB2400446772 và tiêu chí chấm điểm vẫn không đòi). Merge TRƯỚC #1525. CI xanh.
- ĐÃ MERGE #1534 (Khoa 12/12 19:22Z, merge a4559cb926bc2fc2934118960e50970019e8e8b8; đầu 2631b84c67c719ace35c50168d4843eeb06244a9, gốc main 192732f5): originOfHsmt không lấy nhóm của đầu phát / BĐK làm nhóm lọc động cơ. CI xanh.
- ĐÃ MERGE #1536 (Khoa 12/12 20:11Z, merge b13e8d46f2e770f986bdda5823e0244a75307e02; gộp main vào nhánh sau squash #1534, gỡ xung đột giữ phần #1536 → đầu 93bec3813911ec08059c739c1dae60914e0cb204; đo trên 4c6fae2cf725479ab496d1843a528f3560538fa6, khác main chỉ phần #1536; test đủ 2.866 / 0 lỗi; CI 93bec381 xanh, mergeable): gói nhiều cỡ đọc nhóm nước theo từng cỡ (IB2500280002 15 kVA → EU/G7).
- Đo mọi dữ liệu (1.556 HSMT, 1.703 lô, 12 Phân tích): brandSyncOf đổi 34 HSMT / 62 lô (96 mục soát tay); top 30: 1.019 y hệt, 38 đổi, điểm 0 khác, hạng 1 đổi 4. originOfHsmt (#1534) đổi 2 HSMT / 14 lô; top 30 14 đổi. Theo cỡ (#1536): 660 lượt cỡ, đổi 2 gói; top 30 2 đổi, hạng 1 0. 22 configmatch: 0 đổi.
- Test: #1529 2.798 / 0 lỗi, #1534 2.815 / 0 lỗi, #1536 tệp liên quan 12 / 0; CI cả ba PR xanh.
- Báo cáo: nghiem-thu/sua-brandsyncof.md + .tsv (bảng A–H2).
- #1525 cần cập nhật lên main mới (phiên của #1525). Ba PR đã merge, việc này XONG. Chờ Khoa: PDF hai cột (việc riêng); giữ "một tổ máy" khi HSMT không có tiêu đề cỡ.
- Bị chặn: send_message về phiên cha session_011tAj4PjqoKhorAt48WnvbA bị từ chối (elevated_session_untrusted_device). Không lách.
