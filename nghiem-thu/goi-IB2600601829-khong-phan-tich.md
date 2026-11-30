# Gói IB2600601829 không được phân tích sau Sync 03:36 01/12 (điều tra, chỉ đọc)

**ĐÍNH CHÍNH 01/12/2026 ~07:00 (sau khi Khoa cho mở sandbox; phần TÓM TẮT cũ bên dưới là suy đoán, đã bị thay):**
- Log sandbox (`vercel sandbox exec genbid-bot --scope <team id>`; `--scope` bằng slug trả 403, bằng team id thì được):
  `bot-2026-11.log` dòng 563–577: lượt ai bắt đầu 20:37:12Z, "Phân tích IB2600601829: xong (1007s)", 20:54:09Z
  "không gửi Gợi ý cấu hình tự động (Phân tích không nêu công suất máy phát)", 20:54:12Z đã gửi analysis + analysisreq.
- Bản ghi web: `analysis.result` có khoá `by, notes, result, status, analyzedAt, highlights, generatorSets` → agent ghi result.json
  theo dạng tài liệu web ở đầu `analysis-prompt.md`, bot bọc thêm một lớp; `keyInfo` nằm ở `result.result`. Chương V (bản PDF có
  chữ) ghi rõ công suất, nên không phải lỗi đọc tệp. Khả năng (2) của tóm tắt cũ là đúng, kèm nguyên nhân cụ thể.
- Đã sửa: PR #1284 (gỡ lớp bọc ở bot + web, báo lỗi khi kết quả không có trường phân tích, TASK.md nói rõ dạng; Sync gửi lại
  Phân tích / Gợi ý cấu hình bị đứt cho gói máy phát ≤ 7 ngày; `botrun/<máy>` = tóm tắt 30 lượt gần nhất, xem ở Nhật ký hoạt động).
- Gói khác bị cùng lỗi: chưa liệt kê được (đọc dữ liệu web bằng token ingest bị chặn); lưới ở Sync tự bắt các gói ≤ 7 ngày.

**TÓM TẮT (01/12/2026 ~06:30 giờ VN)**
- **Đường đi:** mọi máy Windows tắt (KHOAMINIPC: tác vụ "GenBid Bot" Ready, chạy lần cuối 18/11) → Sync 03:36 là nút Sync trên web
  (POST `/api/webreq` 20:35:07Z), web bật Vercel Sandbox, sandbox Sync rồi tự dừng lúc 20:59:28Z.
- **ĐÃ CHỨNG MINH (log Vercel + GitHub):** sandbox chạy 20:35:07Z → 20:59:28Z (24 phút; các lượt Sync theo lịch tuần này chỉ 6–8 phút).
  Sync thấy gói (banner "2 gói mới"). Tệp HSMT **đã tải và đăng**: release `hsmt-IB2600601829` lúc 20:36:28Z, 3 tệp, 404.087 B
  (commit `dcd82e43` nhánh `hsmt-inbox`). Gói đối chứng IB2600624337: release 20:36:47Z, 2 tệp, 2.208.937 B.
- **Bước dừng: SAU tải tệp, ở bước Phân tích tự động. CHƯA chứng minh được dừng đúng chỗ nào** vì log bot nằm TRONG sandbox
  (`$HOME/genset-pro/genbid-bot-logs/sandbox.out`, `bot-2026-11.log`); `vercel sandbox list` trả 403 nên không đọc được, và
  web cần đăng nhập (không đăng nhập). Điều chắc chắn theo mã: sandbox chỉ dừng khi KHÔNG còn yêu cầu chờ và rảnh ≥ 5 phút
  (`web/api/_sandbox.js` `decide()`), nên tới ~20:54Z yêu cầu Phân tích của gói (nếu có) đã được trả lời hoặc chưa từng được gửi.
- **Ba khả năng (suy đoán, xếp theo khả năng):**
  1. Lượt Phân tích chạy nhưng trả LỖI (vd. hết hạn mức: Phân tích đang trả bằng gói tháng dùng chung với các phiên Claude của
     Khoa; sổ điều phối ghi đêm đó hạn mức 5 giờ ở mức cảnh báo) → bot ghi `analysisreq.error`; danh sách web vẫn "Mới / Chưa rõ".
  2. Phân tích XONG nhưng không đọc ra công suất → cột "Chưa rõ" (khi đó gói thật ra đã được phân tích).
  3. `autoRequests()` không chạy (lượt Sync chết sau bước tải tệp) → không có `analysisreq`.
  Thời gian sandbox bận thêm ~18 phút sau khi tải xong nghiêng về (1) hoặc (2) hơn (3).
