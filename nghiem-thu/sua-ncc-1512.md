# sua-ncc-1512 — sửa NCC theo các câu Khoa duyệt 15/12/2026 (4 PR nháp, không merge) — cập nhật 14/12/2026 ~22:20 UTC

**Kết luận:** mọi mục của brief + bàn giao XONG. PR A #1713 thêm lees kVA, thứ tự n1347, 4 tờ fg-wilson; PR D #1726 mới (± và phẩy thập phân). CI xanh cả hai, SHA chốt, ngừng đẩy. B #1714 / C #1715 không đụng.

| PR | Đầu nhánh (chốt) | Bản ghi main ae8f32d2 ↔ nhánh (mọi bản ghi, theo nội dung) | Top 30 (1.129 lượt, bidhist 14/12 20:59Z) |
|---|---|---|---|
| #1713 A | 07bb6239d7d5ded60bf6a07922b5e30e3bd3623f | 81.216 → 81.220: 22 đổi, 7 mất, 11 thêm — đúng danh sách | 143 lượt đổi = 136 (mục cũ) + 7 (fg-wilson) |
| #1726 D | d00477c32871f557af363d526396f10ffef9b749 | bản ghi 0 đổi; chuẩn hoá 242.297 giá trị: đúng 30 đổi | 1 lượt đổi |

Số chính:
- A mới: lees n1467 LSP88S3-E standby 88 / prime 80 kVA, n1556 LSP200S3-E 200 / 180 kVA, kW TRỐNG (`kvaOnly`); 10 bảng + nguồn a5 (n1347 …) về đúng thứ tự trước #1705 (0 dữ liệu đổi; spec-diff CI ghi 340 mất / 344 thêm chỉ vì so theo chỉ số bảng). fg-wilson n1079 P26-3S 24/24 · 26/26, n1080 P40-4S 36/36 · 40/40 (`@1103C-33TG3`), n1081 P500-3_SA 450/360 · 500/400 (tổ máy riêng), n1082 P400-3 350/280 · 400/320 (tờ tiếng Tây Ban Nha, dòng liệt kê nguyên văn). Số pha P26-3S / P40-4S để trống (C4).
- A top 30: đo thêm mốc giữa 4ca0bc73 (= A cũ gộp main, chỉ để tách nguyên nhân). main → 4ca0bc73: 136 lượt, MỌI dòng đổi của danh sách đầy đủ khớp nguyên nhân cũ (đầu phát 274C/184G/274K 2.035, uleengen 121, genesal 11, aoke 3). 4ca0bc73 → 07bb6239: 7 lượt, 7 vào / 7 ra đều fg-wilson (dòng tờ mới thay dòng web cùng tổ máy, P26-3S thay P26-3SU cùng động cơ, P500-3_SA vào); thêm genlitec P400-3 222 → 270 điểm (cùng 2206A-E13TAG2 / FG29A280, có thêm số tờ hãng). Lees kVA: 0 lượt.
- D: voltgent n1560–1563 tỉ số nén 1 → 16,6 / 16,8 (`cond.tol` 1); powerpack 26 trang phẩy thập phân → 26 dung tích đọc được (4,087 … 30,561 L); 11 trang powerpack lẫn + mọi trang himoinsa / himoinsa-china giữ "chưa đọc được". Top 30: IB2300089882#0 (HSMT 18:1 chính xác) 3 dòng 4D30TIG01/5 bị loại (16,6; ±1 vẫn < 18), lees LSY55S3 + lister-petter vào hạng 29 / 30.
- verify 0 lỗi; CI: A suppliers 3.451 / 0, D 3.449 / 0; `quality --check` không xấu đi (cả hai, log CI); spec-diff 0 đảo vai.

