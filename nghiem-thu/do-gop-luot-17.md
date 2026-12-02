# Đo gộp lượt 17: #1300 (sua-dong-nghi-sai), #1302 (cot-chep-lech), #1303 (duong-kinh-hanh-trinh) + cây tích hợp T

Phiên ĐO, 02/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo như lượt 15 / 16, `GENBID_STD_ENGINE` không đặt. TSV top 30: `do-gop-luot-17-pr.tsv`; TSV `all`: `do-gop-luot-17-all.tsv`.

## Kết luận

| PR | Kết luận (tiêu chí: 0 chưa giải thích, 0 dòng ra / vào SAI so với số nguồn) |
|---|---|
| **#1300 A** | **MERGE ĐƯỢC về số đo.** 0 chưa giải thích, 0 ra / vào sai. Ba điểm nêu rõ bên dưới (kangwo S1100M, aosif G31, vantek +60 ở 95 lượt) |
| **#1302 B** | **MERGE ĐƯỢC về số đo**, nhưng LỆCH kỳ vọng: ngoài 6 dòng agestar còn **47 dòng −8** (WP4D118E200 của victory-generator 37 + haifeng-taizhou 10, mất `oil`) và test của B ↔ C xung đột ở T |
| **#1303 C** | **KHÔNG MERGE ĐƯỢC**: 1 dòng RA SAI so với số nguồn (changchai ZN390, gói IB2300026252#0, hạng 235 / 66 điểm) do bộ đọc đọc lệch một cột bảng changchai n2002 |
| **T** (main + A + B + C) | merge chỉ xung đột `web/catalog.js` (2 chỗ, giữ cả hai); `node --test suppliers/*.test.mjs`: **1 test ĐỎ** (xung đột nội dung B ↔ C); số đo của T = hợp đúng của A + B + C |

