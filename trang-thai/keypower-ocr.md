# keypower-ocr
- 12/12/2026 ~13:40 UTC. XONG sửa C1 / C2 / N1–N3 của soát #1483 + chốt kiểm giai đoạn 2. DỪNG chờ soát PR. Chưa chạy ~900 tờ.
- PR nháp #1494 (nhánh `ocr/keypower-c1-c2`, 6ed79576), CI xanh. KHÔNG merge.
- `--rejudge` 48 tờ ở `ocr/keypower-run` 493f66ac (lượt Actions 48965761495 xanh, 0 tờ). So mọi ô: 11 ô thành trống, 0 đổi số, 0 tờ đổi nhận / loại. Đã nhìn ảnh cả 11 ô. p249 / p268 / p310 vẫn nhận (tiêu hao / mã động cơ khớp).
- Báo cáo `nghiem-thu/keypower-ocr-sua-c1-c2.md` (+ `.tsv` ô đổi, `-khoang.tsv` 380 điểm đặt khoảng).
- Chờ quyết (đề xuất ở báo cáo): (1) trường < 5 tờ (dòng sạc, Coolant capacity trơn…) để trống; (2) khoảng nước làm mát / khối lượng trần rộng hơn ×10; (3) "tụt > 25 điểm %" sẽ dừng lượt nhiều máy nhỏ (thử 15 tờ mẫu đã chạm).
- Chạy giai đoạn 2 sau khi PR merge: thêm mã vào `queue.txt` của `ocr/keypower-run` rồi push. Mỗi lượt để `_cho-soat.json`: soát ảnh ở `tmp/keypower-crops-<lượt>`, rồi xoá tệp đó để chạy lượt kế.
- Bị chặn: xoá 12 nhánh `tmp/keypower-crops-*` (proxy cấm xoá ref): 48945076678, 48946233451, 48946957995, 48947987658, 48948830969, 48951329255, 48953186607, 48954419688, 48954736456, 48954748266, 48957579563, 48957819122.