Câu cần Khoa (`cau-hoi/sua-ncc-1512.md`): C4 số pha P26-3S / P40-4S (không chặn); C5 mới (không chặn): dung sai "±1" của tỉ số nén chỉ ghi ở `cond`, bước loại vẫn so số 16,8 — có cần xét dung sai không (đề xuất: không, giữ số chính như các nguồn khác).
Phép kiểm: tự chạy (script riêng: dump `fromSupplier` mọi NCC so theo nội dung; dump `normalizeRecord` mọi giá trị; do-gop main / A / mốc giữa / D cùng bidhist + so top 30 + so danh sách đầy đủ theo mẫu nguyên nhân); CI trên đúng SHA chốt: verify, test suppliers / web, spec-diff, quality.
TSV: `sua-ncc-1512-a2.tsv` (main → A, 934 dòng), `sua-ncc-1512-a2-fgw.tsv` (mốc giữa → A), `sua-ncc-1512-d.tsv`; bản cũ `-a/-b/-c.tsv` đo trên 55b90194.
Mục 4 bàn giao: genesal "26 ô" = 13 dòng bảng + 13 câu trích chứa chuỗi "PRP/STP", bản ghi đổi 13; aoke "hai ô" = hai MODEL 6135AD-3 + C7.1, ô C7.1 "6" có ở HAI dòng DE150E0 / DE165E0 → 3 ô.

## Chi tiết phần thêm 14/12 tối (bàn giao sua-ncc-1512-ban-giao.md)

### PR A — lees (mục 1, 2)
- `LEES_POWER` mục `kvaOnly`: "LSP88S3-E" ["| kVA | 88"] / ["| kVA | 80"], "LSP200S3-E" ["| kVA | 200"] / ["| kVA | 180"]; mỗi dòng có đúng một lần trong chữ nguồn, kVA standby = số trong tên, prime < standby (luật cũ giữ). Ghi chú "hãng in đảo hai số kW" (standby 64 / prime 70.4; 144 / 160).
- `rows` hai tờ dựng lại = `sheetPick` chữ sau `From:`: thêm đúng 2 dòng mỗi tờ, 0 dòng mất, thứ tự giữ (đối chứng: n1456 / n1549 dựng lại ra y bảng lưu).
- Thứ tự: không chỉ n1347 — #1705 dời cả 10 bảng a5; dãy n của `specTables` và `sources` nay giống hệt trước #1705 (9f043921^).

### PR A — fg-wilson 4 tờ (mục 3)
- Nạp chèn thẳng (cách pdf-edge), n1079–1082 sau n1078, Accessed 2026-12-14 (ngày KHOAMINIPC tải), From = trang web n114 / 121 / 157 / 154, chữ nguồn = `pdfText(.table.txt)`. `sheetTake` (dựng lại `webSets`): P26-3S "model chưa có trên web", P40-4S "cấu hình riêng", P500-3_SA "model chưa có trên web" (khoá P5003SA ≠ P5003), P400-3 "web".
- P26-3S: 1103A-33G1 Perkins, FGL20050-M, pf 1, 230 V, 37 thông số động cơ + 11 đầu phát; dung tích "3.3" để trống (luật một chữ số). P40-4S: 1103C-33TG3, FGL20080-M, chữ tờ không có số của khối "Engine Technical Data" (ô trống trong PDF) → không đọc; hãng động cơ trống (ô "Engine Make" rỗng).
- P500-3_SA: 2506A-E15TAG1, FG29A360, 400/230 V; dung tích "15.2" để trống.
- P400-3 (`FGW_ES_SHEETS`): đọc công suất ("| Tensión, frecuencia | Potencia continua" / "De emergencia" / "| 400/230 V, 50 Hz | kVA | 350 | 400" / "| kW | 280 | 320"), "Potencias en el factor de potencia 0.8.", "| Marca del motor | Perkins", "| Modelo de motor: | 2206A-E13TAG2", "| Marca del alternador | FG Wilson", "| Modelo de alternador: | FG29A280", "| Cuadro de control: | FG100", Largo / Ancho / Altura, Peso (seco) / (húmedo), "Capacidad del depósito de" 888, "N.º de cilindros" 6, Diámetro / Carrera 130 × 157, "Relación de compresión" 16.3:1, "Tensión" 24, "Velocidad del motor" 1500, "Potencia bruta del motor continua" 324.2 / "de emergencia" 368.4, "Consumo de combustible a … 50 Hz en potencia continua" 68.6 / 52.6 / 37.1 và "50 Hz en emergencia" 77.8 / 59.3 / 41.6, "Flujo de aire de combustión continuo / de emergencia" 21.3 / 23.6, "Capacidad del sistema de refrigeración" 45.2, "Flujo del aire de refrigeración del radiador" 398.4, "Capacidad total de aceite" 40, "Máxima contrapresión permitida" 10, "Caudal de gases de escape" 56.6 / 64.8, "Temperatura de gases de escape" 573 / 630, "El equipo cumple las normas siguientes"; đầu phát: N.º de cojinetes 1, Clase de aislamiento H, Paso del devanado 2/3, Cables 12, IP21, SHUNT, A106 MKII, Sobrevelocidad 2250, Regulación de la tensión +/- 1.0, TIF 50, THF 2. KHÔNG đọc: "En línea", "Turbocargado", "Agua", "Electrónico", "3 polos MCCB", câu môi trường / quá tải, "Cilindrada 12.5" (một chữ số), bảng mã điện áp.
- Test: `pdf-edge-fg-wilson.test.mjs` 82 tờ + test 4 tờ (pha trống, P500-3_SA ≠ P500-3, dòng Tây Ban Nha đổi chữ → số đó không đọc); `bo-doc-edge` đếm ghi chú một chữ số 79 + 80.

