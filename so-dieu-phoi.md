# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 21:00Z UTC)

main = e4da5074 (#1345 DSE hai cột; #1338 việc C bước 1, #1342, #1333, #1344, #1329 cờ STD BẬT, #1330, #1336). Publish 67ef74bb thành công. Bot máy KHÔNG chạy (không tự bật).

PR / VIỆC MỞ:
- #1340 CIL. green-power: soát lần 2 ĐẠT; đo 02a3437d 23 lượt, giải thích hết → update-branch, CI → merge (bản gộp cuối chưa đo riêng). #1337 sau cùng.
- #1339 danh sách trắng (74df3f76, probe 0 sai) → soát lần 4 `session_011tAj4QCEJ9CDpm6wLbRjxL`.
- #1343 GP-CGM (96cf6a95): đo lại + soát phần sửa `session_011tAj4NAXJcSU4WPzEr5ksX` → merge. Có thể xung đột dữ liệu green-power với #1340 → update-branch sau khi #1340 merge.
- #1346 việc C bước 2 (`session_011tAj4QEhP9UmcMPuyxdvRf`), #1347 B4 "Tên khác" (`session_011tAj4RT2pJqcr8RJ16nwBn`): báo cáo xong → giao soát.
- Codex datasheet: 316 / 510, tự chạy tiếp 23:59Z. Xong lô → phiên TRÊN MÁY kiểm từng tờ + nạp cn/.
- Phiên điều tra `session_011tAj4Q9CzD2smDQYiFUAJK`: KHÔNG đóng (Khoa trực tiếp).
Lịch dò: send_later 30 phút.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã (336 mục: High 98 / Medium 171 / Low 67): kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5.
- Luật tải datasheet: trực tiếp trước, bị chặn / JS → Firecrawl khoá 1, 402 → khoá 2 (`suppliers/firecrawl.mjs`).
- B4 gom tên chung "Tên khác" (Khoa 07/12 ok): GIAO SAU khi việc C ra bản đầu, ưu tiên tên HSMT hay đòi.
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN

Khoa 07/12 ~16:25Z đi ngủ: điều phối CHỦ ĐỘNG làm hết việc còn lại (mục tiêu: Gợi ý cấu hình chuẩn theo datasheet chuẩn), merge PR đạt khuôn; câu cần Khoa chốt gom ở đây, sáng 08/12 Khoa chốt.

- Hồ sơ HÃNG cho hãng chưa có trong cn/ (Cummins, Perkins…: 1.305 động cơ thiếu tờ thuộc hãng chưa có hồ sơ; BĐK 20, đầu phát 16): cho phép tạo hồ sơ `engine_maker` để nạp tờ hãng? (luật hiện: không tự tạo). Codex vẫn tìm + tải tờ trong lúc chờ.
- (Khoa xem lại) Điều phối áp luật Khoa 07/12 "tờ hãng đủ để dropspec" cho số tờ green-power lệch tờ hãng: 8M21G660/5 (6 xi lanh / 19.600 cc ↔ Baudouin 8 / 16,72 L), 4M10G2D0/S, TAD843GE, TWD1744GE, 16M33G1900/5 (#1340, #1343).
- DP158CC / DP158CD (green-power 10 xi lanh 18.273 cc ↔ aosif 8V 15,1 L) và GP250 A/H DP086CB (4 ↔ 6 xi lanh): không có tờ hãng đối chứng → bên nào đúng?
- #1339: mục "cần xác nhận theo NCC khác" khi XẾP HẠNG cấu hình tính như "chưa rõ" (đề xuất, đúng ý "không tính đạt") hay như hiện tại (không bị trừ)?
- Bấm Gợi ý lại IB2600601829 sau khi các PR merge?
- Việc C: câu A (gom tên bảo vệ / cảnh báo, đề xuất giữ chưa rõ) và B (BĐK không ghi đời → "cần xác nhận đúng đời") ở nghiem-thu/ctl-hsmt-c.md mục "Câu cần Khoa". Bước 2 điều phối đã giao (cờ mặc định tắt).
- B4 (#1347, nghiem-thu/b4-ten-khac.md): câu 1 thêm 6 ý động cơ (áp dầu, nhiệt nước, nhiên liệu, sạc, nước làm mát, mất pha) vào màn Thông số BĐK; câu 2 a–d thêm tên chuẩn mới (bảo dưỡng, hở mạch cảm biến, máy cắt đóng / mở không thành, ECU + mất tín hiệu tốc độ) — đề xuất CÓ cả hai.
- green-power: 33 tờ ghi dung tích không đơn vị → để trống (đang làm) hay ngoại lệ "cc"?
- green-power: 1.296 PDF (4 bản đầu phát ST / LE / LI / MC mỗi tổ máy) > dải 999 → điều phối chọn giữ 1 bản / tổ máy (ST trước); bộ đọc riêng cho tờ green-power + cgm (bộ đọc cũ ra 0 bản ghi). Khoa xem lại.
- cgm-italia: 15 chỗ bảng tổng ≠ tờ riêng (vd 600B / 800B: bảng 6M31 8 xi lanh, tờ 6M33 6 / 12M26 12) — xử lý từng ca (danh sách trong nghiem-thu/gp-cgm-datasheet.md khi có).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
