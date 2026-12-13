# Tổ máy: datasheet bộ điều khiển (PR A) + hiện ngay (PR B) — phiên con to-may-tai-san, 13/12/2026

## Tóm tắt (30 dòng đầu cố định)
- PR A #1631 (nháp, nhánh `to-may-bdk`, đầu 2d9ead92): khối "Thông số bộ điều khiển" của chi tiết tổ máy đi từ model
  `controllersIn` nhận ra trong ô nguồn → doc theo `GenbidSpecStd.ctlDocsOf` (đúng khoá có số, MK2/MK3, rồi đời `GENERATION`).
  Dòng có ghi BĐK ra được doc: 69 → 1.105 / 1.296 (soát hết 1.296 dòng = 1.357 cặp dòng × model, bảng `to-may-tai-san.tsv`).
- `GENERATION` chuyển NGUYÊN VĂN từ `suppliers/config-bot.mjs` sang `web/spec-std.js` (config-bot đọc `STD.GENERATION`): một bản
  cho bot và trang, hành vi bot y cũ (suppliers 3.046 / 3.048 xanh, 0 lỗi).
- Đời NCC không ghi: 953 cặp (DSE6120 → DSE6120 MKIII 26 trường; DSE7320 → DSE7320 MKII 29; HGM6120 → HGM6120N 18;
  HGM6110 → HGM6110N 17; AMF25 → InteliLite 4 AMF25 21) — tiêu đề "Datasheet của <đời>" + "không ghi đời … cần hỏi lại NCC".
  Nhiều đời có số: 0 ca hôm nay (mã đã có: liệt kê gập, không tự chọn).
- Không nhận ra / chỉ hãng: 191 ô (RUIFEN6120 156, FG100 23, Mebay 6120 12) → chữ nguồn + "chưa có datasheet trong hệ thống".
- Ô hai bộ: 60 (HGM6110/DSE7320 53, DSE7320 / SmartGen 5, …) → "một trong hai bộ điều khiển, theo nguồn" + hai khối.
- PR B: xem phần "PR B" bên dưới (đang làm).

## Câu cần Khoa quyết (kèm đề xuất)
1. "DSE7320 / EMCP4.4" (jiuan-power, 1 dòng): EMCP 4.4 (Caterpillar) chưa có trong `CONTROLLERS` nên chỉ hiện DSE7320.
   Đề xuất: để nguyên (thêm hãng BĐK là việc bộ đọc riêng, cần tờ hãng).
2. RUIFEN6120 (156 dòng eastern-lion-fuan), FG100 (23 dòng voltgent): không phải model hãng nào trong hệ thống. Đề xuất: giữ câu
   "chưa nhận ra model bộ điều khiển; chưa có datasheet", không đoán là SmartGen HGM6120.
3. Sau khi #1584 vào main: `ctlNameApply` có thể gọi `GenbidSpecStd.ctlDocsOf` thay khối chọn doc của nó (cùng thứ tự luật).
   Đề xuất: làm ở PR soát sau, không gộp vào PR này.

## Chi tiết PR A
- Mã: `web/to-may.js` `ctlOf` thêm `models` (brand, model, key) và `brands` (hãng không model) — CÙNG kết quả `controllersIn`
  mà ô lọc dùng. `web/index.html` `gsCtlHtml` / `gsCtlModelHtml`: tải SONG SONG mọi khoá có thể là doc của model
  (`ctlDocCandidates`: khoá, MKII/MKIII, đời GENERATION có trong danh mục), rồi chọn bằng `ctlDocsOf`. Doc của NCC vừa sửa / khác
  mã đọc / đang đăng → câu lý do, không số (gsPartCheck). Vẽ số bằng `catStdCtlHtml`.
- Bảng: `nghiem-thu/to-may-tai-san.tsv` — cột ncc, model tổ máy, chữ nguồn, model nhận ra, doc hiện, đời NCC không ghi,
  số trường, doc trước (cách cũ), số trường trước.
- Test: `web/test/to-may-bdk.spec.mjs` (6 ca, máy tính + 390 px), tab-to-may / to-may-tach-dong-co xanh, static xanh.
