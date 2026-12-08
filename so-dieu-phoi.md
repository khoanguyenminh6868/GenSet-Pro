# Sổ điều phối GenSet-Pro

Phiên điều phối đọc tệp này đầu phiên, cập nhật sau mỗi cổng duyệt. CHỈ ghi việc đang mở. Việc khép thì xoá dòng ở đây và thêm MỘT dòng (ngày, việc, PR, tệp nghiệm thu) vào cuối `so-dieu-phoi-da-khep.md`; số đo và chi tiết nằm trong `nghiem-thu\`. Quyết định của Khoa ghi vào bộ nhớ, bẫy code ghi vào `CLAUDE.md` của repo. Giữ tệp dưới ~5 KB. Không chèn nhật ký mỗi lần dò; chỉ SỬA mục TRẠNG THÁI HIỆN TẠI (thay, không cộng dồn); chi tiết lần dò ghi trong trang-thai/ hoặc nghiem-thu/. Sửa bằng Edit / Write cả tệp, không ghép mảng dòng bằng script (07/12 từng làm lặp nội dung).

Dọn 07/12/2026 (317 KB → ~5 KB). Bản cũ nguyên văn: `luu-tru/so-dieu-phoi-2026-12-07.md`. Chi tiết việc mở cũ (17/11): `chi-tiet-viec-mo.md`.

## TRẠNG THÁI HIỆN TẠI (08/12/2026 06:00Z UTC)

main = d7a86039 (08/12 đã merge: #1349, #1351, #1353, #1355, #1361 + bộ nhớ #1348 #1350 #1352 #1354 #1358–#1360 #1363 #1364). Publish d7a86039 xanh. Cờ: GENBID_STD_ENGINE bật, GENBID_STD_CTL BẬT (#1351). Bot máy KHOAMINIPC TẮT (Khoa dùng sandbox, đừng hỏi bật). Hạn mức tuần Claude gần chạm.

PR mở / phiên đang chạy:
- #1356 + #1357 nạp tờ hãng (phiên MÁY `session_011tAj4RimNHm6qYPFjuBBpH`): #1356 đã sửa L1–L3 (69e5058e, top 30 0 đổi), đang truy 3/21 check-all → xong giao soát phần sửa → merge #1356, rồi #1357 (L4 đã sửa) rebase → merge. Sau đó PR 3 (agy lô 2 158 tờ + Codex lô 2 30) và PR 4 (agy lô 3 328 tờ).
- #1362 Gợi ý PR 1 dựng cấu hình ghép (cờ GENBID_COMPOSED tắt; tác giả `session_011tAj4PeETwq3cVVD3auC8H`): soát `session_011tAj4NTiR84xWXZWt3U2qK` → soat-1362.md. Đạt → merge, tác giả làm PR 2 (danh sách 8, trần mềm, số ghép động), 3 (bỏ ctlTwin / ctlLowTwin → ghi chú / makerAltFix khỏi check), 4 (web). Đo thời gian lượt 2–3 gói trên máy Khoa khi bật cờ.
- #1361 N1–N3 PR nhỏ (tác giả `session_011tAj4Pnvbif2LqfhWos22f`): bore HD Hyundai mất mm, dropspec phases S1L2-R1 gfe-power, lọc engPrime / engStandby.
- Gán hãng 1.404 động cơ + 2.312 đầu phát "(chưa rõ hãng)" (`session_011tAj4P6nMT1z2TS7p8Ldxb`, chỉ theo bằng chứng) → nghiem-thu/gan-hang.md + dau-vao/datasheet-dong-co/danh-sach-gan-hang.tsv → lô tìm tờ tiếp.
- agy lô 4 (genbid-work\agy\datasheet-lo4, 3.155 model tìm lại TỪNG model): chạy nền từ phiên điều phối bằng `genbid-work\agy\Invoke-AgyRetry.ps1 -Dir <lô>` (hạn mức theo từng model, tự đổi model / chờ). Dừng thì chạy lại lệnh (Khoa cho phép điều phối tự chạy agy). Xong → giao phiên máy kiểm + nạp.

Tờ hãng tìm 08/12 (genbid-work\datasheet-hang\): Codex lô 1 207 + lô 2 30; agy lô 1 54, lô 2 158, lô 3 328. Danh sách gốc: dau-vao/datasheet-dong-co/ (GIAO-VIEC.md). Chặn: cummins.com, perkins.com, regalrexnord.com, yangdong.net 403; comap productfile 401; sdec.com.cn, shmgec.com không kết nối; petersonpower.com 403.

Lịch dò: send_later 45 phút.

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
- Codex review 336 mục (01/12).
- Bấm Gợi ý lại IB2600601829 (Khoa tự làm).

## Khoa đã bảo BỎ (đừng đề xuất lại)

Danh sách đầy đủ trong bản lưu (mục cùng tên). Gần nhất: tab "Giá trị nghi sai" chưa làm (03/12, xử lý case by case); bấm Gợi ý lại IB2600603983; Powerpack TR lọt top; nối tổ máy không mã động cơ vào Gợi ý; chữ HSMT trên nhánh dieu-phoi "Giữ nguyên".
