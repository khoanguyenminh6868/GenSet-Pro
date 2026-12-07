# modelfacts-incomplete (phiên con) — cập nhật 2026-12-07 16:25Z
- XONG VÒNG 2 (sửa S1 của soát #1330). PR NHÁP #1330, nhánh `modelfacts-incomplete`, đầu 6c2f96dd (gộp main fd86da63 có #1324, không xung đột). Không merge.
- S1: `candidates` tính dung tích từ bore × stroke khi mục dung tích bản chuẩn có phiếu rỗng (mọi ids ngoài lượt), như cờ tắt.
- Test `modelfacts-incomplete.test.mjs` 8 ca (+S1, +3 ca biên); trên mã vòng 1 S1 đỏ. Test toàn bộ 2.383 qua / 0 đỏ.
- Đo top 30 cờ STD_ENGINE=1 gốc fd86da63 ↔ nhánh: 0 lượt đổi, giống từng byte (995 lượt).
- CI XANH trên 6c2f96dd (suppliers, server), mergeable. Sau merge PHẢI đăng lại bản chuẩn (READERS; supplier-publish tự chạy).
- Báo cáo `nghiem-thu/modelfacts-incomplete.md`. Chờ Khoa: không. Bị chặn: không.
