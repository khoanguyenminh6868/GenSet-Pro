# sua-ncc-1512 — sửa NCC theo các câu Khoa duyệt 15/12/2026 (3 PR nháp, không merge)

**Kết luận:** 8 / 9 mục xong trong 3 PR nháp, CI xanh; mục 5 (fg-wilson P26-3S / P40-4S) BỊ CHẶN: mạng phiên cloud không tới www.fgwilson.com (proxy 403), PDF / chữ hai tờ không có trong repo hay nhánh tải nào → cần điều phối cấp.
Gốc đo: main 55b90194 (sau #1705, #1697, #1707); main sau đó nhận #1698 (điều tốc), #1710 (đơn vị công suất động cơ), #1711, #1724 — CHƯA gộp vào 3 nhánh, số đo top 30 là trên 55b90194 (soát nên đo lại nếu #1698 / #1710 đụng cách chọn máy). Bidhist chung một bản (tải 14/12 17:33Z, 990 gói / 1.129 lượt, 0 lượt lỗi ở mọi lần đo).

| PR | Mục | Đầu nhánh | Bản ghi trước ↔ sau (mọi bản ghi) | Top 30 (1.129 lượt) |
|---|---|---|---|---|
| #1713 A dữ liệu | 1 genesal, 2 aoke, 3 uleengen, 4 winco GC160, 6 lees LSSM2500S3 | 5a8d92d2 | 20 đổi, 7 mất, 3 thêm — đúng danh sách | 136 lượt đổi: 340 vào / 338 ra / 230 đổi điểm / 17 chỉ thứ tự |
| #1714 B bộ đọc | 7 416 V + agestar, 8 fg-wilson tên đôi | bd877dde | 90 đổi (chỉ thêm `voltage` 416V), 0 mất | 4 lượt đổi: 8 vào / 8 ra / 0 đổi điểm |
| #1715 C comappower | 9 kích thước 78 tờ | 265d1f52 | 78 đổi (+153 ô dims), 0 mất | 26 lượt: 36 vào / 36 ra = cùng dòng đổi khoá, 0 đổi điểm |

Số chính:
- A: genesal 13 bản ghi standby STP → prime PRP; aoke bỏ 3 ô dung tích; uleengen 4 bản ghi đầu phát mã trơn mất; winco 2 bản ghi xăng mức K; lees n1456 prime 2250 / 1800.
- A top 30: MỌI lượt đổi có nguyên nhân thuộc PR (script so cả danh sách đầy đủ của lượt): 130 lượt có dòng đầu phát 274C / 184G / 274K (NCC bất kỳ) đổi điểm vì hết "mượn" số tờ uleengen (−3 mỗi khoá fact; ở 25 lượt dòng đó trước bị trừ nặng vì tờ uleengen ghi "Voltage Regulation 1%" trái HSMT ±0,5 %, nay "cần xác nhận" → +261…+294); 4 lượt genesal vào danh sách nhờ prime; 2 lượt dòng 6135AD3 NCC khác đổi điểm vì hết phiếu dung tích 4 L của aoke. Lees LSSM2500S3: vào danh sách đầy đủ 4 → 12 lượt, không vào top 30.
- B top 30: 4 lượt (IB2200063776#0, IB2500068145#0, IB2500394492#1, IB2600192365#0): dòng web fg-wilson tên đôi (P1650-1M / P1650-1, P1875-1M / P1875-1, P2000-3M / P2000-3, P2250-3M / P2250-3) gộp vào dòng tờ cùng tổ máy; tờ ghi đầu phát FGM… nên dòng giữ ở nhóm "trái câu đồng bộ thương hiệu" (xếp sau, luật cũ như P250-5) → rời top 30; 8 dòng NCC khác vào thay, điểm không đổi (1 dòng welland QSK60 ra do trần mỗi hãng / động cơ khi xếp lại). 416 V: 0 lượt đổi.
- C top 30: 26 lượt, 36 dòng comappower "ra" và đúng 36 dòng "vào" là CHÍNH dòng đó (khoá dòng do-gop = chữ cả tờ, nay thêm 2 dòng kích thước), điểm y hệt; 0 dòng NCC khác. Script ghép cặp: 0 cặp lẻ.
- verify 0 lỗi, `quality --check` không chỉ số nào xấu đi (cả 3 nhánh, log CI), spec-diff 0 đảo vai, cờ dòng (row-flags) B: 208 = 208, `tab-to-may-so` C: 0 lệch.

Câu cần Khoa (`cau-hoi/sua-ncc-1512.md`, đều không chặn): C1 cấp PDF fg-wilson P26-3S / P40-4S (đề xuất: điều phối đưa lên nhánh tải, nạp tiếp vào PR A); C2 bảng web uleengen còn 266 bản ghi đầu phát mã trơn (đề xuất: giữ); C3 4 bảng kaichen / superwatt sẽ có dòng kích thước ở lần cào sau (đề xuất: chờ lần cào sau).
Giữ nguyên như brief: Winco TAD1641GE / TAD1642GE / NEF67 (bỏ), 13 ô `KP_SPEC_SKIP` (bỏ), wintpower theo tờ, gói 609805 / 595853, powerzoo `33TNV88-GGE`, acepow n112 `Accessed`, shunfeng n103 "(50HZ)".

Phép kiểm: tự chạy (script riêng ở phiên: dump mọi bản ghi `fromSupplier` + `gensetsOf` theo nội dung, so `tablesOf` trên 18.622 tệp nguồn, do-gop + so top 30, row-flags, tab-to-may-so, probe từng lượt); CI trên đúng SHA đầu nhánh: verify, test suppliers (3.405 / 0 lỗi), test web, spec-diff, quality.
TSV dòng vào / ra / điểm: `nghiem-thu/sua-ncc-1512-{a,b,c}.tsv` (chỉ số thông báo, khoá dòng NCC, điểm).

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
