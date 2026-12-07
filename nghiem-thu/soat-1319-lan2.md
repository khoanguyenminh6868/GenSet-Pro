# Soát độc lập lần 2 PR #1319 (bdk-web-a, khối "Bảo vệ, hiển thị") trên bản gộp với main mới nhất (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận: ĐẠT.** Không có việc bắt buộc phải sửa trong #1319. Không sửa nhánh, không merge.
- **Bản đo:** nhánh `97b27e24` + origin/main `0f4da3f5` (có #1318, #1321, #1325, #1320, #1323). Gộp thử cục bộ: **không xung đột** (merge `e0a1b4aa`, không push).
- **1. Bốn lỗi lần 1 đã sửa đúng.** Soát lại theo TỪNG dòng có cờ của `soat-1319.tsv` (652 dòng, `soat-1319-lan2/recheck.tsv`):
  - "Mains Protection: Over/under frequency (ANSI 81O/U)" ra **2 dòng**: "Thấp tần thanh cái / lưới (ANSI 81U)" + "Quá tần thanh cái / lưới (ANSI 81O)".
  - "Phase rotation (ANSI 47)" ra **"Sai thứ tự pha (ANSI 47)"** (nhóm Máy phát).
  - 3 / 3 dòng lưới về **Thanh cái / lưới**: easYgen-3100 "Mains Protection: Phase Sequence (ANSI 47)"; HGM9510 "Bus Phase Sequence Wrong"; HGM9530 "Bus Phase Sequence". "Gen Phase Sequence Wrong" ở lại Máy phát, hai dòng riêng.
  - Bool lặp: **68 / 68** dòng đã gộp vào dòng tên chuẩn có tên nguồn (Quá dòng 22, Dừng khẩn 20, Công suất ngược 14, Chạm đất 9, ROCOF 3). 544 / 544 tên cùng nghĩa ra tên chuẩn. 35 / 35 tên phía lưới vẫn hiện.
  - Đo độc lập trên mọi dòng bool không có tên nguồn (57 dòng): **0 dòng** có tên cùng ý trong cùng danh sách Bảo vệ.
- **2. Quyết định Khoa đã làm đúng.**
  - "Tên khác" và "Cảnh báo" gập sẵn: `<details>` không có `open`, "Tên khác" trong Cảnh báo gập lồng.
  - "Dừng khẩn: Có" là dòng riêng ngay dưới dòng Bảo vệ: **46 model, 46 / 46 đúng vị trí**. 9 model chỉ có Dừng khẩn nên không có dòng Bảo vệ, Dừng khẩn đứng đầu khối. 0 Dừng khẩn còn trong danh sách Bảo vệ.
  - "Emergency Stop" nguyên văn vào dòng Dừng khẩn (20 model SmartGen), vẫn hiện dòng nhỏ "tên nguồn: Emergency Stop". Dòng tên nguồn giữ cho mọi tên chuẩn.
- **3. Đo độc lập cả 256 model, không lấy mẫu.** Script riêng, không dùng tool của tác giả: dựng bản chuẩn từ `suppliers/cn`, chạy `ctlOf` của origin/main và của bản gộp.
  - **Ba khối cũ giống main 256 / 256**: so cả mọi giá trị và số NCC, chỉ bỏ khoá `kind` mới thêm.
  - Khối mới so với bản chuẩn (main): **0 thiếu, 0 thừa** trên 256 model. Kiểm mỗi tên nguồn `protections` / `alarms`, mỗi bool `prot_*` / `emergency_stop`, `display`, `languages`, `event_log`, `io`, `max_sets`, `ul`.
  - **0 dòng "Không"**. 0 tên vừa nguyên văn vừa tên chuẩn. 8 tên ra hai tên chuẩn, đều là tên kép đúng (Woodward 3100 / 3200).
  - Tool của tác giả trên bản gộp: 0 lỗi (80 model có mục, 75 có khối, 2.985 giá trị, 0 thiếu / thừa / lỗi tên chuẩn).
- **Đổi do main mới, so với nhánh trước gộp: 8 model**, cả 8 vì dữ liệu đổi. 0 model đổi khi dữ liệu không đổi.
  - Dữ liệu mới từ #1321: easYgen-3200 có khối mới (75 model có khối, trước là 74). HGM9420N +33 dòng, HGM9510N / 9530N +14 / −1, HGM6110U / 6110UC / 6120U / 4020T +2 mỗi model.
  - 33 tên nguồn mới, soát tay cả 33 (`soat-1319-lan2/names-new.tsv`): 7 ra tên chuẩn, đều đúng ("Mains Over / Under Freq.", "Battery Over / Under Volt", "Gen Reverse Phase" → Sai thứ tự pha). 26 hiện nguyên văn, không có tên chuẩn đã duyệt (AIN / DIN Comm. Fail, Asynchrony, ATS Fail…).
  - HGM9510N: bool mất lưới trước là dòng riêng, nay gộp vào ROCOF qua "Mains ROCOF" mới (không lặp).
- **Số dòng sau gộp:** 1.865 dòng con ở khối mới, 780 nguyên văn (185 tên). Dài nhất là HGM9510N / 9530N với 134 dòng (Bảo vệ 67, trong đó 43 Tên khác; Cảnh báo 64). Khi gập thấy khoảng 29 dòng (trước gộp 23). API 240.268 byte (trước gộp 234.941), `MAX_FIELDS` 44 ≥ 41.
- **4. Test trên bản gộp:** `verify.mjs` 0 lỗi; `node --test suppliers/*.test.mjs` + `spec-norm` 2.562 qua / 0 hỏng / 2 bỏ qua; `web/api/test` 221 / 221; `static` + `shim-specstd` 29 / 29. Playwright cả bộ **233 qua, 3 hỏng**, cả 3 ở `file-transfer.spec.mjs`: **origin/main cũng hỏng ở máy này** (4–5 ca cùng tệp, đổi mỗi lần chạy; lỗi môi trường, PR không đụng). `spec-std-bdk`, `cot-thong-so-bdk`, `spec-std`, `spec-std-loi` qua. CI `97b27e24`: web, api, server, suppliers xanh.
- **Ghi nhận, không chặn:** (a) HGM9510N / 9530N có "MSC Mains Decoupling" nguyên văn cạnh dòng ROCOF (bool mất lưới đã gộp vào ROCOF); không chắc cùng nghĩa (qua MSC) nên để nguyên văn là đúng luật. (b) DSE7310 MKII / 7320MKII: bool Quá dòng / Công suất ngược ở Bảo vệ, "IDMT Overcurrent" / "Directional Power" ở **Cảnh báo**: khác danh sách, không phải lặp theo định nghĩa lần 1. (c) Sau merge phải đăng lại bản chuẩn (đổi `web/spec-std.js`, dấu `readers`), như tác giả ghi.
- **Câu cần Khoa quyết:** không có.

## 1. Cách đo (script tạm ở scratchpad, không commit)
- Worktree tách: `wt-main` = origin/main `0f4da3f5`; `wt-br` = nhánh `97b27e24`; `wt-soat2` = nhánh + main gộp (`e0a1b4aa`, cục bộ). `suppliers/cn` và mã đọc của bản gộp giống hệt main: nhánh chỉ đổi `web/spec-std.js`, `web/index.html`, `web/api/specstd.js`, tool so, test, tài liệu.
- `dump.mjs`: `standardOf` (đúng như tool) → 256 doc bộ điều khiển. Nạp lần lượt `web/spec-std.js` của main và của bản gộp, lấy `ctlOf` cho mọi model. Chạy thêm một lần cho nhánh trước gộp, trên dữ liệu của nó.
- `compare.mjs`, đọc độc lập từ `fields`:
  - Ba khối cũ: so JSON từng khối.
  - Khối mới: tập tên nguồn kỳ vọng ↔ `src` hiện, theo danh sách (Bảo vệ + Dừng khẩn / Cảnh báo); mỗi bool có dòng mang trường đó; trường chữ / số / io / tổ máy / UL so theo chữ.
  - Cũng kiểm: vị trí Dừng khẩn, tên hiện hai lần, tên trộn nguyên văn + chuẩn.
  - So với nhánh trước gộp theo chữ ký dòng (nhãn | nhóm con | chữ | tên nguồn | số NCC).
- `recheck.mjs`: mỗi dòng có cờ của `soat-1319.tsv` tìm lại trên bản gộp. `lap.mjs`: mỗi dòng bool không tên nguồn, tìm tên cùng ý (từ khoá) trong cùng model.
- Soát tay: cả 185 cặp tên nguồn → tên chuẩn (`names.tsv`, các dòng không phải "Tên khác") và cả 185 tên nguyên văn có từ khoá bảo vệ. Không thấy gán sai. Không thấy tên nguyên văn nào chắc cùng nghĩa một tên chuẩn đã duyệt; các ca còn lại như tác giả liệt kê ("Directional Power (IEEE 32)", "Frequency Relay (IEEE 81)", "Gen Loss of Phase", Asynchrony…).

## 2. Tệp
- `soat-1319-lan2.tsv`: 256 model. Cột: số dòng khối mới, Bảo vệ, Dừng khẩn, Cảnh báo, nguyên văn, số dòng trước gộp, mất / thêm so với trước gộp, dữ liệu đổi, thiếu, thừa, ba khối cũ.
- `soat-1319-lan2/recheck.tsv`: 652 dòng cờ lần 1 → kết quả + chữ hiện nay.
- `soat-1319-lan2/names.tsv`: 469 cặp (trường, tên nguồn) → chữ hiện. `names-new.tsv`: 33 tên mới do main.
- `soat-1319-lan2/doi-so-truoc-gop.tsv`: 8 model đổi so với nhánh trước gộp, mọi dòng mất / thêm.

## 3. Đổi so với nhánh trước gộp (8 model, đều do dữ liệu main mới)
| model | trước | sau | đổi |
|---|---:|---:|---|
| HGM9420N | 80 | 113 | +33: 4 tên chuẩn (Lệch áp, Sai thứ tự pha, ắc quy cao / thấp) + 29 nguyên văn (AIN / DIN / DOUT, bảo trì, C/O…) |
| HGM9510N / HGM9530N | 121 | 134 | +6 tên chuẩn lưới / ROCOF / vector shift, +8 nguyên văn; −1 dòng bool mất lưới (gộp vào ROCOF) |
| easYgen-3200 | 0 | 13 | khối mới; tên kép 12 & 14, 27/59, 81 O/U, 81O/U lưới đúng như 3100 |
| HGM6110U / 6110UC / 6120U | | | +Cảnh báo "Fail To Stop" (Dừng không thành), "Low Fuel Level" nguyên văn |
| HGM4020T | | | +Cảnh báo "1#ATS Fail Warn", "2#ATS Fail Warn" nguyên văn |