**Câu cần chủ dự án quyết** (đề xuất kèm theo):
1. **C, changchai n2002 / n2003** (bảng dọc, dòng model có hai ô nhãn "发动机 | 柴油机型号" còn dòng số liệu một ô nhãn): C đọc `缸数-缸径×行程` lệch một cột (ZN390 bị gán 4-85×95, nguồn ghi 3-90×95; ZN485 4-90×100, đúng 4-85×95; 7N490B 4-95×100, đúng 4-90×100). Main đã đọc lệch cột này sẵn ở `排量` (ZN390 = 2,156 L, nguồn 1,813 L). Đề xuất: sửa bộ đọc hoặc ngoại lệ tường minh bỏ bore / cyl của 4 model n2002 trước khi merge C.
2. **B ↔ C (chỉ lộ ở T)**: B (`dropspec disp` 4.16) và C (nhóm 8: bỏ bore, GIỮ 4.16) cùng đụng 3 dòng victory n114 WP4D66E200 / E201. Test `duong-kinh-hanh-trinh-2.test.mjs` "(nhóm 8) victory n114 ba dòng WP4D66" ĐỎ ở T. Số đo không đổi (4,16 chỉ là một phiếu, win vẫn 4,5). Hai PR mâu thuẫn nhau, không tự chọn thay: nếu giữ B thì sửa test nhóm 8 của C (bỏ assert `disp`); nếu giữ C thì gỡ ba mục `disp` khỏi C1 của B. Chủ dự án chốt.
3. **B**: 47 dòng WP4D118E200 −8 do `dropspec oil` (14 L là số DUY NHẤT của khoá, bỏ thì mất cả loại thông số → −8). Chấp nhận hay giữ `oil` cho khoá này?
4. **A**: (a) kangwo S195M / S1100M / S1110M bỏ dung tích (A mục 2, #1293 để S1100M trong danh sách giữ): 6 dòng S1100M / S195M VÀO `all` (ở gốc bị loại bởi trần dung tích vì số 1,63 L) và 3 dòng S195M RA (0,82 L < 1,532 L ở gói đòi ≥ 1,532 L); (b) aosif G31 dùng `dropspec cyl` (không phải fixspec): 1 dòng vào; (c) vantek TAD1640GE / TAD730GE nay hãng Volvo Penta: +360 ở 2 gói nêu Volvo Penta (IB2300025731#0, IB2500173287#1) đúng kỳ vọng, nhưng **+60 ở 95 dòng / 69 lượt khác** (gói không nêu Volvo Penta): đề xuất chấp nhận (cùng cơ chế: hãng từ "xung đột / chưa rõ" sang Volvo Penta).

## Số liệu (so GỐC `origin/main` 440913c3; 996 lượt, 877 gói, 436 NCC, 0 lượt lỗi ở cả 5 cây)

| Cây | Top 30: lượt đổi / ra / vào / đổi điểm / chỉ đổi hạng | `all`: lượt đổi / ra / vào / đổi điểm / chỉ đổi hạng | chưa giải thích |
|---|---|---|---:|
| A | 6 / 2 / 2 / 4 / 38 | 348 / 12 / 49 / 1.345 / 54.241 | **0** |
| B | 0 / 0 / 0 / 0 / 0 | 61 / 34 / 34 / 47 / 9.952 | **0** |
| C | 374 / 182 / 181 / 600 / 1.519 | 836 / 547 / 0 / 23.731 / 412.068 | **0** |
| T | 376 / 184 / 183 / 604 / 1.556 | 840 / 593 / 83 / 25.076 / 431.752 | **0** |

- B: 34 ra + 34 vào = 17 dòng-lượt chỉ ĐỔI KHOÁ đầu phát (dòng không rời `all`); A + B + C ra = 12 + 34 + 547 = 593, vào = 49 + 34 + 0 = 83: khớp T. T đổi điểm 25.076 = 1.345 + 47 + 23.731 − 47 dòng do hai PR cùng đổi (cộng đúng tổng ở cả 47 dòng).
- `dropped` đổi: A 22 lượt, B 0, C 92, T 112; ở mọi lượt Δ`dropped` = (dòng ra) − (dòng vào); `rowflag` 0 lượt đổi.
- **Dòng chỉ đổi khi gộp (T mà không có ở A / B / C): 0** (top và `all`); dòng đổi của A / B / C mà T không có: 0. `modelFacts` của T = hợp đúng của ba cây (1.689 fact, 0 chỉ ở T). Ở cấp danh mục chỉ 3 khoá (1104C44TAG1, TAD1641GE, TAD1642GE) có phiếu `bore` cộng chồng khi A và C cùng đổi; không dòng nào đổi.
- Phân loại 100 % dòng đổi theo cơ chế: bảng ở các mục từng PR; cột `phân loại` / `cơ chế` trong TSV. "Trực tiếp" = khoá động cơ (hoặc hãng / đầu phát) đổi ở danh mục / `modelFacts` (fact đổi nằm ở `do-gop-luot-17-modelfacts.tsv`, danh mục ở `-danhmuc.tsv`, nhóm theo khoá ở `-co-che.tsv`); "hệ quả" = dịch chuyển hạng do dòng ra / vào / đổi điểm, đẩy khỏi / lấp chỗ top 30. Không có lượt đổi thứ tự hoà điểm không dòng trực tiếp.
- TSV `all` chỉ liệt kê dòng ra / vào / đổi điểm của A, B, C (T là hợp đúng, không liệt kê lại); dòng chỉ đổi hạng của `all` KHÔNG ghi từng dòng (A 54 nghìn, C 412 nghìn): chỉ đếm; top 30 ghi đủ cả dòng đổi hạng.

## Cây đo và merge

| Cây | Commit | Ghi chú |
|---|---|---|
| GỐC | 440913c3 (= `origin/main`) | |
| A | #1300 `sua-dong-nghi-sai` đầu **5c545920** (đúng khoá) + merge main 440913c3 → **5c7d5a6c** (cục bộ, không đẩy) | chưa chứa main |
| B | #1302 `cot-chep-lech` **f52834d8** (đúng khoá, đã chứa main) | |
| C | #1303 `duong-kinh-hanh-trinh` **6f33e082** (đúng khoá, đã chứa main) | |
| T | main + A (merge 5c545920) + B + C = **bfae19c4** | xung đột `web/catalog.js` ở 2 chỗ: (1) `rowExceptions`: `[...ROW_EXCEPTIONS, ...DISP_EXCEPTIONS, ...DONG_NGHI_SAI, ...COT_CHEP_LECH]`; (2) `applyRowException`: giữ cả `dropmake` (A) và `dropalt` (B). Không xung đột ở `web/CLAUDE.md` và test. Merge C vào sạch |

Test (`node --test suppliers/*.test.mjs`): A 2.207 (0 đỏ), B 2.198 (0 đỏ), C 2.216 (0 đỏ), **T 2.239: 2.236 đạt, 1 đỏ, 2 bỏ qua**. Đỏ: `duong-kinh-hanh-trinh-2.test.mjs:207` "(nhóm 8) victory n114 ba dòng WP4D66: bỏ bore, GIỮ 4 xi lanh và 4.16 L" (actual `disp` rỗng, expected `["4.16"]`): B bỏ `disp` 4.16 của ba dòng này (`COT_CHEP_LECH` C1), C đòi giữ.

Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc), `--bidhist <tệp>` (4 cây còn lại); bidhist MỘT bản, tải 01/12/2026 22:18:27 UTC (1.623 doc; ngoài repo). Tối đa 3 cây song song, 3.200–3.500 giây mỗi cây, RAM đỉnh 2,2–3,1 GB. Script phân tích ngoài repo, không commit; tệp kết quả thô không commit.

