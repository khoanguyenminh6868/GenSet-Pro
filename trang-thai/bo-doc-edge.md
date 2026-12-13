# bo-doc-edge (phiên con) — cập nhật 2026-12-13 UTC
- XONG, chờ soát lại. PR #1606 (NHÁP), nhánh `bo-doc-edge`, SHA cuối **86232d0f**.
- Sửa theo soát #1606: fg-wilson dung tích tròn một chữ số để trống (79 ô, `litreRound`); bỏ hai ô "MGW" stephill. Đã gộp origin/main (`bf688ef8`, sạch, main đã có #1579 / #1586 / #1597).
- spec-diff main ↔ đầu mới: 232 đổi, 0 mất, 0 thêm, 0 đảo vai. Đầu cũ ↔ mới: đúng 81 bản ghi (79 disp, 2 weight).
- verify 0 lỗi, quality --check đạt, tab-to-may-so 0 lệch, test suppliers 3.020 / 0 hỏng, spec-norm 251 / 251.
- Top 30 main ↔ mới: 125 lượt đổi, đều +8 điểm. 79 dòng rời ứng viên, chỉ của kigerpower / fg-wilson, luật disp sẵn có. 4 dòng 5016-E61TRG3 của IB2300233670 trở lại ứng viên.
- Báo cáo: `nghiem-thu/bo-doc-edge.md` + `.tsv` (spec-diff / top30 / ung-vien-roi).
- Chờ Khoa: 4 câu ở báo cáo. Bị chặn: không. Không merge, không đẩy thêm.
