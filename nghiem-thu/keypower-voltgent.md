# Gộp keypower OCR (#1621) + voltgent S5 (#1618) và ba sửa sau soát — PR nháp #1636 (13/12/2026)

**KẾT LUẬN PHẦN 1: XONG.** PR nháp **#1636** nhánh `gop/keypower-voltgent`, đầu **`01deedd3`** (đã gộp main tới `5d05c032` #1631: gồm #1627, #1635). Không merge.
Gốc: `origin/main` `770744ae` + merge #1618 `a3a9d464` + merge #1621 `a5b2be9e` = **bản gộp trơn `66040b0d`**; ba sửa ở commit `ba300d1e`; gộp main `b764777b`, `01deedd3`.
Xung đột: `suppliers/CLAUDE.md` (#1618 ↔ Winco, keypower ↔ PDF 1b, keypower ↔ powerzoo) và `web/catalog.js` (khối sanq ↔ voltgentIR, voltgentIR ↔ powerzoo, dòng `api`): giữ cả hai bên.
**Hai NCC y hệt bản đã soát:** bản gộp trơn dựng lại bằng `fromSupplier` (bỏ `table` / `lines`): **1.316 / 1.316 bản ghi keypower = a5b2be9e, 1.282 / 1.282 voltgent = a3a9d464, từng ký tự**; `cn/`, `datasheets/`, `sources/` của hai NCC giống hai PR. Sau gộp main hai lần: keypower + voltgent + landtop 4.270 bản ghi y hệt trước gộp; main chỉ thêm 826 bản ghi (powerzoo / comappower #1635).
**Ba sửa — so MỌI bản ghi mọi NCC (77.054) gộp trơn ↔ sửa: đúng 10 bản ghi đổi, chỉ bớt, 0 thêm, 0 NCC khác:**
- (a) `KP_SPEC_SKIP` (`web/catalog.js`, như `WINCO_SPEC_SKIP`; chỉ áp khi dòng tờ còn nguyên văn; dòng tờ + `sources/keypower` giữ): nén n1341 DP222CA "14.6:1", n1349 YC4D60-D25 "17.5:1", n1096 16M33D1530E310 "15:1", n1100 20M33D2020E310 "15:1"; dung tích n1384 YC6B210L-D20 "6.87 L"; xi lanh "16" + dung tích "52.3 L" + bore "150 x 185 mm" n1226 20M33G2000/6; bore n1138 4ZTAA4.1-G21 "105x 115mm"; mức standby n1179 KPX-C938P ("750/938 | 750/938" → giữ prime 750/938). Mọi ô khác của 8 tờ giữ (test so đúng tập khoá bộ đọc trừ ô liệt kê).
- (b) `sheetGates`: hình học xi lanh xét đơn vị ở cả `unitCell` → voltgent n1558 4F24TIG11 bỏ cyl + bore + disp (2,23 L ≠ 2,5 L). **Thêm 1 ca cùng lỗi ngoài voltgent: landtop-fuzhou n1037 4ZT3.5-G21** ("Displacement (L) | 3.5", "105*115", 4 xi lanh: 3,98 L ≠ 3,5 L; NCC khác ghi 98 × 115 = 3,47 L) → bỏ cả ba theo luật chung.
- (c) `CUT_JOIN_LINES` +voltgent n1130 "Turbochanger&" + "Aftercooler", n1230 "Turbo-Charged," + "Aircooler" → turbo_aftercooled (262 → 264, test `chuan-hoa-329`).
**Bản chuẩn** (`spec-standard --out`, 10.757 doc mỗi bên): 12 doc đổi, đều do (a)–(c): 8 doc động cơ keypower + genset-keypower (n1179), 4F24TIG11, 4ZT35G21 (landtop), 4BTA39G11 + S16R2PTAWC (nạp khí n1130 / n1230: hết "missing enum").
**Bộ kiểm (đầu `ba300d1e`, nhắc lại sau gộp main):** `verify` 438 bản ghi 0 lỗi · `quality --check` đạt (không `--write-baseline`) · `tab-to-may-so` 0 lệch cả 9 mục (48.709 model, 419.652 giá trị) · spec-diff gộp trơn ↔ sửa: 10 đổi, 0 mất / thêm, đảo vai 0 → 0; main ↔ PR: đảo vai 0 → 0 · test suppliers 3.125 (3.123 đạt, 2 bỏ qua; sau gộp main 3.143 / 3.141) · web: spec-norm 251 / 251, nhóm node 59 / 59, cfg-kind-web 2 / 2, spec-readers 1 / 1 · CI #1636 `ba300d1e` xanh (suppliers, web, server, spec-diff); `01deedd3`: xem trang-thai.
**Top 30 — chỉ phần đổi do (a)–(c)** (`do-gop`, cùng một bidhist tải 13/12 10:22Z, 990 gói / 1.129 lượt, 0 lỗi mỗi bên; `66040b0d` ↔ `ba300d1e`): **1.126 lượt y hệt; 3 lượt đổi tập top 30**; `all` đổi ở 13 lượt: **−68 dòng ứng viên** (DP222CA 27, YC6B210LD20 25, YC4D60D25 16), **+18 dòng** (4F24TIG11), **0 dòng đổi điểm**.
- Trong top 30: 5 dòng RA vì bị loại (IB2300315082#0: rcg-power + comappower DP222CA; IB2400448320#0: comappower YC6B210LD20; IB2500222084#0: kaichen-jiangsu + powerzoo YC4D60D25), 6 dòng VÀO điểm giữ (chọn lại), 1 bị đẩy, 31 đổi hạng điểm giữ.
- Cơ chế: −68 dòng = đúng loại dòng #1621 đã MỞ loại (soát #1621 mục 8: số tờ mâu thuẫn nguồn cũ → "nguồn mâu thuẫn thì giữ dòng"); bỏ số tờ thì luật loại theo nguồn cũ chạy lại như trước #1621. +18 = 4F24TIG11 hết bị loại vì số S5 tự mâu thuẫn bị bỏ.
- **0 lượt đổi vì n1226, n1138, n1096, n1100, n1179, landtop n1037, n1130 / n1230.** Danh sách từng dòng: `.tsv` mục `top30`.
- Đo trước khi gộp main `abe1a07a` (#1627 đổi luật nén của Gợi ý): phần đổi do (a)–(c) đo trên cùng mã hai bên; chưa đo lại sau #1627.

**Câu cần Khoa quyết (đề xuất):**
1. (b) áp cả landtop-fuzhou n1037 (luật chung đúng ra đã phải chạy; số tờ tự mâu thuẫn, mất cả cyl 4 / 3,5 L vốn khớp 6–7 NCC khác). Đề xuất **giữ** (luật không đổi, chỉ sửa chỗ lọt); nếu muốn chỉ voltgent thì giới hạn theo `format`.
2. (a) 10 ô bỏ "chờ Khoa chốt" như WINCO_SPEC_SKIP; phần 2 (soát mắt ảnh) sẽ cho biết tờ in gì thật. Đề xuất giữ tới khi có kết quả soát ảnh.
3. −68 dòng ứng viên (5 dòng khỏi top 30) là trở lại trạng thái trước #1621 cho 3 khoá: chấp nhận.

## Chi tiết

### Cách chứng minh "y hệt bản đã soát"
`dump-recs.mjs` (phiên, không commit): `loadSide(cây).C.fromSupplier(s)` cho MỌI NCC, mỗi bản ghi một dòng JSON bỏ `lines` / `table` (chỉ số bảng đổi vì chèn n 1001…); `diff-recs.mjs` so đa tập dòng rồi ghép theo NCC | n | loại | model | tổ máy | dòng. Cây: `a5b2be9e` (75.768 bản ghi), `a3a9d464` (75.421), `66040b0d` (77.054), `ba300d1e` (77.054), `b764777b` / `01deedd3` (77.880).

### Bản ghi đổi (gộp trơn → sửa)
| NCC n | model | mất |
|---|---|---|
| keypower 1096 | 16M33D1530E310 | compr "15:1" |
| keypower 1100 | 20M33D2020E310 | compr "15:1" |
| keypower 1138 | 4ZTAA4.1-G21 | bore "105x 115mm" |
| keypower 1179 | KTA38-G2B | power.standby 750/938 |
| keypower 1226 | 20M33G2000/6 | cyl "16", bore "150 x 185 mm", disp "52.3 L" |
| keypower 1341 | DP222CA | compr "14.6:1" |
| keypower 1349 | YC4D60-D25 | compr "17.5:1" |
| keypower 1384 | YC6B210L-D20 | disp "6.87 L" |
| voltgent 1558 | 4F24TIG11 | cyl "4-L", bore "83*103", disp "2.5" (L) |
| landtop-fuzhou 1037 | 4ZT3.5-G21 | cyl "4", bore "105*115", disp "3.5" (L) |
spec-diff ghi thêm 10 note `KP_SPEC_SKIP` và "tờ: số trái luật kiểm chéo" 164 → 182 (main ↔ PR; gồm tờ S5 của #1618).

### Tệp
`keypower-voltgent.tsv`: mục `a` / `b` / `c` (dòng nguyên văn + lý do), `bản chuẩn` (25 giá trị bớt / thêm của 12 doc), `top30` (139 dòng của `soat-top30-so.mjs`). Test mới `suppliers/keypower-voltgent.test.mjs`.

### Phần 2
Soát mắt ảnh tờ keypower chưa nạp: PR riêng, làm sau khi báo phần 1 (báo cáo riêng khi xong).
