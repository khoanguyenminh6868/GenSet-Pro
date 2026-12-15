# may-tau-phan-loai (phiên con) — 2026-12-15T17:00Z
- Đang làm: sửa theo soát độc lập #1779 (điều phối 15:44Z). Đã xong 1–3, 5 phần PR body chờ số top 30:
  1. `checkNewConfigs` nhận tên gói (`io.bidName`, `mergeFindIntoConfig` truyền / đọc `configreq`), test hành vi + dò mọi lời gọi `hintsOf`.
  2. Trang sót gắn tàu: wartsila n101, tongchai-nantong n2001 / n2002, jichai n101 / n102; thêm khi soát lại C4: hnd-henan n101 (10 dòng bảng 船用主机 / 船用电站, bảng 陆用 giữ máy phát điện), zichai n106 (0 bản ghi). Còn giữ máy phát điện: huayuan n120, marathon n1001, kingway n124, interpower n2001.
  3. Bỏ rise-power n128.
  4. `MARINE_HSMT` thêm "chuyên dùng cho tàu thuỷ" / "sử dụng trên tàu": 19 / 990 gói (+IB2200044785, IB2300139360, IB2300165519), không gói sai thêm.
- PR A #1779 nháp, đầu cfbb7d7b (gộp main 21d9bec7); PR B #1780 nháp, đầu 36568ef4. Test suppliers toàn bộ (206d8ef5) 3.707 qua / 0 hỏng.
- So trước / sau (main 21d9bec7 ↔ cfbb7d7b): bản ghi 89.580 → 89.930, +350, 0 mất; bản ghi tàu 1.672 (1.432 động cơ + 240 đầu phát); bản chuẩn 11.521 → 11.729, 383 doc chỉ thêm `application`, 0 giá trị mất.
- Đang đo top 30 lại (main 21d9bec7 ↔ A cfbb7d7b, bidhist 12:18Z) — xong thì cập nhật nghiem-thu/may-tau-phan-loai.md, PR body (dòng 🤖 đúng mẫu), báo điều phối.
- Câu Khoa: C1 đã duyệt (`application`, điều phối 15:44Z). Bị chặn: không.
