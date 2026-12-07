# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 16:20Z UTC)

main = 0d94d1d6 (#1341 bộ nhớ; trước đó #1324 fd86da63). Publish 389a5d2a thành công; kiểm sau fd86da63.

PR MỞ (phiên cloud):
- #1330 vòng 2 (6c2f96dd, S1 sửa, đo cờ 1 = 0 đổi, CI xanh) + #1329 (5c8262b9; điều phối tự đếm TSV khớp 239 / 121 ra / 118 vào / 61 lượt): soát chung `session_011tAj4R3HKi2qiDY1QDhsWV` → merge #1330 rồi #1329 → update-bot máy. Phiên tác giả xong (`…NQh6SJzuJWaJaygQs`, `…NWdHT8kH2dMjUfQPf`), đóng sau khi soát đạt.
- #1333 changchai n2002 (9110a5d1; đo top 30 0 đổi, all 83 ra, 100 % changchai n2002): soát `session_011tAj4Nhhny3uDPxRDMLAgC` (đang đo main / gộp thử) → merge.
- #1336 GC400 (34338429): `session_011tAj4My1WinS7KcbpedpRW` gộp main + sửa test, chờ CI → merge.
- #1342 dọn BĐK sau #1324: `session_011tAj4Mqxr8ZuCiKA6Va3Mv` đang đo top 30 → soát.
- #1338 C chấm BĐK HSMT (DIRTY): `session_011tAj4RV2P3Gjg37EYhSqFK` chờ CI + đo → soát. Sau bản đầu → B4.
- #1339 ("làm 3"), #1340 (cột CIL. green-power), #1337 (bộ nhớ): của phiên điều tra (Khoa trực tiếp) → điều phối soát / merge theo khuôn khi phiên đó báo xong.
- Tờ DSE hai cột (Khoa ok): giao sau PR dọn BĐK.
- Điều tra IB2600601829 XONG (`nghiem-thu/dieu-tra-IB2600601829.md`): cờ giải 0 / 134. Khoa nói TRỰC TIẾP với phiên `session_011tAj4Q9CzD2smDQYiFUAJK` (KHÔNG đóng phiên này, Khoa đang dùng): "làm 2" (C chấm cả bản sao BĐK, đời không ghi → cần xác nhận; đã nhắn phiên C), "làm 3" (bước chấm ghi số NCC khác qua bản chuẩn, cần xác nhận — phiên đó đang làm), bổ sung tờ hãng động cơ giao Codex + Gemini; PR bộ nhớ #1337 của phiên đó. Câu 4 (cột "CIL.") Khoa đã duyệt → PR #1340; câu 1 (bấm Gợi ý lại) chưa rõ.
- 15:25–16:00Z các phiên dừng (nghi hết hạn mức 5 giờ), chạy lại 16:00Z.
Lịch dò: send_later 30 phút. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã (336 mục: High 98 / Medium 171 / Low 67): kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5.
- Codex + Gemini tìm datasheet HÃNG còn thiếu (Khoa 07/12: động cơ + BĐK + đầu phát): khuôn `dau-vao/datasheet-dong-co/GIAO-VIEC.md`; danh sách động cơ do phiên điều tra lập (sau đo #1340), BĐK + đầu phát `session_011tAj4MroCynfAyHwiLt2HT`. Có danh sách → điều phối khởi động Codex / Gemini TRÊN MÁY. Tải: trực tiếp trước, bị chặn / JS → Firecrawl khoá 1, 402 → khoá 2 (luật sẵn có `suppliers/firecrawl.mjs`).
- B4 gom tên chung "Tên khác" (Khoa 07/12 ok): GIAO SAU khi việc C ra bản đầu, ưu tiên tên HSMT hay đòi.
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN

Khoa 07/12 ~16:25Z đi ngủ: điều phối CHỦ ĐỘNG làm hết việc còn lại (mục tiêu: Gợi ý cấu hình chuẩn theo datasheet chuẩn), merge PR đạt khuôn; câu cần Khoa chốt gom ở đây, sáng 08/12 Khoa chốt.

- (trống) — 07/12: 12 dải bộ kiểm Khoa CHỐT; googol đã quyết 24/11. Bộ nhớ 07/12 đã lên GitHub (#1341 = 0d94d1d6).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
