# xep-hang-ncc-khac (phiên con cloud: xếp hạng tính mục "theo NCC khác, cần xác nhận" của #1339 như chưa rõ)
- 2026-12-08 02:50Z: XONG, đã SỬA số đo theo soát điều phối. PR nháp #1349 (nhánh claude/xep-hang-ncc-khac, đầu 484af2e4, mã không đổi), CI xanh, không merge.
- Sửa: `scoreOf` (config-bot.mjs) đếm mục `confirm` có `stdOther` vào "chưa rõ" nhóm 0; confirm khác giữ nguyên. Test cham-so-ncc-khac.test.mjs 10/10.
- Top 30 (do-gop.mjs, gốc 1a9e2a53 ↔ nhánh, cùng bidhist 875 gói / 995 lượt): hai tệp GIỐNG TỪNG BYTE, 0 lượt đổi hạng.
- Xếp hạng trên 21 configmatch (24 lượt), đo lại kiểu soát (gỡ stdOther cũ → gắn mã yêu cầu → stdOtherChecks → rankConfigs gốc ↔ nhánh): 18 mục khớp, 7 lượt đổi điểm, 3 lượt ĐỔI HẠNG (IB2600581977 P126TI #1→#2; IB2600594596 cỡ 300 WP10D320E200 #3→#4; IB2600603983 S6R2-PTAA-C #2→#3, V20 TE2 #3→#2). Khớp soát từng dòng.
- Vì sao lần đo đầu lệch (17 mục, 2 lượt, lý do "hoà"): chạy lại cả check (không cap / web / mã yêu cầu) nên nền điểm khác kết quả lưu; cả 3 ca hạng do ô chưa-rõ nhóm 1 quyết, không phải hoà. Đã bỏ số cũ; danh sách đầy đủ ở mô tả PR #1349.
- Chờ Khoa: không. Không việc bị chặn.
