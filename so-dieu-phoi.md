# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (08/12/2026 17:10Z UTC = 00:10 09/12 giờ VN)

- main = 86aae704 (#1382 merge 22:35Z). Ngày 08/12 đã merge #1356, #1357, #1362, #1366, #1371, #1372, #1369, #1377, #1378, #1381, #1365, #1367, #1383, #1382 cùng các PR bộ nhớ.
- Cờ: GENBID_STD_ENGINE và GENBID_STD_CTL BẬT. GENBID_COMPOSED (cấu hình ghép) TẮT, chưa bật trước khi PR 3 merge (sửa S1, S2 của soat-1372).
- Bot máy KHOAMINIPC TẮT (Khoa dùng sandbox, đừng hỏi bật).
- Repo PUBLIC lại từ 08/12 (Actions vượt 100 %).
- Hạn mức tuần Claude gần chạm. Khoa 08/12 đi ngủ: điều phối làm tiếp, câu cần Khoa gom ở mục CẦN XÁC NHẬN.

PR mở / phiên đang chạy:
- Phiên MÁY `session_011tAj4RimNHm6qYPFjuBBpH` (to-hang-0812), chuỗi nạp tờ hãng:
  - #1365 (lô 2) gộp main 5a5e97f4, đang đo top 30 (18:14Z báo còn ~50 phút; 19:35Z chưa xong, đã nhắn hỏi + gộp main mới nếu xung đột).
  - Đo xong: giao SOÁT GỘP #1365 + #1367 (lô 3), kiểm cả weichai.com.vn = đại lý, rồi merge.
  - Sau đó nạp agy lô 4 thành PR riêng (dùng nghiem-thu/kiem-agy-lo4.tsv, Khoa đã chốt 6 câu). = PR #1383 (base lo3, đầu c02dd9e4), 13 tờ, top 30 60 lượt / 4 đổi hạng 1 (37 dòng loại do tỉ số nén tờ Perkins). 21:53Z giao soát `session_011tAj4Q4g8fdTFNPzX5raVc` → soat-1383.md. Bù công suất 0: "221" là số tờ có công suất, 53 đã có, 136 nằm trong BROCHURE NHIỀU MODEL chưa nạp được → nâng ưu tiên việc "brochure nhiều model".
  - #1365 và #1367 ĐÃ MERGE 21:56Z (soat-1365-1367.md ĐẠT). Nên sửa (không chặn): allight.com chưa chứng minh là đại lý Perkins; 9 tờ bỏ sót dòng Displacement (6.72 / 3.62 thay vì 6.8 / 3.6) — đã nhắn phiên máy. #1383 đổi base main → CONFLICTING, phiên máy đang gộp main (merge commit).
- #1369 MODEL_MAKES + #1377 xuất xứ tên hãng mới (phiên `session_011tAj4SNQnQMwvVbKihcCuA`):
  - Khoa chốt khoá 长松 theo changsong và giữ 6 hãng ghi tỉnh / bang.
  - XONG: #1369 merge c2cabda6, #1377 merge 89e0f791 (điều phối soát nhẹ MAKE_ORIGIN 22 tên, CI xanh). Phiên đã đóng. → chuyển sang sổ đã khép.
- Gợi ý 8 cấu hình PR 3 (phiên `session_011tAj4MzGuKUbhrUxozhodi`):
  - Nội dung: bỏ ctlTwin / ctlLowTwin thành ghi chú, đưa makerAltFix lên prep, sửa S1 (BĐK cùng bậc thì AMF trước) và S2 (wholeSupplier).
  - #1381 ĐÃ MERGE (1d4bc562, soat-1381.md ĐẠT; cờ tắt y main). 19:34Z giao phiên tác giả PR 3b (N1 fixFirst gồm dòng không ghi đầu phát, N2/Q1 tầng BĐK NCC khác theo đặc tả, N3 test makerAltFix, N4–N5) rồi PR 4. Hai câu → mục CẦN XÁC NHẬN.
  - #1382 PR 3b ĐÃ MERGE 22:35Z (soat-1382.md ĐẠT; N1 0/11 đúng, chỉ nới câu 6/7 mới có bản ghép).
  - PR 4 = #1391 (7493d99c). 23:31Z giao soát độc lập `session_011tAj4RE2jaNPDBYEgXNGE8` → soat-1391.md. Tác giả hỏi giữ R2 (đề xuất giữ) và "N mục chưa chấm" chưa làm.
  - PR 4 (web): 22:36Z giao phiên mới `session_011tAj4RJEzA3UU7M8wHMbQo` (kèm R2, R3 soát #1382, S6). Xong → soát → merge → chạy thử 2–3 gói trên máy Khoa với cờ bật, đo thời gian lượt.
- #1378 bộ đọc tờ hãng HTML: XONG, merge aa18613a (soat-1378.md ĐẠT; mô tả ghi +102 fact, đúng là +80). Hai phiên đã đóng. Hoãn: HD Hyundai 6 trang, MHI 4 trang → nạp sau #1365 / #1367.
- agy lô 5 (genbid-work\agy\datasheet-lo5): tìm lại 2.460 dòng "none" của lô 4.
  - Mỗi lượt 15 dòng, tối đa 30 phút. Lần dò cuối (20:19Z): 315 / 2.460. HẾT HẠN MỨC MỌI MODEL gemini tới ~14/12 (script tự chờ 478.863 giây, để yên; đừng chạy lại).
  - Chạy nền bằng `Invoke-AgyRetry.ps1 -Dir <lô> -MaxRuns 1000 -Validate -RunMinutes 30`. Script dừng thì chạy lại.
  - Xong → giao kiểm như lô 4 (nghiem-thu/kiem-agy-lo4.md).

- 23:21Z PR mở: #1385 bảng ngang (soát `session_011tAj4SNGrHC9JWWhvAr4Qn`), #1386 HD Hyundai + #1387 S1L2-R1 (soát gộp `session_011tAj4QY6eNcyER1UsAEQCq`), #1389 dung tích "a (b)" + rút allight (phiên máy đang đo, xong giao soát). Thứ tự merge: #1389 rồi #1385 (cùng catalog.js).
- 09/12 Khoa giao (mục chưa giao cũ 1 brochure, 4 bảng ngang, 5 S1L2-R1, 6 HD Hyundai), 22:42Z, cùng vùng mã đọc tờ hãng → PR mở thì soát độc lập, merge lần lượt, phiên sau gộp main trước:
  - Brochure A chuyển lên MÁY 23:40Z `session_011tAj4RUXMuUiaWTVL2fMCf` (cloud bị chặn tải PDF hãng). #1386 HD Hyundai đang soát gộp với #1387. Phiên cloud cũ + phiên PR 4 tác giả đã đóng.
  - (cũ) Brochure nhiều model (Stamford S4 / S7, ~197 dòng, 136 động cơ có công suất chỉ trong brochure) + HD Hyundai bore 123 × 155 / 111 × 139: `session_011tAj4Nk1wTPoaXeq95nPwq`, 2 PR, trang-thai/brochure-nhieu-model.md.
  - Bảng NGANG Yuchai 12 + Weichai 5 trang (#1378), ô gộp hàng: `session_011tAj4SE5F3dY71QPUNrv8Y`, trang-thai/bang-ngang.md.
  - Tách tờ S1L2-R1 (tờ 1085) theo số pha / winding: `session_011tAj4NFPW5dVVMnGJzws3L`, trang-thai/s1l2-r1.md.
  - N2 soát #1365 (Displacement "9.3 (567.5)" bị catalog.js từ chối) + RÚT tờ Perkins 4008TAG allight.com (Khoa 09/12): phiên máy `session_011tAj4RimNHm6qYPFjuBBpH` làm PR nhỏ (merge trước bảng ngang).
  - Gợi ý PR 3c (Khoa 09/12: thêm đầu phát cho dòng NCC không ghi nếu biết chính xác đầu phát và đạt): `session_011tAj4Mt1dUgz5joNR9CkG7`, trang-thai/goi-y-pr3c.md.

Việc chưa giao (theo thứ tự):
1. Lô agy CHỈ tìm công suất động cơ (agy hết hạn mức tới ~14/12). Hiện 4.660 / 6.305 động cơ không có kWm / HP.
2. Sửa xếp bậc BĐK theo số model (nghiem-thu/bdk-bac-theo-so-model.md). Xong thì nạp lại tờ DSE5510, 4310/20, 4410/20, 4510/20 đời cũ.

Tờ hãng 08/12 (genbid-work\datasheet-hang\): kiểm từng dòng ở nghiem-thu/to-hang-0812.tsv (Codex lô 1–2, agy lô 1–3) và nghiem-thu/kiem-agy-lo4.tsv.

Trang bị chặn:
- 403: cummins.com, perkins.com, yanmar.com, yangdong.net, techcomm.rehlko.com, regalrexnord.com, petersonpower.com.
- 406: man.eu.
- 401: comap productfile.
- Không kết nối: sdec.com.cn, shmgec.com, en.kofopower.com.

Lịch dò: send_later 45–60 phút.

## VIỆC MỞ KHÁC

- Codex review toàn mã: 336 mục (High 98 / Medium 171 / Low 67). Kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC). Bước 0 (chỉ đọc) A 55 / B 35 / C 21 / D 46 mục XONG (kiem\<nhóm>.md trên máy, KHÔNG đưa chi tiết lỗ hổng lên git vì repo public); E NCC `session_011tAj4Sa61WG3S6S67zP3Xs` còn chạy (thêm R047, R048, R296–R306).
  - BƯỚC 1 SỬA (23:18Z, phiên MÁY): A web (opus) `session_011tAj4PEN1YJg6HqJ6sdFpX` (R319 trước; R024 sửa schema.sql, KHÔNG tự áp Supabase — hỏi Khoa); B bot `session_011tAj4PeiywfsPMjChCg1mZ` (R030 trước; kèm log Sync-DieuPhoi); C phân tích `session_011tAj4SBFaQvzotPEwcfjii` (R197 trước). Trạng thái trang-thai/codex-sua-{A,B,C}.md.
  - E NCC: bước 0 XONG (143 mã, High R137); 23:20Z giao SỬA `session_011tAj4SPM65MspA9CtfhEWZ` (catalog.js R300–R306 + maker-datasheets chờ các PR đang mở merge; R306 chờ Khoa).
  - PR Codex: #1390 Backup ĐÃ MERGE 23:41Z (soat-1390.md ĐẠT; N2+N3 giao phiên B làm PR nhỏ; N1 hỏi Khoa); #1395 GenBid-Bot.ps1 (soát `session_011tAj4Ri8ArEbSuLWNr4yVX`); #1392 R319 ĐÃ MERGE 23:36Z; #1396 R327, #1399 R335, #1402 R014 ĐÃ MERGE (soát nhẹ); 00:13Z merge #1386 HD Hyundai, #1397 R068–R070, #1385 bảng ngang, #1395 GenBid-Bot (máy update-bot → 3aff1655); #1394 KHÔNG ĐẠT (R202 mất tệp cũ khi đăng lỗi) → phiên B sửa; #1387 KHÔNG ĐẠT (tờ "Phase Three" đọc null) → phiên S1L2-R1 sửa; #1403 + #1404 (soát `session_011tAj4PccUFw4Xfx3p4QM7B`); #1389 phải gộp main sau #1385; #1405 nhóm C R073–R105 (soát `session_011tAj4SXiPJASKi75P7J3Dm`); #1398 Sync-DieuPhoi R032 + log, #1401 Backup N2/N3 (soát `session_011tAj4NkjMGj1WYZXsbUr1V`); CLAUDE.md quy tắc PR sao lưu xung đột = #1400 đã merge (Khoa ok N1); #1394 R201–R212 genbid-sync (soát độc lập `session_011tAj4RvnB2gj3xnRKDEgUQ` → soat-1394.md; đã chép sang genbid-hsmt nên Stop hook báo khác main tới khi merge — bình thường); #1390 R030/R031 Backup bộ nhớ (soát độc lập `session_011tAj4PZEL7rKKMUgjDP34X` → soat-1390.md).
  - D config-bot: CHỜ Gợi ý PR 3c merge (cùng tệp config-bot.mjs) rồi mới giao (opus; xuất xứ / R249 / R237 đo top 30). E: giao sau khi bước 0 E xong.
  - PR mở → soát (độc lập cho PR nghiệp vụ / bảo mật; soát nhẹ cho Low) → merge. Mô tả PR không chi tiết khai thác.
- Luật tải datasheet: tải trực tiếp trước; bị chặn / cần JS thì dùng Firecrawl khoá 1; gặp 402 thì dùng khoá 2 (`suppliers/firecrawl.mjs`).
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con dùng `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Phiên con sửa bot (Codex B, C…): KHÔNG chép sang genbid-hsmt trước khi PR merge (Stop hook chặn mọi phiên); merge xong mới update-bot. 09/12 điều phối đã trả bản main về máy cho sync-pure.js / genbid-sync.js / GenBid-Bot.ps1 (bản PR #1394 / #1395 cất ở genbid-workbot-pr-ban-may-0912). Soát #1397 `session_011tAj4RTpCxeD42odww3HnP`.
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.
- Lượt "GenBid DieuPhoi Sync -Quiet" (tác vụ 15 phút) có lúc treo 15–30 phút mà không có tiến trình git con. Nó giữ mutex nên lượt tay chờ 120 giây rồi bỏ lượt. Khoa 08/12 cho điều phối tự dừng lượt treo (Stop-Process). Chưa rõ treo ở bước nào: cần ghi log từng bước trong Sync-DieuPhoi.ps1.
- Checkout chính GenSet-Pro chậm 19+ commit so với main. Bot máy đang tắt nên chưa sao; trước khi bật lại bot máy phải chạy update-bot.

## CẦN XÁC NHẬN

- Bấm Gợi ý lại IB2600601829 (Khoa tự làm).
- #1385 (đã merge): giữ fact từ TÊN THỨ HAI của cột Yuchai (hãng ghi hai tên cùng ô / cột)? Đang giữ: 351 fact / 79 động cơ; top 30 tên thứ hai cho 63 dòng vào, 14 ra. Đề xuất GIỮ.
- (Câu mới phát sinh ghi thêm vào đây.)

Khoa đã chốt 09/12: BĐK NCC khác theo đề xuất (#1382 đã làm); dòng không ghi đầu phát → thêm đầu phát nếu biết chính xác và đạt (PR 3c); RÚT tờ 4008TAG allight.com (phiên máy làm); Codex review → sửa, R024 chỉ superadmin, R188 bỏ, làm cả Low, rồi "làm hết như đề xuất" 10 câu bước 0 (R024 a/b, R334, R230, R240, R244, R250, R249, R237; R246 để sau; R306 Weichai Baudouin không Đạt G7, cần xác nhận); GIỮ luật tờ đầu phát 3 pha không dùng cho tổ máy 1 pha (#1387, 38 hạng 1 đổi) — ghi đủ ở KE-HOACH-SUA.md mục 5.

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất:
- tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case);
- bấm Gợi ý lại IB2600603983;
- Powerpack TR lọt top;
- nối tổ máy không mã động cơ vào Gợi ý;
- chữ HSMT trên nhánh dieu-phoi "Giữ nguyên";
- đánh dấu số công suất theo tờ hãng trên màn Thông số (08/12 "không cần").
