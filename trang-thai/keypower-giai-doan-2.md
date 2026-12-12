# Keypower OCR giai đoạn 2

- 2026-12-12T16:35Z: **DỪNG ở lượt 3** (`_dung.json`: loại 5 / 48 > 10 %) + soát thấy **1 ô nhận sai** (p274 công suất "8900/1125", ảnh "900/1125"). Không chạy lượt 4, `_dung.json` giữ nguyên.
- Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv` từng lượt). Đã chạy 3 / ~19 lượt: 144 tờ đọc, 133 nhận; lượt 1–2 soát 740 ô, 0 sai.
- `ocr/keypower-run` đầu 471d93e905cbb8823e722680ebdf13458bb12d78; gộp main 47d770ff (fddf0ec3), `--rejudge` 48 tờ đạt (22f8a3d6), queue + 920 mã (e06d444b).
- Câu chờ quyết: (1) sửa `judge` bỏ ô công suất có kW / kVA lệch 0,8 > 2 % (PR riêng) rồi `--rejudge` — đề xuất CÓ; (2) 4 / 5 tờ loại lượt 3 là loại đúng (tờ ≠ trang) → điều phối xoá `_dung.json` khi cho chạy tiếp.
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device); báo qua tệp này. Điều phối nhắn được vào session_011tAj4MpNM3ttcWaUu6CmJg.
