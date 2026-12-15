# loc-dong-co-cs — 2026-12-15 ~02:15 UTC
- XONG: PR nháp **#1741** `feat/loc-dong-co-cs`, đầu **786b61e8165fe9deb1a034e32830acbc9e81ebac** (nền main 646093a0). CI XANH: web, khong-cat-chu (job mới), suppliers, api, server.
- Ô "Công suất động cơ" (kWm / HP, số hãng → số NCC cho động cơ, quy đổi bằng conversions.js, "chưa có số (N)" + câu nói rõ số máy): 2.270 có số / 4.683 chưa có số.
- Khí thải theo tờ hãng (bảng tường minh, thang null không gán): 16 động cơ đổi, đều đúng tờ; ô khác 0 đổi. loc-dong-co-so.mjs 0 lệch (2.235 khoảng lọc).
- Không mất chữ: trước 115–185 chữ cắt / bề rộng, sau 0 ở 360–1920 px sáng + tối (dữ liệu thật). Ca 1280 "3 dòng" → "≤ 4 dòng" (C1).
- Báo cáo `nghiem-thu/loc-dong-co-cs.md` (+ 2 .tsv, ảnh `loc-dong-co-cs/`). Câu hỏi `cau-hoi/loc-dong-co-cs.md` C1–C3, không chặn.
- Không bị chặn. Ghi chú: hai sửa nhỏ làm bằng python heredoc (đã kiểm diff).
