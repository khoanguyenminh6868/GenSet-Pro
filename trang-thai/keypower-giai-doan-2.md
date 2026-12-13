# Keypower OCR giai đoạn 2

- 2026-12-13T06:55Z: **XONG LƯỢT, CHỜ ĐIỀU PHỐI.** 19 / 19 lượt, hàng đợi hết (còn 4 trang PDF 404: p1130 p461 p1076 p373). Không mở PR dữ liệu (theo brief).
- Tổng: **861 tờ đọc, 808 nhận**; lượt 10–19 soát mắt 4439 ô (861 công suất) → **0 sai**. Dữ liệu: `ocr/keypower-run` đầu `1ad67869`.
- Lượt 19 (49077367454-1): 42 / 38 / 4 loại (9,5 %; p127 p231 p455 oan, p403 đúng) / 4 không PDF; 438 ô 0 sai, không dừng.
- PR: #1590, #1603 MERGE; **#1610 chờ review / merge** (`1a5d22aa`, CI xanh, đã gộp main).
- Câu chờ quyết (đầu `nghiem-thu/keypower-giai-doan-2.md`): 6 `compr` core với mẫu Cummins; 7 phiếu model phân biệt hoa thường (p127); 8 coolAir số không đơn vị; 9 p99 PRP > ESP.
- NỢ khung (cuối đợt): nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề, `Cooling system design`.
- Chờ xoá tay: `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị từ chối: chỉ báo qua tệp.
