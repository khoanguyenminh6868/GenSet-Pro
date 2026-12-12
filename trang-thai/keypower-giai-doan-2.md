# Keypower OCR giai đoạn 2

- 2026-12-12T19:50Z: **DỪNG, chờ điều phối.** Lượt 5 (run 49015869621) lỗi hai lần (lần 1 19:24, chạy lại 19:36) ngay ở sitemap: hết giờ KẾT NỐI tới www.keypower.com:443 (UND_ERR_CONNECT_TIMEOUT 10 s, không phải 401 / 403 / 429), 0 tờ đọc, chỉ `_status.json` (không có tệp chặn: push kế tiếp sẽ chạy lượt 5). Không thử thêm. Đề xuất: điều phối push lại nhánh (vd. commit `_status.json` trống) sau vài giờ, hoặc kiểm site từ máy khác. Điều phối 19:23 cho chạy tiếp sau lượt 4 (440 ô, 0 sai).
- Hai nhãn mẫu tờ mới (`coolantcapacityengine`, `exhaustgastemperature`, p547 / p68) vào `gate.knownLabels` của khung (bỏ qua, không sinh số; nhãn lạ khác vẫn dừng): commit trên #1541, đã gộp vào `ocr/keypower-run`. Kiểm: lượt 4 chạy lại phép nhãn lạ → 0 nhãn còn lại.
- NỢ: thêm hai hàng đó vào khung tờ (đổi khung → đo lại cả tờ + sinh lại mốc).
- Đã xong: gộp main + `--rejudge`; soát lại công suất 133 tờ lượt 1–3 (266 ô, 0 sai); lượt 4: 43 đọc / 42 nhận / 1 loại (p1006 oan) / 7 không PDF.
- PR #1541 ĐÃ MERGE (`63546756`, 20:12Z); main gộp vào `ocr/keypower-run` (`d064a58b`, `[skip ci]`): mã nhánh chạy = main. #1541 gồm: workflow cắt ảnh công suất trên runner + gate giữ ảnh công suất mọi tờ nhận + soát #1533 N1–N4 + nhãn đã biết.
- Tổng: 4 / ~19 lượt xong, 187 tờ đọc, 175 nhận. Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref).
