# man-dong-co-3 — 2026-12-14 ~18:45 UTC
- Bước 1 XONG: #1709 đầu **19297c7c**, #1710 đầu **c8e0e318** (gộp main 4ba7e1f1 / #1709); CI cả hai xanh. Đo main ↔ #1710: số hãng đổi ngoài đơn vị 0, số mất 0 ngoài các đổi đã giải thích của #1709.
- Bước 2 XONG: PR nháp **#1721** `feat/man-dong-co-3` (chồng #1710), đầu **4acb7ccb**; CI XANH (web, api, server, suppliers; Supabase Preview bỏ qua).
- Ô lọc theo số hãng: 122 động cơ đổi khoá, loc-dong-co-so 0 lệch; 189/189 dòng tờ hãng hiện số của tờ; tab Tổ máy 0 mục mất; makers rỗng = chưa tách.
- Lưu ý vận hành: kho máy đổi khoá sync-v3 → mỗi máy đồng bộ lại ~20 MB một lần; doc động cơ API +2 MB tổng.
- Báo cáo `nghiem-thu/man-dong-co-3.md` (+ 3 .tsv, ảnh `man-dong-co-3/`). Câu hỏi `cau-hoi/man-dong-co-3.md` C1–C3 (không chặn).
- Merge: #1709 → #1710 → #1721. Không bị chặn.
- 2026-12-14 ~21:50 UTC (phiên so-hang-con-thieu tiếp nhận): gộp origin/main ae8f32d2 (#1710 squash 88f5b2da, #1698, #1711, #1724) vào #1721 → đầu **fe4d81e0**. Một xung đột `web/index.html` (dòng `specStdMk[part]`): giữ `specStdMkMap` của #1721 (thêm `sheet`). Diff #1721 ↔ main = đúng diff riêng của 4acb7ccb (cùng tệp, cùng dòng). Test: suppliers 3.452/3.452, api 239, static + spec-norm + loc-dong-co 277, Playwright liên quan 116/116. CI fe4d81e0 XANH (suppliers, web, api, server). PR mergeable "clean". NGỪNG đẩy nhánh này — chờ điều phối mở soát.
