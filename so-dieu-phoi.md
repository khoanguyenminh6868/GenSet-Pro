# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 22:40Z UTC)

main = 1a9e2a53 (#1337 bộ nhớ, #1339 chấm số NCC khác; trước: #1347, #1346, #1343, #1340, #1345, #1338, #1342, #1333, #1329, #1330, #1336). CI + test-web trên f3facece XANH; publish f3facece thành công. update-bot máy 1a9e2a53 xong; bot KHÔNG chạy (tác vụ Ready, không tự bật). Không còn PR mở. Hạn mức TUẦN của Claude gần chạm.

VIỆC MỞ:
- 00:28Z giao phiên cloud `session_011tAj4QRH8BSDt48xsaZPew` (Khoa ok bật GENBID_STD_CTL): sửa N1–N3 (soat-1346.md) + mặc định BẬT, PR nháp; sau merge: deploy web / biến Vercel nếu phiên báo cần + đăng lại dấu.
- 00:25Z nhắn thêm: green-power phiên `…NDV9wATQvgiWDviEb` làm câu 3 (dropspec DP158CC/CD, DP086CB) + câu 6 (58 chỗ); B4 phiên `…QpjmQ75JbUvkarTuz` làm thêm câu 1 (6 ý động cơ).
- Codex datasheet XONG 510 (08/12 ~00:00Z): 207 tờ (BĐK 44, đầu phát 30, động cơ 133), 303 không có (125 chỉ có trang bên bán); Firecrawl 93 / 400; chặn: comap-control.com 401, cummins.com 403. TONG-KET.txt trong genbid-work\codex\datasheet-2026-12-08.
- 00:09Z giao phiên TRÊN MÁY session_011tAj4RimNHm6qYPFjuBBpH (sonnet): kiểm từng tờ → nghiem-thu/to-hang-0812.tsv, nạp cn/ cho hãng đã có hồ sơ, đo top 30, PR nháp. Xong → soát độc lập (Opus) theo khuôn.
- 00:12Z nhắn phiên kiểm tờ: Khoa cho tạo hồ sơ hãng → PR 2 riêng sau PR 1.
- 00:17Z giao 3 phiên cloud (sonnet, PR nháp → soát Opus): B4 câu 2 a–d `session_011tAj4QpjmQ75JbUvkarTuz`; xếp hạng "cần xác nhận NCC khác" = chưa rõ `session_011tAj4SPxoN3mR6F9qXN1jj`; green-power cc + 19 ô trống #1343 `session_011tAj4NDV9wATQvgiWDviEb`.
- Phiên điều tra IB2600601829: ĐÃ ĐÓNG 08/12 (Khoa giao điều phối). Câu agent nhỏ chấm lại 21 mục → Khoa đổi hướng: cấu hình tạo thêm phải để có cấu hình ĐÚNG NHẤT; Khoa sửa lại 08/12: Gợi ý ra 8 cấu hình ĐÚNG NHẤT với HSMT, không bắt buộc model NCC sẵn có (ghép từ datasheet động cơ + đầu phát + BĐK được; có model NCC thì tốt).
- 00:46Z giao phiên ĐẶC TẢ (opus, không code) `session_011tAj4NHMZwqpDywKvbjLwh`, đã nhắn ý mới → nghiem-thu/goi-y-8-cau-hinh.md + câu cần Khoa.
Lịch dò: send_later 90 phút (ít việc chạy).

05:54Z: Khoa báo agy còn hạn mức → đúng: hạn mức theo TỪNG model (medium / low hết, high còn). Invoke-AgyRetry.ps1 sửa đổi model khi 429; chạy lại lô 4 bằng high từ 12:54 giờ máy (60 → còn 3.095 dòng).
05:50Z: #1361 MERGED d7a86039 (soat-1361.md ĐẠT; kiểm supplier-publish); N1–N3 giao lại tác giả `session_011tAj4Pnvbif2LqfhWos22f` (N2 dropspec gfe-power phases S1L2-R1 theo luật tờ hãng). Soát #1362: 9/21 gói. Phiên máy: #1356 top 30 sau sửa 0 đổi, đang truy 3/21 (check-all) → xong thì soát phần sửa.
05:36Z: agy lô 4 43 / 3.155 sau ~65 phút (tìm từng model nên chậm, ước ~80 giờ; BĐK 4 maker + 1 name variant / 40) — 05:4xZ agy hết hạn mức tài khoản (429 "Individual quota reached", reset ~24 phút) ở dòng 60 → chạy song song KHÔNG giúp; chạy lại bằng `genbid-work\agy\Invoke-AgyRetry.ps1 -Dir <lô>` (tự chờ reset, chạy tới khi hết [ ]), nền từ phiên điều phối. Soát #1361 / #1362 chưa xong.
05:29Z: Khoa cho điều phối tự chạy agy → agy lô 4 CHẠY (tiến trình 10992, nền từ phiên điều phối; dừng thì chạy lại lệnh trong agy\datasheet-lo4).
04:49Z: #1355 MERGED e0be656e (soat-1355-lan2.md ĐẠT). Soát #1361 `session_011tAj4QtT16KgdHfdWsfdRt`, soát #1362 `session_011tAj4NTiR84xWXZWt3U2qK`. Phiên máy dừng giữa #1356 top 30 / #1357 push → đã nhắc. agy lô 4 vẫn chưa chạy.
04:01Z: PR nháp mới #1361 (bộ đọc tờ hãng → bản chuẩn), #1362 (Gợi ý PR 1 cấu hình ghép, cờ GENBID_COMPOSED tắt) — phiên còn đo. #1355 đầu 189ac914 → soát lại (cùng phiên soát). #1356/#1357 phiên máy đang sửa. agy lô 4 chưa chạy (chờ Khoa).
03:24Z: agy lô 3 XONG 3.477 (10:21 giờ máy): 328 tờ có tệp (BĐK 19, đầu phát 35, động cơ 274), 50 chỉ bên bán, 3.099 không thấy — phần lớn tra theo CATALOG hãng (cùng ghi chú: Weichai 290, Yuchai 257, Ricardo 126, Deutz 109, MTU 98), Cummins 361 + Perkins 141 + SDEC 159 bị chặn → chưa tìm từng model. Giao phiên máy PR 4. Khoa 03:30Z "làm tiếp 1 lô": agy\datasheet-lo4 3.155 dòng (mọi dòng none / not_found lô 2 + lô 3), tìm TỪNG model, ghi truy vấn đã thử; tên viết tắt (IG500 ↔ InteliGen 500) → source_kind "name variant" cho người quyết. Lệnh đưa Khoa chạy. Tổng tờ hãng tìm được 08/12: Codex 207 + 30, agy 54 + 158 + 328.
03:15Z: #1349 MERGED 1c81434e. Publish 5c1d9f12 (#1351) xanh. Soát #1356 KHÔNG ĐẠT (L1 tờ chung DSExx10/20 gán mains_failure cho bộ Auto Start; L2 DSE8003/4/5 mô-đun tương thích; L3 DKG-317 plc), #1357 đạt có điều kiện (L4 Stroke vào bore, rebase sau #1356) → đã nhắn phiên máy sửa (soat-1356-1357.md). Tờ động cơ / Stamford 2024 / APM không vào bản chuẩn → giao bộ đọc `session_011tAj4Pnvbif2LqfhWos22f`. #1355 (4c00943e) chờ Khoa Q1 GP280 DC09 072A 0211 / Q2 600B 6M33G660/5 rồi soát lại. agy lô 3 399 / 3477.
02:40Z Khoa: Codex hết hạn mức → agy cào tiếp. agy\datasheet-lo3: 3.477 dòng (960 dòng Codex lô 2 chưa làm + 2.517 động cơ rõ hãng còn lại); Khoa đã đóng Codex, chạy agy lô 3 (~02:45Z). agy lô 2 XONG 1000: maker 187 + phân phối 5 (158 có tệp), bên bán 752; Codex lô 2 40 dòng (30 có tệp) → giao phiên máy làm PR 3.
02:31Z: #1351 MERGED 5c1d9f12 (cờ GENBID_STD_CTL mặc định BẬT; kiểm publish + Vercel + thu-cong.mjs). Soát #1349 ĐẠT mã, chờ tác giả sửa số đo trong mô tả; #1355 KHÔNG ĐẠT (L1 800B 12M26G900/5 có tờ hãng → giữ 12; rà lại 58 dòng) + Q1 / Q2 hỏi Khoa (soat-1349-1355.md). Soát #1356 + #1357 (nạp tờ hãng, #1357 tạo hồ sơ Cummins / Rehlko / Mitsubishi): `session_011tAj4NHU2FXuKAmcsVN92Q`. agy lô 2 595 / 1000; Codex lô 2 40 / 1000, hết hạn mức, tự chờ reset.
Trước: 01:48Z: soát #1351 + #1353 ĐẠT (soat-1351-1353.md). #1353 MERGED f5d2fecc (publish + Vercel tự chạy; kiểm). #1351 chờ tác giả sửa K1 (chú thích "mặc định tắt") rồi merge; sau merge kiểm supplier-publish xanh + thu-cong.mjs (soát mục "Bước triển khai"). Soát #1349 + #1355: `session_011tAj4ScDkGUgZp2rQpGhoL`. #1356 (nạp tờ hãng PR 1, phiên máy) chờ phiên báo xong → soát. Đặc tả 8 cấu hình xong: goi-y-8-cau-hinh.md, 7 câu đã trình Khoa.
Trước: 01:00Z PR nháp #1349 (xếp hạng; đã nhắn đo top 30 + test không heredoc), #1351 (bật GENBID_STD_CTL), #1353 (B4 11 tên), #1355 (green-power cc + 17 ô). Soát #1351 + #1353: `session_011tAj4R2g7ERQKXLc9PaYpD` (opus) → nghiem-thu/soat-1351-1353.md. Phiên kiểm tờ hãng (máy) còn chạy.

- agy (Antigravity CLI, Gemini 4 Hydrogen; Khoa 08/12 "nhờ agy chứ không phải gemini") tìm tiếp 303 model Codex không thấy tờ: việc soạn sẵn ở genbid-work\agy\datasheet-2026-12-08 (TASK.md, PROGRESS.txt, danh-sach.tsv). Khoa tự chạy 08:10; agy lô 1 XONG 303: 54 tờ hãng (BĐK 3, đầu phát 15, động cơ 36), 249 không (11 chỉ bên bán); chặn thêm regalrexnord.com, yangdong.net 403, sdec.com.cn không kết nối. 54 tờ → nhắn phiên kiểm tờ đưa vào PR 2. Codex lô 2 chạy từ 08:29, agy lô 2 Khoa chạy ~08:50. Lô 2 (Khoa 08/12 "làm đi"): codex\datasheet-lo2 (1000: BĐK 104 + đầu phát rõ hãng 335 + động cơ rõ hãng 561, xếp số NCC) và agy\datasheet-lo2 (1000 động cơ kế tiếp; chạy SAU khi agy lô 1 xong); còn 2517 động cơ rõ hãng + 1404 động cơ / 2312 đầu phát CHƯA RÕ HÃNG (cần phiên gán hãng). Lệnh đưa Khoa chạy.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã (336 mục: High 98 / Medium 171 / Low 67): kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5.
- Luật tải datasheet: trực tiếp trước, bị chặn / JS → Firecrawl khoá 1, 402 → khoá 2 (`suppliers/firecrawl.mjs`).
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN

Khoa 07/12 ~16:25Z đi ngủ: điều phối CHỦ ĐỘNG làm hết việc còn lại (mục tiêu: Gợi ý cấu hình chuẩn theo datasheet chuẩn), merge PR đạt khuôn; câu cần Khoa chốt gom ở đây, sáng 08/12 Khoa chốt.

Khoa chốt 08/12 sáng (đã ghi bộ nhớ): (1) CHO tạo hồ sơ hãng chưa có trong cn/; (2) ok dropspec 5 động cơ green-power theo tờ hãng; (4) green-power 33 tờ dung tích không đơn vị → NGOẠI LỆ "cc"; (5) ok giữ 1 bản / tổ máy (ST trước); (7) ok: "cần xác nhận theo NCC khác" khi xếp hạng tính như "chưa rõ"; (8B) ok (đã có trong #1338); (9 câu 2 a–d) ok thêm tên chuẩn: bảo dưỡng, hở mạch cảm biến, máy cắt đóng / mở không thành, ECU + mất tín hiệu tốc độ; (10) Khoa tự bấm Gợi ý lại IB2600601829 sau.

Khoa chốt 08/12 lần 2: (3) dropspec xi lanh / dung tích green-power DP158CC/CD + DP086CB, chưa fixspec; (6) mã động cơ theo tờ riêng, xi lanh / dung tích theo tờ hãng (không có → trống), công suất theo tờ riêng; (8A) giữ như đề xuất; (9 câu 1) thêm 6 ý động cơ; (11) KHÔNG bật bot máy — Khoa dùng sandbox; (12) ok bật GENBID_STD_CTL.

Còn chờ Khoa:
- Đặc tả "8 cấu hình đúng nhất": Khoa 08/12 duyệt câu 1–5 (bộ nhớ config-suggest-bo-phan); câu 6 (trần hãng) và 7 (số cấu hình ghép) đã giải thích + đề xuất tối ưu, chờ chốt. Bước 1 (chấm mục mở của bản sao, scoreOf bỏ "chưa chấm") giao `session_011tAj4PeETwq3cVVD3auC8H` 08/12 02:59Z — Khoa 03:20Z DUYỆT bỏ ctlTwin, ctlLowTwin → ghi chú, makerAltFix vào prep; cùng phiên làm lại theo 4 PR (1 prep dựng ghép + prompt, 2 danh sách 8 + trần mềm + số động, 3 bỏ A/B/C, 4 web), báo sau mỗi PR. #1355 Q1 giữ 5 / Q2 giữ 6 (Khoa duyệt) → đã nhắn tác giả. Câu 6–7 Khoa ok (bộ nhớ).
- Codex review 336 mục (01/12).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
