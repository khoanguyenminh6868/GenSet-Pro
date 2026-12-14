Script tự viết của phiên soát #1686 (không dùng script của tác giả). Chạy từ thư mục có `before.json` / `after.json` / `src/<n>.md`
(koten-power.json trước = main 82c07c3d, sau = nhánh 840f96eb; `src/` = sources/koten-power/<n>.md của nhánh):
- chk1: 35 dòng mới n4016–4024, từng ô ↔ chữ OCR từng lượt (A / B / D).   chk3: in dòng OCR từng lượt để soát 6/8/B, 0/O, 1/I/l, dấu chấm.
- chk4 + chk11 + chk10: 243 ô thêm vào 91 dòng cũ: đúng dòng (4 số công suất + mã động cơ CHÍNH XÁC ≥ 2 lượt), đúng cột, ô cũ y nguyên.
- chk5: kiểm chéo xi lanh / dung tích / điều tốc với NCC khác + vật lý (kW ≈ 0,8 kVA, standby ≥ prime, số trong mã = kVA, tần số = đuôi mã).
- chk6: so trước ↔ sau THEO NỘI DUNG mọi NCC (bản ghi fromSupplier + dòng bảng thô).   chk7 / chk8: koten theo trường; ô thêm chỉ THÊM khoá cyl / disp / gov.
- chk9: dòng mới trùng tên mã với bản ghi koten đã có.   topcmp: top 30 main ↔ main + PR, xếp nguyên nhân từng dòng vào / ra.
- fixconf: gỡ xung đột suppliers/CLAUDE.md khi gộp thử PR vào main f7b34c49 (giữ cả hai dòng).
