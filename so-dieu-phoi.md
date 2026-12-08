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
  - PR 4 (web): 22:36Z giao phiên mới `session_011tAj4RJEzA3UU7M8wHMbQo` (kèm R2, R3 soát #1382, S6). Xong → soát → merge → chạy thử 2–3 gói trên máy Khoa với cờ bật, đo thời gian lượt.
- #1378 bộ đọc tờ hãng HTML: XONG, merge aa18613a (soat-1378.md ĐẠT; mô tả ghi +102 fact, đúng là +80). Hai phiên đã đóng. Hoãn: HD Hyundai 6 trang, MHI 4 trang → nạp sau #1365 / #1367.
- agy lô 5 (genbid-work\agy\datasheet-lo5): tìm lại 2.460 dòng "none" của lô 4.
  - Mỗi lượt 15 dòng, tối đa 30 phút. Lần dò cuối (20:19Z): 315 / 2.460. HẾT HẠN MỨC MỌI MODEL gemini tới ~14/12 (script tự chờ 478.863 giây, để yên; đừng chạy lại).
  - Chạy nền bằng `Invoke-AgyRetry.ps1 -Dir <lô> -MaxRuns 1000 -Validate -RunMinutes 30`. Script dừng thì chạy lại.
  - Xong → giao kiểm như lô 4 (nghiem-thu/kiem-agy-lo4.md).

- 09/12 Khoa giao (mục chưa giao cũ 1 brochure, 4 bảng ngang, 5 S1L2-R1, 6 HD Hyundai), 22:42Z, cùng vùng mã đọc tờ hãng → PR mở thì soát độc lập, merge lần lượt, phiên sau gộp main trước:
  - Brochure nhiều model (Stamford S4 / S7, ~197 dòng, 136 động cơ có công suất chỉ trong brochure) + HD Hyundai bore 123 × 155 / 111 × 139: `session_011tAj4Nk1wTPoaXeq95nPwq`, 2 PR, trang-thai/brochure-nhieu-model.md.
  - Bảng NGANG Yuchai 12 + Weichai 5 trang (#1378), ô gộp hàng: `session_011tAj4SE5F3dY71QPUNrv8Y`, trang-thai/bang-ngang.md.
  - Tách tờ S1L2-R1 (tờ 1085) theo số pha / winding: `session_011tAj4NFPW5dVVMnGJzws3L`, trang-thai/s1l2-r1.md.
  - N2 soát #1365 (Displacement "9.3 (567.5)" bị catalog.js từ chối): phiên máy `session_011tAj4RimNHm6qYPFjuBBpH` làm PR nhỏ sửa bộ đọc (merge trước bảng ngang).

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

- (01/12, chờ Khoa) Codex review toàn mã: 336 mục (High 98 / Medium 171 / Low 67). Kế hoạch ở `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC). Chờ Khoa bảo "sửa" và trả lời 4 câu ở mục 5.
- Luật tải datasheet: tải trực tiếp trước; bị chặn / cần JS thì dùng Firecrawl khoá 1; gặp 402 thì dùng khoá 2 (`suppliers/firecrawl.mjs`).
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con dùng `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.
- Lượt "GenBid DieuPhoi Sync -Quiet" (tác vụ 15 phút) có lúc treo 15–30 phút mà không có tiến trình git con. Nó giữ mutex nên lượt tay chờ 120 giây rồi bỏ lượt. Khoa 08/12 cho điều phối tự dừng lượt treo (Stop-Process). Chưa rõ treo ở bước nào: cần ghi log từng bước trong Sync-DieuPhoi.ps1.
- Checkout chính GenSet-Pro chậm 19+ commit so với main. Bot máy đang tắt nên chưa sao; trước khi bật lại bot máy phải chạy update-bot.

## CẦN XÁC NHẬN (Khoa chốt sáng 09/12)

- Codex review 336 mục (01/12).
- Bấm Gợi ý lại IB2600601829 (Khoa tự làm).
- Gợi ý (#1381 đã merge, cờ tắt; PR 3b đang sửa), 2 câu:
  1. BĐK cấu hình ghép khi NCC KHÁC của lượt (không bán động cơ đó) chào bộ bậc cao hơn bộ thấp nhất đủ của tờ hãng. Ví dụ 601829-80: cả 8 ghép thành DSE7320 của genmac (bậc 73) thay DSE4520 MKII tờ hãng (bậc 45). Soát độc lập + điều phối đề xuất: theo đặc tả, NCC có dòng của chính động cơ chào thì giữ; NCC khác chỉ thắng khi không cao bậc hơn, còn lại lấy tờ hãng + ghi "NCC X chào …". PR 3b đang làm theo đề xuất này (tác giả ban đầu đề xuất ưu tiên NCC chào).
  2. Dòng NCC không ghi đầu phát → cấu hình NCC để trống đầu phát (trước code tự thêm đầu phát tờ hãng); bản có đầu phát là cấu hình ghép. Cả tác giả và soát đề xuất GIỮ. NHƯNG #1382 báo: dù sửa N1, 0/11 động cơ soát nêu có bản ghép, vì số ghép tối đa (câu 7; 603983, 617747 chỉ 2 ghép), trần hãng (601829 Cummins), lượt cũ. Muốn có thì phải nới số ghép / trần hãng — tác giả đề xuất giữ nguyên; chờ soát #1382 rồi Khoa chốt.
- Tờ Perkins 4008TAG lấy từ allight.com (soát #1365 N1: chưa chứng minh là đại lý / trang hãng; perkins.com chỉ có 4008TAG1A / TAG2, chưa có bản thay). Đang GIỮ nguồn. Khoa: giữ, hay rút tờ đó?
- (Câu mới phát sinh ghi thêm vào đây.)

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất:
- tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case);
- bấm Gợi ý lại IB2600603983;
- Powerpack TR lọt top;
- nối tổ máy không mã động cơ vào Gợi ý;
- chữ HSMT trên nhánh dieu-phoi "Giữ nguyên";
- đánh dấu số công suất theo tờ hãng trên màn Thông số (08/12 "không cần").
