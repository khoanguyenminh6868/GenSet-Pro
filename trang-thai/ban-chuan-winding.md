# ban-chuan-winding
- 2026-12-02 (UTC): XONG mã + kiểm. PR #1315 NHÁP, nhánh `ban-chuan-winding` đầu c0f1a190 (từ main 1e24892). Chưa merge.
- Làm: cột `winding` (+ `winding_note`) trong `ratings`; tờ LS thắng bản chép gfe-power n1025 (−65 dòng); gộp kW làm tròn ≤ 1 % (−21 dòng); `raw` = dòng model (158 dòng).
- Đo main ↔ nhánh mọi doc: chỉ `ratings` (+hash) đổi ở 260 doc đầu phát, động cơ / BĐK / tổ máy 0 đổi; 10.725 → 10.639 dòng; nhóm `dup` 290 → 14.
- Test node 2295 / 0 fail, verify 0 lỗi, Playwright spec-std + mobile xanh (4 ca file-transfer đỏ cả trên main ở cloud). CI XANH (web, suppliers, server).
- Báo cáo: `nghiem-thu/ban-chuan-winding.md` + `.tsv`.
- Chờ Khoa: (1) 14 nhóm hoà chữ số — đề xuất hoà thì giữ Ratings Book; (2) 21 số hiệu suất mất khi gộp — đề xuất không gộp khi dòng bỏ có hiệu suất; (3) `winding_note` là khoá riêng — ok?
- Sau merge: CẦN một lượt Supplier publish (đổi READERS).
