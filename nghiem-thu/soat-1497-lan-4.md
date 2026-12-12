ĐẠT — #1497 đầu 15b5979b36b5c2da5ccee90eaa698eca8688ce0f (soát lần 4, 12/12/2026), không lỗi chặn; 4 mục NÊN SỬA (không chặn).

Không sửa PR, không merge, không push nhánh PR, không chạm muasamcong / Supabase. Đọc mã + chạy test + dựng bộ chạy hành vi thật + đột biến + gộp thử main.

## Kết luận
- Phần đổi từ 4a1a3330 (gộp main c1e3ff5f, 7c050991, b5c048d6, 15b5979b) đúng như lời khai. CI trên đúng SHA: 7 job xanh (bot, bot-ps, bot-ps-win, api, web, server, Vercel), Supabase Preview bỏ qua. PR nháp, mergeable = clean. Gộp thử `origin/main` hiện tại (3bcb7a25) vào 15b5979b: tự gộp sạch, không xung đột.
- Test bot ở 15b5979b: 287 qua, 1 bỏ qua, 0 lỗi (288).

## Lỗi chặn
Không có.

## Nên sửa (có cách tái hiện)
- N1. `histPickConfig` chọn nguồn CÓ CHỮ ĐẦU TIÊN, không so độ đầy đủ; `histConfigKeep` chỉ chặn config MỚI RỖNG. Tái hiện (bộ chạy hành vi, ca IB2300279095): chữ sẵn có trên web 5.941 ký tự không thấy công suất + tệp Chương V chỉ cho "Số lượng: 01 bộ" (15 ký tự) → `histReadConfig` trả config 15 ký tự, bỏ chữ web (đúng một dòng mất, ghi lên bidhist). Trước 15b5979b là ghi trống, nên vẫn tốt hơn, nhưng chưa phải "không bị đè bằng bản kém hơn". Tương tự `histConfigKeep({text:"CHỮ CŨ DÀI"}, {text:"ngắn"})` trả bản ngắn. Với Sync chỉ xảy ra khi web có config lúc ghi mà lúc lập danh sách chưa có (đua với `history`); với `history-config --key` là chủ ý đọc lại. Đề xuất: bước 2 của `histPickConfig` chọn config có `text` dài nhất; `histConfigKeep` giữ bản cũ khi bản cũ có kvas mà bản mới không, hoặc bản mới ngắn hơn quá nửa (trừ `--key`).
- N2. Thân `kill` của `ocrTextStoppable` (taskkill /T /F theo `p.pid`) KHÔNG có test: đột biến `const kill = () => {}` SỐNG (test chỉ ghim `reqRunStoppable` nhận `kill`, không ghim thân). Đọc mã thì đúng (chỉ pid do chính lượt này `spawn`, `/T` kéo theo con của nó, không đụng `egp-edoc-agent` hay tiến trình khác). Thêm vào: ocr-pdf.js bị giết cứng thì khối `finally { rmSync(tmp) }` không chạy, để lại `%TEMP%\genbid-ocr-*` (ảnh từng trang); không có chỗ nào dọn thư mục này. Mỗi lần gói bị dừng giữa chừng để lại một thư mục. Đề xuất: sau `kill()` xoá thư mục `genbid-ocr-*` có mtime ≥ t0 của lượt này (hoặc truyền thư mục tạm cho ocr-pdf.js qua đối số để dọn đúng chỗ), kèm test regex ghim thân `kill`.
- N3. Các test "dây" (`wiring-1497`, `req-budget`, `req-source-name`) so chữ của hàm bằng regex, không chạy `histReadConfig` / `historyConfigRound`. Tôi dựng bộ chạy hành vi (nạp NGUYÊN VĂN thân hàm từ genbid-sync.js vào `vm` với đồ giả cho mạng / tệp / OCR; không commit) và các ca dưới đều đúng. Đề xuất thêm bộ này thành `bot/test/*.test.mjs` (đã có `body()` để trích hàm), vì regex có thể xanh khi hành vi hỏng.
- N4 (nit). `histRoundDoc`: web đã có config chỉ là dấu `unreadable` (chữ rỗng) và máy này có chữ trong `.genbid-histcfg.json` → bản máy bị bỏ, web vẫn "không đọc được". An toàn (không ghi đè), chỉ là mất cơ hội sửa.

