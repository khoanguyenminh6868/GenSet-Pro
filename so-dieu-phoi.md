# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/.

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 12:10Z UTC)

main = dea3adde (#1321 đã merge; Supplier publish trên dea3adde kiểm lần dò sau).

PR MỞ:
- #1319 (màn BĐK web): đang sửa, `session_011tAj4QdCyinyQVTu7FDHB2` → soát lại cloud → merge + Supplier publish → PR nhỏ đổi nhãn nhóm "Thông số bộ điều khiển" → C chấm BĐK HSMT theo `nghiem-thu/ctl-hsmt-de-xuat.md`.
- #1320 K2: soát ĐẠT, chờ đo 21 `session_011tAj4Pyw8mw46po8RAJpB2`.
- #1322 chưa chuẩn 43: soát ĐẠT, chờ đo 22 `session_011tAj4R7a39fyPg1qRTw61W`. #1320 và #1322 cùng `catalog.js`: merge một, PR kia update-branch + CI.
- #1323 cổng bỏ NCC incomplete (4cbe783f; chỉ `std-engine.mjs`, cờ tắt không đổi): soát `session_011tAj4P7Lr7bKPaJPaGcA8V`; đạt → merge → báo Khoa bật cờ GENBID_STD_ENGINE (đặt biến Vercel, thử thật; N1 Khoa đã chấp nhận).

- #1325 (gỡ lớp bọc phân tích, sửa `genbid-sync.js` + config-bot + bộ nhớ): của PHIÊN KHÁC (worktree `wt-unwrap-analysis`), không phải điều phối; Stop hook báo genbid-sync.js khác main tới khi #1325 merge.

Phiên đang làm PR: ctl-sheet-facts `session_011tAj4QeufAsSxwzGCqQRSJ` (EASYGEN3200 + HGM410/9610/7120N → soát + ĐO TOP 30); bộ đọc D `session_011tAj4Qtw1zWDmethEJzQgn` (luật chú thích BLOCK/SAFETY/WARNING + HGM9420LT + GC315 + loại cellular_sms LT + tìm GC400 → soát).

Hàng chờ sau merge: sau #1320 + #1322 → PR changchai n2002 công suất + model tổ máy lệch cột; sau #1319 → PR nhãn nhóm rồi C chấm BĐK HSMT; sau #1323 → bật cờ.

Repo đã PRIVATE 07/12 (Khoa). DỌN BỘ NHỚ (Khoa 07/12 duyệt theo báo cáo rà của sub agent: gộp luật trùng, xoá mục cũ / đã trả lời, chuyển trạng thái / số đo / bẫy code ra khỏi bộ nhớ, tách dòng dài; 217 → ~100–115 KB): CHỜ #1325 (phiên khác, sửa cả bộ nhớ) merge → sub agent trên máy làm từng tệp trong worktree từ origin/main, Backup sau mỗi tệp; gộp luôn vào PR bộ nhớ cuối đợt.

Việc để sau (Khoa): B4 gom 282 tên chung (#1319 xử lý một phần). PR bộ nhớ cuối đợt: CHƯA làm (Backup trong worktree từ origin/main mới nhất).

Lịch dò: send_later 12:38Z. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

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