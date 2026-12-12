# keypower-ocr
- 12/12/2026 ~12:30 UTC. XONG sửa theo soát #1494 (G1, lỗ C1, danh sách soát, ngưỡng dừng theo nhóm công suất). DỪNG. Không chạy giai đoạn 2 (phiên khác làm).
- PR nháp #1494 (nhánh `ocr/keypower-c1-c2`, đầu nhánh 68f0e152), CI xanh (suppliers, server). KHÔNG merge.
- `--rejudge` 48 tờ bằng mã 68f0e152: 0 tờ đổi nhận / loại, 0 ô đổi so với 493f66ac. p310 vẫn nhận nhờ mã động cơ trong tiêu đề trang.
- `ocr/keypower-run` vẫn ở 493f66ac (mã lần 1). Trước lượt đầu giai đoạn 2 phải `--rejudge` bằng mã đã merge; thay đổi chỉ là khoá `pending` + câu `drop.model` p310.
- Báo cáo `nghiem-thu/keypower-ocr-sua-c1-c2.md` (30 dòng đầu = lần 2; + `.tsv`, `-khoang.tsv`).
- Chờ Khoa: (A) ngưỡng dừng theo nhóm công suất; (B) loại tờ khi model chưa đọc mà mã động cơ đọc được khác trang; trường < 5 tờ để trống + đưa vào soát.
- Bị chặn: xoá nhánh `tmp/keypower-crops-*` còn lại (proxy cấm xoá ref).
