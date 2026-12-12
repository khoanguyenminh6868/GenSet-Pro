# Keypower OCR giai đoạn 2

- 2026-12-12T22:00Z: **lượt 8 đang chạy** (run 49030485034, đầu `820ba466`). Điều phối duyệt câu 5 → #1554 đầu `fd1a05c9` (thêm: ô công suất đề nhiều máy đề + ô gần như mọi phiếu TBD không tính là có in; mốc sinh lại lần 2), đã gộp vào nhánh chạy, `--rejudge` 0 đổi. Lượt 1–7 chạy lại chốt kiểm bằng mã mới: chỉ lượt 3 / 6 dừng vì tỉ lệ loại. Từ nay tự chạy tiếp khi dừng CHỈ vì tỉ lệ đọc / nhãn lạ mà 0 sai và loại ≤ 15 % (điều phối 21:46).
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm các hàng nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề vào khung tờ (cuối đợt, một lần; đổi khung → đo lại cả tờ + sinh lại mốc).
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 7 / ~19 lượt xong, 327 tờ đọc, 304 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
