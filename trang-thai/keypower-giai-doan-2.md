# Keypower OCR giai đoạn 2

- 2026-12-13T02:08Z: **lượt 12 hỏng 2 lần liên tiếp** (run 49052630757-1 01:44Z, -2 02:06Z: ConnectTimeout www.keypower.com, 0 tờ) → lần 3 (cuối) ~02:38Z; vẫn hỏng thì DỪNG. Lượt 11 (49051281651-1) XONG: 46 đọc / 44 nhận / 2 loại (4,3 %; p442 oan OCR "KP-B6OP", p683 P/S đúng) / 3 không PDF; 458 ô (92 công suất) → **0 sai**, không dừng. Phiên mới nhận bàn giao lần 2 (`nghiem-thu/keypower-giai-doan-2-ban-giao.md`).
- Lượt 10 XONG: run 49036350839-2 (lần 1 lỗi ConnectTimeout lúc 22:48Z, chạy lại 01:12Z, xong 01:25Z). 48 đọc / 45 nhận / 3 loại (6,3 %) / 1 không PDF; 588 ô soát (506 khối ảnh, 96 ô công suất) → **0 ô sai**.
- Lượt 10 dừng CHỈ vì nhãn lạ `maxexhausttemperature` (p79, p80: tờ in "Max. exhaust temperature"; hàng thật, không sinh số). Đã thêm vào `gate.knownLabels`: PR nháp **#1590** (`b1b1dac2`, từ main), đã gộp vào nhánh chạy (`57b4a5a7`, `[skip ci]`; diff ngoài `ocr-data/` rỗng). #1590 ĐÃ MERGE (`cd0f559a`, 01:52Z).
- Loại lượt 10: p80 đúng (tờ in KP-C2750P, trang KP-C3363P), p93 OAN (OCR "KP-P80OP"), p991 model không đủ phiếu → mất tờ, không sinh số sai.
- Tổng: 11 / ~19 lượt, 515 tờ đọc, 481 nhận. Chi tiết `nghiem-thu/keypower-giai-doan-2.tsv`.
- NỢ (cuối đợt): thêm vào khung các hàng nước động cơ, nhiệt độ khí xả (cả hai cách viết), tốc độ piston, công suất đề nhiều máy đề.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
