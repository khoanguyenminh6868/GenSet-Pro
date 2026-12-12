# Keypower OCR giai đoạn 2

- 2026-12-12T21:55Z: **DỪNG ở lượt 7, chờ điều phối.** Lượt 7 (49025885745-1, chạy bằng mã #1554): 45 đọc, 43 nhận, 2 loại (p59 đúng, p113 oan), 4 không PDF; 394 ô soát → 0 sai. Dừng: startKw đọc 28 / 43 (6 ô tờ in nhiều máy đề "2x10" / "6/5.5", 3 không nhãn, 4 OCR lẫn, 2 khác). Đề xuất ở `nghiem-thu/keypower-giai-doan-2.md` câu 5. PR #1554 nháp, CI xanh. `_dung.json` giữ.
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm các hàng nước động cơ, nhiệt độ khí xả, tốc độ piston vào khung tờ (cuối đợt, một lần; đổi khung → đo lại cả tờ + sinh lại mốc).
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 7 / ~19 lượt xong, 327 tờ đọc, 304 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