## A (#1300): MERGE ĐƯỢC về số đo

| Kỳ vọng | Đo được |
|---|---|
| mất 16 khoá rác | **16 khoá mất hẳn** khỏi danh mục: CF4015W, 14BAR, 10KPA, 1FC64556, 1FC64576, DC24V, JFG7006/6300, /10500, JFG10006/6300, /10500, JFG12006/6300, /10500, JFG15006/6300, /10500, JFG20006/6300, /10500 (đếm 16 ✓.). Không dòng nào của 996 lượt mang khoá này |
| dòng −8 ở khoá mất một loại thông số (CA6DL1-27D, CA4DF2-14D, WP4D118E200…) | **ĐÚNG, và cộng đúng cho cả 1.248 dòng**: mỗi dòng Δ = 8 × (số loại fact sau − trước, tối đa 8 loại, `config-bot.mjs:2251`): CA6DL127D, CA4DF214D, CA6DF218D / 221D, 4DW9245DHMS20W, 4ZTAA35G31, QSK38G29, S195M / S1100M / S1110M, WP23D36E200 / 58E200, WP4D118E200 (−8); TAG732GE −24 (bore + cyl + disp, mất cả khoá) |
| vantek TAD1640GE / TAD730GE +360 ở gói đòi Volvo Penta | **+360 ở đúng 2 lượt nêu Volvo Penta** (IB2300025731#0, IB2500173287#1); nhưng **+60 ở 95 dòng** (gói không nêu hãng): hãng từ "xung đột / chưa rõ" sang Volvo Penta (đã bỏ hãng "tên trang" Yuchai) |
| koop 22 bản ghi có nhiên liệu diesel | **0 dòng koop đổi** ở 996 lượt (không lượt đòi xăng / khí nào có dòng koop trong top / all) |

- Top 30: 6 lượt (3 lượt wintpower CA6DL127D −8, 1 vantek TAD730GE +60, 2 lượt wintpower CA6DF221D tụt khỏi top vì −8 và nhường chỗ dòng đã ở `all` cùng điểm: longkai 6M11G165/5, uleengen SC7H205D2).
- `all`: **12 ra**: WP4D118E200 6 (victory-generator 5, haifeng-taizhou 1; dung tích 4,5 L < 5,9 L: dòng haifeng-taizhou n2010 ghi "4L | 105/130 | 6.75", 4 × π/4 × 105² × 130 = 4,5 L còn 6,75 L = 6 xi lanh × 105 × 130, A bỏ số 6,75), S195M 3 (0,82 L < 1,532 L; 95/115, 1 xi lanh), CA6DF218D 3 (6 xi lanh, HSMT 4: nguồn depco n2301 / waeta n112). **49 vào**: TAG732GE 30 (A bỏ cyl + disp + bore của dòng mingbang n125 "MB-V150" ghi 4 xi lanh / 3,3 L / 105×127 cho TAG732GE: khoá không còn số nào nên dòng không bị loại, "thà thiếu"), QSK38G29 11 + G31 1, S1100M 3, S195M 3, WP4D118E200 1. Kiểm từng số trong lý do (36 tổ hợp NCC / động cơ / lý do): số ra có fact nguồn hoặc hình học nguồn khớp (xi lanh × π/4 × bore² × hành trình, sai số ≤ 1 %), số của lý do ở dòng vào không còn ở cây: **0 cờ**.
- `modelFacts`: 28 khoá đổi, 35 fact: bore 23 mất + 2 thêm, disp 5 mất, cyl 5 mất (ở `-modelfacts.tsv`, cây A).

## B (#1302): MERGE ĐƯỢC về số đo, lệch kỳ vọng

| Kỳ vọng | Đo được |
|---|---|
| dropspec không vào điểm; disp thắng không đổi | disp thắng không đổi (WP4D66E200 / E201 win 4,5 giữ). **NHƯNG 47 dòng `all` WP4D118E200 −8** (victory-generator 37, haifeng-taizhou 10): `oil` 14 là số duy nhất của khoá, bỏ thì mất loại thông số (số loại 5→4). Top 30: 0 dòng |
| chỉ 6 dòng `dropalt` agestar (6CTA8.3-G2, KTA19-G2 / G3, 60 Hz) đổi điểm đầu phát −40 / −80 | **6 dòng nguồn agestar** (GC198(S) n104 / n118, GC413(S) n104 / n118, GC500(S) n104 / n118) → **17 lượt**, 34 dòng ra + 34 vào = ĐỔI KHOÁ đầu phát (mất +40 "tra được đầu phát" của đầu phát bị bỏ); **toàn −40**, không có −80 (không gói nào nêu đầu phát ASG274H / 444D / 444E) |

- Điểm trước → sau: 159 → 119, 166 → 126, 169 → 129, 179 → 139 (6CTA83G2 / ASG274H); 162 → 122, 172 → 132 (KTA19G2 / ASG444D); 166 → 126, 169 → 129, 179 → 139 (KTA19G3 / ASG444E).
- `modelFacts`: 16 khoá, 17 fact: `oil` 14 mất ở 14 khoá WP… (victory-generator n114) và `disp` 4.16 mất ở 3 khoá WP4D66 (chỉ phiếu, win giữ). 0 khoá mất / thêm.
- `dropped` 0 lượt, `rowflag` 0.

## C (#1303): KHÔNG MERGE ĐƯỢC (1 dòng ra sai)

| Kỳ vọng | Đo được |
|---|---|
| +8 điểm mỗi loại thông số MỚI của khoá | **ĐÚNG 23.731 / 23.731 dòng đổi điểm** (Δ = 8 × Δ(số loại fact, tối đa 8)); +8 (14.075 dòng), +16 (9.655), −8 (1 dòng) |
| `geoKeep` đổi 2 khoá (PTAA20V-EG1345 / EG1480) | hai khoá có thêm `bore` (honny-dongguan n101 / n102: 135×145, 134×145); `geoKeep` không lộ ra ngoài `modelFacts`, không đo riêng |
| `calcL` mới 18 khoá | **19 khoá `disp` mới** (chưa có trước): N4100DS30, 6126A260DE, R6105ZDS, R6105AZLDS, R6105BZLDS, N4105DS38 / 42 / 46, 612642D / DE, 612668D, WT12D308E, R6105ZLDS, R6110ZLDS, WT13360DE, WT13A390DE, WT13330DE, R4105BZLDS, L12V200ZLT2 (6126A260DE và R6105ZLDS không có phiếu); lệch 1 so kỳ vọng 18: không có danh sách 18 khoá để đối chiếu |
| dòng ra / vào do dung tích / xi lanh mới so được: từng dòng đúng số nguồn | **547 ra, 0 vào** (242 `disp`, 159 `maxDisp`, 146 `cyl`) trên 37 động cơ. Đúng với số nguồn (kiểm số trong lý do với fact nguồn và hình học xi lanh × π/4 × bore² × hành trình, 268 tổ hợp): **546 / 547**. **1 SAI**: changchai ZN390, IB2300026252#0 (hạng 235, điểm 66): C đọc 4 xi lanh, nguồn n2002 ghi "3-90×95" (HSMT đòi đúng 3) |

- **Cơ chế lỗi (cần quyết định 1)**: changchai n2002 / n2003 ghi mô hình bảng dọc, dòng "发动机 | 柴油机型号 | ZN390 | ZN485 | 7N490B | 4L68" có hai ô nhãn, dòng "缸数-缸径×行程(mm | 3-90×95 | 4-85×95 | 4-90×100 | 4-95x100" một ô nhãn: C ghép lệch một cột. Lệch tương tự đã có ở main cho `排量` (ZN390 = 2,156 L trong khi nguồn ghi 1,813). Các dòng ra khác của changchai (ZN390 IB2300107769#0 HSMT 2, ZN485 ×3 HSMT 3, 7N490B / 4G33 IB2400474549#0 HSMT 2) vẫn đúng chiều (nguồn 3 ≠ 2; 4 ≠ 3; 4 ≠ 2) dù số bore / cyl trên fact lệch.
- 8 tổ hợp không có fact `modelFacts` (số từ ô của chính dòng; changchai 5, jet-power 2V100 3): soát tay với nguồn: jet-power 2V100 "2-100×88" (đúng, 2 xi lanh), changchai như trên.
- Lệch kỳ vọng nêu trong `duong-kinh-hanh-trinh-3.md` (suy từ `build()`, chưa đo): 6126-42DE KHÔNG lên lại top 30 mà vẫn RA `all` ở 4 gói (disp 9,73 L < ngưỡng, 20 dòng; `maxDisp` 14 dòng): số 9,73 có ở nguồn (gordon n101 "6-126×130 | 9,73", wintpower n103; hình học 9,726) nên các dòng này ra ĐÚNG số nguồn; "đã bỏ 9.73" của tài liệu không xảy ra. Xem `-ra-theo-dong-co.tsv` (47 cặp động cơ / lý do).
- Ngoài phạm vi mô tả: 78 fact `oil` thêm (victory-generator n104 30, n112 48) và `coolant` / `dims` / `speed` ở 47 + 9 + 2 khoá; 292 fact `bore` cũ mất (giá trị trơ như "128" thành "128 × 145"), 942 thêm; bảng ở `-modelfacts.tsv`, cây C.
- Top 30: 374 lượt: 182 ra (51 ra `all`, 128 bị đẩy khỏi top còn ở `all` cùng điểm, 3 ra vì đổi điểm), 181 vào (49 lấp chỗ bằng dòng đã ở `all` gốc cùng điểm, 132 vào vì đổi điểm +8 / +16), 600 đổi điểm.
- `modelFacts`: 540 khoá đổi, 1.637 fact (bore 292 mất / 942 thêm, cyl 258 thêm, oil 78 thêm, disp 67 thêm), 8 khoá thêm hẳn (R4108IZLD, K490D, R4108IZD, 6126A275DE, WT12D308E, 1104A/C44TG2/1104DE44TAG1, K495D, R6108ZLD1). Danh mục: 553 khoá (bore 552, cyl 168, oil 47, coolant 47, disp 42, dims 9, speed 2).

## T (A + B + C)

- Số đo = hợp đúng A + B + C (xem trên): 593 ra, 83 vào, 25.076 đổi điểm; đổi điểm của dòng hai PR cùng đổi cộng đúng (47 dòng). Top 30: 376 lượt, 184 ra, 183 vào, 604 điểm. Một dòng ra sai (ZN390 của C), kế thừa.
- Test 1 đỏ (xung đột nội dung B ↔ C, mục câu 2); không ảnh hưởng số đo.

## Cách phân loại và kiểm

Mỗi lượt: dòng top / `all` ghép theo khoá dòng (NCC | động cơ | đầu phát | khoá chữ dòng + lần xuất hiện thứ n), so với GỐC. (1) Dòng chỉ có ở một phía = ra / vào; ra và vào cùng NCC / động cơ / chữ dòng khác khoá đầu phát = "đổi khoá đầu phát". (2) Điểm đổi = đổi điểm. (3) "Trực tiếp" khi khoá động cơ (hoặc đầu phát) có đổi ở danh mục (hãng, mọi thông số kể cả phiếu / `win`) hoặc ở `modelFacts` (so MỌI khoá, origin `all`); điểm đổi được kiểm bằng công thức `8 × min(số loại fact, 8)` ở `config-bot.mjs:2251` (khớp 100 % dòng không đổi hãng). (4) Chỉ đổi hạng: tách khỏi nhóm cùng điểm các dòng trực tiếp; còn lại cùng thứ tự = dịch chuyển; khác thứ tự = hoà điểm (0 lượt). (5) Top 30: dòng ra mà còn ở `all` cùng điểm = bị đẩy; dòng vào đã ở `all` gốc cùng điểm = lấp chỗ; đã ở `all` gốc khác điểm = vào vì đổi điểm. (6) `ruled` của dòng ra / vào: chạy lại `candidates` cho các lượt có dòng ra / vào, ở cây và ở gốc (cột `ruled gốc (dòng vào)`, `ruled cây (dòng ra)`). (7) Số nguồn: số trong lý do `ruled` đối chiếu với fact nguồn và hình học; ca không fact đọc nguồn `sources/` bằng tay. Giới hạn: `modelFacts` đo ở origin `all` (nhóm xuất xứ nhỏ hơn không đo riêng); kiểm "đúng số nguồn" là kiểm số trong lý do với fact / hình học, không đọc lại từng bảng gốc (đọc tay chỉ ở changchai, jet-power 2V100 và các ca không fact).
