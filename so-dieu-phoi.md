# Sổ điều phối GenSet-Pro
Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".

## TRẠNG THÁI HIỆN TẠI (07/12/2026 14:25Z UTC)

main = 389a5d2a (07/12 merge: #1320, #1323, #1322, #1326, #1327 bộ nhớ, #1319 9210f6b1, #1332 CI bỏ qua tệp hướng dẫn 83dce8ef (Khoa tự merge), #1335 nhãn nhóm BĐK 389a5d2a). Publish 9210f6b1 thành công; kiểm sau 389a5d2a.

PR MỞ (phiên cloud):
- #1324 ctl-sheet-facts (6ab8c04a): soát lần 2 ĐẠT (6 cặp phím gắn nhầm nhẹ 1006:293–296 → HGM9620, 1007:196/198 → HGM7120N: điều phối chọn merge rồi PR sửa nhỏ sau); chờ đo 24 `session_011tAj4PRvnTmfniAV8J2Eba` → tự đếm TSV → merge + publish → PR nhỏ 6 cặp phím + PR bỏ ngoại lệ woodward #1321 (Khoa ok) → tờ DSE hai cột (Khoa ok).
- #1330 modelFacts bỏ NCC incomplete: đo cờ 0 / 1 = 0 đổi (tự xem TSV khớp); soát `session_011tAj4RuRKESTjWvi5ziaxq` → merge TRƯỚC #1329 + publish (config-bot thuộc READERS).
- #1329 cờ GENBID_STD_ENGINE mặc định BẬT: `session_011tAj4NWdHT8kH2dMjUfQPf` còn đo cờ tắt → tự đếm → soát → merge sau #1330 → update-bot máy.
- #1333 changchai n2002: `session_011tAj4PZpYXznP3pCp6h95Q` đang gán tên tổ máy theo kVA (Khoa 07/12 "gán ngoại lệ cho ca này") + đo lại → soát → merge.
- #1336 GC400 (gốc 0f4da3f5, trước #1326): soát `session_011tAj4SYQJr5QqHWJzrPMeG` (gộp main thử). Phiên máy làm GC400 đã đóng lúc đang rebase / chạy test nền → nếu soát bảo cần gộp main thì giao phiên cloud gộp.
- C chấm BĐK HSMT (sau #1319 + #1335): `session_011tAj4RV2P3Gjg37EYhSqFK` theo `nghiem-thu/ctl-hsmt-de-xuat.md` → PR + đo → soát.

- Điều tra IB2600601829 nhiều điểm "chưa rõ" + cờ có cải thiện không (Khoa hỏi 07/12): `session_011tAj4Q9CzD2smDQYiFUAJK` chỉ đọc → trả lời Khoa.

Việc để sau (Khoa): B4 gom 282 tên chung (#1319 xử lý một phần).

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
# Sổ điều phối GenSet-Pro
Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".

## TRẠNG THÁI HIỆN TẠI (07/12/2026 13:55Z UTC)

main = 9210f6b1 (07/12 merge: #1320, #1323, #1322, #1326 88210c62, #1327 bộ nhớ 0617bd2d, #1319 9210f6b1). Supplier publish 88210c62 thành công; kiểm sau 9210f6b1.

PR MỞ (phiên cloud trừ khi ghi khác):
- #1324 ctl-sheet-facts (đầu 6ab8c04a, đã sửa 33 cặp): soát lần 2 `session_011tAj4Nzx7M7Ck5g5vwtJey` + đo 24 `session_011tAj4PRvnTmfniAV8J2Eba` → merge + publish → PR bỏ ngoại lệ woodward #1321 (Khoa ok) → tờ DSE hai cột việc riêng (Khoa ok).
- #1330 modelFacts bỏ NCC incomplete (Khoa ok): `session_011tAj4NQh6SJzuJWaJaygQs` đang đo (cờ 1: 0 đổi) → soát → merge TRƯỚC #1329.
- #1329 cờ GENBID_STD_ENGINE mặc định BẬT (Khoa ok): `session_011tAj4NWdHT8kH2dMjUfQPf` đang đo cờ tắt → soát → merge sau #1330 → update-bot máy.
- #1333 changchai n2002: `session_011tAj4PZpYXznP3pCp6h95Q` đang đo. Dùng nopower / dropgenset / dropspec + Khoa 07/12 "gán ngoại lệ cho ca này": GÁN tên tổ máy theo kVA (CC12M c1, CC15M/MS c2, CC20M/MS c3, CC25M c4) bằng ngoại lệ tường minh, đã nhắn phiên; đo lại trên đầu mới → soát → merge.
- #1332 CI bỏ qua PHIEN-CON.md / CLAUDE.md (Khoa ok): diff đã xem đúng; job suppliers xanh → merge.
- Nhãn nhóm "Thông số bộ điều khiển" (sau #1319): `session_011tAj4SCrKXntRN3Dzfi2co` → PR → xem → merge → C chấm BĐK HSMT (`nghiem-thu/ctl-hsmt-de-xuat.md`).
- GC400 (máy Windows, bridge): `session_011tAj4QmbVaeK57gWGNZdWC` (đã nhắn làm tiếp 13:50Z) → PR nháp → soát.

- Điều tra IB2600601829 nhiều điểm "chưa rõ" + cờ có cải thiện không (Khoa hỏi 07/12): `session_011tAj4Q9CzD2smDQYiFUAJK` chỉ đọc → trả lời Khoa.

Việc để sau (Khoa): B4 gom 282 tên chung (#1319 xử lý một phần).

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/.

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 13:20Z UTC)

main = 88210c62 (07/12 merge: #1320 2aef679f, #1323 0f4da3f5, #1322 1f6416b4, #1326 88210c62; #1325 phiên khác df3271fd). Supplier publish: kiểm sau 88210c62 (#1326 đổi bộ đọc).

PR MỞ (phiên cloud trừ khi ghi khác):
- #1319 màn BĐK web: soát lần 2 ĐẠT; đã update-branch → CI xanh → merge + publish → PR nhãn nhóm "Thông số bộ điều khiển" → C chấm BĐK HSMT (`nghiem-thu/ctl-hsmt-de-xuat.md`).
- #1324 ctl-sheet-facts: soát KHÔNG ĐẠT (22 dòng / 33 cặp của bản có lưới gắn cho HGM9610 / HGM410 / HGM6110U); phiên làm `session_011tAj4QeufAsSxwzGCqQRSJ` đang sửa + gộp main → soát lại → ĐO TOP 30 (đo 23 cũ đã dừng) → merge → PR dọn bỏ ngoại lệ woodward #1321 (Khoa ok) → tờ DSE hai cột việc riêng (Khoa ok).
- #1330 modelFacts bỏ NCC incomplete (đề xuất A, Khoa ok): `session_011tAj4NQh6SJzuJWaJaygQs` đang đo → soát → merge TRƯỚC #1329.
- #1329 cờ GENBID_STD_ENGINE mặc định BẬT (=0 tắt, Khoa ok): `session_011tAj4NWdHT8kH2dMjUfQPf` đang đo tắt↔bật → soát → merge sau #1330 → update-bot máy.
- changchai n2002 công suất + tổ máy lệch cột: `session_011tAj4PZpYXznP3pCp6h95Q` (PR + đo).
- CI bỏ qua PR chỉ sửa PHIEN-CON.md / CLAUDE.md (Khoa 07/12 ok): `session_011tAj4QK3acGwQ1f7edcu4U` → xem diff → merge.
- GC400 (máy Windows, bridge): `session_011tAj4QmbVaeK57gWGNZdWC` → PR nháp → soát.

- Điều tra IB2600601829 nhiều điểm "chưa rõ" + cờ có cải thiện không (Khoa hỏi 07/12): `session_011tAj4Q9CzD2smDQYiFUAJK` chỉ đọc → trả lời Khoa.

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
