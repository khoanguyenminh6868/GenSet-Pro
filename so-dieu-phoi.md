# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (07/12/2026 14:30Z UTC)

main = 389a5d2a (07/12 merge: #1320, #1323, #1322, #1326, #1327 bộ nhớ, #1319, #1332 (Khoa tự merge), #1335 nhãn nhóm BĐK). Publish 9210f6b1 thành công; kiểm sau 389a5d2a.

PR MỞ (phiên cloud):
- #1324 ctl-sheet-facts (6ab8c04a): soát lần 2 ĐẠT; chờ đo 24 `session_011tAj4PRvnTmfniAV8J2Eba` → tự đếm TSV → merge + publish → PR nhỏ 6 cặp phím gắn nhầm (1006:293–296 → HGM9620, 1007:196/198 → HGM7120N) + PR bỏ ngoại lệ woodward #1321 (Khoa ok) → tờ DSE hai cột 6010/20, 4610/20, 7210/20 (Khoa ok).
- #1330 modelFacts bỏ NCC incomplete: đo cờ 0 / 1 = 0 đổi; soát `session_011tAj4RuRKESTjWvi5ziaxq` → merge TRƯỚC #1329 + publish.
- #1329 cờ GENBID_STD_ENGINE mặc định BẬT: `session_011tAj4NWdHT8kH2dMjUfQPf` còn đo cờ tắt → tự đếm → soát → merge sau #1330 → update-bot máy Windows.
- #1333 changchai n2002: `session_011tAj4PZpYXznP3pCp6h95Q` gán tên tổ máy theo kVA (Khoa 07/12 "gán ngoại lệ cho ca này") + đo lại → soát → merge.
- #1336 GC400 (gốc trước #1326): soát `session_011tAj4SYQJr5QqHWJzrPMeG`; cần gộp main thì giao phiên cloud.
- C chấm BĐK HSMT: `session_011tAj4RV2P3Gjg37EYhSqFK` theo `nghiem-thu/ctl-hsmt-de-xuat.md` → PR + đo → soát.
- Điều tra IB2600601829 nhiều điểm "chưa rõ" + cờ có cải thiện không (Khoa hỏi 07/12): `session_011tAj4Q9CzD2smDQYiFUAJK` chỉ đọc → trả lời Khoa.

CHƯA GIAO (nhỏ, không chặn): VARIANT_WORD thiếu SMS / Ethernet / RS232 / GPS (nhận xét soát #1326).

Lịch dò: send_later 30 phút. Khi đo về: tự đếm TSV, giải thích mọi dòng top 30.

## VIỆC MỞ KHÁC

- (01/12, chờ Khoa) Codex review toàn mã (336 mục: High 98 / Medium 171 / Low 67): kế hoạch `genbid-work\codex\review-2026-11-27\KE-HOACH-SUA.md` (máy KhoaMiniPC); chờ Khoa bảo "sửa" + 4 câu ở mục 5.
- B4 gom 282 tên chung (Khoa 03/12 để phiên sau; B3 HGM410 / 9610 / 7120N đã vào #1324).
- Rà dòng nghi sai hằng tuần: tác vụ hẹn giờ `trig_01Q8pWKuYdirxeYLaitqPENJ` (thứ Hai 07:43 VN, chỉ đọc, báo Khoa).
- Đo top 30 trên cloud: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`, phiên con `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2`. Chi tiết: bản lưu, mục "Ghi chú vận hành".
- Đừng gọi `Test-GenBidBotGit.ps1` trực tiếp (treo chờ stdin); dùng `Backup-GenBidBot.ps1 -Check`.

## CẦN XÁC NHẬN

- 12 dải "cần Khoa xem" của bộ kiểm (`nghiem-thu/spec-value-check.md` mục 7, 24/11): đã giải thích lại 07/12, chờ Khoa. (googol 11 khối lượng: Khoa ĐÃ quyết 24/11 — `unsurespec`, giữ hiện + cờ chưa xác nhận; xem `gia-tri-sai.md`.)

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