## Việc đã kiểm (theo từng ý của brief)
**Gộp main.** Từng dòng THÊM của main (4a1a3330→daf090a0, 25 tệp) so với tệp ở 15b5979b: tệp suppliers / .github / bot/sandbox / bot/test/req-source / catalog: mất 0 dòng. Dòng "mất" còn lại đều là dòng #1497 cố ý thay (web/investor.js 22, genbid-sync.js 14, index.html 4, api 4, fake-shim 1): đối chiếu từng dòng, là bản #1501 bị bản #1497 thay thế (`bidders(page, feedTenders)`, `reqOrigins`, `READABLE`, `sig:`…), không có dòng nào của #1501 biến mất mà không có thay thế; trùng với kết luận lần 3. Không mất phần nào của #1497.

**Ngân sách cắt giữa gói (chạy hành vi thật bằng bộ giả).**
- `reqRunStoppable`: hết giờ → dừng ≤ 1 s sau mốc, gọi `kill` đúng 1 lần, không lấy kết quả; có Lấy tệp / Sync chờ → dừng, chỉ hỏi mỗi 15 s; xong trước hạn trả kết quả, không giết.
- `reqReadEach`: kiểm trước MỖI tệp; tệp trả `{stopped}` (giữa trang OCR / trong tệp nén) dừng cả gói; không trả chữ dở.
- `histReadConfig` (ro): dừng ở đầu, sau tải, giữa các tệp, giữa trang OCR đều trả `{stopped}` (thử "hết giờ" và "nhường"), không có config dở. `historyConfigRound`: gói dừng → KHÔNG `post`, KHÔNG ghi cache, KHÔNG `outcomes.push` (không tính lỗi), `break` ra khỏi vòng (gói sau không đọc).
- `reqSlowMark`: "nhường" không ghi dấu; "hết giờ" mà gói mới chạy < 2 phút không ghi (không phạt oan); chạy ≥ 2 phút thì ghi n=1 "xếp cuối hàng" vào `.genbid-reqslow.json` (thử: gói A chạy 3 phút rồi hết giờ → có dấu, không post); n=2 thì `reqFillTargets` bỏ gói. Không kẹt vĩnh viễn: mỗi Sync có 5 phút, gói bị cắt oan chưa dấu vẫn đứng đầu hàng nhưng gói đã ghi xong thì rời hàng; gói thật sự quá lâu bị bỏ sau 2 lần và có lý do.
- `yieldPending`: Sync chờ HOẶC Lấy tệp chờ đều nhường; đúng cả ở lượt chủ đầu tư (dây `runInvestors`).
- `REQ_ROUND_MS` = 5 phút, `reqBackfill` truyền `until` + `yieldIf`; tải tệp bị chặn trên bằng phần ngân sách còn lại (≥ 1, ≤ 30 phút). Giới hạn: bước tải `GenBid-HSMT.ps1` đồng bộ, không dừng được giữa chừng (tối đa phần ngân sách còn lại, không quá 30 phút, chưa đổi so với trước).

**histReadConfig / histPickConfig / histConfigKeep / histFileSrc (bộ chạy hành vi).**
- A. HSMT trên web 300 dòng không có công suất, danh sách tệp rỗng / không tệp nào hợp → trả config có chữ (5.941 ký tự) "HSMT trên web (không thấy công suất)", không ghi trống. ĐÚNG (ca IB2300279095).
- B. Tệp tải được nhưng scan không ra chữ → giữ chữ web. ĐÚNG. D. Tải tệp lỗi: có chữ sẵn thì giữ, không có thì `null` (lần sau thử lại). ĐÚNG.
- E. Tệp thấy công suất → thắng chữ web. ĐÚNG.
- C. Tệp chữ ngắn không công suất vs chữ web dài → tệp thắng (xem N1).
- `histFileSrc`: chỉ nêu tệp đã cho chữ (test và thử tay); không tệp nào có chữ thì ghi "(không đọc được chữ)".
- Config web mới hơn tệp máy: `historyConfigRound` đọc lại `cur` trên web ngay trước khi ghi và `histConfigKeep(cur.config, cfg)`: config mới RỖNG không đè bản có chữ (thử: giữ "CHỮ CŨ TRÊN WEB"; cache máy vẫn ghi đã đọc). Config mới có chữ ngắn hơn thì đè (N1).

