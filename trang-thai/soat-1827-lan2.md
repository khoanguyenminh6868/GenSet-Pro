# soat-1827-lan2 (cập nhật 2026-12-16 17:30Z) — XONG
- #1827 (ncc-5-bdk, SHA `3141a3be727074b07ecd6f75b847bd8c531113d4`, gốc main `bd607e37`, mergeable clean): **ĐẠT**.
- 160 dòng .tsv lần 1: 154 false, 6 true (5 model: IG-NTC-BB, HGM6110N, HGM6110U, InteliDrive DCU Marine, DST4602Evolution) đều ghi đúng model.
- Quét 295 model × 227.400 dòng bảng: 0 cặp mới so với bản cũ, 0 ca nhận nhầm kiểu cũ; mất 1.535 cặp (571 là dòng ghi đúng chữ nhưng catalog.js không đọc).
- configmatch 88 cấu hình: 0 đổi thứ tự, 0 quá 5 NCC (dữ liệu lưu tối đa 3 NCC), lũy đẳng 88/88. Top 30 1.129 lượt: giống từng byte (đo lại).
- CI xanh đủ trên đúng SHA (suppliers, web, khong-cat-chu, to-may-loc, server; Supabase Preview skipped).
- Báo cáo: `nghiem-thu/soat-1827-lan2.md` (+ `.tsv`, `-configmatch.tsv`, `-mat.tsv`).
- Câu chờ Khoa: `cau-hoi/soat-1827-lan2.md` C1 (không chặn merge). Không sửa PR, không merge.
- Bị chặn: không.
