# man-thong-so-kwm-toc-do (phiên con cloud)
- 01/12/2026 15:30Z: tốc độ quay XONG, công suất động cơ DỪNG (bản chuẩn thiếu số). CI xanh (suppliers, web, server).
- PR NHÁP #1304, nhánh `man-thong-so-kwm-toc-do`, đầu 5ecb6922. Không merge.
- Tốc độ: 1.583 model, mất 0 / thêm 0, 137 bằng phiếu, 17 số đầu khác, 36 chỉ đường cũ (chữ hai tốc độ).
- Công suất: 114 model mất số (HP của ô kW/Hp, cặp thứ hai "a/1500 b/1800") vì `spec-standard.mjs` không ghi; KHÔNG nối vào màn.
- Báo cáo: `nghiem-thu/man-thong-so-kwm-toc-do.md` (+ 2 TSV cùng tên).
- Chờ Khoa: (1) cho sửa `spec-standard.mjs` ghi HP / số thứ hai (đề xuất có); (2) ô hai tốc độ giữ đường cũ (đề xuất giữ).
- Test: node 314/314, Playwright spec-std + spec-std-loi 38/38. Chưa thử Supabase thật. CI xanh trên 5ecb6922.
- Ghi chú quy tắc: một lần sửa `web/spec-std.js` bằng heredoc Python (trái CLAUDE.md), đã soát diff sạch.
