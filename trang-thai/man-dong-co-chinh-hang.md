# man-dong-co-chinh-hang — 2026-12-14 17:20 UTC
- Xong #1704: Thông số động cơ (Danh mục) số hãng in đậm / "Số liệu từ Nhà Cung Cấp" gập, cả đường cũ lẫn bản chuẩn; C2 Khoa (OWN_ENGINE: model chưa rõ hãng chỉ tính khi có căn cứ tự sản xuất; giữ 32, bỏ 22 = cameo 17 + hanma 5).
- PR #1704 (nháp, base main), nhánh `feat/man-dong-co-chinh-hang`, SHA CUỐI 6b5c42f83c257c6cc77596e13251c76e24e1e47d. CI 5/5 xanh trên SHA này (web, suppliers, api, server, Vercel). ĐÃ MERGE 17:34 UTC (không phải phiên này merge). Sau merge phải đăng lại bản chuẩn (dấu readers) thì màn mới hiện cách mới.
- Đo sau C2: 6.952 động cơ, 607 có số hãng, 6.341 không; 33.063 dòng, mất 0, không tách 0; top 30 không đổi (config-bot không đọc `makers`).
- Báo cáo `nghiem-thu/man-dong-co-chinh-hang.md` (+ .tsv, -c2.tsv, -kwm.tsv, -don-vi.tsv, ảnh). Sau merge: đăng lại bản chuẩn.
- C1, C4, C5 (Khoa duyệt) CHƯA làm: context phiên quá 45 % → bàn giao `nghiem-thu/man-dong-co-ban-giao.md`, CẦN PHIÊN MỚI.
- Câu chờ Khoa: C3 (ô lọc theo số hãng) còn mở. Bị chặn: không gửi được tin cho điều phối (phiên điều phối chạy trên máy Khoa, phiên cloud này không có quyền) — chỉ ghi tệp.
