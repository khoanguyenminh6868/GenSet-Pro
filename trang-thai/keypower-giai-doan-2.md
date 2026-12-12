# Keypower OCR giai đoạn 2

- 2026-12-12T21:20Z: **lượt 7 đang chạy** (run 49025885745, đầu `114f626d`). Điều phối duyệt 3 đề xuất lượt 6 → PR #1554 (nháp, từ main; đầu `ed7c74f7`): ô tỉ số nén tờ in lỗi không tính đọc hỏng (sinh lại `groups.compr` của mốc), mã động cơ viết hoa, `pistonspeed` nhãn đã biết. Đã gộp vào `ocr/keypower-run` + `--rejudge` (đúng p749 / p752 đổi). Chốt kiểm lượt 6 chạy lại bằng mã này chỉ còn "loại 5 / 47" (điều phối giữ ngưỡng).
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm các hàng nước động cơ, nhiệt độ khí xả, tốc độ piston vào khung tờ (cuối đợt, một lần; đổi khung → đo lại cả tờ + sinh lại mốc).
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 6 / ~19 lượt xong, 282 tờ đọc, 261 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
