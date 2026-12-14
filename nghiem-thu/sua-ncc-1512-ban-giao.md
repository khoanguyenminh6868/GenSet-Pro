# sua-ncc-1512 — BÀN GIAO cho phiên mới (14/12/2026 ~20:50 UTC; phiên cũ đã dài, theo PHIEN-CON)

Việc dở = phần điều phối giao thêm (tin 14/12 17:41Z, 17:45Z, 17:59Z, 18:00Z; Khoa duyệt 15/12). Phần brief gốc đã xong: `nghiem-thu/sua-ncc-1512.md`.

## Nhánh / PR (đều nháp, CI xanh, KHÔNG merge)
- PR A #1713 `sua-ncc-1512/a` 5a8d92d2 (mục 1, 2, 3, 4, 6; đã gộp main 55b90194).
- PR B #1714 `sua-ncc-1512/b` bd877dde (mục 7, 8). PR C #1715 `sua-ncc-1512/c` 265d1f52 (mục 9). B, C không có việc thêm.
- Top 30 đã đo trên main 55b90194 (bidhist tải 14/12 17:33Z). Main sau đó có #1698 / #1710 / #1711 / #1724. PR A thêm phần dưới thì đo lại MỘT lần sau khi thêm hết (điều phối dặn), gốc = main mới nhất gộp vào nhánh.

