# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 17:10Z UTC)

main = 2e110d7e (#1330; trước đó #1336 afef0d1a, #1341, #1324). Publish afef0d1a thành công.

PR MỞ:
- #1329 cờ mặc định BẬT: soát ĐẠT (soat-1329.md) → tác giả `session_011tAj4NWdHT8kH2dMjUfQPf` (mở lại) gộp main, gỡ xung đột 1 khối đầu `candidates` → CI → merge → kiểm publish → update-bot máy.
- #1333 changchai n2002 (9110a5d1): soát `session_011tAj4Nhhny3uDPxRDMLAgC` (đã nhắc chờ đo trong lượt) → merge; tác giả `session_011tAj4PZpYXznP3pCp6h95Q` giữ tới khi soát xong.
- #1342 dọn BĐK: `session_011tAj4Mqxr8ZuCiKA6Va3Mv` đo top 30 → soát. Sau đó: tờ DSE hai cột.
- #1338 C chấm BĐK HSMT: `session_011tAj4RV2P3Gjg37EYhSqFK` đo → soát. Sau bản đầu → B4.
- #1337 / #1339 / #1340: phiên điều tra `session_011tAj4Q9CzD2smDQYiFUAJK` (Khoa trực tiếp, KHÔNG đóng) → soát / merge khi nó báo xong.
- Datasheet hãng thiếu (danh sách toàn danh mục 3da61de8: động cơ 5.782 / 6.296 thiếu, BĐK 164 / 246, đầu phát 2.808 / 3.049): Codex trên máy `genbid-work\codex\datasheet-2026-12-08\` (lô đầu 60 BĐK + 150 đầu phát + 300 động cơ, chỉ tìm + tải vào `genbid-work\datasheet-hang\`; đưa vào dữ liệu là việc sau, kèm kiểm từng tờ). Gemini: chưa khởi động.
- Cào toàn bộ datasheet green-power + cgm-italia (Khoa nói với phiên điều tra, `GIAO-VIEC-GP-CGM.md`): PR nháp #1343 (d63db8bb; 340 bản ghi mới, bộ đọc riêng, 58 chỗ khác bảng tổng không sửa). Đo `session_011tAj4S1nYn1Trv8ocahCqL`, soát `session_011tAj4PoEC3hW3wmUbTHN32` → merge. Tác giả: phiên trên máy genset-pro-40 (`session_011tAj4NCfJFvuPWDcVwZYum`) giữ tới khi soát xong.
Lịch dò: send_later 30 phút. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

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
- #1340: dropspec số xi lanh 2 dòng DC09 / DC13 green-power (đề xuất có).
- Bấm Gợi ý lại IB2600601829 sau khi các PR merge?
- green-power: 1.296 PDF (4 bản đầu phát ST / LE / LI / MC mỗi tổ máy) > dải 999 → điều phối chọn giữ 1 bản / tổ máy (ST trước); bộ đọc riêng cho tờ green-power + cgm (bộ đọc cũ ra 0 bản ghi). Khoa xem lại.
- cgm-italia: 15 chỗ bảng tổng ≠ tờ riêng (vd 600B / 800B: bảng 6M31 8 xi lanh, tờ 6M33 6 / 12M26 12) — xử lý từng ca (danh sách trong nghiem-thu/gp-cgm-datasheet.md khi có).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
