# keypower-ocr
- 12/12/2026 ~09:10 UTC. XONG giai đoạn 1, DỪNG chờ điều phối (giai đoạn 2 ~900 tờ chưa chạy).
- PR nháp #1483 (nhánh `ocr/keypower-sheets`, commit 4d9f888a): ocr-sheets dò lưới từng tờ + kiểm mực chạm mép + kiểm số nét chữ, workflow Actions. Không merge.
- Kết quả OCR 35 tờ: nhánh `ocr/keypower-run` (a2790c6e), `ocr-data/keypower/`. Runner vào được web Keypower, không gặp chặn.
- Đo: 1.065 ô nhận, soát mắt hết: 0 sai (trước phép kiểm nét chữ: 6 sai, nay bị bỏ). IP 0 / 35 → trống cả trường.
- Báo cáo: `nghiem-thu/keypower-ocr-33.md` (+ 2 tệp .tsv).
- Chờ quyết: p762 tờ ghi KPX-I20P cho trang KPX-I25P; IP lấy từ web; giai đoạn 2.
- Bị chặn: xoá 5 nhánh `tmp/keypower-crops-*` (proxy cấm xoá ref) → nhờ xoá tay.
