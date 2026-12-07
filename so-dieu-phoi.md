# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/.

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 12:45Z UTC)

main = 0f4da3f5 (vừa merge #1320 = 2aef679f, #1323 = 0f4da3f5; #1325 phiên khác = df3271fd). Supplier publish trên dea3adde: thành công; sau 0f4da3f5 kiểm lần dò sau.

PR MỞ:
- #1322 chưa chuẩn 43: soát ĐẠT, đo 22 = 0 đổi (tự đếm khớp). Đã update-branch sau #1320 → CI xanh → merge.
- #1319 (màn BĐK web, đầu 97b27e24): soát lần 2 `session_011tAj4MnSm7KsnNNgSyez4k` → đạt thì update-branch + merge + Supplier publish → PR nhãn nhóm "Thông số bộ điều khiển" → C chấm BĐK HSMT (`nghiem-thu/ctl-hsmt-de-xuat.md`).
- #1324 ctl-sheet-facts (d9b8da10): soát `session_011tAj4RmDT8C41vityAvu2Z` + đo 23 `session_011tAj4Q7jSDjpmcGhs6XQ2b` → merge + Supplier publish.
- #1326 bộ đọc D (64a59642): phiên làm `session_011tAj4Qtw1zWDmethEJzQgn` đang sửa 1 dòng suppliers/CLAUDE.md (đã cho phép); soát `session_011tAj4No9CqJkHzU5hX3KXo` → merge + Supplier publish. GC400 (Khoa 07/12 ok làm trên máy): phiên máy `session_011tAj4QmbVaeK57gWGNZdWC` → PR nháp → soát. Khoa 07/12: tờ DSE hai cột = OK mở việc riêng (chưa giao). Khoa 07/12 OK: cờ GENBID_STD_ENGINE mặc định BẬT trong mã (=0 tắt) → `session_011tAj4NWdHT8kH2dMjUfQPf` (PR + đo top 30 tắt↔bật) → soát → merge → update-bot máy; OK bỏ ngoại lệ woodward #1321 sau khi #1324 merge (chưa giao). Đề xuất A (Khoa 07/12 ok): modelFacts bỏ NCC incomplete → `session_011tAj4NQh6SJzuJWaJaygQs` (PR + đo) → soát → merge; nên merge TRƯỚC PR cờ mặc định bật.

Hàng chờ: sau #1322 → giao PR changchai n2002 công suất + model tổ máy lệch cột. #1323 đã merge → báo Khoa bật cờ GENBID_STD_ENGINE (đặt biến Vercel, thử thật) + câu soát-1323: lọc incomplete ở modelFacts (đề xuất A, PR riêng). Câu ctl-sheet-facts chờ Khoa: tờ DSE hai cột (6010/20, 4610/20, 7210/20) việc riêng? bỏ ngoại lệ woodward của #1321 ở PR dọn?

DỌN BỘ NHỚ xong: PR #1327 (nhánh `don-bo-nho`, worktree `wt-don-bo-nho`; 226,9 → 115,1 KB; đã thêm quyết định 07/12 commit 8b6237fc). CI xanh → ready + merge → gỡ worktree. Bản gốc: `genbid-work\luu-tru\memory-2026-12-07\` + `nghiem-thu/quyet-dinh-khoa-goc-2026-12-07.md`. Khoa 07/12 đã trả lời fixspec (≥ 2, tờ hãng không tính; ghi bộ nhớ b2632f0a) và bỏ ghi chú quy-tac-luong (đúng). cgm-italia rời G7: Khoa 07/12 giữ như cũ, ĐÓNG. Vai trò tờ hãng trong fixspec: đã giải thích, chờ Khoa xác nhận cách hiểu.

Việc để sau (Khoa): B4 gom 282 tên chung (#1319 xử lý một phần).

Lịch dò: send_later 30 phút. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã xong (336 mục: High 98 / Medium 171 / Low 67): kế hoạch sửa `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5 của tệp đó.
- (03/12) Bộ đọc B "3, 4 note làm phiên sau" (Khoa 03/12 03:05Z): chưa giao, làm sau bộ đọc B / config-bot, không đo top 30. Chi tiết trong bản lưu (dòng 03/12 02:55Z).
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>` trong phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2` (GenSet-Cloud); máy N100 chạy tối đa 2 tiến trình đo cùng lúc. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN (không chắc còn mở hay đã khép; dò bằng `gh pr view` / git log rồi xoá hoặc chuyển)

- #1174 (bước 4 PR A: +8 loại thông số động cơ, tỉ số nén đổi): 30/11 "CHỜ KHOA QUYẾT, chưa merge"; không thấy kết cục trong sổ.
- #1026 (tách `^`, Khoa chọn M, 21/11), #1073 (Khoa 23/11 chọn phương án B) và #1087 (tách ô hai mã, PR 2): tạm dừng 22/11, 23/11 Khoa bảo làm tiếp; không thấy kết cục trong sổ.
- Dọn ~400 nhánh remote chưa kiểm + ~95 nhánh đã merge + worktree cũ (Khoa chưa trả lời 30/11; 25/11 đã gỡ 15 worktree).
- Còn nhỏ 24–25/11 không còn Khoa duyệt: IB2600603983 mảnh lặp AMF (đã xác định không lặp, đã đóng); mecca `merge-specs` / `specs-dung-lai` #1220 (đo lượt 7: không thấy kết cục).
- 12 dải "cần Khoa xem" của bộ kiểm (trình từ trước 25/11); 11 khối lượng googol (động cơ hay tổ máy).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".