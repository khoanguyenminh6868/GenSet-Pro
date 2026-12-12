# Keypower OCR giai đoạn 2

- 2026-12-12T20:45Z: **lượt 6 đang chạy** (run 49022397707, đầu `5a6ab1de`). Lượt 5 (49020977984-1, chạy lại sau lỗi kết nối 19:24 / 19:36): 48 đọc, 44 nhận, 4 loại (p223 đúng; p286 / p288 / p459 oan do OCR model), 2 không PDF; soát 396 ô → 0 sai.
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm hai hàng đó vào khung tờ (đổi khung → đo lại cả tờ + sinh lại mốc).
- NỢ nhỏ: `judge` nhận mã động cơ đúng chữ OCR khi chỉ khác hoa / thường (p749 "12v4000G24S", ảnh 12V…): nên lưu viết hoa như ô hãng.
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 5 / ~19 lượt xong, 235 tờ đọc, 219 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
