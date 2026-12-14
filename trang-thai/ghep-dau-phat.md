# ghep-dau-phat (phiên con, nhánh fix/ghep-dau-phat-bo-trong) — cập nhật 2026-12-14 UTC
- Xong: check tự ghép ứng viên alt-fill.json khi agent để trống (kVA của chính cấu hình + chấm thử mọi yêu cầu đầu phát); thẻ thiếu bộ phận chỉ chip "Thiếu …"; web = bot (cfgKindOf).
- PR #1690 (nháp, không merge), đầu nhánh 8f62d5e0. CI XANH trên SHA này (suppliers, web, server; Supabase skipped), không xung đột.
- Đo kết quả lưu (2 gói cờ bật): 2 cấu hình thiếu đầu phát → 1 ghép (626251 #7 4TNV98 + TAL 042 E), 1 vẫn trống (#6 DP024CAP, 3 ứng viên 40 < 43 kVA). Thứ tự 8 không đổi.
- Test suppliers 3341 qua / 0 đỏ, verify 0 lỗi; Playwright cfg-composed 4/4.
- Báo cáo: nghiem-thu/ghep-dau-phat.md + .tsv (nhánh dieu-phoi).
- Chờ Khoa: câu 1 (dòng 40 kVA không ghi mức có đủ căn cứ ghép không — đề xuất giữ), câu 3 (dòng ngoài top 30 — đề xuất PR riêng).
- Bị chặn: không.
