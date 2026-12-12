# Keypower OCR giai đoạn 2

- 2026-12-12T19:45Z: **DỪNG ở lượt 4, chờ điều phối.** Lượt 4 (run 49013171018-1, nhánh đầu `00281cd0`): 43 tờ đọc, 42 nhận, 1 loại (p1006 oan, OCR model), 7 không PDF; soát 440 ô (86 ô công suất) → 0 ô sai.
- Lý do dừng (chốt kiểm): nhãn lạ "coolantcapacityengine", "exhaustgastemperature" trên p547, p68 (mẫu tờ mới). `_dung.json` giữ nguyên. Đề xuất: xoá `_dung.json` cho chạy tiếp; thêm hai hàng vào khung là việc riêng.
- Đã xong trước đó: gộp main + `--rejudge` (đúng p274 / p101 / p781); soát lại công suất 133 tờ lượt 1–3: 266 ô, 0 sai; p274 3 ô mới khớp. Bảng: `nghiem-thu/keypower-giai-doan-2.tsv`.
- Ảnh: workflow phụ `sheets-power-crops.yml` (PR #1541 nháp, đầu `e0f46d80`, CI xanh) cắt hàng công suất + tiêu đề PRP / ESP trên runner: 180 / 180 tờ, 0 PDF đổi, không 401 / 403 / 429.
- #1541 (+ gate giữ ảnh công suất mọi tờ nhận, soát #1533 N1–N4) ĐÃ gộp vào `ocr/keypower-run` cho lượt 4 — chờ điều phối duyệt việc này.
- Báo cáo: `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`). Tổng: 4 / ~19 lượt, 187 tờ đọc, 175 nhận.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị chặn.
