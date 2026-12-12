# Keypower OCR giai đoạn 2

- 2026-12-12T19:15Z: **lượt 4 đang chạy** (run 49013171018, đầu nhánh `4470a74f`). Xong bước 1–4 của bàn giao: gộp main + `--rejudge` (đúng p274 / p101 / p781), soát lại công suất 133 tờ lượt 1–3.
- Soát lại: 133 tờ, 266 ô (250 có số, 16 trống có lý do) → **0 ô sai**; p274 3 ô mới (dầu / nước / khí nạp) khớp ảnh. Bảng từng tờ ở `nghiem-thu/keypower-giai-doan-2.tsv`.
- Ảnh: workflow phụ `sheets-power-crops.yml` (PR #1541 nháp) cắt hàng công suất + tiêu đề PRP / ESP trên runner: 180 / 180 tờ, 0 PDF đổi, 0 lỗi, không 401 / 403 / 429. Nhánh `tmp/keypower-crops-power-49011034901-1`, `-49013064041-1`.
- PR #1541 (đầu `e0f46d80`): + chốt kiểm đưa mọi ô công suất tờ nhận vào danh sách soát (giữ ảnh), soát #1533 N1–N4. ĐÃ gộp vào `ocr/keypower-run` để lượt 4 dùng (chờ điều phối duyệt việc này).
- Bước kế: lượt 4 xong → soát `_cho-soat.json` (gồm mọi ô công suất tờ mới nhận) → xoá → lượt 5…
- Chờ: xoá tay các nhánh `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối vẫn bị chặn.