- **Lỗi riêng hay chung:** chưa thấy lỗi chung trong mã: tên gói khớp `AUTO_RE` (`genbid-sync.js:41`), chuỗi giống lượt chạy đúng
  ngày 16/11 trên KHOAMINIPC (IB2600611338 phân tích xong 38 s sau Sync). Không kiểm được gói khác 7 ngày qua có bị như vậy
  không (trạng thái phân tích nằm trên web/Supabase). Phát hiện phụ: chuỗi Gợi ý cấu hình tự động có thể đứt vì `requestedAt`
  lệch (mục 5).
- **Xử lý tức thời (Khoa / điều phối làm, em KHÔNG làm):** mở gói IB2600601829 trên web, tab Phân tích, đọc dòng trạng thái:
  "Đang chờ Agent phân tích…" = (3) yêu cầu treo; "Phân tích lần đầu bị lỗi: …" hoặc thông báo lỗi = (1); có bản phân tích = (2);
  "Gói này chưa được phân tích" = (3). Rồi bấm **Phân tích ngay / Retry** (web tự bật sandbox).
- **3 đề xuất sửa (chờ Khoa duyệt, chưa ai làm):**
  1. Lấy log sandbox để chốt nguyên nhân: người có quyền Vercel (MCP / token đủ quyền) đọc `sandbox.out` + `bot-2026-11.log`
     quanh 20:35–21:00Z. Lưu ý nối vào sandbox sẽ bật lại nó (tốn phút).
  2. Bot đẩy log lượt lên chỗ đọc được từ ngoài (vd. dòng SUMMARY từng lượt vào `botstatus` / web) để lần sau không phải vào sandbox.
  3. Lưới an toàn ở Sync (`genbid-sync.js` `runSync` / `sync-pure.js`): gói máy phát mới trong N ngày chưa có `analysis` và không có
     `analysisreq` chờ → tự gửi lại; và danh sách web hiện huy hiệu "Phân tích lỗi" khi `analysisreq.error` (`web/index.html`).
- **Câu chờ Khoa:** anh xem tab Phân tích của IB2600601829 ghi gì (hoặc cho phép dùng quyền Vercel đọc log sandbox), rồi chọn có
  làm đề xuất 2 và 3 không.

---

## 1. Chuỗi tự động được thiết kế thế nào

- Ai kích Sync: (a) bot Windows theo lịch 10:10 / 14:10 / 18:10 giờ VN thứ Hai–Sáu (`bot/genbid-hsmt/GenBid-Bot.ps1` dòng 44–47,
  761–779); (b) mọi máy Windows tắt → Vercel Cron `10 3,7,11 * * 1-5` UTC gọi `web/api/cron.js` → `wakeSandbox()`;
  (c) nút Sync trên web → `syncreq/current` → bot nào có tim nhận; không máy nào bật thì `/api/webreq` bật sandbox.
  Lúc 03:36 giờ VN không phải mốc lịch (mốc gần nhất đã qua là 18:10 30/11), nên lượt này là nút Sync trên web.
- `runSync()` (`genbid-sync.js` ~1255–1340): tìm thầu → `feedMerge()` (`sync-pure.js` ~705) ra `fresh` → đăng `syncreq`
  (banner "Agent đã đồng bộ lúc…") TRƯỚC khi tải tệp → `fetchFiles()` cho từng gói mới + "Lấy tệp" đang chờ (VNeGP Agent,
  `Publish-GenBidHsmt.ps1` → release `hsmt-<TBMT>`) → `autoRequests(fresh)` → lấy nhà thầu.
- `autoRequests()` (`genbid-sync.js` ~1342): gói mới có tên khớp `AUTO_RE = /m[áa]y\s*ph[áa]t\s*đi[ệe]n/i` (dòng 41) → đăng
  `analysisreq/<TBMT>` `{from:"sync", auto:true}` và ghi `.genbid-auto.json`. Gói khác (vd. IB2600624337, gói tư vấn) chỉ tải tệp,
  chờ nút.
- Vòng quét bot (`GenBid-Bot.ps1` ~785–795) thấy `analysis:<TBMT>` → lượt `ai` (`Invoke-Worker`) chạy song song với lượt Sync còn
  đang lấy nhà thầu. Đang tạm dừng vì hết hạn mức thì trả lời ngay bằng lý do (`Send-Unanswered`, ghi `analysisreq.error`), không
  gọi Claude. Xong Phân tích → `autoConfigRow()` gửi Gợi ý cấu hình (trừ gói dịch vụ / không có công suất) → Gợi ý giá.
- Sandbox: `decide()` (`web/api/_sandbox.js`) giữ sandbox khi còn lượt chạy hoặc yêu cầu chờ; dừng khi rảnh ≥ 5 phút.
- Cài đặt AI trên máy này (`.genbid-ai-settings.json`, bản 13/11): `analysis: "plan"` (gói tháng). Bản trên web có thể khác.

