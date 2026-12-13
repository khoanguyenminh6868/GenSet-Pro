---
name: bot-ops
description: "Bot Windows GenBid: chạy từ genbid-hsmt/, bản sao trong git ở bot/; sửa xong phải Backup + PR và restart task; nơi thử; trả bằng API key"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-09T03:16:34.265Z
---

Bot chạy từ `C:\Projects\GenSet Pro\genbid-hsmt\` (KHÔNG từ repo); bản sao trong git ở `bot/` (`bot/genbid-hsmt/`, `bot/claude/` skills + bộ nhớ, `bot/windows-tasks/`, `Install-GenBidBot.ps1`, `Backup-GenBidBot.ps1`). Luật Backup / Stop hook / token: `CLAUDE.md` của repo.

**Khoa (04/11/2026):** mọi logic bot phải nằm trên GitHub, máy hư thì clone về chạy tiếp.

**How to apply:**
- Sửa `genbid-hsmt\` (hoặc skill / tác vụ Windows của bot) → Backup trong worktree từ origin/main, commit + PR + merge ([[git-workflow]]). Không đưa `.anthropic-api-key` cùng các token khác vào git. Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); kiểm bằng `Backup-GenBidBot.ps1 -Check`.
- **Máy KhoaMiniPC KHÔNG chạy bot nữa** (Khoa 13/12/2026: "anh đã nói là không chạy bot trên máy này nữa"; tác vụ "GenBid Bot" nằm yên từ 18/11). Trên máy này đừng bật, khởi động lại, hay đề nghị `/bat-bot`, `/update-bot`; sandbox tự lấy main khi khởi động. Stop hook báo `genbid-hsmt\` khác git: so bản trên máy với lịch sử git, là bản cũ thì KHÔNG đẩy lên (xoá mất bản mới), chỉ báo Khoa.
- **Chỉ bật / tắt bot qua tác vụ "GenBid Bot"** (Khoa 17/11/2026; skill `/tat-bot` `/bat-bot`, hoặc `bot\Update-GenBidBot.ps1`): KHÔNG `Start-Process` / chạy tay `GenBid-Bot.ps1` (17/11 bot bật ngoài tác vụ vẫn nhận việc sau khi Khoa End và chặn sandbox). Không thấy log "Bot GenBid bắt đầu" sau 45 s → báo Khoa. Tác vụ tạo bằng quyền admin mà sửa bị "Access is denied": Khoa chạy `bot\Repair-GenBidBotTask.ps1` (tự hiện UAC).
- Restart sau khi sửa `GenBid-Bot.ps1` (vòng điều phối nạp MỘT lần; kiểm không có lượt đang chạy); không restart thì yêu cầu bị bỏ qua im lặng. `genbid-sync.js`, `config-bot.mjs`, `bidprice-bot.mjs` chạy tiến trình mới mỗi lượt, nhưng `config-bot.mjs run` đang chạy giữ code cũ tới khi thoát. Yêu cầu "chưa xong" → so CreationDate tiến trình với LastWriteTime script.
- Tác vụ chạy `conhost.exe --headless powershell.exe … GenBid-Bot.ps1`; End tác vụ chỉ tắt conhost, bot thấy conhost mất thì tự thoát (≤ 15 s); lượt con chạy chung console ẩn và sống tiếp khi bot thoát.
- **Thử script bot ở `C:\Projects\GenSet Pro\genbid-test\`**, không đặt tệp lạ trong `genbid-hsmt\` (Stop hook chạy cả trong `claude -p` của bot → lượt bot lỗi). Thử cục bộ: chép script, đổi mutex `Global\GenBidBot`, chạy với `-Root/-RepoDir/-Endpoint` trỏ web giả.
- Thay đổi bot đi qua PR còn chờ soát: KHÔNG chép sang `genbid-hsmt\` và không chạy Backup trước khi merge (Stop hook chặn mọi phiên); merge xong mới `update-bot`. Stop hook báo "khác GitHub" ngay sau khi merge PR đổi bot = máy đang CŨ hơn main: chạy `bot\Update-GenBidBot.ps1`, KHÔNG Backup (Backup chép bản cũ đè main; 12/12/2026).
- **Khoa (09/12/2026):** không làm mục soát R188 (cách ly agent đọc HSMT); đừng đề xuất lại.
- Máy mới / "setup bot trên máy khác" → skill `genbid-setup` (`bot/SETUP-CLAUDE.md`).

**Kiến trúc (03/11):** `GenBid-Bot.ps1` chỉ điều phối, mỗi lượt là tiến trình con `-Job <tệp>` (`.genbid-bot-jobs\`). 3 nhóm: browser (Lấy tệp / Sync / lịch, một lượt), ai (không giới hạn, Khoa), config (một `config-bot.mjs run` cho mọi gói, đọc hàng chờ mỗi 20 s; chạy cả Tìm NCC, Tìm Thông Số, giá). Bot lấy yêu cầu từ Vercel `/api/requests`.

**Đọc tệp (genbid-sync.js):** Tesseract + tessdata_best ở `.genbid-tessdata-best`; `tar.exe` hỏng với đường dẫn tiếng Việt (chép sang tên không dấu), RAR dùng UnRAR.exe; .doc qua Word COM lưu format 2 + UTF-8. VNeGP Agent hay treo → khởi động lại Agent; khởi động lại lượt specs phải tắt cả Chrome hồ sơ `.genbid-browser-spec`. Chữ ký `sig` của feed phải khớp ở search-extract.js, genbid-sync.js, Merge-GenBidFeed.ps1.

**Trả bằng API key (Khoa 11–12/11):** có `C:\Projects\GenSet Pro\.anthropic-api-key` thì lượt Claude của bot dùng API; hạn mức 100 USD/tháng, làm mới ngày 2; sổ `.anthropic-api-spend.jsonl`, cấu hình `.anthropic-api-budget.json` (tiêu tới `switchAtUsd`, Khoa đặt 98 USD, hoặc API báo hết tiền → về gói tháng tới kỳ sau). Sổ chi ghi dần (Khoa 13/11): `spendMeter` (sync-pure.js) đọc stream-json, ghi mỗi khi tăng ≥ 0,05 USD; gọi Claude mới phải đi qua bộ đếm này.
- **Cấu hình trên web (13/11):** nút bánh răng trên banner (chỉ Superadmin; nút "+" Chỉ lấy gói mới cũng vậy) → `settings/ai`: từng luồng dùng API hay gói tháng, ngưỡng chuyển, số tiền API Khoa sửa tay. Bot chép về `.genbid-ai-settings.json`; ngưỡng ở đây thắng `.anthropic-api-budget.json`.
- **Chạy tay nhiều lượt có trình duyệt (13/12/2026):** mở lại cùng hồ sơ ngay sau khi thoát → "Lock file can not be created! Error code: 32", cả loạt gói lỡ; chờ 20 giây giữa các lượt hoặc dùng một tiến trình cho cả danh sách. Worktree không có `node_modules` nên OCR ảnh lỗi nếu chạy từ đó.
