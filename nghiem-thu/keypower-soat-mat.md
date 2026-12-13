# Keypower: soát mắt ảnh tờ OCR chưa nạp — PR nháp #1644 (13/12/2026, phần 2 của keypower-voltgent)

**KẾT LUẬN:** soát xong 204 tờ + 8 tờ của `KP_SPEC_SKIP`, KHÔNG gọi API OCR, không tốn tiền. **PR nháp #1644** nhánh `data/keypower-soat-mat` (đã gộp main `d30303d0`, sau khi #1636 merge): **+101 tờ nạp (n1390–1490)**, 389 tờ cũ không đổi một ô. Không merge; top 30 chưa đo (PR đụng `modelFacts`: chờ điều phối).
**Ảnh:** workflow sẵn có `sheets-power-crops` (workflow_dispatch trên main): lượt `49104356111-1` (204 tờ, hàng `model,engine`, nhánh tạm `tmp/keypower-crops-power-49104356111-1`, 408 ảnh), lượt `49104357655-1` (8 tờ, hàng power / cyl / bore / disp / compr / engine, 56 ảnh). Băm PDF trùng lúc đọc; không ảnh / PDF nào vào nhánh PR. Hai nhánh tạm chờ xoá tay (proxy cấm xoá ref).
**Hai người đọc độc lập:** phiên chính + agent con (chỉ mở các tấm ảnh ghép, không thấy giá trị web / OCR / kết quả của nhau). 246 ô model / động cơ: **236 trùng từng ký tự**; 10 không nhận (5 ô I ↔ 1 / nhoè mà một người ghi "không rõ"; p375 / p997 / p998 0 ↔ O; p806 I ↔ l; p535 bore "x" ↔ "×").
**Bẫy chính: kiểu chữ tờ in 0 và O cùng nét, cùng độ rộng** (cả hai người đọc ghi nhận độc lập). Theo luật "chữ không rõ thì không nạp": ô có ký tự 0 / O KHÔNG nạp ở PR này.
**Kết quả 204 tờ (ô cổng không nhận):**
| nhóm (soát #1621) | tờ | nạp được ở #1644 | 0/O, = web (chờ Khoa) | đọc rõ, ≠ web | không nhận |
|---|--:|--:|--:|--:|--:|
| chỉ lẫn hoa / thường (p128 p298 p300 p305 p750) | 5 | 0 | 5 | 0 | 0 |
| chỉ khớp khi bỏ dấu câu | 19 | 10 | 9 | 0 | 0 |
| chữ dễ lẫn | 92 | 61 | 28 | 2 (p401 "CA6DF2D - 14D", p799 "6KTAA25-G321") | 1 |
| mã động cơ khác trang | 51 | 16 | 25 | 7 | 3 |
| model không đọc được | 37 (38, 1 mã trùng nhóm khác) | 14 | 18 | 0 | 5 |
Tổng: **101 tờ nạp** (mọi ô thiếu đều nhận: không 0/O, hai người trùng, = trang từng ký tự); nếu Khoa nhận 0/O khi hai người trùng thì **186 tờ** (thêm 85).
**51 tờ "khác trang"**: 41 / 51 ảnh in ĐÚNG mã trang (OCR đọc lẫn); thật sự khác trang (ảnh rõ, hai người trùng): p395 tờ 4DX21-45D ↔ trang 4DW92-39D-HMS20W, p410 CA6DM3J-46DG33 ↔ CA6DM3-46DG33, p489 P158LC ↔ DP158LC, p496 DP222CB ↔ DP222CBS, p551 QSK78-G7 ↔ QSK78-G11, p280 "20V 4000 G63" ↔ "120V 4000 G63", p568 1206A-E70TAG1 ↔ 1206A-E70TTAG1 → không nạp (câu 8: cấu hình riêng, chưa làm).
**8 tờ của `KP_SPEC_SKIP` (a): ảnh in ĐÚNG như OCR** (hai người trùng): n1341 nén 14.6:1, n1349 17.5:1, n1096 / n1100 15:1, n1384 6.87 L, n1226 16 xi lanh + 52.3 L + 150 × 185, n1138 "105× 115mm", **n1179 PRP 750/938 = ESP 750/938**. Tức là tờ keypower tự in số mâu thuẫn nguồn khác, không phải OCR sai → đề xuất GIỮ `KP_SPEC_SKIP`.
**Mã (làm mới):** `ocr-sheet-load.mjs --eye suppliers/ocr-eye-keypower.json` (110 ô: id, ô, giá trị, hai người đọc, tên ảnh cắt) chỉ điền ô model / engine cổng để trống; bộ nạp giữ số `n` cũ theo URL PDF, tờ mới lấy số sau số cuối. Test `ocr-sheet-load.test.mjs` (+2), `keypower-voltgent.test.mjs` (389 tờ n ≤ 1389).
**Kiểm:** chạy lại không `--eye` ra y hệt dữ liệu #1621; bảng / nguồn cũ 0 đổi; bản ghi mọi NCC 77.880 → 77.981: 0 đổi, 0 mất, +101 (keypower n1390–1490, model + động cơ + Hz = trang 101 / 101); `verify` 0 lỗi; `quality --check` đạt; `tab-to-may-so` 0 lệch cả 9 mục; spec-diff đảo vai 0 → 0; test suppliers 3.166 (3.164 đạt, 2 bỏ qua); spec-norm 251 / 251.

**Câu cần Khoa quyết (đề xuất):**
1. Nhận ô có 0 / O khi hai người đọc trùng và = trang (thêm 85 tờ)? Đề xuất: **có**, vì trong mã động cơ chữ số 0 và chữ O cùng nét chỉ ở kiểu chữ này, và bộ nạp vẫn đòi trùng trang — nhưng đây là suy theo ngữ cảnh, nên cần Khoa chốt.
2. `KP_SPEC_SKIP`: ảnh xác nhận tờ in vậy → giữ (đề xuất).
3. 7 tờ in động cơ khác trang (ở trên): theo câu 8 (cấu hình riêng `<model>@<động cơ>`) — làm việc riêng.
4. Top 30 của #1644: điều phối đo.

## Chi tiết
- Danh sách từng ô (hai người đọc, giá trị web, kết quả, n nạp): `keypower-soat-mat.tsv`.
- Ảnh ghép đọc: 9 tấm E (176 ô động cơ), 2 tấm M (38 ô model), 5 tấm B; nhãn đỏ "k. pNNN cC" do script vẽ. Ô nghi đã phóng to (P086TI, DC09 072A, 4M06G20/5, 6KTAA25-G321, CA6DF2D - 14D, 6KTAA25-G310).
- Ghi chú: `p2-groups` có 1 mã trùng giữa nhóm "model không đọc được" và nhóm khác → 204 tờ riêng (không phải 205).
