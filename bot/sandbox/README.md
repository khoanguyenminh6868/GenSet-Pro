# Bot GenBid dự phòng trong Vercel Sandbox

**Theo nhu cầu** (Khoa 17/11/2026): sandbox chỉ chạy khi web có yêu cầu mà không máy Windows nào mở. Toàn bộ việc bật /
dừng chạy trong hàm Vercel (`web/api/_sandbox.js`), xác thực Sandbox bằng OIDC của project: không cần token Vercel,
không dùng GitHub Actions (repo private: Actions bị chặn / tính phút).

1. Người dùng bấm nút trên web (Phân tích, Lấy tệp, Sync...) → `web/api/webreq.js` lưu yêu cầu, rồi `web/api/_wake.js`:
   `botstatus/current` im ≥ 1 phút (Khoa 17/11, trước là 3 phút; bot ghi tim ~30 giây một lần) (trang báo "Agent chưa nhận yêu cầu") → `up()` chạy nền sau khi trả lời
   (tối đa 1 lần / 5 phút, mốc `botstatus/wake`): nối lại / tạo sandbox `genbid-bot` (sin1, persistent, phiên 60 phút;
   Hobby 45), lần đầu chạy `setup-sandbox.sh`, rồi `start-bot.sh` bằng lệnh detached.
2. Bot sandbox hỏi việc với `host=sandbox`. Mỗi nhịp tim (~1 phút) `web/api/requests.js` gọi `tick()` (`decide`):
   - máy Windows có tim < 1 phút và sandbox không làm dở việc → dừng;
   - không yêu cầu chờ, rảnh ≥ 5 phút (Khoa 17/11, trước 20 phút) (`botstatus/sandboxbusy`) → dừng;
   - còn lại: phiên còn < 20 phút thì gia hạn 60 phút. Dừng thì giữ snapshot: lần sau nối lại nhanh, không cài lại.
3. Bot treo không gửi tim: phiên tự hết (≤ 60 phút).
4. Không làm trùng: sandbox còn tim < 2 phút thì máy Windows hỏi việc nhận danh sách rỗng (`yieldTo: "sandbox"`).
   Chỉ khi `SANDBOX_WAKE=1` (chưa bật thì không đọc thêm gì).

Tệp: `setup-sandbox.sh` (Wine + VNeGP Agent bản Windows, Chrome, pwsh, Claude CLI, Tesseract, repo), `start-bot.sh`
(`GenBid-Bot.ps1 -Endpoint ...&host=sandbox`; bí mật qua env, ghi tệp quyền 600 rồi bỏ biến). `GENBID_OS=windows|linux`
ép hệ điều hành cho script bot (test dùng `windows`).

## Bật
- Biến Vercel (genset-pro-web, Production) `SANDBOX_WAKE=1`. Bí mật bot lấy từ biến có sẵn: `INGEST_TOKEN`,
  `ANTHROPIC_API_KEY`, `GITHUB_TOKEN` (hoặc `GH_BOT_TOKEN` nếu đặt). Thêm `CLAUDE_CODE_OAUTH_TOKEN` (gói tháng) và
  `FIRECRAWL_KEY` trên Vercel nếu muốn bot sandbox dùng (Khoa đặt; Claude không đặt token). `FIRECRAWL_KEY_2` (Khoa
  24/11/2026) là khoá dự phòng của tài khoản Firecrawl khác: chỉ dùng khi khoá chính trả 402 (hết credit).
