# cong-suat-ghi-sai (phiên con) — cập nhật 2026-12-14 13:58 UTC
- XONG: 65 ô sửa + 55 ô bỏ trống bằng ngoại lệ `fixpower` (CONG_SUAT_GHI_SAI, web/catalog.js); dấu "đã sửa" ở tab Tổ máy, bảng dòng nguồn, API bản chuẩn.
- PR #1679 ĐÃ MERGE (Khoa, 13:57Z), nhánh `fix/cong-suat-ghi-sai`, đầu nhánh bea136e6 (đã gộp main f5262d4a), CI 6/6 xanh, không xung đột.
- spec-diff: 58 bản ghi đổi, chỉ power, 3 NCC, 0 mất / thêm. verify 0 lỗi, quality --check đạt, tab-to-may-so 0 lệch, test suppliers 3.318 / 0 lỗi.
- Top 30 (bb7a0276 ↔ PR, 1.129 lượt): 37 lượt đổi, 37 / 37 do dòng elitech EPS…SDA-3 đã sửa vào / ra.
- Báo cáo: nghiem-thu/cong-suat-ghi-sai.md + .tsv (120 ô) + cong-suat-ghi-sai-top30.tsv.
- Bị chặn: send_message về điều phối (session_011tAj4P…) bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy Khoa); không lách, báo cáo chỉ ở tệp này + nghiem-thu.
- Chờ Khoa: kiểm thêm 5 dòng sai rõ chưa sửa (depco n2548 / n2632 / n2013, genlitec n523, repower n1001), đề xuất ở báo cáo.
