# xep-hang-ncc-khac (phiên con cloud: xếp hạng tính mục "theo NCC khác, cần xác nhận" của #1339 như chưa rõ)
- 2026-12-08 01:30Z: XONG. PR nháp #1349 (nhánh claude/xep-hang-ncc-khac, đầu 484af2e4), CI xanh, không merge.
- Sửa: `scoreOf` (config-bot.mjs) đếm mục `confirm` có `stdOther` vào "chưa rõ" nhóm 0; confirm khác (order, ctlOption, BĐK đời) giữ nguyên. Test thêm ở cham-so-ncc-khac.test.mjs (10/10).
- Top 30 (do-gop.mjs, gốc 1a9e2a53 ↔ nhánh, cùng bidhist 875 gói / 995 lượt / 436 NCC): hai tệp kết quả GIỐNG TỪNG BYTE, 0 lượt đổi hạng.
- Xếp hạng trên 21 kết quả configmatch đã lưu (24 lượt): 17 mục stdOther "khớp" ở 17 cấu hình, mỗi cái +1 ở ô chưa rõ nhóm 0; điểm đổi 7 lượt, hạng đổi 2 lượt (IB2600594596 cỡ 300: WP10D320E200 #3→#4; IB2600603983: S6R2-PTAA-C #1→#2), cả hai do hoà điểm.
- Bẫy: kết quả lưu có trước #1339 nên không mang stdOther; phép đo tự dựng std-other từ bản chuẩn web (3.970 động cơ). check-all.mjs của ctl-hsmt-c cần bản chuẩn BĐK nên dùng script riêng (không commit).
- Danh sách MỌI dòng đổi: mô tả PR #1349.
- Sai quy trình đã sửa: lúc đầu dùng heredoc (python / cat >>), đã làm lại bằng Edit; nội dung giống hệt.
- Chờ Khoa: không. Không việc bị chặn.