- Cờ `GENBID_STD_ENGINE` (Gợi ý cấu hình đọc bản chuẩn, bước 5; soát #1299 A5): sandbox chạy cùng `config-bot.mjs` với máy
  Windows nên phải cùng cờ, kẻo cùng gói ra kết quả khác tuỳ máy. `_sandbox.js botEnv` truyền biến Vercel cùng tên khi có;
  cờ MẶC ĐỊNH BẬT trong mã (Khoa 07/12/2026), `start-bot.sh` không ép giá trị. Tắt khẩn cấp: đặt biến
  `GENBID_STD_ENGINE=0` ở CẢ máy Windows (biến người dùng, restart bot) và Vercel; chỉ `"0"` là tắt, không đặt / khác = bật. `start-bot.sh` mới chạy từ lần khởi động sandbox sau (mục dưới).
  Đổi biến Vercel chỉ có hiệu lực sau lần deploy kế tiếp của web: cần một commit mới đụng `web/`.
  Bot sandbox ĐANG chạy giữ giá trị cờ cũ tới lần khởi động sau (soát #1305 N6).
- Cờ `GENBID_STD_CTL` (bản chuẩn bộ điều khiển cho bước chấm HSMT, việc C bước 2; soát #1346 N2): cùng cách với `GENBID_STD_ENGINE`.
  `_sandbox.js botEnv` truyền biến Vercel cùng tên khi có, `start-bot.sh` chỉ chuyển tiếp; MẶC ĐỊNH BẬT trong mã (Khoa 08/12/2026),
  chỉ `"0"` là tắt (đặt ở CẢ máy Windows và Vercel). Bot sandbox ĐANG chạy giữ giá trị cũ tới lần khởi động sau.
- Cờ `GENBID_COMPOSED` (Gợi ý 8 cấu hình, cấu hình ghép + đầu phát ghép): MẶC ĐỊNH BẬT trong mã từ 09/12/2026 (Khoa), cùng cách
  với hai cờ trên: chỉ `"0"` là tắt (tắt khẩn cấp: đặt `0` ở CẢ máy Windows và Vercel). Bot sandbox đang chạy giữ mã cũ tới lần khởi động sau.
- Gemini cho bản dịch (Khoa 17/11): `start-bot.sh` cài `agy` nếu chưa có. Đăng nhập Google MỘT LẦN trong sandbox (đang chạy):
  `vercel sandbox connect genbid-bot --project genset-pro-web --scope khoanguyenminh6868-3812`, chạy `~/.local/bin/agy`, mở link
  đăng nhập, xong thì thoát. Lưu ở `~/.config/antigravity` (tệp, không keyring), giữ qua snapshot. Chép `~/.gemini/oauth_creds.json`
  của máy Windows KHÔNG dùng được (agy trên Windows giữ đăng nhập trong Credential Manager). Chưa đăng nhập / lỗi: dịch bằng Claude.
  Snapshot hết hạn (5 năm không dùng; `up()` tự nâng hạn của sandbox cũ) hoặc xoá sandbox thì phải đăng nhập lại.
- Tắt: xoá `SANDBOX_WAKE` (hoặc đặt khác 1), redeploy. Tác vụ Windows "GenBid Bot" giữ nguyên.

## Đã kiểm (chạy thật 17/11/2026)
OIDC của project + SDK thật; nối lại từ snapshot < 1 s (snapshot ~2,8 GB); Sync; tải HSMT qua Agent dưới Wine; đăng tệp
(Release + `hsmt-inbox` + ghi thẳng web, `GITHUB_TOKEN` của Vercel đủ quyền); Phân tích; dịch (Claude; Gemini qua `agy` gọi thử);
OCR tesseract vie (~3 s/trang); .doc qua antiword; Gợi ý cấu hình (11 phút); máy Windows bật lại giữa lúc sandbox làm dở → máy
nhường, sandbox làm xong rồi dừng sau 44 s; rảnh 20 phút → dừng (nay 5 phút); gia hạn phiên khi còn việc.
Test: `web/api/test/wake.test.mjs` (sandbox giả).

Khoa thử thêm (17/11): Gợi ý giá, Đối chiếu HSDT / TLKT, Tạo HSDT tham khảo, nút Lấy tệp bấm trực tiếp, bản dịch thật qua Gemini.

## Chưa kiểm
Tìm thông số NCC (cần biến `FIRECRAWL_KEY` trên Vercel: Settings → Environment Variables, Production, rồi redeploy; sandbox
đang chạy lấy biến mới ở lần bật sau); reCAPTCHA khi tần suất cao; Wine không được Bộ Tài chính hỗ trợ.

## Sync theo lịch (Khoa 18/11/2026)
10:10, 14:10, 18:10 giờ Việt Nam, thứ Hai đến thứ Sáu; thứ Bảy, Chủ nhật không Sync theo lịch (cả máy Windows).
- Vercel Cron (`web/vercel.json`, `10 3,7,11 * * 1-5` theo UTC) gọi `web/api/cron.js`: còn máy Windows có tim < 1 phút thì
  thôi (máy đó tự Sync); không thì `wakeSandbox()`. Bot sandbox chạy cùng vòng lịch của `GenBid-Bot.ps1`, tính giờ VN
  (`-ScheduleUtcOffset 7`; sandbox chạy UTC), Sync mốc vừa tới rồi chạy chuỗi tự động, rảnh 5 phút thì dừng.
- Cần biến Vercel `CRON_SECRET` (Khoa đặt; Vercel tự gửi `Authorization: Bearer <CRON_SECRET>`). Chưa đặt: hàm trả 503,
  không đánh thức gì. Cron theo phút cần gói Pro.
- Không Sync trùng: nhịp tim trả `schedule.last` = `synclog/current.slot` (mốc Sync theo lịch gần nhất của bất kỳ máy nào);
  máy bật lại sau đó không chạy bù mốc đó.
- Sandbox thức vì yêu cầu web trong ngày thường mà mốc gần nhất chưa ai Sync thì cũng chạy bù mốc đó, như máy Windows.

## Nguồn chữ của mục "Yêu cầu kỹ thuật hay gặp": làm trong Sync hằng ngày (điều phối 12/12/2026, Khoa chốt)
- KHÔNG còn lịch tháng (đã gỡ `reqfill`, `monthlyDue`, `ReqFillDays`, `reqfillround`), không dùng AI, không tự bù Phân tích.
- Nguồn của mục (màn Chủ đầu tư): bidhist `config.text` (Chương V), cột xuất xứ yêu cầu của hàng trúng, Phân tích (cả gói đã đóng) và
  `reqtext/<TBMT>` (gói MỚI).
- Gói mới: Sync đã đọc thông báo mời thầu (`notice/<TBMT>`); nếu có Chương V webform, `noticeReqText` tóm tắt như `config.text` vào
  `reqtext/<TBMT>` (chỉ gói máy phát; không mở thêm trang). Đo (dữ liệu giả): chương 12 / 30 / 60 KB → doc ≈ 366 byte; trần
  `CONFIG_TEXT_MAX` 6.000 ký tự (≈ 12 KB UTF-8) / gói. Trang chỉ tải `reqtext` MỘT lần khi mở màn Chủ đầu tư lần đầu (như bidhist).
- Gói vừa có kết quả: lượt `bidders` của Sync mở trang kết quả / biên bản thì ghi luôn `bidhist/<TBMT>` cùng dạng `historyRound`
  (`histFromFeed` + `history-extract.js`), CHỈ gói máy phát Sync đang theo dõi, không quét lịch sử; `histKeepFuller` không ghi đè bản
  đầy đủ hơn bằng bản thiếu (đã có kết quả cuối / nhiều nhà thầu hơn) và giữ `config`.
- Gói cũ thiếu chữ: sau mỗi Sync đọc Chương V tối đa 10 gói (`REQ_BACKFILL_MAX`, mới nhất trước); hết thì tự dừng; tệp HSMT không tải được
  2 lần (`.genbid-reqfail.json`) thì ghi dấu `config.unreadable` vào bidhist + cache, không thử mãi. Xác minh / CAPTCHA: dừng phần đó.
## Thông tin đơn vị chủ đầu tư (Khoa 12/12/2026: lấy một lần, sau đó chỉ chủ đầu tư mới)
- `genbid-sync.js investors` lấy thông tin ĐƠN VỊ từ trang công khai muasamcong "Tổ chức, cá nhân được phê duyệt" (tab Chủ đầu
  tư → tìm mã → trang chi tiết; đọc phản hồi JSON trang tự tải) vào `investor/<mã>` (mã như bidhist ghi: MST, MST-3 số, mã z…;
  không gộp), kèm `fetchedAt` + `src`. Không lưu người đại diện / số di động / email. Không dùng Claude.
- Không lịch định kỳ (làm trong lượt sau Sync hằng ngày), không làm mới bản đã có: chỉ mã CHƯA có `investor/<mã>` (lần đầu: mọi chủ đầu tư đang có, 765 mã; sau đó: chủ
  đầu tư mới xuất hiện trong bidhist / danh sách gói). `GenBid-Bot.ps1` giao lượt `investors:new` ở làn trình duyệt khi không có
  Sync / Lấy tệp chờ, tối đa mỗi 10 phút (`InvestorDays`, mặc định thứ Hai–Sáu); lệnh tự xét `investorDue` (sync-pure.js): sau Sync
  của ngày, không sát mốc Sync kế (30 phút), khoá hai máy `investorround/current`. Mỗi lượt ≤ 20 phút, kiểm yêu cầu Sync / Lấy tệp
  mỗi 4 đơn vị; lượt sau làm tiếp. Hết mã mới thì ghi `checkedSync` = mốc Sync đó vào `.genbid-investors.json`, bot chờ mốc Sync kế.
  Sandbox chạy cùng vòng nên Vercel Cron (đánh thức lúc Sync) cũng đưa nó vào lượt này khi mọi máy Windows tắt.
- Lỗi một mã: không ghi (bản cũ giữ), vào `tried`, thử lại sau 7 ngày. Xác minh / CAPTCHA / 401 / 403 / 429: dừng lượt, `stopWhy`
  ở `investorround/current`, máy đó thôi thử 12 giờ.
- Đo trên GitHub Actions 12/12/2026 (chính mã bot, `--codes … --dry`): ~15,6 giây / đơn vị (giãn cách 5 giây), không gặp xác minh.

## Sổ tiền API chung
Mỗi máy (máy Windows, sandbox) vẫn ghi sổ riêng `.anthropic-api-spend.jsonl`. Nhịp tim gửi phần riêng (`own`, tên máy, lần sửa
tay `fixAt`); web ghi `botstatus/api-<máy>` (sandbox: `api-sandbox`) và trả `apiOthers` = tổng các máy khác cùng kỳ, cùng lần sửa
tay; bot lưu vào `.genbid-api-others.json` và cộng vào ngưỡng chuyển gói (Get-ApiBudget, apiBudgetOf). Bot bản cũ không gửi
`own` thì không được cộng.

## Bẫy đã gặp (17/11/2026)
- Image mặc định (`runtime: node22`) không có apt; image `vercel/sandbox/ubuntu` tối giản: không curl, git, node → `up()` cài
  curl/git trước, `setup-sandbox.sh` tự tải Node 22. Lỗi cài nằm ở `$HOME/setup.log` (HOME = `/vercel`).
- `start-bot.sh` tự `git merge` nhưng bash đã đọc bản cũ trong snapshot → bước mới chỉ chạy từ lần khởi động sau. `up()` kéo
  main TRƯỚC khi chạy script.
- Script PowerShell của bot trên Linux: đường dẫn ghép bằng `"$a\$b"` đưa cho .NET (`[IO.File]`) thì `\` thành ký tự tên tệp
  (tài liệu không gửi lên web mà vẫn báo đã ghi). Dùng `[IO.Path]::Combine`. `Join-Path` với ổ `C:` lỗi trên Linux khi test ép
  `GENBID_OS=windows`. Đừng ghi cứng `C:\Projects\GenSet Pro`: dùng `GENBID_ROOT`.
- Yêu cầu gửi lúc máy vừa tắt (< 1 phút) thấy "bot còn chạy" nên không bật sandbox → trang tự nhắc (`coll: wake`) mỗi 30 giây (Khoa 17/11, trước là 2 phút) khi
  cảnh báo máy tắt đang hiện; server chỉ bật khi có yêu cầu chờ.
- Đừng dừng sandbox (`stop_session`) khi bot đang làm (`running` ở `/api/requests?kind=bots`): việc dở bị cắt.
- Agent không mở cổng 1234, `egp-agent.out` chỉ có "exit status 1", Lấy tệp ra "0/2 tệp" (23–24/11/2026): khoá cũ
  `drive_c/users/*/AppData/Local/Temp/vlxjre/<PID>.lck` còn trong snapshot trùng PID mới của Wine. `start-egp-agent.sh` xoá
  khoá trước khi bật. `vlxapp.jar` bị mã hoá, chỉ chạy qua vỏ `vlxjre\bin\java.exe` (Go, gọi `decoder.exe`): Java Linux không thay được.
- `agy` không đọc `~/.gemini/oauth_creds.json` (của Gemini CLI cũ); trên Windows nó giữ đăng nhập trong Credential Manager. Trên
  Linux lưu tệp ở `~/.config/antigravity` → đăng nhập một lần trong sandbox (mục Bật).
