# Keypower: nạp tờ thông số OCR vào dữ liệu NCC — PR nháp #1621 (13/12/2026)

**Kết luận:** PR nháp **#1621** (nhánh `data/keypower-ocr-to`, từ main `4f453ac7`, đầu **`a5b2be9e`**), CI xanh (suppliers, server, web,
spec-diff), không xung đột. KHÔNG merge. Nguồn: `ocr/keypower-run` đầu `1ad67869`, `ocr-data/keypower/`.
- 19 lượt, 861 tờ đọc, **808 tờ cổng nhận → 389 tờ nạp** (bảng `Datasheet: <model>` n 1001–1389 + `sources/keypower/<n>.md`: URL = PDF,
  `From:` = trang máy, sha256 PDF). Chỉ nạp tờ có model + mã động cơ + Hz do cổng NHẬN, trùng trang máy. Giá trị là ô cổng nhận,
  chép nguyên văn (không đọc lại, không quy đổi, không đoán). Không commit PDF / ảnh, không gọi API OCR, không chạy lượt mới.
- **419 tờ nhận mà KHÔNG nạp** (danh sách + lý do: `.tsv` mục `nap`): tờ không có mã động cơ được nhận 381 (không đủ phiếu 216, chỉ khác
  web ở chữ dễ lẫn 6/8/B 92, cổng thấy khác trang "cần nhìn ảnh" 51, chỉ khớp khi bỏ dấu câu 19, khác 3); model tờ không đọc được 38
  (cổng nhận theo công suất + Hz + động cơ / tiêu hao). Bộ đọc tờ cần mã động cơ của CHÍNH tờ; tôi không lấy mã của trang.
- 17 tờ nạp có công suất tờ khác trang (`judge.eye`): giữ cả hai (dòng web + tờ). Vd. KP-V570P tờ 400/500 · 440/550, trang 456/570 ·
  500/625; KPX-W3750P standby tờ 3300/4125, trang 2800/3500. Danh sách: `.tsv` cột "ghi chú".