### PR D #1726
- `compr`: "^a ± b : 1$" → num a, cond.pm / cond.tol b. Quét `cn/*.json` (bản ghi + chữ bảng): chỉ 4 ô voltgent; chenxing "≤±1" là ô ổn áp cạnh "压缩比 | 14.5:1", không liên quan. `comprFig` (config-bot, đọc cả yêu cầu HSMT) không đổi.
- `DEC_COMMA_PAGES` powerpack 26 trang: kiểm MỌI số thập phân của bảng lưu + chữ trang `sources/powerpack/<n>.md` (gồm tên trang, câu "63 kVA (50,4 kW)"): 0 số chấm thập phân. Trang lẫn bỏ: n182 / 220 / 222 / 223 / 224 ("22.5 : 1", "19.1:1" …), n189 / 192 / 194 (tiêu hao "383.8"), n190 / 212 / 213 (tên trang "17.6 kW", "10.4 kW"). himoinsa / himoinsa-china: mọi trang có "12.5 kVA" / "13.7" (chấm thập phân) cạnh "1.500 r.p.m." / "Length: 1.480 mm" (chấm hàng nghìn) → không trang nào.
- 30 giá trị đổi: powerpack n102 4,087; n113 / 116 / 118 / 121 9,726; n130 / 133 4,087; n152 / 164 / 165 / 166 21,927; n158 11,051; n159–161 14,618; n162 / 163 18,273; n176 1,131; n177 / 179 / 180 30,561; n209 22,921; n218 / 219 4,087; n225 / 226 4,412 L; voltgent n1560 16,6, n1561–1563 16,8.

## Chi tiết PR A (#1713)

