# Keypower OCR giai đoạn 2

- 2026-12-12T23:10Z: **CẦN PHIÊN MỚI (bàn giao, context dài) — lượt 10 đang chạy** (run 49036350839, đầu `bc2d6917`). Bàn giao: `nghiem-thu/keypower-giai-doan-2-ban-giao.md` (lần 2: quy trình mỗi lượt, luật tự chạy, bẫy). #1554 MERGE (`7eb7917c`), main gộp vào nhánh chạy (`0ca0d3d3`). Lượt 9: 46 đọc, 45 nhận, 1 loại (đúng), 3 không PDF; 338 hàng → 0 sai; không dừng.
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm các hàng nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề vào khung tờ (cuối đợt, một lần; đổi khung → đo lại cả tờ + sinh lại mốc).
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 9 / ~19 lượt xong, 421 tờ đọc, 392 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
