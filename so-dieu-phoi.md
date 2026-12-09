# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (09/12/2026 00:35Z = 07:35 VN)

- 03:10Z 09/12 hạn mức mở lại (Khoa tạm ngưng tới 10:11 VN), đã cho các phiên làm tiếp.
- main = 2113030a (máy đã update-bot). Ngày 09/12 đã merge #1384–#1386, #1388, #1390–#1397, #1399, #1400, #1402–#1406.
- Cờ: GENBID_STD_ENGINE, GENBID_STD_CTL BẬT; GENBID_COMPOSED TẮT (gợi ý PR 1–4 + 3b đã merge; PR 3c = #1409 mở). Sau 3c: chạy thử 2–3 gói trên máy với cờ bật.
- Bot máy KHOAMINIPC TẮT (đừng hỏi bật). Repo PUBLIC.

PR mở, đang soát:
- #1398, #1401, #1407 ĐÃ MERGE 03:16Z (soát lần 2 ĐẠT; nên sửa F1 của #1407 chưa giao); #1414 sao lưu bộ nhớ; main 2113030a, máy đã update-bot.
- #1387 S1L2-R1 (2b38ded7, đã sửa L1): soát lại `session_011tAj4PVyNZjtwFb8jqyMSb` → trang-thai/soat-1387.md. Phiên tác giả chờ.
- Brochure máy: đã test / verify xong, nhắn làm tiếp đo top 30 + PR.
- Gợi ý PR 3d (Khoa 09/12: BẤT CỨ đầu phát nào đạt yêu cầu HSMT thì ghép vào dòng NCC không ghi đầu phát; agent chấm ở prep): `session_011tAj4RYPmoYFEUZ8oUjYqm` từ nhánh 3c → trang-thai/goi-y-pr3d.md. Soát mới: #1417 E `session_011tAj4RyjnEdqa6cyNaRMKL`, #1389 `session_011tAj4RBk4qWNip2jqG7Uxy`; #1416 A thêm vào phiên soát web.
- #1409 Gợi ý PR 3c (phiên tác giả đã đóng; trang-thai/goi-y-pr3c.md), #1408 R325, #1412 R323 web: `session_011tAj4Pw1GTGo8hru9fJASL` → trang-thai/soat-1408-1409.md. Merge 3c xong → giao Codex nhóm D config-bot (opus, máy; xuất xứ / R249 / R237 đo top 30).
- Codex C: #1413 R197, #1411, #1410: `session_011tAj4NrqxXZJxdV5FVMozY` → trang-thai/soat-nhom-c.md. Phiên C đã xong bước 1 (worktree wt-c-* xoá sau merge).
- #1389 dung tích "a (b)" + rút allight: phiên máy `session_011tAj4RimNHm6qYPFjuBBpH` gộp ac0c7577 (đầu 6487d6da), đang đo top 30 (vài giờ) → xong giao soát.
- #1387 S1L2-R1 KHÔNG ĐẠT (tờ "Phase | Three" đọc null): đã nhắn lại `session_011tAj4NFPW5dVVMnGJzws3L` sửa + đo lại + gộp main.

Phiên đang chạy khác:
- Brochure nhiều model trên MÁY `session_011tAj4RUXMuUiaWTVL2fMCf` (trang-thai/brochure-nhieu-model.md) → PR thì soát.
- Codex sửa: A `session_011tAj4PEN1YJg6HqJ6sdFpX` (tiếp R096, Web 2–3, API, spec-norm, R024), B `session_011tAj4PeiywfsPMjChCg1mZ` (chờ soát; nên sửa #1403 / #1404 chưa làm), E `session_011tAj4SPM65MspA9CtfhEWZ` (R137, R289, R219 commit trên máy chưa PR). Trạng thái trang-thai/codex-sua-*.md.
- agy lô 5 (genbid-work\agy\datasheet-lo5, tiến trình nền máy): 315 / 2.460, hết hạn mức gemini tới ~14/12, script tự chờ — đừng chạy lại. Xong → kiểm như lô 4.

"Nên sửa" chưa giao (không chặn): soát #1403 (P1–P4), #1404 (C1–C3), #1391 (N1–N4), #1405 (N1 ocr-pdf --locate báo FAILED sai), #1385, #1397. Xem nghiem-thu/soat-*.md.

Việc chưa giao (theo thứ tự):
1. Lô agy CHỈ tìm công suất động cơ (sau ~14/12). Hiện 4.660 / 6.305 động cơ không có kWm / HP.
2. Sửa xếp bậc BĐK theo số model (nghiem-thu/bdk-bac-theo-so-model.md), rồi nạp lại tờ DSE5510, 4310/20, 4410/20, 4510/20 đời cũ.

Trang bị chặn: 403 cummins.com, perkins.com, yanmar.com, yangdong.net, techcomm.rehlko.com, regalrexnord.com, petersonpower.com; 406 man.eu; 401 comap productfile; không kết nối sdec.com.cn, shmgec.com, en.kofopower.com.

## VIỆC MỞ KHÁC

- Codex review toàn mã: kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC; mục 5 = quyết định Khoa). Bảng kiểm kiem\A–E.md chỉ trên máy, KHÔNG đưa chi tiết lỗ hổng lên git. Mô tả PR không chi tiết khai thác. R024 schema.sql: KHÔNG tự áp Supabase, hỏi Khoa.
- PR mở → soát (độc lập cho nghiệp vụ / bảo mật; nhẹ cho Low) → merge (`gh pr ready`, `--squash --match-head-commit`). PR đổi bot/genbid-hsmt → merge xong chạy `bot\Update-GenBidBot.ps1`.
- Phiên con sửa bot: KHÔNG chép sang genbid-hsmt trước khi PR merge. Bản cũ ở genbid-work\bot-pr-ban-may-0912 bỏ được (#1394 / #1395 đã merge).
- Luật tải datasheet: tải trực tiếp trước; bị chặn / cần JS thì Firecrawl khoá 1; 402 thì khoá 2 (`suppliers/firecrawl.mjs`).
- Rà dòng nghi sai hằng tuần: `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, env `env_01J7VDMwjMHp9EmsKKDVA2k2`.
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.
- Lượt "GenBid DieuPhoi Sync -Quiet" "treo" = git chạy rất chậm (log #1398: fetch 153 s, rev-list 114 s; quá 480 s tự dừng). Chưa rõ vì sao git chậm. Khoa cho tự Stop-Process.
- Soát nhẹ #1415 (nên sửa #1403 / #1404) `session_011tAj4PLkjuzddz2rr4Db4C`; #1419 A thêm vào phiên soát web.

## CẦN XÁC NHẬN

- Bấm Gợi ý lại IB2600601829 (Khoa tự làm).

Khoa đã chốt 09/12: BĐK NCC khác theo đề xuất; dòng không ghi đầu phát → thêm nếu biết chính xác và đạt (PR 3c); RÚT tờ 4008TAG allight.com; Codex → sửa cả Low, R024 chỉ superadmin, R188 bỏ, 10 câu bước 0 như đề xuất (R246 để sau; R306 Baudouin ghi Weichai = cần xác nhận); GIỮ luật tờ đầu phát 3 pha không dùng cho tổ máy 1 pha; GIỮ fact tên thứ hai cột Yuchai (#1385); PR sao lưu xung đột → đóng, làm lại (#1400); R193 giữ như hiện tại; #1403 P1 giữ hành vi, chỉ sửa chú thích (giao phiên B). Đủ ở KE-HOACH-SUA.md mục 5 và bộ nhớ.

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất:
- tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case);
- bấm Gợi ý lại IB2600603983;
- Powerpack TR lọt top;
- nối tổ máy không mã động cơ vào Gợi ý;
- chữ HSMT trên nhánh dieu-phoi "Giữ nguyên";
- đánh dấu số công suất theo tờ hãng trên màn Thông số (08/12 "không cần").
