# Nghiệm thu tecgen-mech (C1 tecgen-to-sot, Khoa duyệt 16/12/2026)

PR nháp #1829, nhánh `tecgen-mech`, đầu nhánh cbf015cb8a27788d1420b07c74da7925ec7e3b9f. Gốc so: main fbcf6a03e447f513287262852d0d52f5b64be915 (sau #1814).

## Việc
Danh mục nhận ô điều tốc ghi trọn một chữ "MECH" / "Mech" (cơ khí) hoặc "ECM" (điện tử).
- `web/catalog.js` `SPEC.gov.ok`: thêm `^\s*(?:mech|ecm)\s*$`.
- `suppliers/spec-wants.mjs` `govCell`: đọc kiểu điều tốc của ô nguồn. Dùng ở `govRead`, `fitOf` và `SHEET_CMP.governor` (config-bot). Chữ HSMT vẫn đọc bằng `govKind` / `govWant`, không đổi.
- `spec-fields.json`: thêm "Mech" vào `same.mechanical`, "ECM" vào `same.electronic`. Không thêm trường.
- `web/loc-dong-co.js`: `GOV_MECH` nhận ô "MECH", vào nhóm Cơ khí ("ECM" vốn đã ở nhóm ECU). Hai bộ đọc riêng (`loc-dong-co-so.mjs`, `loc-dong-co.spec.mjs`) sửa cùng luật.
- `sheet-rows-tecgen.json` sinh lại bằng script ở phiên: thêm 76 dòng điều tốc (MECH 39, Mech 33, ECM 4), mất 0 dòng. Còn 1 dòng MECH không đọc: n489, trang không đúng một mã.

## Kiểm toàn bộ (gốc ↔ nhánh)
1. **spec-diff mọi NCC:** 88.290 → 88.290 bản ghi.
   - 624 bản ghi đổi ở 16 NCC: chỉ thêm giá trị; 0 mất, 0 giá trị cũ đổi.
   - Đảo vai 0 → 0. Tổ máy `gensetsOf` 0 đổi.
   - Giá trị thêm: gov 624, disp 235, cyl 84, fuel (tiêu hao) 84, emission 36.
   - Vì sao có số ngoài điều tốc: ô Gov không qua `SPEC.ok` từng làm lượt đọc theo tiêu đề dừng ở đó. Nay lượt đọc đi tiếp, nên đọc thêm các cột bên kia ô (mecca: tiêu hao / xi lanh / dung tích; legapower / wintpower: dung tích; nenjo: khí thải).
2. **Soát vị trí ô** (`tecgen-mech-nhom.tsv`, 136 nhóm theo NCC × tiêu đề × số ô × khoá × vị trí):
   - Bảng thường: mọi giá trị nằm đúng cột tiêu đề của khoá.
   - Bản ghi tờ / bảng nhãn (agg, aosif, genlitec, kaihua, longkai, mpmc, powerpack, voltgent…): bảng có đúng MỘT dòng điều tốc mang giá trị đó.
   - Không có giá trị nào ngoài ô của dòng.
3. **So số với NCC khác** (`tecgen-mech-so.tsv`, mọi 235 dung tích + 84 xi lanh):
   - Xi lanh: 84 / 84 khớp.
   - Dung tích: 205 khớp; 25 một nguồn (legapower MTU 1600 10.5 / 14 / 17.5 / 21; FPT N67 6.7, C87 8.7, C10 10.3, C13 12.9, V20 20).
   - Dung tích lệch, 5 ô, đều là số nguồn tự ghi: QSL9-G3 "8.8" ×4 (legapower n104, mecca n134; aosif ghi 8.9). mecca n134 MC2200C QSK60-G5 "50.3" (3 NCC ghi 60.2). Xem câu hỏi C1.
   - Tiêu hao mecca: L/h ÷ kW prime nằm trong 0,22–0,34.
4. **Nhãn / ô đơn vị mọi thông số cũ** (mọi NCC, `fromSupplier` hai cây):
   - Chỉ đổi 34 kích thước wintpower n101 / n109 / n111: nhãn "L×W×H ( MM )" → "Open Type Dimension".
   - Hệ quả ở chuẩn hoá: được bản trần đúng tiêu đề, nhưng mất đơn vị mm và thứ tự.
   - Dòng "Elec." / "Mech." (có dấu chấm, vẫn không qua `SPEC.ok`) cùng bảng đọc như cũ. Xem câu hỏi C2.
5. **modelFacts mọi NCC:** 461.923 → 463.803 fact; mất 0, thêm 1.880 (940 × biến thể mặc định / stdKeys).
   - Thêm 1.696 / 1.880 fact có giá trị nằm trong `line`.
   - 184 fact còn lại là bản ghi tờ (line = dòng tên tổ máy); dòng điều tốc đã kiểm ở mục 2.
6. **Bản chuẩn** (`spec-standard --out`, GENBID_STD_ENGINE=0): 11.803 / 11.803 doc, 260 doc khác, 0 giá trị mất, `ids` chỉ tăng (322 / 322).
   - Động cơ 258 doc: điều tốc +214 electronic / +43 mechanical, dung tích 108, xi lanh 49, bố trí 48, khí thải 28.
   - `genset:mecca-power`: thêm 80 `fuel_100`.
   - `genset:wintpower`: 34 kích thước như mục 4.
7. **`quality.mjs --check`:** không chỉ số nào xấu đi quá ngưỡng.
8. **Test trên máy:** 122 / 122 xanh.
   - Gồm: test mới `tecgen-mech.test.mjs`, tecgen-to-sot, regress-config (fixture không đổi), check-idempotent, config-one-source, spec-fields, spec-readers, dieu-toc-doc-dung, chua-ro-ba-ca, lop-g-dong-co, spec-read, web/test/loc-dong-co.
   - Bộ đầy đủ + Playwright chờ CI.
9. **Top 30:** chưa đo, để cloud đo. PR đụng modelFacts (gov / disp / cyl của 16 NCC).
10. **Sau merge:** đăng lại bản chuẩn (`spec-fields.json` nằm trong `READERS`).