## 2. IB2600601829 từng bước

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| Ai chạy | Vercel Sandbox (không máy Windows nào bật) | `vercel logs`: 20:35:07Z POST `/api/webreq` "sandbox: đã chạy bot"; tác vụ "GenBid Bot" KHOAMINIPC Ready, LastRun 18/11; sổ điều phối 7 ngày chỉ có commit của KHOAMINIPC |
| Sync tìm thấy gói | Có | banner web "9 gói đang mở, 2 gói mới (IB2600601829, IB2600624337)" (điều phối thấy) = `syncreq.summary` |
| Tải tệp HSMT | XONG, 3/3 tệp | release `hsmt-IB2600601829` published 2026-11-30T20:36:28Z: `01.docx` 35.965 B, `02.pdf` 331.828 B, `03.pdf` 36.294 B; commit `dcd82e43` (`inbox/IB2600601829/release.json`) |
| Đối chứng IB2600624337 | tải 2 tệp, không tự phân tích (đúng thiết kế, tên không khớp `AUTO_RE`) | release 20:36:47Z, `01.pdf` 2.172.326 B, `02.pdf` 36.611 B; commit `87f70566` |
| Gửi `analysisreq` tự động | KHÔNG kiểm được | cần log sandbox hoặc web |
| Lượt Phân tích | KHÔNG kiểm được | như trên |
| Sandbox dừng | 20:59:28Z, tức không còn yêu cầu chờ, rảnh ≥ 5 phút từ ~20:54Z | `vercel logs` GET `/api/requests` "sandbox: đã dừng (giữ snapshot)" |

Không có dấu hiệu bị loại bởi bộ lọc tên / công suất: "Chưa rõ" là cột công suất lấy từ bản phân tích, không phải bộ lọc.

## 3. Lỗi chung? Trạng thái bot hiện tại

- Lượt sandbox 7 ngày qua (`vercel logs`, chỉ dòng console): 24/11 nhiều lượt bấm từ web (02:07Z … 15:27Z), cron 25–27/11 và 30/11
  mỗi mốc 6–8 phút, 27/11 hai lượt bấm web (06:22Z, 10:31Z), 30/11 20:35–20:59Z (24 phút, dài nhất kể từ 24/11).
- Gói được tải HSMT 7 ngày qua (nhánh `hsmt-inbox`): 24/11 IB2600612866, IB2600607539, IB2600608438, IB2600609524, IB2600603983,
  IB2600617248, IB2600581294; 30/11 11:11Z IB2600617747 (mốc 18:10 cron); 30/11 20:36Z IB2600601829, IB2600624337. Gói nào đã có
  phân tích thì chỉ web biết: KHÔNG liệt kê được gói "mới, máy phát, không được phân tích".
- Hiện tại (06:00 giờ VN 01/12): KHOAMINIPC tác vụ "GenBid Bot" Ready (không chạy), "GenBid DieuPhoi Sync" Running; sandbox đã dừng
  từ 20:59:28Z; KayenGram không kiểm được (không có commit sổ điều phối 7 ngày).

## 4. Nguyên nhân gốc

- Chứng minh: gói dừng sau bước tải tệp; tệp có đủ; sandbox tự dừng khi không còn việc chờ.
- Suy đoán (chưa có log): xem 3 khả năng ở tóm tắt. Muốn chốt cần đọc log trong sandbox hoặc tab Phân tích của gói trên web.

## 5. Phát hiện phụ (ngoài phạm vi, chưa kiểm hết)

- `C:\Projects\GenSet Pro\.genbid-auto.json` còn mục IB2600611338 từ 16/11 (`requestedAt` 03:12:12.257Z), trong khi lượt Phân tích
  của gói đó chạy với `analysisreq` `requestedAt` 03:12:20.480Z (`genbid-bot-logs\bot-2026-11.log` dòng 3275–3287, phân tích xong,
  đã gửi). `autoConfigRow()` đòi hai mốc bằng nhau nên trả `null`: Gợi ý cấu hình tự động có thể không được gửi. Chưa rõ vì sao lệch
  8 s (web hay ingest đổi `requestedAt`?). Nên giao một phiên riêng soát.

## Việc chưa kiểm được
- Log bot trong sandbox (403 khi liệt kê sandbox; đọc tệp phải nối vào sandbox).
- `analysisreq/IB2600601829`, `analysis/IB2600601829` trên web (cần đăng nhập).
- Trạng thái bot KayenGram.

## Cần ghi nhớ
- Log hàm Vercel đọc được bằng `vercel logs --project genset-pro-web --scope khoanguyenminh6868-3812 --since … --until … --json`
  (chỉ dòng console, như "sandbox: đã chạy bot / đã dừng"); `vercel sandbox list` cùng token trả 403.
