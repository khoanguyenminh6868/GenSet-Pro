# chia-cho-model (luật B chỉ chờ model còn với tới)
- 14/12/2026 15:45 UTC: PR #1685 ĐÃ MERGE (Khoa chuyển sẵn sàng + merge). Báo cáo đo gửi lúc ~13:30 UTC.
- PR nháp #1685 (nhánh `fix/chia-cho-model`, đầu nhánh 43b821e6, gộp main e905f0d4 có #1670–#1672), CI xanh.
- Báo cáo: `nghiem-thu/chia-cho-model.md` (+ `.tsv` 2.589 dòng vào / ra kèm điểm, nguyên nhân).
- Số chính: 726 / 1.129 lượt đổi top 30, 5 dòng đầu không đổi; model TB 19,59 → 18,19, hãng 8,27 → 7,90, NCC 14,52 → 14,35.
- Kiểm chuẩn: 603983 / 595853 / 609805 / 594596#1 không đổi; 594596#0 đổi 2 dòng, 574589 đổi 3 dòng; 604739 là gói bảo dưỡng.
- Câu còn chờ Khoa: (1) đã trả lời bằng merge; (2) dòng cùng NCC + cùng model 464 → 914: PR riêng có đo (đề xuất).
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy Khoa). Không lách; điều phối đọc tệp này.