1. genesal-energy (C10): 13 `productLines` n2003–2015 ghi `rating: standby` = số STP của dòng "PRP/STP (kVA) a/b" → `prime` = a (câu trích của nguồn đã chứa dòng đó). Bản ghi: 22→20, 44→40, 110→100, 200→180, 330→300, 440→400, 500→450, 650→590, 825→750, 880→800, 900→800, 1100→1000, 1250→1130 kVA (standby → prime). n2003 / 2005 / 2011 đổi `line` ("Gama de potencia …" → "PRP/STP (kVA) a/b", dòng đầu có số prime) nên so theo nội dung hiện "mất + thêm"; khoá dòng row-flags của 3 dòng đổi. "26 ô" của câu hỏi = 13 dòng bảng + 13 câu trích chứa chuỗi; bản ghi đổi là 13.
2. aoke-yangzhou (C6a): `dropspec` disp n164 AOKE-S110 6135AD-3 "4" (6 × π/4 × 105² × 124 = 6,44 L), n161 DE150E0 / DE165E0 C7.1 "6" (L6 × 105 × 135 = 7,01 L; DE200E0 "7", DE220E0 "7.0" cùng bảng giữ). Spec-diff: đúng 3 ô "disp bỏ".
3. uleengen (C1): `uleenGF` không dựng bản ghi đầu phát khi tờ chỉ ghi mã khung không hãng: n1001 UC100GFS 274C ("| STAMFORD" + "| TECHNOLOGY ALTERNATOR/ | 274C"), n1002 UP100GFS 274C, n1004 UY30GFS 184G, n1007 UY200GFS 274K ("Stamford technology alternator Wattek/ | 274K"). Mất 4 bản ghi đầu phát (cùng ô altPhase / pf / ip / excit / vreg / freg của chúng); động cơ giữ mọi ô, `other` → trống. n1006 Leroy Somer TAL-A42-G giữ. Dòng vẫn trong `rows`.
4. winco (C15): `WINCO_GASOLINE` thêm n1001 ("| ENGINE BRAND | HONDA" + "| ENGINE MODEL | GC160 OHC") và n1002 ("GC160"); `fuelWhy` "QUYẾT ĐỊNH của Khoa 15/12/2026 … Honda GC160". Không tải wincogen.com.
6. lees-power n1456 LSSM2500S3 (sau #1705 merge 14/12): `LEES_POWER` thêm mức prime = dòng "| 2250 | ØThe generator set and its components are prototype-tested, factory-" + "| Power | kW | 1800 | ØThe 50Hz generator set offers a AUS 2012 listing and CE 2015" (chữ thô `sources/lees-power/1456.md`; 1800 = 0,8 × 2250; 2250 < standby 2500). Câu trích `-layout` (nhánh `pdf-dot-3/tai`, `LSSM2500S3-aidnpBpoKqqRliSmjqkmmlpl__40e8398c.layout.txt`, bản `__db0d3b41` giống hệt) ghi trong mục, kiểm từng dòng có trong tệp: "              Standby kVA                  2500" / "                                  kW       2000" / "                                           2250" / "Power        Prime kVA                     1800". `rows` tờ ở `cn/` + `datasheets/` = `sheetPick` chữ tệp nguồn (thêm đúng 2 dòng; đọc lại ra y).

## Chi tiết PR B (#1714)

7. `row-flags-lib.mjs` `VOLTS` + 416; `HEADER_VOLTS` + jet-power n112 / n115 / n123 "416V / 60Hz / 1800RPM" → 90 bản ghi (n112 64, n115 10, n123 16) thêm `voltage` "416V"; n105 (cùng tiêu đề, tần số trống) không. `STD_VOLT` của catalog.js không đổi. agestar "400-230V": vẫn trống; `spec-norm` `voltage` không đọc "a-b" giảm dần, a/b ≈ √3 ± 2 % là dải (→ `missing: number`): spec-diff phần chuẩn hoá chỉ đổi 90 ô 416V, mọi giá trị khác giữ y kết quả. Row-flags cả danh mục: 208 = 208 dòng y hệt.
8. `oneSetRows` (config-bot): dòng web fg-wilson tên đôi vào nhóm của dòng tờ khi tên tờ trùng đúng một vế (`TWO_NAME_SUPPLIERS` chỉ fg-wilson); gộp theo luật cũ. 11 tên web đôi; P1100-1M web 1000 / 800 ↔ tờ 1010 / 808 kVA / kW (`powerAgree` lệch) → giữ riêng.
- Top 30 chi tiết: `nghiem-thu/sua-ncc-1512-b.tsv` (16 dòng). Dò lượt IB2600192365#0: dòng web 139 / 126 điểm rời, dòng tờ P1650-1M (197) / P1875-1M (184) giữ, why "trái câu đồng bộ thương hiệu … 2 hãng khác nhau".

## Chi tiết PR C (#1715)

9. `crawl-specs` `LABEL` + "(open|silent) type dimension". `tablesOf` cũ ↔ mới trên 18.622 tệp nguồn: 82 tệp đổi, chỉ THÊM dòng, thứ tự giữ (comappower 78; kaichen-jiangsu n101 / n108 và superwatt-swt n110 / n133 chưa dựng lại → câu C3). 78 bảng `cn/` + `specs/` thay `rows` = `tablesOf(chữ nguồn)` (chỉ khi bảng lưu = kết quả bộ cũ). Bản ghi: 75 tờ thêm `encSpecs` dims open + enclosed, 3 tờ (n178 / n184 / n192, vỏ "40ft High Cube Container mm") thêm dims bản trần ở `specs`; n141 vỏ "6058×2438×2900 (20ft Container) mm" đọc như tờ khác. 0 ô mất. `tab-to-may-so`: 448.755 giá trị, 0 lệch.
- Top 30 chi tiết: `nghiem-thu/sua-ncc-1512-c.tsv`. Ô kích thước nằm ở `encSpecs` (75 tờ) mà `modelFacts` / `candidates` không đọc; 3 ô ở `specs` (n178 / n184 / n192) không đổi điểm ở lượt nào.