- Lượt 1–3 (`--revote` #1610): nạp từ đầu nhánh sau `956b14e7`; tệp nào `--revote` không đổi thì giữ commit cũ (0 đổi = cùng kết quả).
  Gate 19 lượt: không id nào ở hai lượt; 389 tờ nạp = 389 trang khác nhau; 0 tờ bị loại lọt vào.
- Kiểm: `verify` 0 lỗi; `quality --check` đạt; spec-diff main ↔ nhánh khác 0, đảo vai 0 → 0, chuẩn hoá 0 đổi. spec-diff báo "107 mất"
  vì nó khoá theo vị trí bảng và bảng n ≥ 10001 bị đổi số thứ tự; so theo nội dung (bỏ `table`) thì **927 / 927 bản ghi cũ y hệt, 0 mất**,
  thêm 389. Chỉ keypower đổi. So bằng mã riêng MỌI ô của 389 tờ với `ocr-data`: **17.622 ô, 7.892 giá trị bản ghi, 0 lệch**.
  Test suppliers 3.048 (0 đỏ; 1 test đỏ trước khi sửa: `tablesof-related` đếm cả tệp tờ là trang máy, nay chỉ đếm trang máy),
  test web node 322 / 322, `tab-to-may-so` 0 lệch mọi loại. Đo lại đủ sau khi rebase lên main có #1610 / #1582: cùng số.
- **Top 30** (`do-gop`, cùng bidhist, 1.129 lượt / 990 gói, 0 lỗi mỗi bên): 628 lượt y hệt, 172 chỉ đổi thứ tự, **329 lượt đổi tập dòng**
  (keypower vào 4, ra 2). Mọi dòng đổi điểm (445), dòng mới (5), dòng rời khỏi danh sách (65) đều thuộc **khoá động cơ có tờ OCR mới
  nạp**: 0 ca lạ. 740 dòng khác vào / ra chỉ vì bị đẩy ra hoặc được nhường chỗ (điểm giữ nguyên). Cơ chế: số động cơ của tờ (xi lanh,
  dung tích, tỉ số nén, tiêu hao, dầu / nước…) thêm phiếu cho khoá động cơ chung (`modelFacts`), nên dòng của NCC khác cùng động cơ
  đổi điểm / đổi kết quả luật loại. Ngoài top, 34.739 dòng đổi điểm có động cơ có tờ, 55 dòng không (đều ngoài top 30).
  Danh sách từng dòng: `.tsv` mục `top30`. CHƯA truy tới thông số nào của từng dòng (cần chạy config-bot từng lượt).

**Câu cần quyết (kèm đề xuất):**
1. **381 tờ không mã động cơ được nhận** (model + Hz khớp trang). (a) giữ như PR (đề xuất cho PR này); (b) cho soát mắt ô mã động cơ
   bằng ảnh cắt (workflow sẵn có, không tốn API) cho 92 + 19 ca chữ dễ lẫn / dấu câu rồi nạp đợt sau; (c) lấy mã động cơ của trang cho tờ:
   KHÔNG đề xuất (không phải chữ in trên tờ đã đọc được). Đề xuất: (a) ở PR này, (b) là việc riêng.
2. **51 tờ cổng thấy mã động cơ khác trang**: cần nhìn ảnh; nếu tờ đúng là động cơ khác thì theo câu 8 thành cấu hình riêng
   `<model>@<động cơ>`. Đề xuất: gộp vào soát mắt của câu 1(b), không nạp ở PR này.
3. **Top 30 đổi rộng** (329 / 1.129 lượt) vì số động cơ của tờ thêm phiếu vào khoá động cơ chung. Đề xuất: điều phối đo / soát mẫu trước khi
   merge; nếu muốn hẹp hơn thì có thể cho số của tờ chỉ vào tổ máy keypower, không vào phiếu chung (đổi luật, cần Khoa).
4. Câu 6, 7, nợ khung: không làm (theo brief). Câu 8 (coolAir không đơn vị không nhận) và 9 (p99 bỏ cả hai) giữ luật: p99 không có
   p99 không nạp (mã động cơ chỉ khác web ở chữ dễ lẫn); coolAir chỉ nạp 25 ô có đơn vị (m³/s 12, m³/min 8, m³/h 5).

## Chi tiết

### Mã
- `web/catalog.js`: `SHEET_FORMATS` keypower `keypowerOCR` (`parts: true`, tiêu đề `Datasheet: KP…`), `KP_OCR_ROWS` = bản sao hàng của
  `sheet-templates/keypower.json` (test so). Dòng bảng "| nhãn | đơn vị | giá trị[ | bản SILENT]". Đọc vào khoá catalog: công suất hai
  mức, Hz, động cơ, hãng ("Cummins®" như tờ in), tốc độ, điện áp, pha, PF, tiêu hao 100 / 75 / 50 %, công suất đề, khối lượng + bồn hai
  bản, xi lanh, đường kính × hành trình, dung tích, tỉ số nén, nạp khí, điều tốc, hệ nhiên liệu, dầu, nước, khởi động, khí xả / áp ngược
  / khí nạp / gió làm mát, công suất động cơ (đơn vị "(kW/rpm)" trong ô đưa vào `unitCell`). Không đọc: kích thước (ba ô), ổn định tốc
  độ, ắc quy, điện áp phụ, kiểu xếp xi lanh, kỳ, chữ hệ làm mát, Yanmar rated / continuous, tiêu hao ESP / 100 % trang 2, nước động cơ,
  quạt, hàng đầu phát (tờ không ghi model đầu phát → không có bản ghi đầu phát).
- `partsRecords` / `sheetGates` có sẵn bỏ thêm: điều tốc sai dạng 38, hệ nhiên liệu 5, nạp khí 5, khối lượng kg/kVA 9, công suất động cơ 2.
- `suppliers/ocr-sheet-load.mjs` (chạy lại thì thay mọi bảng n 1001–1999 của NCC); test `ocr-sheet-load.test.mjs` (6).
- Bẫy ghi ở `suppliers/CLAUDE.md`.
