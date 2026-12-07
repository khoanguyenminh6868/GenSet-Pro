# ctl-sheet-facts
- Cập nhật: 2026-12-07 (UTC). XONG việc được giao; đã gộp main dea3adde (#1321) vào nhánh.
- PR nháp #1324, nhánh `ctl-sheet-facts`, đầu nhánh d9b8da10b8806ccf0dd9e6420b7f39266ece4273. Không merge.
- Sửa gốc `controllerSheetFacts` / `ctlNames` (config-bot.mjs). So với main dea3adde: bản chuẩn BĐK 0 mất, thêm 165 (165/165 trùng model anh em), đổi nguồn 6. Model hưởng: EASYGEN3200, HGM9610, HGM7120N, HGM410, DSE6120 MKIII.
- CI lần đầu đỏ do test #1321 khẳng định "EASYGEN3200 chỉ có protections" (giới hạn việc này sửa): đã đổi test. Test toàn bộ 2.341 pass / 0 fail.
- Báo cáo: nghiem-thu/ctl-sheet-facts.md (+ .tsv).
- CẦN đo top 30 (đổi modelFacts); sau merge chạy Supplier publish.
- Chờ Khoa: tờ DSE hai cột (6010/20, 4610/20, 7210/20) mở việc riêng? Bỏ ngoại lệ woodward của #1321 ở PR dọn?
- Bị chặn: không.
