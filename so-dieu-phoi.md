# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (09/12/2026 09:20Z = 16:20 VN)

- main = 9b9e9eb7 (máy đã update-bot). 09/12 đã merge #1384–#1436 (trừ #1409 đóng, #1418 / #1387 mở), #1430 Gợi ý 3d, các PR bộ nhớ #1414 #1420 #1429 #1434 #1437 #1438. Codex nhóm B, C XONG.
- Hạn mức tuần Claude gần hết (reset ~16/12): giao tiết kiệm (soát nhẹ dùng sonnet). Trước khi giao thêm / mở lại phiên xem context_usage, ≥ 45 % thì phiên mới.
- Cờ: GENBID_STD_ENGINE, GENBID_STD_CTL BẬT; GENBID_COMPOSED TẮT. Bot máy KHOAMINIPC TẮT (đừng hỏi bật). Repo PUBLIC.
- Git trên máy có lúc rất chậm: đọc trang-thai bằng `gh api repos/khoanguyenminh6868/GenSet-Pro/contents/trang-thai/<x>.md?ref=dieu-phoi --jq .content | base64 -d`.

Gợi ý 8 cấu hình (cờ GENBID_COMPOSED): PR 1–4, 3b, 3d đã merge. Còn trước khi bật cờ:
- PR web nhãn "Đầu phát ghép" (altFill): #1441 MERGED 10:2xZ. Nên sửa sau merge: cập nhật suppliers/CLAUDE.md.
- Cờ GENBID_COMPOSED ĐÃ BẬT (PR #1450 MERGED ~12:50Z, mặc định bật trong mã, chỉ "0" tắt). Gợi ý lại IB2600603983, IB2600601829, IB2600620458 (gói mới, chuỗi tự động chạy lúc 11:28Z bằng mã cờ tắt): Khoa "khoan, hết hạn mức" → CHỜ Khoa báo. Gửi: `node "C:ProjectsGenSet Progenbid-workgoi-y-laigreq.mjs" post <TBMT>...` (configreq qua ingest; sandbox nhận khi thức).
- Soát #1430 N1–N3 (không chặn) chưa làm.

PR mở / đang sửa:
- #1387 (tờ đầu phát theo số pha), #1418 (brochure), #1439 (nên sửa bot), #1446 (R321 hsmttext textSet) MERGED ~10:00Z; Update-GenBidBot đã chép 6 tệp bot (main 576690cc). Nhỏ còn: #1387 nhãn cột 1 pha LS thiếu điện áp; #1439 tên phần trong reason có thể khớp regex techOut (bidprice.js); #1446 N2 đoạn mồ côi.
- #1445 E R137 (BĐK câu phủ định / biến thể): soát KHÔNG ĐẠT (C1 xung đột main, C2 GC315 Plus / Link mất chức năng thật; N1 denies quá rộng, N2 RS485 → Modbus) → trả nhóm E sửa. Top 30 0 đổi, Gợi ý đã lưu 0 đổi. Khoa chốt Q1 (09/12): GC315 gốc CÓ CAN theo datasheet 1002; câu manual 1003 là ngoại lệ tường minh, không áp.
- Nhóm A: #1440, #1442, #1443 MERGED 09:40Z (Supplier publish tự đăng lại bản chuẩn; SQL R024 trong mô tả #1443 Khoa tự áp).
Phiên đang chạy khác:
- 12/12 (Khoa "tiếp tục", có PR mới về BĐK / đầu phát): main có #1466 #1467 #1468. #1460 #1461 #1464 #1465 soát ĐẠT, gộp main sạch, 8.689 giá trị chức năng BĐK 0 đổi → update-branch lên a547f280, CI xanh, cả 4 MERGED 12/12 ~05Z. #1463 (máy 60 Hz) → soát + top 30 trên cloud (phiên "Soat doc lap #1463"). Phiên E `session_011tAj4QPePcRv1YDuz5Qh4L` xong R303 → #1469 (33 bản ghi trùng nenjo n111 gộp) → soát nhẹ + top 30 trên cloud (phiên "Soat nhe #1469"); đang bổ sung dòng lặp R154 cho tờ DSE 1043 / 1050 mà #1466 nạp bằng mã cũ. Hai phiên cloud từng dừng 10/12 vì hết hạn mức tuần.
- 09/12 13:23Z (Khoa "làm tiếp việc E và giao soát") đã giao: soát #1449 + #1451 XONG: #1449 ĐẠT → MERGED ~14:00Z (top 30 0 / 995 lượt đổi; nhỏ N1–N3 trong soat-1449.md); #1451 ĐẠT về mã; Khoa chọn R239 (b) không băm notice.info → đã giao phiên D sửa trên nhánh (14:5xZ), xong soát nhẹ rồi merge; #1451 R239 soát nhẹ ĐẠT → MERGED 17:3xZ (lượt đầu chỉ đọc lại yêu cầu gói có webform / danh mục); nhánh xuất xứ đo xong 3 / 993 lượt đổi, 2 mất hạng 1 do R230: IB2500405459 đúng, IB2500360458 SAI (câu "thương hiệu động cơ … G7" dưới mục tổ máy bị đọc thành G7 tổ máy) → Khoa 10/12 duyệt đề xuất D: R230 SỬA, R229 / R232 / R236 SỬA (PR riêng), R265 GIỮ → phiên D cũ quá 45 % (đã đóng), phiên D mới `session_011tAj4QHDhDxMkDz5YcWvan` mở #1459 (R230 xuất xứ, 23 gói đổi) + #1460 (R229 R232 R236) → soát (01:00Z 10/12): #1459 ĐẠT (25 / 995 lượt đổi, 23 hạng 1 đúng luật), Khoa 10/12 duyệt BĐK G7 → MERGED 00:4xZ; #1460 KHÔNG ĐẠT do R236 (1004G 3,99 L lọt gói ≥ 4,2 L, 3 lượt) → trả D → D sửa c709a6cb → soát lại nhẹ + top 30 `session_011tAj4SPPLCTR19eL9sYtLo` (00:43Z); D đang làm PR tần số mặc định 50 Hz; câu Khoa: "Thương hiệu BĐK … G7" dưới mục tổ máy tính cho BĐK (đề xuất có); nhánh xếp hạng → #1458 (R237 R248 R249; top 30 32 / 993 lượt đổi, 10 hạng 1 do R237 máy 1 pha kW = kVA) → soát ĐẠT (33 lượt đổi, 5 hạng 1, tất cả R237 đúng) → MERGED 22:4xZ; việc riêng: IB2400159665 minPrime đọc 11 (đầu phát) thay 8,5 (tổ máy), lỗi có sẵn powerRead / ENGINE_W; "Sync kẹt" = git grep treo 18:42, nay hết; D còn 2 nhánh chưa PR (xuat-xu: R230 R240 R244 R250 R306; xep-hang: R237 R248 R249) chờ do-gop nền ~11 giờ từ 18:00 giờ VN; R306 đã báo E bỏ; trạng thái ở trang-thai/codex-sua-D.md — phiên soát `session_011tAj4Q6iR6N9PydkUTqyW1` không đóng được từ đây (cần thiết bị tin cậy); soát lại #1445 cc6ff3cb XONG: KHÔNG ĐẠT (E1 7 ô GC315 Plus / Link đạt sai y main, N2 dòng mục lục HGM6100 → Modbus) nhưng không xấu hơn main (32 ô đạt sai → không, 0 mất, top 30 / Gợi ý 0 đổi) → Khoa chọn (b): #1445 MERGED ~14:5xZ; E1 + N2 → #1457 (fix/e-ctl-e1n2; ma trận: GC315 mất BMS + Modbus, Plus mất 4G / 5G / GSM; HGM6100 0 đổi — nghi N2 chưa gỡ) → soát KHÔNG ĐẠT: E1 đúng, top 30 0 đổi; N2 chưa gỡ → E sửa a403d72f (bỏ tiêu đề mục + token XXX-MODBUS; HGM6110 / 6120 / N / CAN mất Modbus, BMS) → soát lần 2 KHÔNG ĐẠT: HGM6110CAN / 6120CAN mất Modbus / BMS sai (bản CAN có RS485; variantRestrict suy phủ định từ #1445) → trả E (22:4xZ) → E sửa 5be5fb8b (variantRestrict `said`, CAN giữ + thêm RS485) → soát lần 3 ĐẠT (top 30 0 đổi; CAN thêm RS485) → #1457 MERGED 23:3xZ; HGM6110 / 6120 trơn theo N mất Modbus / BMS (luật Khoa 03/11, giữ); phiên E cũ dừng 45 % → phiên E mới `session_011tAj4Mu7rW9cfkuDvb4WtV` (máy, sonnet): R154 + R276 → #1461 (14 tờ BĐK +28 dòng, +32 cặp model-dòng, 7.801 giá trị chức năng 0 đổi) → soát + top 30 `session_011tAj4SAEK4uRuQLxgXGMmV` (00:35Z 10/12); phiên E cũ dừng 45 % → phiên E mới `session_011tAj4QPePcRv1YDuz5Qh4L` (máy, sonnet, 00:37Z): PR gộp nên sửa #1464 (922dd4da; bỏ #1426 nhỏ + #1355) → soát `session_011tAj4NAZnFtc1QPCAnUa5A` (01:00Z) → R217 #1465 (legacyRatingSig; #1431 đã có BĐK trong khoá) → soát nhẹ `session_011tAj4SXnqk3Xm4LxNshKpf` (01:03Z) → R303; Khoa 10/12 duyệt: gói không nêu tần số xếp thấp máy 60 Hz → giao D sau #1460; Modbus qua USB không tính (đã ghi bộ nhớ, #1462); top 30 0 đổi; việc riêng: HGM6110U / 6120U Modbus dòng gãy; câu Khoa: Modbus qua USB (GC315 / Link) có tính Modbus không, đề xuất không; #1453 + #1454 soát ĐẠT → MERGED ~13:50Z (phiên soát đã đóng; supplier-publish tự đăng lại spec_std, xem run xanh). Việc nhỏ từ soát #1453: phiếu dọn engine_model nhiễm model đầu phát ở 6 tổ máy (agestar GW138, aj-power AJ88, rcg-power RSC500D5S, uleengen CCFJ600W/800W). Phiên E mới (máy) `session_011tAj4RC2gQAnE6q4rFafSN` (sonnet): wt-e-tools2 → R300–R306 → R154 + R276 → PR gộp nên sửa; R217 chờ Khoa; trạng thái ở trang-thai/codex-sua-E.md. E lượt 3 (14:1xZ): #1456 R300–R302 + R304 catalog.js (47 bản ghi đổi, 0 mất; nghi mwm n1028 TCG 2032 3770 → 3333 kW) → soát KHÔNG ĐẠT (sanq n116 power pack 60 Hz lọt top 30 gói 50 Hz: 34 / 995 lượt; mwm TCG 2032 để trống) → E đã sửa (182e5d19: sanq n116 chèn lại dòng 60 Hz, mwm trống, lookbehind R302) → soát lần 2: dữ liệu / top 30 ĐẠT (9 lượt đổi giải thích được), E sửa test (45802b26, CI xanh, diff chỉ 1 test) → #1456 MERGED 17:5xZ (supplier-publish tự đăng lại); câu Khoa (không chặn): xếp thấp máy 60 Hz khi gói không nêu tần số?; mục wt-e-tools2 đã xong từ #1433; E còn R303, R306, R154 + R276, PR gộp, E1 / N2 (chờ Khoa chọn #1445). Gợi ý lại 3 gói vẫn CHỜ Khoa. Lịch kiểm D / E (Khoa 09/12 bảo đặt): trig_013kLiXPJ42EqgHZB7AFyoqs 17:32Z 09/12, trig_018B1ePbF1odrrMTPcRjiUsa 22:41Z 09/12 (05:41 VN 10/12).
- Codex (máy): nhóm A XONG hết (#1447 MERGED 10:2xZ, Supplier publish tự đăng lại dấu; nit N3 bỏ cụm "theo tài liệu hãng" khi NCC chưa chào); E `session_011tAj4QfLhxA6ZfCmBuzNyi` (R137, R289, R292, R300–R306, R154 + R276, PR gộp nên sửa); D `session_011tAj4NtsVoXebENyUCujhB` (R228–R273 từ main sau #1430; xuất xứ / R249 / R237 đo top 30). Nên sửa bot: #1439 xong (44669673), đang soát cùng #1441; merge xong chép goods-read.js, bidders-extract.js, ocr-pdf.js sang máy bot (Update-GenBidBot).
- agy lô 5: 12/12 thử lại: câu ngắn medium / low trả lời nhưng chạy thật hết hạn mức ngay, 0 dòng mới; script đang chờ nền tới 14/12 16:11 rồi tự chạy (đóng phiên / app thì phải chạy lại). 09/12 chạy được 1 lượt (15 dòng) rồi MỌI model hết hạn mức tới ~14/12 16:10 → tiến trình đã dừng (còn 2.130 dòng); chạy lại sau 14/12 (`Invoke-AgyRetry.ps1 -Dir <lô> -MaxRuns 1000 -Validate -RunMinutes 30`).
- Lịch dò: send_later 60 phút (`trig_011Dt6pPDyfM4GV4GiZXh3CA (11:18Z)` 10:13Z).

Việc chưa giao (theo thứ tự):
0. TUẦN SAU (Khoa 09/12, hết token tuần): (a) SDEC 113 model đọc thẳng sdec.vn bằng script; (b) Gemini web cho Perkins 127, Deutz 79, Baudouin 29, Lister-Petter 29, Volvo 27, Scania 19, Deere 18, Isuzu 14 (~340 model, ~9k token / model), mẻ 50, mở trang kiểm tay; hãng TQ để agy. Thử 30 model: genbid-work/agy/gemini-web-thu/tong-ket.md (7 / 30 nguồn hãng).
1. Lô agy CHỈ tìm công suất động cơ (sau ~14/12). Hiện 4.660 / 6.305 động cơ không có kWm / HP.
2. Xếp bậc BĐK theo số model + nạp lại tờ DSE5510, 4310/20, 4410/20, 4510/20 đời cũ: ĐÃ LÀM (11/12, Khoa "Ok làm việc 2 đi") → #1466 MERGED 12/12 ~04:00Z (squash, main 1c9fa1fd; test 2.627 / 0 lỗi, BĐK 0 mất). Khoa 11/12 chốt GIỮ CẢ BA LUẬT (bộ hoà sau trừ khi HSMT đòi hoà; bỏ qua bộ chưa rõ loại; đời MK mới trước). Thêm luật (d) đọc cột trái tờ hai cột: DSE4320 / 4420 / 6020 ra AMF, DSE8810 / 8910 ra hoà, loại cũ 0 đổi. Khoa chốt "3 kiểu, DSE7220 ghi tay": đọc thêm ba kiểu dàn chữ khác + DSE7220 ghi tay, 15 model thêm loại, loại cũ 0 đổi. Top 30 thu nhỏ 63 gói 0 đổi, 6 Gợi ý fixtures 0 đổi. 12/12 Khoa "đo gộp 1 lần": bản gộp chỉ để đo #1466 + #1467 + #1468 so main, top 30 đủ 926 gói trên bản chụp bidhist 1.556 hồ sơ giống từng byte, 63 gói thu nhỏ 0 đổi. 12/12 03:50Z Khoa "đủ để merge, em merge luôn đi": #1466 MERGED (1c9fa1fd), #1467 MERGED (294795a6). #1468 vướng xung đột suppliers/CLAUDE.md (#1467 và #1468 cùng thêm một đoạn ở cùng chỗ); Khoa 03:56Z "Được, sửa rồi merge": giữ cả hai đoạn, base sang main, đẩy 002612cb, CI xanh → #1468 MERGED (squash, main a547f280). CÒN: (a) đo IB2600603983 / 612866 / 613475 bản trên web (không có trong bản chụp) bằng phiên GenSet-Cloud; (b) bidhist (chữ HSMT) đang lưu trong nhánh dieu-phoi của repo công khai ở dau-vao/cyl-ky/bidhist-snap.json, dau-vao/catalog-el/named/bidhist-snap.json, f1-snap/doc-cache/bidhist.json: CHƯA xoá, chờ Khoa. nghiem-thu/bdk-bac-theo-so-model-sua.md, trang-thai/bdk-bac-theo-so-model.md.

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
