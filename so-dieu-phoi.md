# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (09/12/2026 06:05Z = 13:05 VN)

- main = d7037514 (máy đã update-bot). 06:00Z merge #1411 (C), #1426, #1431 R217, #1433 (E), #1435 Web 3, #1436 (A); 05:20Z #1427, #1428. Codex nhóm B, C XONG.
- Hạn mức tuần Claude gần hết (reset ~16/12): giao việc tiết kiệm (soát nhẹ dùng sonnet), Khoa 09/12: tìm datasheet để tuần sau.
- Cờ: GENBID_STD_ENGINE, GENBID_STD_CTL BẬT; GENBID_COMPOSED TẮT.
- Bot máy KHOAMINIPC TẮT (đừng hỏi bật). Repo PUBLIC.

PR mở:
- #1430 Gợi ý 3d ĐÃ MERGE 09/12 16:10 VN (điều phối tự đọc phần sửa 01ee4872; cờ tắt = main byte). Còn: đo agent chấm đầu phát ghép (chạy thử Gợi ý cờ bật 2–3 gói trên máy, chờ Khoa vì token tuần); soát #1430 N1–N3 không chặn; web nhãn altFill (PR sau).
- #1387 KHÔNG ĐẠT lần 3 (L1 contKva cột 3 pha cho gói 1 pha; L2a thd / vreg nguồn ghi cả hai không đề mục → phase 3): `session_011tAj4NFPW5dVVMnGJzws3L` sửa. L2b chờ Khoa (vreg phần 1 pha dùng cho tổ máy 1 pha? đề xuất không).
- #1418 brochure KHÔNG ĐẠT (L1 Mitsubishi "91% Load" ghi prime) + N1–N3 (Khoa chốt bỏ): phiên máy `session_011tAj4RUXMuUiaWTVL2fMCf` mở lại sửa. 1.130 / 1.130 số đúng ô; top 30 0 đổi.
- Nên sửa nhỏ chưa làm: E gộp (#1421 SET_UNIT, #1422 quoteModel / SELLER_HOST, #1417 R088 / R219, #1428 R124 test, #1355 mất chuẩn hoá green-power, #1426 "6 từ" tiếng Việt, #1433 khoá số "ext"); A (#1435 R330 từ chối hộp thoại tính lỗi).

Phiên đang chạy khác:
- Codex (máy, 09/12 16:07 VN): A `session_011tAj4SEMMv9KVFdvXwm9mH` (API, spec-norm, R024, R321 trọn, nên sửa #1391 / #1435); E `session_011tAj4QfLhxA6ZfCmBuzNyi` (R137, R289, R292, R300–R306, R154 + R276, PR gộp nên sửa); D `session_011tAj4NtsVoXebENyUCujhB` (R228–R273; config-bot.mjs sau #1430). Cloud: nên sửa bot #1405 N1 + #1397 `session_011tAj4R2oYBnxgJthDCQcqt` → trang-thai/nen-sua-bot.md.
- agy lô 5: tiến trình nền bph3g906z ĐÃ DỪNG (phiên trước tắt); hết hạn mức gemini tới ~14/12 → chạy lại sau 14/12 (`Invoke-AgyRetry.ps1 -Dir <lô> -MaxRuns 1000 -Validate -RunMinutes 30`).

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


Khoa đã chốt 09/12: BĐK NCC khác theo đề xuất; dòng không ghi đầu phát → ghép BẤT CỨ đầu phát nào đạt HSMT (PR 3d, thay luật "biết chính xác" của 3c); RÚT tờ 4008TAG allight.com; Codex → sửa cả Low, R024 chỉ superadmin, R188 bỏ, 10 câu bước 0 như đề xuất (R246 để sau; R306 Baudouin ghi Weichai = cần xác nhận); GIỮ luật tờ đầu phát 3 pha không dùng cho tổ máy 1 pha; GIỮ fact tên thứ hai cột Yuchai (#1385); PR sao lưu xung đột → đóng, làm lại (#1400); R193 giữ như hiện tại; R217 sửa; #1418 N1–N3 bỏ (prime "for reference only", "^" Baudouin theo mã, "a" cuối mã); #1387 vreg phần 1 pha không dùng; #1387 tờ ghi cả hai số pha: đặc tính khung dùng mọi tổ máy, công suất đúng cột pha, THD / điều chỉnh áp chỉ tổ máy 3 pha; #1403 P1 giữ hành vi, chỉ sửa chú thích (giao phiên B). Đủ ở KE-HOACH-SUA.md mục 5 và bộ nhớ.

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất:
- tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case);
- bấm Gợi ý lại IB2600603983;
- Powerpack TR lọt top;
- nối tổ máy không mã động cơ vào Gợi ý;
- chữ HSMT trên nhánh dieu-phoi "Giữ nguyên";
- đánh dấu số công suất theo tờ hãng trên màn Thông số (08/12 "không cần").
- bấm Gợi ý lại IB2600601829 (09/12 "bỏ qua");
- cấp quyền cho phiên cloud tự báo về (09/12 "bỏ qua"): vẫn đọc trang-thai/ khi dò.
