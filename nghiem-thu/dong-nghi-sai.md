# Dòng nguồn nghi sai A–H (điều tra, không sửa mã, không PR) — 01/12/2026
**KẾT LUẬN.** 27 dòng nhóm A–D (A: 12 dòng được giao + 4 dòng thêm cùng nguyên nhân; B: 7; C: 3; D: 1) xếp: **A 13 / B 9 / C 5** (A = NCC khác ghi số khác cho ĐÚNG mã; B = chỉ nội tại hoặc cùng NCC / mã gần; C = không đủ, hai ô cùng sửa được). Đề xuất: `dropspec bore` 13, `dropspec cyl+bore` 2, `dropspec cyl` 2, `dropspec disp` 2, `dropspec cyl+disp` 1, `fixspec` 1 (hoặc drop), giữ bỏ đã có 1, **để lại 5** (đều C, chờ Khoa). Chi tiết từng dòng: `dong-nghi-sai.tsv` (113 mục, cột nhom A/A+/B/C/C+/D/E/E+/F/F+/G/H).
**Nhóm E/F/G/H (luật bộ đọc, đã đo trước ↔ sau trên 65.000 bản ghi bằng bản `catalog.js` sao chép, KHÔNG sửa repo):**
- E (liangdi "CF-40 15W"): 4 bảng liangdi có dòng đầu bị đưa vào `header` dạng cặp nhãn|giá trị → đọc như bảng dòng, `isCode("CF-40 15W")` đúng. Luật `JUNK_CELL` (cấp dầu API / "15W-40" / số + kPa·bar·V / "DC 24V") chặn **7 bản ghi** (liangdi 5, repower-gas "1-4bar", sunkings n109 "DC 24V"), **0 bản ghi thêm / đổi**. Luật rộng "bảng cặp nhãn = bảng nhãn" ĐÃ THỬ VÀ BỎ (thêm 15 bản ghi sai ở stone-power, tecgen, sunkings, haut-power).
- F (vantek n105 gắn "Yuchai"): nguyên nhân `makesFor` (catalog.js ~1721) lấy hãng từ tên trang không kiểm model. 17 dòng Volvo Penta (TAD/TAG/TWD, ≥8 NCC khác ghi Volvo Penta cho 16 mã). Luật chung (hãng tên trang bị bỏ khi model khớp `FOREIGN_MODEL` hãng khác, trừ Baudouin/Doosan/Hyundai/Daewoo/Deutz) đổi **130 bản ghi / 26 bảng**, chỉ vantek (16) chắc chắn; còn lại có thể hàng thật (Lovol–Perkins, SDEC–Mitsubishi) → Q8.
- G (shengdong n101): `engineTable` (catalog.js:1826) cho NCC `engine_maker` coi mọi mã đầu hàng là động cơ. Luật "tiêu đề có 发电机/alternator, không có động cơ / 机组 / genset thì không đọc" đổi đúng **12 bản ghi, 0 thêm**; không có công suất nên `candidates` dự kiến không đổi (chưa chạy candidates).
- H (nhiên liệu): koop `Fuel brand` NHẬN (thêm `brand` vào `FUEL_KIND_LABEL` của nhánh nhien-lieu-p1-p2: **22 bản ghi koop ∅→diesel, 0 NCC khác đổi**). hiearns `Fuel 燃油`: KHÔNG làm (3 bảng 0 bản ghi; "Fuel oil consumption" cũng chặn diesel).
**Phát hiện thêm quan trọng:** (1) depco n2299–n2303 cùng lỗi hành trình 115 (uleengen/waeta/mecca xác nhận 110×125, 110×135) → A13–A16; (2) các `dropspec disp` cũ của depco n2299 / n2302 giữ nguyên là đúng (NCC bất đồng 7,13 / 6,55 / 6,56), nhưng lý do "không NCC khác ghi 7.13" không đúng với n2300 (uleengen ghi 7.13) — n2300 chỉ cần bỏ bore; (3) aosif n1060 QSK38-G31 cũng ghi 16 xi lanh (C03); (4) kangwo n110 cột dung tích lặp 1.63 / 1.6 (B03).
**CÂU CẦN CHỦ DỰ ÁN QUYẾT (kèm đề xuất):**
- Q1 depco n2165 / n2166 (4D35ZD, 98 X 105, 3,47 L): hai ô cùng sửa được (hành trình 115 hoặc dung tích 3,17), không NCC nào ghi. PA1 để lại; PA2 `dropspec bore + disp`. **Đề xuất PA1 (để lại, theo luật căn cứ).**
- Q2 huipu OSK60G21 (159*159, 16 xi lanh, 60.2 L): PA1 `dropspec bore`; PA2 `fixspec 159*159→159*190` (cùng bảng G3 / G4 ghi 159*190). **Đề xuất PA1** (không NCC nào ghi đúng mã OSK60G21).
- Q3 depco n2595 S8000AM1.S550 (3 xi lanh, 104×132, 4,5 L): cyl→4 hoặc disp→3,36 đều sửa được. PA1 để lại; PA2 `dropspec cyl + disp`. **Đề xuất PA2** (mâu thuẫn rõ, không ô nào có bằng chứng).
- Q4 mingbang n125: sau quyết định 20/11 (bỏ cyl + disp hàng 8–15) bore 105*127 vẫn đứng ở hàng 5, 8–15 dù chính nhận định nói bore cũng sai. PA1 giữ; PA2 `dropspec bore` cả 9 hàng. **Đề xuất PA2**, và MB-V150 (TAG732GE) bỏ cyl + disp (B04).
- Q5 huipu HP425D / HP441D (6 xi lanh, 135*150, 25,8 L): cyl→12 hoặc disp→12,88. PA1 để lại; PA2 `dropspec cyl + disp`. **Đề xuất PA2.**
- Q6 haifeng HF-100GF (4L, 105/130, 6,75 L): PA1 `dropspec disp` (15+ NCC ghi 4 xi lanh 4,5 L cho WP4D100E200 / E201); PA2 `dropspec cyl + disp`. **Đề xuất PA1** (không bỏ cyl vì khoá chỉ còn "6" của victory-generator, nguồn chép một khối số cho mọi mã).
- Q7 honto BC-64GF / jianghao JHP-64GF / aosif n1060: `dropspec` (an toàn) hay `fixspec` (100×127→105×127; 16→12) vì ≥3 NCC khác ghi đúng mã. **Đề xuất `fixspec` cho aosif n1060 và honto / jianghao 105×127**, các dòng còn lại dropspec.
- Q8 luật F: PA1 ngoại lệ tường minh vantek-jiangsu n105 (17 dòng); PA2 luật chung (130 bản ghi / 26 bảng, danh sách `F+` trong tsv). **Đề xuất PA1.**
- Q9 duyệt luật E (7 bản ghi), G (12 bản ghi), H koop (22 bản ghi, PR #1294 thêm `brand`): **đề xuất duyệt cả ba.**
(Không sửa mã; 3 PR cùng đụng `web/catalog.js` nên phần sửa giao sau.)

---
## Phương pháp
- Bộ đọc thật: `GenbidCatalog.fromSupplier` của `web/catalog.js` trên `main` chạy từng NCC của `suppliers/cn/*.json` (436 hồ sơ, 65.000 bản ghi, 4.571 ghi chú). Hình học = π/4 × bore² × stroke × xi lanh (cột `hinh_hoc`). "NCC khác ghi" = dòng nguyên văn trong `cn/` chứa ĐÚNG mã (khớp chuẩn hoá `keyOf`); mã gần (khác hậu tố) chỉ ghi để tham khảo, không dùng làm căn cứ. Không có bản lưu trang gốc `suppliers/sources/` được dùng thêm; mọi dòng trích đều có trong `cn/`.
- Ảnh hưởng `candidates` (cột `anh_huong_candidates`): với mỗi khoá model, đếm NCC còn số của khoá thông số sau khi bỏ ô, và `CAT.tally` trước ↔ sau. `tally` của catalog đếm CHỮ như ghi ("105*127" ≠ "105 X 127") nên "thắng ∅" hầu như luôn ∅ cho bore; số quan trọng là "KHOÁ MẤT HẲN SỐ" (NCC duy nhất ghi). `candidates` của config-bot bỏ phiếu theo số (cyl, disp) và không bỏ phiếu bore; chưa chạy `candidates` thật (cần dữ liệu HSMT) → ảnh hưởng là DỰ KIẾN.
- Mức: A = NCC khác / tờ hãng trong cn/ ghi số khác cho đúng mã; B = nội tại (một ô sửa được, hoặc cùng NCC / mã gần); C = không đủ.

## A. Đường kính × hành trình (12 dòng + 4 dòng thêm)
| id | dòng | ô sai | mức | đề xuất |
|---|---|---|---|---|
| A01 / A02 | depco n2165 / n2166 4D35ZD 98 X 105, 3,47 L (hình học 3,17) | không phân xử được | C | để lại (Q1) |
| A03 | depco n2574 A495BD 90 X 105, 2,98 (2,67) | bore 90; cùng NCC cùng mã n2169 ghi 95 X 105 | B | dropspec bore |
| A04 | depco n2300 CA6DF2-21D 110 X 115, 7,13 (6,56) | hành trình; uleengen n135 / n138 ghi 110*125 / 6 / 7.13 | A | dropspec bore |
| A05 | depco n2312 4DW92-45D-HMS20W 102 X 118, 2,54 (3,86) | bore×stroke chép từ nhóm 4DX2x; 2,54 có waeta (mã gần) + n2314 | B | dropspec bore |
| A06 / A07 | haifeng n2010 HF-30GF 102/118, HF-50GF 105/118, đều 2,3 L / 4L (4,0 / 4,1) | bore×stroke | B | dropspec bore |
| A08 | huipu n103 OSK60G21 159*159, 16, 60.2 (50,5) | hành trình; cùng bảng G3 / G4 ghi 159*190 | B | dropspec bore (Q2) |
| A09 | kangwo n104 GKW-64GF 1104C-44TAG1 100*127 | bore; depco n2433 / hanyang n101 / mingbang n126 ghi 105×127 | A | ĐÃ có dropspec bore (N1b): giữ |
| A10 / A11 | honto n101 BC-64GF, jianghao n101 JHP-64GF 100×127, 4,4 L | bore (như A09). **Perkins 1104C-44TAG1: cn/ có 3 NCC ghi 105×127, KHÔNG NCC nào ghi 100×127 ngoài ba bảng chép nhau** | A | dropspec bore (Q7) |
| A12 | yunding n2007 YDS-64GF 4ZTAA3.5-G31 98*105, 3,5 (3,17) | bore×stroke; chuangyuan n102 ghi 105/115 (cũng không khớp 3,5 → chỉ để bỏ) | A | dropspec bore |
| A13–A16 | depco n2303 / n2301 / n2299 / n2302 (CA4DF2-14D, CA6DF2-18D, CA6DL1-27D, CA6DF2D-16D) 110 X 115 | hành trình (n2301 / n2302 thêm cyl "4") | A | dropspec bore (+cyl) |

## B. Dòng còn lại
- B01 depco n2383 8M33G800/6 (150 X 150 × 8): weichai-power n132 + weichai-heavy-machinery n118 ghi 150×185 (8); waeta 26,14 L → bore sai (A). n2407 (8M33G1000/5, cùng genset): waeta 26,14 L → bore sai (B). Dung tích 31,8 đã dropspec (N1), giữ.
- B02 depco n2595: C → Q3. Cùng NCC S8000AM1.S500 ghi 3 xi lanh / 104 X 115 / 2,9 L (mã gần, không dùng).
- B03 kangwo n110 S195M: 95/115 × 1 = 0,82 L, ghi 1,63; cột dung tích lặp 1.63 (S195M, S1100M [0,90], S1110M [1,09]) và 1.6 (L28M ×2 [1,48], L32M [1,57]) → ô gộp / chép xuống. B → dropspec disp (S195M, S1100M, S1110M; L28M nghi −8 %, để lại).
- B04 mingbang n125 TAG732GE (MB-V150): 4 × 105*127 = 4,40, ghi 3,3 (=3 xi lanh); cùng bảng đã có quyết định 20/11 (hàng 8–15) → B, `dropspec cyl + disp` đồng bộ; Q4 cho bore.
- B05 / B06 huipu HP425D / HP441D: C → Q5.

## C. aosif QSK38-G29
Mọi NCC ghi QSK38-G*: aosif n102 ghi 12V cho 13 hàng, **16V cho G29 (AC1400)**; aosif n1055 / 1056 / 1059 / 1095 / 1097 ghi 12; legapower (G5) 12V, tide-power n2001 G29 **12V/TCW**, G31 12V, voltgent n1029 G31 **12-V**, fdk-energy / mecca-power không ghi xi lanh. Hình học 159×159×12 = 37,88 L khớp 37,7; ×16 = 50,5 L. Xử lý CẢ HAI dòng: n1058 và n102 AC1400 `dropspec cyl` (chỉ tide-power là NCC khác ghi 12 → chưa đủ ≥2 để fixspec). n1060 (G31, cũng "16") có 3 NCC khác ghi 12 → đủ điều kiện fixspec. Cần bỏ cả hai dòng G29 thì khoá `QSK38G29` mới hết "16" (chỉ aosif ghi xi lanh cho khoá này → sau bỏ MẤT HẲN xi lanh, trừ khi fixspec).

## D. haifeng n2010 HF-100GF
"4L | 105/130 | 6.75": 105×130×4 = 4,50 (≠ 6,75); ×6 = 6,75. 6,75 trùng hàng kề HF-125GF (6L). Họ WP4D: WP4D100E200 / E201, WP4D108E200, WP4D118E201 ở 15+ NCC ghi 4 xi lanh, 105*130, 4,5 L. ĐÚNG mã WP4D118E200 chỉ victory-generator n114 ghi "6 | 105 | 120 | 6.25" (cùng khối số victory ghi cho WP4D100E200 mà 15 NCC ghi 4,5 L). Kết luận: **ô dung tích sai** (B, vì không có NCC khác đúng mã ghi 4,5). → `dropspec disp` (Q6).

## E. liangdi "CF-40 15W" — nguyên nhân, phạm vi, sửa
- Nguyên nhân: bảng 2 của mỗi trang (n101 t1, n102 t4, n103 t7, n104 t10) có `header` = hai dòng cặp nhãn|giá trị (`| 生产商 | 重庆康明斯 | 额定转速 | 1500 r/min`, `| 型号 | KTA38-G2A | 燃油规格、等级 | 国标0#柴油`) và 8 dòng 4 ô. `isLabelTable` (`catalog.js:1369`) chỉ nhận header "model | codes" hoặc "Details …" → false → nhánh bảng dòng của `fromSupplier` (`codes = cells.map(… isCode(c) …)`, `catalog.js` ~1898) chọn mã từ ô: `| 发动机最大功率 | 890 KW | 润滑油规格、等级 | CF-40 15W` → "CF-40 15W" qua `isCode`; n101 thêm `| 进气系统 | … | 进气阻力 | 10 KPa` → "10 KPa".
- Quét MỌI bản ghi (65.000) tìm model giống cấp dầu / tiêu chuẩn / đơn vị: liangdi 5 bản ghi; repower-gas n101 "1-4bar"; sunkings n109 "DC 24V" (động cơ); sunkings n114 alternator "DC24V" (đầu phát, ngoài luật); 12 NCC có mã đầu phát dính "/160KW" (không cùng lỗi). slong "SL460" và zhengdian "195/1100…" là mã thật, không bị luật chạm.
- Tìm bảng cùng bố cục 4 ô cặp (147 bảng, 71 haut-power 0 bản ghi): chỉ liangdi + (tecgen, powerlink, repower, sunkings, kena, depco "Details") có bản ghi.
- Đề xuất (luật): trong nhánh bảng dòng, ô khớp `/^C[DEFHIJK][-\s]?\d{1,2}(\s+\d{1,2}W(-\d{1,2})?)?$|^S[JLMN]\s+\d{1,2}W…$|^\d{1,2}W(-\d{1,2})?$|^\d+(\.\d+)?\s*(kpa|mpa|bar|psi|v|vdc)$|^(dc|ac)\s?\d+\s?v$|^\d+\s*-\s*\d+\s*bar$/i` không là mã. Đo trên 65.000 bản ghi: mất đúng 7 bản ghi liangdi ×5 / repower / sunkings, **0 thêm / đổi**. Chưa đọc được 4 động cơ thật (KTA38-G2A…): cần luật "bảng cặp nhãn dưới tiêu đề 生产商 = bảng động cơ" riêng, chưa làm (luật rộng thử thất bại). **Đề xuất: luật JUNK_CELL (chi phí thấp, có đo) + ngoại lệ đọc 4 bảng liangdi là việc sau.**

## F. Hãng gắn từ tên trang mâu thuẫn với mã model
- Nguyên nhân: `makesFor("engine", …)` thứ tự ô hãng → dòng → tiêu đề cột → TÊN TRANG; `ttl.length === 1` nhận hãng đầu của tên trang không so mã. Trang vantek n105 tên "玉柴发电机组-陆用发电机组-…" nên 44 bản ghi động cơ đều "Yuchai", gồm 17 mã Volvo Penta (TAD530GE…TWD1643GE, ≥8–12 NCC khác ghi Volvo Penta cho 16 mã; TAG732GE chỉ mingbang) các hàng khác của bảng (4D24G6, 4D24G7…) không mâu thuẫn với hãng Yuchai.
- Phạm vi (so mọi bản ghi `via = "tên trang"`: 24.915; khoá model có hãng khác từ ≥1 NCC không dùng tên trang: 671): 25 cặp hãng; ≥3 NCC gồm Ricardo→Yuchai (comappower n101: 85), Baudouin→Weichai (81, bí danh Weichai-Baudouin, KHÔNG phải xung đột), Daewoo→Doosan (29, bí danh), Baudouin→Cummins (rcg-power n103: 28), Xichai→FAWDE (25), Cummins→SDEC (19), Quanchai→SDEC (15), Yuchai→Volvo Penta (14, vantek), FAWDE→Yuchai (13), Weichai→Cummins (13), Deutz→Weichai (12), Yanmar→Quanchai (12)… Danh sách đầy đủ: tsv nhóm `F+`.
- Luật đã thử: bỏ hãng "tên trang" khi model khớp `FOREIGN_MODEL` hãng khác (trừ Baudouin / Doosan / Hyundai / Daewoo / Deutz, là bí danh / dòng cấp phép). Đổi **130 bản ghi / 26 bảng**: rcg-power 30, vantek-jiangsu 16, yingtai 13, bdadl-shanghai 10, sdec 9 (chỉ đổi nhãn "tên trang"→"hãng sản xuất"), zhengchi 7, "Lovol" + mã Perkins 1106C-P6TAG 39 (agestar 6, eastern-lion 12, gordon 6, victory 6, wintpower 6, xinhengxin 3), jinjia 3, ettes 2, jichai 1. Chỉ vantek chắc chắn (≥8 NCC khác ghi Volvo Penta); còn lại phải do chủ dự án xem ("Lovol + mã Perkins" có thể là hàng thật dùng động cơ Perkins).
- Đề xuất: PA1 ngoại lệ tường minh vantek-jiangsu n105 (17 mã; không đoán hãng, bỏ make "tên trang"); PA2 luật chung. Mã `TAG` chưa có trong `FOREIGN_MODEL`.

## G. shengdong-dongying n101 (1FC6 / JFG)
- Bảng: title "1FC6系列、JFG系列三相交流同步发电机-胜利动力机械集团", header "型号 | 额定功率KVA | 额定电压V | …", 12 hàng, role `engine_maker`.
- Nguyên nhân: `engineTable = s.role === "engine_maker" && !GENSET_LBL.test(headerText) && !/genset|generator set|机组/…` → `ei = codes[0]` → 12 bản ghi kind `engine` không công suất. Không có đường đọc đầu phát chỉ-kVA (ALT_TABLES, LOOSE_TABLES cần kW).
- Bảng khác cùng dạng: quét mọi bảng `engine_maker` có bản ghi, tiêu đề / header có 发电机|alternator|generator mà không có chữ động cơ: chỉ shengdong n101 (cameo-power n112 / n127 là máy phát xăng thật, đọc đúng).
- Luật đề xuất: NCC `engine_maker`, `titleHead` có `发电机|alternator`, `titleHead + headerText` không có `柴油机|发动机|engine|机组|genset|generator\s*set` → ghi chú "bảng đầu phát của hãng động cơ" và KHÔNG đọc. Đo: mất đúng 12 bản ghi, thêm 0.
- `candidates`: 12 khoá engine mất, không có công suất / genset → dự kiến không đổi (chưa chạy candidates).

## H. Nhiên liệu koop / hiearns
- Đọc `origin/nhien-lieu-p1-p2` (PR #1294 nháp): `dieselLabel` chỉ nhận nhãn khớp `FUEL_KIND_LABEL` (fuel / fuel type / grade / spec, 燃料…, 燃油规格…): "Fuel brand" không có. Thử thêm `brand` vào regex của nhánh, chạy `fromSupplier` mọi NCC: **22 bản ghi koop-changzhou (n101, n103–n123) ∅→diesel (mức A), 0 NCC khác đổi** (39 dòng `Fuel brand|Fuel 燃油` trong cn/ → 25 bảng: 22 koop có bản ghi, 3 hiearns không).
- Rủi ro koop: nhãn "brand" nghĩa cấp / mác dầu; giá trị "Diesel: 0# (summer), -10# (winter)" chỉ nêu diesel, không dấu khí / xăng / HFO, không "non-diesel". Rủi ro nghĩa "hãng nhiên liệu": không NCC nào khác dùng "Fuel brand" nên không có ca sai trong dữ liệu hiện tại; luật vẫn đòi giá trị có chữ diesel và không có chữ khí.
- hiearns n106 / n107 / n108: 3 bảng không cho bản ghi (động cơ gió 18 / 30 mã lực không đọc ra model) → nhãn "Fuel 燃油" vô nghĩa lúc này; thêm "Fuel 燃油" còn bị dòng "Fuel oil consumption rate" (F_OTHER_FUEL "fuel oil") chặn. n106 ghi "o#" (o thường) — để nguyên.
- Đề xuất: NHẬN `brand` cho koop (đưa vào PR #1294 hoặc PR sau), KHÔNG làm gì cho hiearns.

## Việc tạm của phiên (không commit)
Script / bản sao `catalog.js` đã thử (JUNK_CELL, engineTable G, makesFor F, FUEL_KIND_LABEL H) nằm ở scratchpad của phiên, KHÔNG đưa vào repo; phiên sửa dựng lại từ các mô tả luật trên.
