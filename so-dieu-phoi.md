# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 18:20Z UTC)

main = f14e87bd (#1333 changchai; #1344, #1329 8a74b518 cờ STD BẬT, #1330, #1336). Publish 8a74b518 thành công. update-bot máy 8a74b518 xong; bot KHÔNG chạy (tác vụ Ready, không tự bật).

PR MỞ:
- #1342 dọn BĐK (top 30 + bản chuẩn giống từng byte) + #1338 C bước 1 (top 30 0 đổi): soát chung `session_011tAj4NPiJhC41PgFoC1ZzL` → merge. Tác giả `…Mqxr8ZuCiKA6Va3Mv` / `…RV2P3Gjg37EYhSqFK` giữ tới khi soát xong. Sau #1342: tờ DSE hai cột; sau C: B4.
- #1339 soát KHÔNG ĐẠT (stdOtherCmp: thiếu "trên / dưới / lớn hơn / ít nhất…", "1.500" đọc 1,5) → đã nhắn phiên điều tra sửa → soát lại. #1340 soát ĐẠT; chờ Khoa 8M21; đã nhờ đo lại top 30 trên cd4ec0bc. #1337 merge sau cùng.
- #1343 GP-CGM: soát ĐẠT (340 / 340 khớp tờ; 19 ô để trống: công suất dính đơn vị, tần số GP…A/B, bore "91,4", "6 in linea" → PR sửa sau merge). Đo `session_011tAj4S1nYn1Trv8ocahCqL` → merge.
- Codex datasheet: 74 / 510, hết hạn mức, tự chạy tiếp 18:57Z (script chờ).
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
- 8M21G660/5 (GP610 A/B): green-power ghi 6 xi lanh / 19600 cc ở bảng n110 (#1340) và tờ n1083 / n1084 (#1343); Baudouin hãng 8 / 16,72 L; gây 4 lượt top 30 đổi → bỏ cyl + disp ở cả ba như 6M31? (đề xuất có)
- #1339: mục "cần xác nhận theo NCC khác" khi XẾP HẠNG cấu hình tính như "chưa rõ" (đề xuất, đúng ý "không tính đạt") hay như hiện tại (không bị trừ)?
- Bấm Gợi ý lại IB2600601829 sau khi các PR merge?
- green-power: 1.296 PDF (4 bản đầu phát ST / LE / LI / MC mỗi tổ máy) > dải 999 → điều phối chọn giữ 1 bản / tổ máy (ST trước); bộ đọc riêng cho tờ green-power + cgm (bộ đọc cũ ra 0 bản ghi). Khoa xem lại.
- cgm-italia: 15 chỗ bảng tổng ≠ tờ riêng (vd 600B / 800B: bảng 6M31 8 xi lanh, tờ 6M33 6 / 12M26 12) — xử lý từng ca (danh sách trong nghiem-thu/gp-cgm-datasheet.md khi có).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
