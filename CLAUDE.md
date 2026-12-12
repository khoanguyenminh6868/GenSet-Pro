# GenSet-Pro

- Bot Windows chạy từ `C:\Projects\GenSet Pro\genbid-hsmt\` (ngoài git); bản trong git là `bot/` (Khoa, 2026-11-04: máy hư thì clone về chạy tiếp).
  **Mọi thay đổi bot phải lên GitHub ngay trong cùng phiên**: sửa tệp trong `genbid-hsmt\`, skills `~\.claude\skills\run-hsmt-worker`,
  `~\.claude\scheduled-tasks\hsmt-worker`, hay thêm tác vụ Windows/phần mềm mới cho bot → trong worktree từ `origin/main` chạy
  `powershell -File bot\Backup-GenBidBot.ps1`, commit `bot/`, push, PR, squash merge. Tác vụ Windows hay bước cài mới thì sửa
  `bot/Install-GenBidBot.ps1` và `bot/SETUP-CLAUDE.md`. Stop hook `genbid-hsmt\Test-GenBidBotGit.ps1` chặn kết thúc lượt khi còn khác.
- Bộ nhớ Claude (`bot/claude/memory`) được `Backup-GenBidBot.ps1` GỘP theo từng tệp, không chép đè (Khoa 17/11/2026: hai phiên từng
  đè mất phần của nhau): chỉ máy sửa thì đẩy lên, git mới hơn thì kéo về máy, cả hai cùng sửa thì gộp. Báo "XUNG ĐỘT" (thoát mã 2) →
  sửa tay cho tệp trên máy và tệp trong `bot\claude\memory` của worktree GIỐNG NHAU, giữ phần của cả hai, rồi chạy lại. Luôn chạy
  Backup trong worktree vừa tạo từ `origin/main` mới nhất. Bản gốc lần đồng bộ trước ở `genbid-work\memory-base\` (trên máy, đừng xoá).
  PR sao lưu bị xung đột trên GitHub → KHÔNG gỡ trên GitHub (bản gộp ở đó không máy nào gửi, lượt sau báo xung đột giả): đóng PR,
  worktree mới từ `origin/main`, chạy lại Backup (gộp tay trên máy nếu báo XUNG ĐỘT), PR mới (Khoa 09/12/2026, soát #1390 N1).
- Luật so config Chương V của một gói (`histPickConfig` / `histConfigKeep` ở `sync-pure.js`, soát #1497 lần 4): nguồn thấy công suất thắng; cùng không thấy thì bản NHIỀU CHỮ NHẤT; ghi lên bidhist thì config rỗng chữ không đè config có chữ, bản cũ thấy công suất mà mới không thì giữ cũ, bản mới ngắn hơn quá nửa thì giữ cũ (trừ `history-config --key`: đọc lại chủ ý, bản có chữ đè). Sync bù Chương V dùng thư mục tạm riêng cho OCR và giết cả cây tiến trình theo pid của lượt đó; `bot/test/behaviour-1497.test.mjs` nạp thân hàm vào `vm` để chạy hành vi thật (sửa `histReadConfig` / `historyConfigRound` thì chạy nó).
- Test bot Node ở `bot/test/*.test.mjs` (CI `test-bot.yml`), KHÔNG đặt thư mục con trong `bot/genbid-hsmt/`: Stop hook so
  `git ls-tree -r` (đệ quy) với danh sách tệp không đệ quy của `genbid-hsmt\` nên tệp trong thư mục con bị báo "deleted on
  this PC" mãi. Hàm thuần của `genbid-sync.js` nằm ở `sync-pure.js` (require lại): sửa / chép sang `genbid-hsmt\` cả hai cùng lúc.
- `history-extract.js` và `bidders-extract.js` (chạy trong trang) dùng chung `goods-read.js` qua dòng `//@include goods-read.js`: `snippet()` của `genbid-sync.js` (và `bot/test/snippet.mjs`) dán tệp vào chỗ đó. Chép cả ba sang `genbid-hsmt\`; chạy hai tệp kia bằng đường khác thì thiếu `goodsOf`.
- Không đưa token (`.genbid-ingest-token`, `.claude-bot-token`, `.firecrawl-key`) hay tệp trạng thái `.genbid-*.json` vào git.
- Khoa nói "setup bot trên máy khác" → làm theo `bot/SETUP-CLAUDE.md`.
- **Sổ điều phối** `C:\Projects\GenSet Pro\genbid-work\dieu-phoi\` dùng chung mọi máy (Khoa 16/11/2026: không sót việc): là clone
  nhánh `dieu-phoi`, tác vụ "GenBid DieuPhoi Sync" đồng bộ mỗi 15 phút. Trước khi đọc / liệt kê việc dở và ngay sau khi sửa sổ, chạy
  `powershell -File "C:\Projects\GenSet Pro\genbid-hsmt\Sync-DieuPhoi.ps1"`. Báo xung đột thì gộp tay (giữ phần của cả hai máy, bỏ dấu
  `<<<<<<<`), tệp `*.ban-<MÁY>.*` thì gộp vào tệp chính rồi xoá, chạy lại tới khi hết lỗi. Máy chưa có script → skill `update-bot`.
- Quy tắc và bẫy theo thư mục: `web/CLAUDE.md`, `suppliers/CLAUDE.md` (tự nạp khi làm việc trong thư mục đó). Bẫy mới phát hiện thì ghi vào đó, không ghi vào bộ nhớ.
- Sửa mã bằng Edit/Write, không dùng heredoc bash hay `node -e` (hỏng dấu gạch chéo ngược, xuống dòng). Git Bash đổi đối số bắt đầu bằng hai dấu gạch chéo thành một.
- Phiên con được phiên điều phối giao việc: làm theo `PHIEN-CON.md` ở gốc repo (quyền git, an toàn, dữ liệu, báo cáo + tệp `trang-thai/`). Điều phối viết brief chỉ ghi phần việc cụ thể; thêm ràng buộc chung thì sửa tệp đó (Khoa 30/11/2026).
- Checkout chính `C:\Projects\GenSet Pro\GenSet-Pro` là thư mục bot đang chạy: luôn để `main`, sửa code trong worktree `wt-*` từ `origin/main`.
