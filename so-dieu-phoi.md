# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 15:00Z UTC)

main = fd86da63 (07/12 merge thêm #1324 fd86da63; trước đó #1335 389a5d2a). Publish 389a5d2a thành công; kiểm sau fd86da63.

PR MỞ (phiên cloud):
- #1330 modelFacts bỏ NCC incomplete: soát KHÔNG ĐẠT vì sót S1 (cờ bật, dung tích bore × stroke) → phiên tác giả `session_011tAj4NQh6SJzuJWaJaygQs` sửa + đo cờ 1 → soát lại → merge TRƯỚC #1329.
- #1329 cờ mặc định BẬT: `session_011tAj4NWdHT8kH2dMjUfQPf` (kiểm đo cờ tắt xong chưa) → tự đếm → soát → merge sau #1330 → update-bot máy.
- #1333 changchai n2002 (9110a5d1; đo top 30 0 đổi, all 83 ra, 100 % changchai n2002): soát `session_011tAj4Nhhny3uDPxRDMLAgC` → merge.
- #1336 GC400: dữ liệu ĐẠT, test bdk-bo-doc-d.test.mjs:77 hỏng sau gộp → `session_011tAj4My1WinS7KcbpedpRW` gộp main + sửa test → merge.
- Dọn BĐK sau #1324 (6 cặp phím, VARIANT_WORD, bỏ ngoại lệ woodward): `session_011tAj4Mqxr8ZuCiKA6Va3Mv` → PR → soát.
- C chấm BĐK HSMT: `session_011tAj4RV2P3Gjg37EYhSqFK` → PR + đo → soát. Sau bản đầu → B4.
- Tờ DSE hai cột (Khoa ok): giao sau PR dọn BĐK.
- Điều tra IB2600601829 XONG (`nghiem-thu/dieu-tra-IB2600601829.md`): cờ giải 0 / 134. Khoa nói TRỰC TIẾP với phiên `session_011tAj4Q9CzD2smDQYiFUAJK` (KHÔNG đóng phiên này, Khoa đang dùng): "làm 2" (C chấm cả bản sao BĐK, đời không ghi → cần xác nhận; đã nhắn phiên C), "làm 3" (bước chấm ghi số NCC khác qua bản chuẩn, cần xác nhận — phiên đó đang làm), bổ sung tờ hãng động cơ giao Codex + Gemini; PR bộ nhớ #1337 của phiên đó. Câu 1 (bấm Gợi ý lại) và 4 (bộ đọc cột "CIL.") chưa rõ Khoa đã trả lời chưa.
- 15:25–16:00Z các phiên dừng (nghi hết hạn mức 5 giờ), chạy lại 16:00Z.
Lịch dò: send_later 30 phút. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã (336 mục: High 98 / Medium 171 / Low 67): kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5.
- B4 gom tên chung "Tên khác" (Khoa 07/12 ok): GIAO SAU khi việc C ra bản đầu, ưu tiên tên HSMT hay đòi.
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN

- (trống) — 07/12: 12 dải bộ kiểm Khoa CHỐT; googol đã quyết 24/11. Bộ nhớ sửa 07/12 (12 dải, B4) CHƯA Backup → gộp PR bộ nhớ cuối đợt.

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
