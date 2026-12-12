# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên và cập nhật sau mỗi cổng duyệt.

Luật ghi sổ:
- CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`.
- Số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo.
- Giữ tệp dưới khoảng 5 KB.
- Không chèn nhật ký mỗi lần dò. Chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong `trang-thai/` hoặc `nghiem-thu/`.
- Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → khoảng 5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (12/12/2026 18:35 VN)

- Đợt sửa Codex A–E XONG. Đã merge tới #1496 (gồm #1488 màn Chủ đầu tư 13f0c252). #1490 tab Tổ máy ĐÃ MERGE 3517c1de. PR nháp đang mở: #1497 + #1501 Chủ đầu tư, #1498 trần / vỏ, #1500 koten-power, #1491 sửa nhãn, #1493 dữ liệu Keypower, #1494 OCR sửa C1 C2.
- Hạn mức: 10–11/12 phiên con từng dừng vì hết hạn mức tuần, 12/12 chạy lại được. Giao tiết kiệm (soát dùng sonnet). Trước khi giao thêm / mở lại phiên xem context_usage, ≥ 45 % thì phiên mới.
- Cờ GENBID_STD_ENGINE, GENBID_STD_CTL, GENBID_COMPOSED đều BẬT (chỉ "0" là tắt). Bot máy KHOAMINIPC TẮT (đừng hỏi bật). Repo PUBLIC. Lịch dò: trigger `trig_01ARY1wZwAr7ym8SLcbv7ygn`, đặt lại 30 phút mỗi lượt.
- Git trên máy có lúc rất chậm: đọc trang-thai bằng `gh api repos/khoanguyenminh6868/GenSet-Pro/contents/trang-thai/<x>.md?ref=dieu-phoi --jq .content | base64 -d`.

Đang chạy (12/12):
- Khoa 12/12: phiên nào chạy được trên cloud thì chạy trên cloud hết. Web NCC bị chặn trên cloud nên phần cào chạy trên GitHub Actions.
- Keypower OCR: #1483 ĐÃ MERGE. #1494 (6ed79576, sửa C1 C2 + chốt kiểm; nghiem-thu/keypower-ocr-sua-c1-c2.md; phiên `session_011tAj4QYdPyrBN4Knz624gF` giữ cho giai đoạn 2): soát lần 1 KHÔNG ĐẠT (soat-1494.md: G1 lượt lỗi giữa chừng thì tờ đã đọc lọt qua chốt kiểm; C1 C2 đã đạt), 18:33 đã giao phiên đó sửa G1 + loại tờ khi mã động cơ khác trang + ngưỡng dừng theo ba nhóm công suất; xong thì soát lại. ĐẠT thì merge → giai đoạn 2 mở PHIÊN MỚI (phiên cũ đã 41 % context) (~900 tờ: thêm mã vào queue.txt của ocr/keypower-run; mỗi lượt soát `_cho-soat.json` rồi xoá tệp đó mới chạy lượt kế) → PR dữ liệu + top 30. Quyết: p762 không nhận; IP lấy từ web; hãng động cơ VIẾT HOA; "NA" = trống; trường < 5 tờ đã soát để trống (tính lại sau bằng --rejudge). Nhánh ảnh tmp/keypower-crops-48957819122: xoá khi soát #1494 xong.
- Khoa 12/12: lấy mọi trường trong datasheet Keypower bù thông số thiếu (tổ máy, động cơ, đầu phát, BĐK), làm ở bước gán trường sau giai đoạn 2; tờ không ghi model đầu phát / BĐK thì không gán model. Trường mới đã có trên main (#1484).
- Khoa 12/12: đọc lại TẤT CẢ NCC khác để bù thông số, ưu tiên datasheet PDF. Bước 1 khảo sát mọi NCC (có PDF không, mấy tờ, chữ hay ảnh, trường nào; chạy trên GitHub Actions): cloud `session_011tAj4MsugA5eY3EV1NoDxm` → nghiem-thu/khao-sat-pdf-ncc.md. Bước 2 sau khi #1478 + bộ OCR Keypower merge: làm theo đợt NCC cùng mẫu tờ, mỗi đợt một PR, soát độc lập + top 30. Lượt thử 10 NCC XONG (nghiem-thu/khao-sat-pdf-ncc-thu-10.md): đợt 1 đề xuất pauway-tianjin (499 tờ / 500 model), voltgent (2.407 / 666), kaihua-genset (277 / 428), tờ chữ, không cần OCR, mỗi NCC cần bộ đọc mẫu riêng; 5 NCC không có PDF; green-power-generators trả 429, thử lại chậm; landtop-fuzhou đọc lại trong lượt toàn bộ (~357 NCC) đang chạy.
- Trình cào lần 3 #1489 ĐÃ MERGE (bc8dbfe2). Cào lại 15 NCC nhóm 2–10 của cao-thieu-ncc.md (powerpack, koten-power trước): phiên `session_011tAj4S8qiYfnCn8uhHQYCK` → nghiem-thu/cao-lai-15-ncc.md, nhiều PR nháp, mỗi PR soát độc lập. Giữ chốt 5.000 trang. 15 NCC chỉ là ĐỢT ĐẦU (đã giải thích Khoa 12/12): chọn vì ≥ 40 trang có bảng, lượt cũ dừng ở 150 trang. Đợt sau chia theo khao-sat-pdf-ncc.md cho MỌI NCC, kèm nhóm 12 (12 NCC một hãng, mở web kiểm trước), nhóm 13 (9 hãng lớn web JS); 8 NCC như teksan, endress là lỗi bộ đọc, cần việc riêng sửa bộ đọc.
- Sửa nhãn #1491 (b8f1069d; nghiem-thu/sua-3-nhan-thong-so.md): xong cả phần Khoa duyệt thêm, tự báo top 30 không đổi. Đang soát ở `session_011tAj4RDK4k7WWQSSp6Vcb4` → nghiem-thu/soat-1491.md, ĐẠT thì merge.
- Tab Tổ máy #1490 ĐÃ MERGE 12/12 (3517c1de), web đã có to-may.js. Còn: Khoa đăng nhập rồi mở một model mecca-power xem `via` của /api/specstd (`doc` = nặng tới 1,18 MB mỗi lần mở, khi đó đề xuất SQL). Việc sau K2: gõ ô tìm dựng lại 32.937 model (điện thoại ~0,3–0,7 s): nhớ danh sách đã sắp + debounce. Lỗi bộ đọc cũ tìm ra nhân việc này: 1.011 model / 6 NCC (awt-aiweite 315, xinhengxin 221, long-gen 214, kaihua 167, shunfeng 135, superwatt-power 22) thiếu một bản trần / vỏ của khối lượng / kích thước: Khoa DUYỆT sửa 12/12, phiên `session_011tAj4PRfREhfGQwQpn2Zro` → nghiem-thu/tran-vo-du-hai-ban.md, PR nháp #1498, soát độc lập + top 30 rồi merge. Danh sách nghi đủ hơn của soát: nghiem-thu/soat-1490-tran-vo.tsv (1.455 model, cận trên).
- Màn Chủ đầu tư #1488 ĐÃ MERGE 12/12 (13f0c252; soat-1488-lan-2.md). Khoa DUYỆT 12/12: (A) mục yêu cầu kỹ thuật hay gặp luôn cập nhật, tính cả gói đang mở, bot tự bù gói thiếu chữ yêu cầu mỗi tháng một lần (cần tiền API thì hỏi Khoa trước); (B) địa chỉ + thông tin đơn vị từ muasamcong vào collection investor/<mã>: lấy một lần, sau đó chỉ chủ đầu tư mới, KHÔNG làm mới hằng tháng (Khoa đính chính). Phiên `session_011tAj4NwsaZ33iMAVHUzyVz`, XONG 2 PR nháp: #1497 yêu cầu gói đang mở (9f72dd0f), #1501 bot lấy thông tin đơn vị (5eb0ef01), không cần SQL; nghiem-thu/chu-dau-tu-thang.md. Đang soát ở `session_011tAj4NiEnLg8WKTwiUMJxk` → soat-1497.md, soat-1501.md (xem kỹ: sandbox có tự chạy lượt đầu ~3,3 giờ không, tốn bao nhiêu). Khoa DUYỆT 12/12 cả hai đề xuất: KHÔNG tự bù Phân tích bằng AI (màn ghi "N gói đang mở chưa có Phân tích", Khoa bấm gói cần); màn Chủ đầu tư ĐƯỢC hiện link trang đơn vị trên muasamcong (ngoại lệ của SHOW_SRC). Sửa giao diện #1505 (203c7cfc, điều phối tự làm, worktree wt-cdt-giao-dien): màn không cuộn được vì #invBody thiếu trong CSS khung cuộn + chữ cắt, biểu đồ lệch; CI xanh thì merge, rồi #1497, #1501 gộp lại main (cùng sửa investor.js). Sau merge kiểm lại bằng Edge máy kayenxps (Claude in Chrome, "Browser 2", lúc 18:35 mất kết nối). Việc sau: search-extract.js lấy investorCode cho gói đang mở. Nhánh claude/thu-cdt-muasamcong xoá sau khi merge.
- Việc sau (PR riêng, sau khi #1478 + thêm trường chuẩn merge): ưu tiên PDF làm lại (mã ở nhánh feat/uu-tien-pdf): chỉ thay khi đúng là tờ PDF của CÙNG model, CÙNG bản (trần / vỏ / container), thay cả cặp kVA + kW, bỏ qua chênh làm tròn; khác bản thì giữ cả hai kèm điều kiện. Kèm sửa bộ đọc tờ longkai ("Prime power | KW" của động cơ bị đọc thành công suất tổ máy: 21 số, sai sẵn ở bản ghi tờ trên main).
- Dữ liệu Keypower #1493 (c6b7aed8; nghiem-thu/keypower-du-lieu.md): 970 trang máy / 927 bản ghi (main 100), 41 lượt top 30 có keypower vào. Đang soát cùng phiên `session_011tAj4RDK4k7WWQSSp6Vcb4` → nghiem-thu/soat-1493.md, ĐẠT thì merge. Việc sau (PR riêng, TRƯỚC lần cào keypower kế): `tablesOf` bỏ khối "Related Products" cả khi phần trên chưa đủ một tờ. Xoá nhánh crawl/thu-trinh-cao-lan-3 khi merge.
- Độ phủ thông số chuẩn tổ máy: ĐÃ đếm và trả lời Khoa 12/12 (nghiem-thu/do-phu-to-may-1212.md): 32.937 model, trung vị 3 / 26 trường bắt buộc; điện áp 7,9 %, tần số 33,8 %, tiêu hao 100 % tải 23,5 %. Không cần môi trường cloud mới: cào NCC chạy trên GitHub Actions.

Chờ Khoa / chờ ngày:
- Gợi ý lại IB2600603983, IB2600601829, IB2600620458: Khoa 09/12 "khoan, hết hạn mức", chờ Khoa báo. Lệnh: `node "C:\Projects\GenSet Pro\genbid-work\goi-y-lai\cfgreq.mjs" post IB2600603983 IB2600601829 IB2600620458`.
- Sau 14/12 16:11: agy lô 5 (còn 2.130 dòng, 330 xong): `Invoke-AgyRetry.ps1 -Dir "C:\Projects\GenSet Pro\genbid-work\agy\datasheet-lo5" -MaxRuns 1000 -Validate -RunMinutes 30`. 12/12 thử: câu ngắn trả lời nhưng chạy thật 429 ngay.
- Khoa tự áp SQL R024 (mô tả #1443) nếu chưa.

- Lỗi màn đăng nhập (có từ trước, tìm ra 12/12): web/shim.js `gate()` chạy khi chưa có <body> nên người chưa đăng nhập mở lại trang chỉ thấy "Đang tải", không có nút Đăng nhập. Sửa: chờ DOMContentLoaded. #1499 (đăng nhập một lần, phiên khác của Khoa) sửa cùng tệp: Khoa DUYỆT 12/12: điều phối làm PR nhỏ ngay sau khi #1499 merge.

Việc nhỏ còn nợ (không chặn):
- Từ soát #1484 (nghiem-thu/soat-1484.md): 2.648 trang × trường có nhãn khí xả / khí nạp / đề ở trang nguồn nhưng bị cắt khỏi bảng cn/ (việc của crawl / merge-specs, làm cùng đợt đọc lại NCC); voltgent 22 ô khí nạp thiếu đơn vị ở dòng kế; bồn hosem n112.
- IB2400159665: minPrime đọc 11 (đầu phát) thay 8,5 (tổ máy), lỗi có sẵn powerRead / ENGINE_W (soat-1458).
- HGM6110U / 6120U: Modbus ở dòng gãy "MODBUS protocol;" (soat-1457-lan2).
- engine_model nhiễm model đầu phát ở 6 tổ máy: agestar GW138, aj-power AJ88, rcg-power RSC500D5S, uleengen CCFJ600W / 800W (soat-1453).
- Soát #1430 N1–N3; #1387 nhãn cột 1 pha LS thiếu điện áp; R246 Khoa để sau; R264 / R268 / R271 không đáng sửa; R265 GIỮ.
- agy / Gemini web / SDEC: xem mục "Việc chưa giao".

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