**historyRound không ghi đè config.text trên web.** `histRoundDoc` thử 6 ca: web có chữ + máy không có tệp → giữ chữ web; máy có config rỗng → giữ web; máy có bản khác → giữ web; web chưa config + máy có → dùng máy; `--full` (force) vẫn giữ chữ web khi bản mới trống. Web chỉ có dấu `unreadable` + máy có chữ → giữ dấu (N4). Đọc `allDocs("bidhist")` từ web trước khi mở trang, web lỗi thì ném, không ghi.

**Đột biến.** 38 chỗ trên 15b5979b: 36 ĐỎ, 2 SỐNG.
- ĐỎ: bỏ `kill()` trong `reqRunStoppable`, mốc giờ, nhánh nhường, kiểm trước tệp, bỏ qua `{stopped}`, ngưỡng 2 phút của `reqSlowMark`, điều kiện "hết giờ", REQ_SLOW_MAX, `yieldPending` (hai vế), REQ_ROUND_MS, `histPickConfig` (hai vế), `histConfigKeep` luôn lấy bản mới, `histFileSrc` không lọc, `reqFillTargets` (hai chỗ), `histArchivePick` focus, `histRoundDoc` luôn dùng cfg máy, `histKeepFuller`, dây `histReadConfig` (gotempty, fb, kiểm sau tải, kiểm đầu, bỏ `r.stopped`, nguồn mọi tệp), `historyConfigRound` (keep, bỏ `break`), `until` / `yieldIf` của OCR, dùng `ocrText` không dừng, thời hạn tải, ghi `.genbid-reqslow.json`, `slow:` của `reqBackfill`.
- SỐNG: (a) thân `kill` của `ocrTextStoppable` (N2); (b) đổi `else if (!opt("dry"))` thành `if` sau nhánh "nhường": tương đương hành vi (`reqSlowMark` từ chối "nhường"), không cần test.
- Lưu ý: nhiều ĐỎ ở dây là regex chữ hàm (N3), nghĩa là đỏ khi đổi chữ, chưa chắc khi hành vi hỏng.

## Bot thật (Windows PowerShell + node): chỉ kiểm được trên máy thật
1. `taskkill /pid <pid> /T /F` giết đúng cây tiến trình `ocr-pdf.js` (và con của nó), không đụng Sync (cũng là node) hay `egp-edoc-agent`. Chưa chạy được ở đây (Linux dùng `p.kill()`).
2. OCR scan 102 trang thật dừng trong ≤ ~16 s sau mốc giờ / lúc có Lấy tệp.
3. Thư mục `%TEMP%\genbid-ocr-*` còn lại sau khi bị giết (N2).
4. `ocr-pdf.js --find 40` trên scan > 40 trang tìm đúng Chương V.
Cách kiểm an toàn, không chạm muasamcong / web / Supabase: tạo PDF scan > 40 trang TỰ làm (hoặc bản sao một HSMT cũ đã có trên máy) ở thư mục tạm; mở PowerShell, chạy `node ocr-pdf.js <pdf> --find 40` bằng `Start-Process -PassThru`, ghi pid; sau 20 giây chạy `taskkill /pid <pid> /T /F`; kiểm `Get-Process node, tesseract` không còn con của pid đó, tiến trình Sync khác còn nguyên; đếm `%TEMP%\genbid-ocr-*` trước / sau. Không chạy `genbid-sync.js` thật cho việc này (nó đăng nhập trang và ghi web).

## Câu cần Khoa quyết
Không có mới. Đề xuất cho điều phối: N1 và N2 là vài dòng mỗi cái, nên sửa trước khi merge (N2 cần một lần kiểm taskkill trên máy thật); N3 làm cùng lúc cho lưới test; N4 ghi nhận. Merge không bị chặn bởi lỗi nào.