## Việc dở PR A (thêm vào #1713)
1. lees-power n1467 LSP88S3-E và n1556 LSP200S3-E: CHỈ kVA cả hai mức (88 / 80; 200 / 180), kW để trống; ngoại lệ tường minh hai tờ, note "hãng in đảo hai số kW" (điều phối xem ảnh: standby 88 / 64, prime 80 / 70.4; 200 / 144, 180 / 160). Chỗ sửa: `LEES_POWER` (catalog.js) chỉ nhận cặp kVA + kW và kiểm kW = 0,8 × kVA → cần dạng mục chỉ-kVA (vd. `kvaOnly: true`, hai dòng kVA nguyên văn của chữ thô `sources/lees-power/1467.md` / `1556.md`), thêm dòng thì dựng lại `rows` tờ ở `cn/` + `datasheets/` = `sheetPick` chữ sau dòng `From:` (cách làm LSSM2500S3 ở commit 5a8d92d2; script mẫu: đọc nguồn → `C.sheetPick("lees-power", lines)` → so cũ / mới → ghi hai tệp, giữ thụt lề). Sửa `pdf-dot-3-a5.test.mjs` (hai tờ đang `power === null`).
2. lees-power n1347: bảng + nguồn bị dời xuống cuối mảng `specTables` / `sources` (soát #1705 N2) → trả về đúng thứ tự n, không đổi dữ liệu (so mọi bản ghi: 0 đổi).
3. fg-wilson 4 tờ, chữ ở `nghiem-thu/fgw-4-to/` (`.table.txt` = `pdftotext -table`; `sheetText` dùng `pdfText(table)` của crawl-datasheets.mjs; URL + sha256 ở `_nguon.txt`; "P26-3S.ban-2" là P26-3SU, KHÔNG dùng). Đã thử `C.sheetPick("fg-wilson", pdfText(…).split("\n"))` trên main:
   - P26-3S (CM20150721-17860-35119, web n114): đọc được: 1103A-33G1, FGL20050-M, 50 Hz, prime 24 / 24, standby 26 / 26, pf 1, 230 V, 70 dòng giữ (dung tích "3.3" để trống theo luật một chữ số).
   - P40-4S (CM20150624-20114-56631, web n121): đọc được: 1103C-33TG3, FGL20080-M, 50 Hz, 36 / 36 · 40 / 40, pf 1, 52 dòng. Web ghi "1103C-33TG2/3" → cấu hình riêng `@1103C-33TG3` theo luật PDF câu 8.
   - P500-3_SA (CM20180111-20089-44169, web n157 P500-3 455 / 500): `sheetPick` ra null vì `NAME` /^PE?\d+(\.\d+)?-\d+[A-Z]*$/ không nhận "_SA". Nạp tổ máy RIÊNG tên "P500-3_SA" (450 / 500 kVA, 360 / 400 kW, 400/230 V 50 Hz), không đụng P500-3 web: ngoại lệ một tờ (vd. danh sách tên tường minh cho `bare` / `NAME`), soát `sheetTake` không ghép vào P500-3.
   - P400-3 (CM20151023-12997-31484, web n154, 350 / 400 kVA, 280 / 320 kW): tờ tiếng Tây Ban Nha ("Valores de salida", "Potencia continua" / "De emergencia", "Tensión, frecuencia"): ngoại lệ một tờ, KHÔNG làm bộ đọc Tây Ban Nha chung; số nào đọc thì liệt kê nhãn Tây Ban Nha nguyên văn.
   - Nạp: `sheet-datasheets.mjs fg-wilson --urls <tệp 4 URL> --text-cache <thư mục chữ đặt tên theo tệp URL, đuôi .txt = pdfText>` hoặc chèn thẳng (cách các PR pdf-edge), n tiếp sau n1078, `sources/fg-wilson/<n>.md` (URL / Accessed / From = trang web n114 / 121 / 154 / 157). Bẫy trong `suppliers/CLAUDE.md` mục "Tờ PDF fg-wilson" (cột 60 Hz, hai tần số, `unitCell` phần mét) và mục PDF câu 8 (`sheetTake`). Sửa `pdf-edge-fg-wilson.test.mjs` (78 tờ, test "không nạp 4 tờ").
   - **Số pha (câu mới C4, chưa hỏi Khoa)**: điều phối nói P26-3S / P40-4S là máy MỘT pha, nhưng chữ tờ KHÔNG ghi số pha ở đâu (chỉ "Ratings at 1 power factor", 230 V, "Wires: 3"; trang web n114 / n121 cũng không) và `rowPhaseOf` chỉ nhận chữ pha nguyên văn (luật "không suy số pha từ điện áp", Khoa 24/11/2026). 16 tờ fg-wilson hệ số 1 đã nạp cũng không có số pha. Không gắn số pha cho tới khi Khoa quyết (ngoại lệ tường minh mức K như `WINCO_GASOLINE`?). Phép kiểm 0,8: bộ đọc không áp (đã ra 24 / 24).
4. Báo cáo: giải thích genesal 13 ô (câu hỏi ghi 26 = 13 dòng bảng + 13 câu trích có chuỗi "PRP/STP") và aoke 3 ô (câu hỏi ghi "hai ô" = hai MODEL 6135AD-3 + C7.1; C7.1 "6" có ở HAI dòng DE150E0 / DE165E0) — đã ghi ở mục A.1 / A.2 của `nghiem-thu/sua-ncc-1512.md`, chép lên phần tóm tắt.

## PR D mới (nháp riêng, đụng luật loại của Gợi ý)
- voltgent tỉ số nén "16.8±1:1" (4 động cơ 4D3x) đang đọc ra 1 → giữ 16,8 kèm ±1 (spec-norm `compr`); quét mọi NCC ô dạng "a±b:1".
- Dung tích phẩy thập phân powerpack ("lt | 30,561") và himoinsa ("1,642 L"), 16 động cơ: ngoại lệ theo NCC CHỈ sau khi kiểm mọi số của tờ các NCC đó dùng phẩy thập phân; tờ lẫn thì bỏ tờ đó. Căn cứ `nghiem-thu/dong-co-chuan-hoa-43.md`, `cau-hoi/man-dong-co-2.md` (nhánh `dieu-phoi`). Bẫy: luật "phẩy + 3 chữ số = hàng nghìn" (Khoa 14/11) và `decimalCommaEvidence` ở suppliers/CLAUDE.md mục spec-norm.
- Đo top 30 đủ lượt, giải thích mọi dòng.

## Câu Khoa / điều phối đã đáp (14/12, qua điều phối)
- C1: chữ 4 tờ đã cấp (trên). C2: giữ bảng web uleengen. C3: chờ lần cào sau.

## Cách đo đã dùng (script ở scratchpad phiên cũ, không commit; viết lại khi cần)
- `do-gop.mjs` gốc và nhánh dùng chung `--bidhist` (tải bằng `--save-bidhist` ngoài repo); mỗi lượt ~42–45 phút trên 4 CPU, RSS đỉnh ~5 GB → chạy tối đa 2–3 song song.
- So top 30: ghép `top` / `topScore` / `all` theo khoá; khoá dòng của do-gop chứa CHỮ CẢ DÒNG / cả tờ (thêm dòng vào tờ = đổi khoá, PR C) và có thể trùng trong `all`.
- Dò một lượt: dựng lại `candidates` y như do-gop cho một `notifyNo#run`, in `score` + `why` của dòng (cách tìm ra 274C ăn số "Voltage Regulation 1%" của tờ uleengen).
- So mọi bản ghi: `loadSide` của spec-diff.mjs → `fromSupplier` + `gensetsOf`, khoá theo nội dung (NCC | n | vai | model | line | tiêu đề bảng), so đa tập.
