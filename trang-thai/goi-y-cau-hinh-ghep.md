# goi-y-cau-hinh-ghep (phiên con cloud; PR 1 #1362, PR 2 #1372, PR 3 #1381 đã merge; nay PR 3b, PR 4 cần phiên mới)
- 2026-12-08 21:00Z: PR 3b XONG, PR nháp #1382, nhánh `claude/goi-y-8-cau-hinh-pr3b`, đầu 2857de9b (từ main 1d4bc562). Không merge. Đang theo dõi PR.
- Gồm (sau cờ GENBID_COMPOSED): N1 fixFirst gồm động cơ dòng không ghi đầu phát; N2 BĐK NCC khác của lượt chỉ khi không cao bậc hơn tờ hãng (askBy + gap "cần hỏi", composed.json giữ), còn lại tờ hãng + composedWhy; N3 test makerAltFix cờ bật (a–d); N4 tên đầu phát khôi phục như dòng ghi (`rowSpell`).
- Cờ tắt ↔ main: check + rankConfigs 24/24 giống byte; prep 25/25 (540 tệp); top 30 không đo lại (do-gop không dùng hàm PR sửa).
- Cờ bật: check 23/24 giống PR 3 (626251 #8 "TAL A42 E", N4). prep ghép 77 → 77; BĐK ghép NCC 23 → 16, tờ hãng 0 → 7 (601829-80 ×5 về DSE4520 MKII / InteliLite tờ hãng). Test 2.502 qua / 0 lỗi / 2 bỏ qua.
- Câu cho điều phối: N1 không bảo đảm bản ghép cho 11 động cơ soát nêu (0/11): số ghép câu 7 (603983, 617747 chỉ 2), trần hãng (601829 Cummins), lượt cũ. Đề xuất giữ; nới thì phải nới số ghép / trần.
- PR 4 (web): CHƯA làm. Ngữ cảnh phiên > 45 % → bàn giao `nghiem-thu/goi-y-cau-hinh-ghep-ban-giao-pr4.md`, CẦN PHIÊN MỚI.
- Bị chặn: không.
