# Keypower OCR giai đoạn 2

- 2026-12-12T17:52Z: DỪNG ở lượt 3 (`_dung.json` giữ nguyên). **#1533 ĐÃ MERGE** (merge `3f4d6d19bd096dc66ba7c92ec16f46532fb5152b`); chờ điều phối nhắn để --rejudge + soát lại công suất. PR #1533 (nhánh `fix/ocr-power-ratio`, đầu `a5838ea700947e31737b45c0c50fbc377b2afa9e`), chờ soát / merge.
- #1533: bỏ ô kW/kVA lệch 0,8 quá max(2 %, sai số làm tròn), bỏ hai cột khi PRP > ESP, chốt kiểm đưa ô bỏ vào danh sách soát. Không nhận: số tên model ↔ kVA (bỏ oan p1144 tờ mốc); dòng điện (khung không có ô). `--rejudge` 198 tờ: chỉ p274 / p101 / p781 đổi, 0 tờ mốc; p274 nhận thêm dầu / nước / khí nạp (khoảng hợp lý theo 900 kW thay vì 8900). 2.825 test 0 lỗi, verify 0 lỗi.
- Sau merge (điều phối nhắn): gộp main vào `ocr/keypower-run`, `--rejudge`, soát mắt MỌI ô công suất 133 tờ đã nhận (+ 3 ô mới p274), xoá `_dung.json` lượt 3, chạy tiếp; 4 tờ loại đúng giữ loại.
- `ocr/keypower-run` đầu 471d93e905cbb8823e722680ebdf13458bb12d78. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device); báo qua tệp này.
