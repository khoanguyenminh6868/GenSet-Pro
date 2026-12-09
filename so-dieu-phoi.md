# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (09/12/2026 04:05Z = 11:05 VN)

- main có thêm #1421, #1422, #1424 (E), #1425, #1432 (A) lúc 04:50Z (chưa update-bot). Trước: ec1bcf48. 04:50Z merge #1412, #1423 (A), #1410, #1413 (C); 04:00Z #1408, #1416, #1419, #1389, #1417, #1415. Trước đó 09/12: #1384–#1407, #1414, #1420, #1429.
- Hạn mức tuần Claude "allowed_warning" (reset ~16/12): giao việc tiết kiệm.
- Cờ: GENBID_STD_ENGINE, GENBID_STD_CTL BẬT; GENBID_COMPOSED TẮT (gợi ý PR 1–4 + 3b đã merge; PR 3c = #1409 mở). Sau 3c: chạy thử 2–3 gói trên máy với cờ bật.
- Bot máy KHOAMINIPC TẮT (đừng hỏi bật). Repo PUBLIC.

PR mở:
- Codex A: #1425, #1432 ĐÃ MERGE; phiên soát chờ PR A mới `session_011tAj4NLxMwN3u1DsEC6NHr` → trang-thai/soat-nhom-a.md. Nên sửa #1412 ("Đã lưu" gói A ở gói B) + #1408 N1: PR nhỏ sau.
- #1387 (6aae4c87, đã sửa L2 + luật hai số pha) + #1418 brochure: soát `session_011tAj4QDrY8AMcLhFnrStdd` → trang-thai/soat-1418-1387.md. Cũ: KHÔNG ĐẠT lần 2 (L2: 29 / 565 nguồn ghi số pha ra null — himoinsa ×26, aosif, sanq-power): đã trả `session_011tAj4NFPW5dVVMnGJzws3L` sửa + đo + gộp main.
- #1409 ĐÃ ĐÓNG, thay bằng #1430 Gợi ý PR 3d (d99831bc; luật Khoa: ghép BẤT CỨ đầu phát nào đạt HSMT, agent chấm ở prep; 11 / 17 cấu hình 3c có ứng viên; agent chấm đạt CHƯA đo → chạy thử trên máy sau merge). Soát `session_011tAj4PoKfBkbbQ5kBCMESv` → trang-thai/soat-1430.md. Tác giả `session_011tAj4RYPmoYFEUZ8oUjYqm` chờ. 3d merge → giao Codex nhóm D.
- Codex C: #1411 KHÔNG ĐẠT (CI bot đỏ sau gộp main, test giả thiếu items) → phiên C `session_011tAj4SBFaQvzotPEwcfjii` sửa. Còn lại nhóm C đã merge.
- Codex E: #1421, #1422, #1424 ĐÃ MERGE; #1426 sửa trước merge (phủ định dấu phẩy); #1427, #1428, #1431 (R217), #1433 đang soát `session_011tAj4RyjnEdqa6cyNaRMKL` → trang-thai/soat-1417.md.

Phiên đang chạy khác:
- Brochure nhiều model trên MÁY `session_011tAj4RUXMuUiaWTVL2fMCf`: test / verify xong (339 động cơ có công suất từ brochure), đang đo top 30 + mở PR.
- Codex A `session_011tAj4PEN1YJg6HqJ6sdFpX` (Web 2 còn R316, R317, R331, R334, R337; rồi Web 3, API, spec-norm, R024; cuối cùng R321 trọn = đổi id hsmttext cả web + bot, đọc được id cũ). Codex E `session_011tAj4SPM65MspA9CtfhEWZ` (R137 chấm lại Gợi ý, rồi R289). Nhóm B XONG (phiên đã đóng).
- agy lô 5 (genbid-work\agy\datasheet-lo5, tiến trình nền máy): 315 / 2.460, hết hạn mức gemini tới ~14/12, script tự chờ — đừng chạy lại. Xong → kiểm như lô 4.

"Nên sửa" chưa giao (không chặn): #1391 (N1–N4), #1405 (N1 ocr-pdf --locate báo FAILED sai), #1385, #1397, #1389 (K1–K3), #1417 (R088, R219). Xem nghiem-thu/soat-*.md.

Việc chưa giao (theo thứ tự):
0. TUẦN SAU (Khoa 09/12, hết token tuần): (a) SDEC 113 model đọc thẳng sdec.vn bằng script; (b) Gemini web cho Perkins 127, Deutz 79, Baudouin 29, Lister-Petter 29, Volvo 27, Scania 19, Deere 18, Isuzu 14 (~340 model, ~9k token / model), mẻ 50, mở trang kiểm tay; hãng TQ để agy. Thử 30 model: genbid-workgygemini-web-thu	ong-ket.md (7 / 30 nguồn hãng).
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
  09/12 11:01 VN dừng lượt PID 3048 (từ 10:42, chưa ghi dòng "bắt đầu" = đứng trước khi script chạy).

## CẦN XÁC NHẬN

- Bấm Gợi ý lại IB2600601829 (Khoa tự làm).

Khoa đã chốt 09/12: BĐK NCC khác theo đề xuất; dòng không ghi đầu phát → ghép BẤT CỨ đầu phát nào đạt HSMT (PR 3d, thay luật "biết chính xác" của 3c); RÚT tờ 4008TAG allight.com; Codex → sửa cả Low, R024 chỉ superadmin, R188 bỏ, 10 câu bước 0 như đề xuất (R246 để sau; R306 Baudouin ghi Weichai = cần xác nhận); GIỮ luật tờ đầu phát 3 pha không dùng cho tổ máy 1 pha; GIỮ fact tên thứ hai cột Yuchai (#1385); PR sao lưu xung đột → đóng, làm lại (#1400); R193 giữ như hiện tại; R217 sửa; #1387 tờ ghi cả hai số pha: đặc tính khung dùng mọi tổ máy, công suất đúng cột pha, THD / điều chỉnh áp chỉ tổ máy 3 pha; #1403 P1 giữ hành vi, chỉ sửa chú thích (giao phiên B). Đủ ở KE-HOACH-SUA.md mục 5 và bộ nhớ.

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất:
- tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case);
- bấm Gợi ý lại IB2600603983;
- Powerpack TR lọt top;
- nối tổ máy không mã động cơ vào Gợi ý;
- chữ HSMT trên nhánh dieu-phoi "Giữ nguyên";
- đánh dấu số công suất theo tờ hãng trên màn Thông số (08/12 "không cần").
