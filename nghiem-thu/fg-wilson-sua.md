# fg-wilson-sua: sửa #1604 theo soát + VIỆC 2 elcos ECHO (13/12/2026)

**Kết luận**
- #1604 (nhánh `pdf-edge/fg-wilson`, đầu `c7ca62ef`, đã gộp main `a95f879f` có #1605 + #1606): sửa a + b; c không làm được bằng cách sẵn có (đo + phương án bên dưới).
- a. Dung tích tờ PDF dùng CHUNG luật `litreRounded` (tách từ `litreRound` của #1606, một hàm, LABEL_SPEC_SHEETS gọi lại): 78 / 78 tờ ghi "x.y (cu. in)" → để trống + note "dung tích ghi tròn một chữ số: để trống"; đường kính × hành trình giữ.
- b. Kiểm chéo "xi lanh × π/4 × bore² × stroke ↔ dung tích" chỉ tính ô đơn vị cho fg-wilson (`sheetGates`); landtop n1037 và mọi NCC khác như main.
- **CHƯA ĐẠT yêu cầu "4 dòng 5016-E61TRG3 ở IB2300233670 còn là ứng viên"**: nay bị loại vì luật SẴN CÓ `calcL` của `candidates` (config-bot.mjs ~2923): không nguồn nào ghi dung tích → tính từ hình học; tờ fg-wilson ghi "16 VEE" + "160 × 190" cùng dòng → 61.12 L (chính xác 61.1227) < HSMT ≥ 61.123 L. Không tự đổi luật chung: câu 1.
- VIỆC 2: KHÔNG cần sửa, không mở PR. 5 dòng Honda GX của bảng "GE.ECHO Gasoline - Benzina" (n1004) đã có `fuel: gasoline` mức B ("bảng ghi Gasoline") ngay trên #1605 đầu `92749224` và trên main `a95f879f` (cả `fromSupplier` lẫn `uses` của `build()`); 6 dòng bảng "GE.ECHO Diesel" trống như luật. IB2300249535 là gói "Mua sắm máy phát điện 5KVA (chạy xăng)": `fuelOfHsmt` = gasoline ("chạy xăng"), nên GX390 hạng 5 là ĐÚNG; nhận xét "không có dấu nhiên liệu" của soát #1605 không khớp dữ liệu.

**Số đo (cùng bidhist tải 2026-12-13T08:30:44Z, 990 gói / 1.129 lượt, 0 lượt lỗi)**
- Bản ghi theo nội dung (`fromSupplier` mọi NCC, bỏ chỉ số bảng) main `a95f879f` ↔ nhánh: fg-wilson +170, 0 mất, 0 đổi; NCC khác 0. spec-diff: 75.975 → 76.145, 0 đổi, 8 "mất" = n2001+ đổi số thứ tự bảng (theo nội dung 0 mất), đảo vai 0 → 0, chuẩn hoá 0 đổi.
- verify 0 lỗi; `quality --check` không xấu đi; tab-to-may-so 0 lệch mọi mục; test suppliers 3.067 / 3.069 (2 bỏ qua, 0 hỏng); web node 322 / 322 (Playwright để CI).
- Một tổ máy hai dòng trong top 30 (cùng NCC + khoá động cơ + tên tổ máy + tần số, ≥ 1 dòng là tờ PDF): main 13 cặp (kaihua 12, pauway 1: có sẵn từ #1565), #1604 đầu cũ `a970406d` 45 cặp / 42 lượt (fg-wilson 32). Nhánh mới: xem mục "Top 30" (đo sau).
- Top 30 nhánh ↔ main: ĐANG ĐO lúc ghi báo cáo, số ở tệp trạng thái / mục cuối khi xong.

**Câu cần quyết (đề xuất kèm)**
1. `calcL` loại 5016-E61TRG3 (61.1227 L hình học < 61.123 L HSMT). (a) ĐỀ XUẤT: `calcL` chỉ loại khi thấp hơn ngưỡng quá dung sai hình học (vd > 0,5 %); luật chung, phải đo top 30. (b) giữ luật, chấp nhận 4 dòng rời (số tính từ nguồn đúng). (c) không đọc số xi lanh tờ fg-wilson: giấu dữ liệu đúng, không đề xuất.
2. Tổ máy hai dòng (c): (a) ĐỀ XUẤT: `candidates` coi dòng tờ PDF `sheetParts` + dòng web cùng NCC / tổ máy / động cơ / tần số là một chỗ (giữ dòng điểm cao, bổ sung đầu phát của tờ): luật chung, áp cả kaihua / pauway (13 cặp ở main); (b) chỉ nạp tờ PDF fg-wilson cho tổ máy chưa có dòng web (mất số tờ cho 32 cặp).
3. Không gửi được tin cho phiên điều phối: `send_message` bị từ chối (`elevated_session_untrusted_device`); không lách.

## Chi tiết
### a. litreRounded
- `web/catalog.js`: `const litreRounded = (fig) => /^\d+(?:\.\d)?$/.test(…)` cạnh LABEL_SPEC_SHEETS; LABEL_SPEC_SHEETS gọi `litreRounded(<số trước "l">)` (y luật cũ "^\d+(?:\.\d)?l$"); `SHEET_PICK.fgWilson` gọi trên số của dòng "Displacement: L (cu. in)". Dòng nguồn vẫn giữ trong `rows` (đọc lại khớp).
- Test: `pdf-edge-fg-wilson.test.mjs` (ca P450-3 nay không có dung tích; ca mới 0 bản ghi tờ có dung tích, 78 note, 5016 bore "160 × 190"); `bo-doc-edge.test.mjs` ca 9 đếm 79 + 78 note, bore của tờ "160 × 190" + ô đơn vị "mm".

### b. kiểm chéo ô đơn vị
- `sheetGates`: `dText` = giá trị + ô đơn vị CHỈ khi `rec.supplierId === "fg-wilson"`. landtop n1037 4ZT3.5-G21 giữ bore / dung tích / xi lanh như main (bản ghi so nội dung: 0 đổi).

### c. gộp ở bước ứng viên
- `choiceKey` = NCC + khoá động cơ + khoá đầu phát. Dòng web fg-wilson (n101–182) không ghi đầu phát, tờ PDF ghi (P12-1S: n106 `other` null, n1006 FGL10031) → hai khoá, cả hai vào top. Cách #1565 (tờ cùng model + động cơ bổ sung số) chỉ gộp ở tab Tổ máy / bản chuẩn, không ở `candidates`. Danh sách cặp: `fg-wilson-sua.tsv` (`phan` = `main` / `1604-cu`).

### VIỆC 2
- Đo bằng mã riêng: `fromSupplier(elcos)` bảng n1004 "GE.ECHO Gasoline - Benzina 3 - 13 kVA": GX 160 / GX 270 / GX 390 ×2 / GX 630 đều `fuel: gasoline`, `fuelFrom: B`, `fuelWhy: bảng ghi "Gasoline"`; iECHO "Honda | 270 / 390" không ra bản ghi (bộ đọc #1605: ô không phải mã). Chữ nguồn: tiêu đề + dòng "Gasoline - Benzina … Snatch / Electric start up".
