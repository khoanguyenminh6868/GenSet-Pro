# goi-y-cau-hinh-ghep (phiên con cloud; PR 1 #1362 đã merge, nay PR 2)
- 2026-12-08 13:55Z: PR 2 XONG, PR nháp #1372, nhánh `claude/goi-y-8-cau-hinh-pr2`, đầu d5eb5204. Không merge. Đã đăng ký theo dõi PR.
- Gồm (sau cờ GENBID_COMPOSED): check không cắt 8 → rankConfigs `keepEight` giữ 8; hoà điểm thì NCC trọn bộ trước; trần hãng mềm; N1 ước sau trần; N2 BĐK chọn hãng trước rồi bậc; ghi chú "Danh sách…" / "Không có model NCC nào đạt…".
- Cờ tắt ↔ main 72dcbd46: check + rankConfigs 24/24 giống từng byte; prep 25/25 mọi tệp; top 30 995 lượt giống từng byte.
- Cờ bật: 17/24 lượt giữ thứ tự, 7 đổi do trần mềm; "không NCC nào đạt" 10/24 = đúng nhóm E đặc tả. prep: ghép 49 → 77 (N1), BĐK đổi 5 (N2: 601829 ×4 InteliLite → DSE4520 MKII, 626251 InteliGen NT → DSE7310 MKII).
- Test 2.472 qua / 0 lỗi. Số đo chi tiết trong mô tả #1372; tệp: nghiem-thu/goi-y-cau-hinh-ghep/pr2-co-bat.tsv, pr2-ghep-main-nhanh.txt, script chk-on.mjs / idem.mjs / do-ghep.mjs.
- Câu cho điều phối: trần mềm khi danh sách DƯỚI 8 — PR giữ cấu hình vượt trần (không ai thay chỗ; 6 lượt). Muốn trần cứng khi dưới 8 thì bỏ một nhánh trong keepEight.
- Chưa làm (ngoài brief): xếp động cơ ghép theo số yêu cầu bản chuẩn đạt. PR 3 / PR 4 chờ điều phối giao.
- Bị chặn: không. (send_message về điều phối từng bị từ chối ở phiên trước → báo qua tệp này.)
