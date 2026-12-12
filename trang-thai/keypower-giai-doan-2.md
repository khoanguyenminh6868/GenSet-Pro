# Keypower OCR giai đoạn 2

- 2026-12-12T15:40Z: PHẦN 2 ĐANG CHẠY. Phần 1 = #1522 đã merge (47d770ffe1f66fd8771a8fcfda845711ba4050aa; đầu nhánh lúc merge 7f247aecd70766bf044b49fbe49b882912f266a4).
- `ocr/keypower-run`: gộp main 47d770ff (fddf0ec3, mã ngoài `ocr-data/` y main); `--rejudge` 48 tờ (22f8a3d6): 0 ô nhận đổi, 0 tờ đổi nhận / loại, chỉ thêm `pending` + câu `drop.model` p310 (như soát lần 2 / 3 ghi) → ĐẠT.
- `queue.txt` (e06d444b): + 920 trang máy phát diesel còn lại của `_sitemap.tsv` (968 − 48 tờ mốc; bỏ đèn, bơm, tải giả, bồn pin, máy khí), thứ tự trộn sha1 cố định. ~19 lượt × 50 tờ.
- Lượt 1: run 48992381254 (đầu e06d444b). Mỗi lượt: soát mắt `_cho-soat.json` (ảnh nhánh `tmp/keypower-crops-<run>-<attempt>`) rồi mới xoá tệp; `_dung.json` thì đọc lý do, không nới ngưỡng.
- max-parallel: workflow không có matrix; `concurrency` theo nhánh (cancel-in-progress false) nên OCR chạy tối đa 1 lượt cùng lúc (≤ 4 như điều phối dặn).
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device); báo qua tệp này.
