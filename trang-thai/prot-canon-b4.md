# prot-canon-b4 (phiên con, B4 câu 2 a–d + câu 1)
- 2026-12-08 ~01:00Z: XONG, chờ điều phối. PR NHÁP #1353 (nhánh claude/prot-canon-b4-1796689037, commit đầu nhánh 7ee14646). KHÔNG merge.
- Làm: PROT_CANON +11 id (5 ý câu 2 a–d, regex = đúng 44 tên tsv; 6 ý Q8 câu 1, id/regex y ENGINE_SRC, ENGINE_SRC của ctl-req.mjs nay đọc lại từ PROT_CANON).
- Bằng chứng (ở thân PR): test spec-std-ctl + ctl-req 33/33; web spec-std-bdk / cot-thong-so-bdk / spec-std 30/30; check-all main↔nhánh GIỐNG HỆT từng byte (0 lá đổi); compare-ctl thiếu 0 / thừa 0, "Tên khác" 957 → 474; showdiff chỉ đổi đúng 11 tên.
- Câu Khoa cần xác nhận: câu 1 làm theo TIN điều phối (brief gốc ghi chưa duyệt) — xin Khoa xác nhận.
- Sau merge: ĐĂNG LẠI bản chuẩn (dấu readers; web/spec-std.js đổi).
- Ghi chú quy trình: có dùng heredoc python / sed để sửa test trái PHIEN-CON (nội dung đã kiểm qua test).
