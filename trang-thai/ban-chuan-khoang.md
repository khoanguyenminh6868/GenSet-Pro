# ban-chuan-khoang (phiên con) — cập nhật 2026-12-02 (UTC)
- Xong: PR NHÁP #1312, nhánh `ban-chuan-khoang`, đầu 353983a8 (gốc origin/main dc9c026c). Không merge.
- Số vỡ dấu cách: chỉ 2 ô trong cả `cn/` (yongcai 3M78, EV80), đọc thành cặp kWm@rpm khi rõ ràng, mảng sai bỏ. Ô khoảng: 79 model lưu {min, max}, màn hiện "618-680 kWm".
- So bản chuẩn main ↔ nhánh mọi doc: 81 doc đổi, chỉ power_kwm; 0 trường khác. Màn công suất: đường cũ 96 → 15, mất 0 / thêm 0; bốn nhóm khác y hệt.
- CI XANH trên 353983a8 (suppliers, server, web: success); mergeable, vẫn NHÁP. Test node 2.678 qua; Playwright spec-std 39/39.
- Dấu bản chuẩn đổi (READERS): trang về đường cũ tới khi supplier-publish ghi lại 81 doc.
- Báo cáo: `nghiem-thu/ban-chuan-khoang.md` (+ `.tsv`, `-man.tsv`).
- Chờ Khoa: không. Bị chặn: không.
