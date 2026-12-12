# Keypower OCR giai đoạn 2

- 2026-12-12T17:58Z: **CẦN PHIÊN MỚI** (context 53 % > 45 %). Đã nhận tin điều phối 17:51 (chạy tiếp sau #1533) nhưng CHƯA làm bước nào: chưa gộp main vào `ocr/keypower-run`, chưa `--rejudge`, `_dung.json` lượt 3 giữ nguyên.
- Bàn giao: `nghiem-thu/keypower-giai-doan-2-ban-giao.md` (6 bước theo thứ tự, công cụ ở `nghiem-thu/keypower/giai-doan-2-cong-cu/`, bẫy).
- CHẶN cần điều phối quyết: soát lại MỌI ô công suất 133 tờ — chỉ 36 / 133 tờ có ảnh hàng công suất trong nhánh `tmp/keypower-crops-*` (gate xoá ảnh ngoài danh sách soát). 97 tờ còn lại cần ảnh mới (đề xuất: workflow phụ cắt hàng công suất từ PDF các tờ đã đọc, đẩy nhánh tmp; không tải PDF vào repo).
- #1533 merge `3f4d6d19bd096dc66ba7c92ec16f46532fb5152b`; #1522 merge `47d770ffe1f66fd8771a8fcfda845711ba4050aa`. `ocr/keypower-run` đầu 471d93e905cbb8823e722680ebdf13458bb12d78.
- 3 / ~19 lượt: 144 tờ đọc, 133 nhận; lượt 1–2 0 sai; lượt 3 1 sai (p274, đã sửa mã). Báo cáo `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device).
