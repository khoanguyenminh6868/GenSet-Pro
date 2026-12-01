**Kết luận (main `e2a30df8`, 01/12/2026, đo trên MỌI bảng `specTables` của 329 NCC = 10.585 bảng, 9.131 tệp nguồn; không sửa mã, không PR, không gọi mạng):** nhiên liệu diesel hiện KHÔNG BAO GIỜ vào `fuel` của danh mục (trừ 8 bản ghi man-engines n104 qua `FUEL_PAGES`): `fuelFrom` (`web/catalog.js:1266`) chỉ ghi `gas` / `gasoline` / `dual`; ô "Fuel | Diesel" chỉ được đọc để HỦY dấu khí (`:1243`, `:1286`). Danh mục: **858 / 66.700 bản ghi có `fuel` (1,3 %)**, 98,7 % trống. Nguồn có nhiều chỗ ghi diesel mà bộ đọc bỏ: ô nhãn tường minh **868 ô** (783 bảng, 26 NCC), kiểu động cơ "4-stroke diesel" 210 ô, tiêu đề cột / tên trang hàng nghìn.
**Cách ghi (ô / bảng / NCC):** A nhãn Fuel / Fuel type / 燃料 / 燃油规格 + giá trị cùng dòng **835 / 779 / 25** (diesel 767: depco 647, volvo-penta 37, kubota 28; hfo 23; khí-xăng-LPG 45); C cột nhãn Fuel → ô từng dòng **33 / 4 / 2** (rise-power, slong, toàn khí); D kiểu động cơ (Type / Engine type / Cycle) **210 / 210 / 19** (diesel 196, khí 12, xăng 2); L tiêu đề cột "柴油机型号" / "Diesel engine model" **1.746 / 1.353 / 100**; T tên trang / tiêu đề bảng **4.463 / 4.463 / 190** (diesel 3.988, khí 212, hỗn "Diesel + Gas" 127); O ô khác 2.381; ngoài specTables: **473 dòng nguồn** (235 dòng bảng + 238 dòng "Fuel Type: Diesel", 45 NCC: westinpower 156, lees-power 53, endress 49, sevenpower 30…).
**Một bảng một model hay nhiều:** A/C: 722 / 780 bảng là 1 tổ máy + 1 động cơ (depco: mỗi bảng một tổ máy; "Model | 4B3.9-G1 | Fuel | Diesel" là dòng ĐỘNG CƠ của tờ một tổ máy), 44 bảng không có bản ghi (volvo-penta 12 bảng, leton 10, owell 5…), chỉ 4 bảng nhiều tổ máy (rise-power 17, slong-power 6: toàn khí-xăng). Volvo Penta ghi theo CỘT: "Fuel type | Diesel/HVO" dưới từng mã TAD…: **31 khoá động cơ**.
**Ca lẫn:** "Fuel | Diesel" nằm ở bảng của máy khí / xăng: **0** (0 / 711 bảng có A diesel mà tiêu đề, URL, ô khác hay bản ghi cùng bảng nêu khí / xăng; 0 trang nguồn có dòng "Fuel: Diesel" mà catalog đã ghi trang đó là khí / xăng). 73 bảng có cả ô diesel lẫn ô khí-xăng (16 NCC), không ô nào là ô nhãn Fuel.
**Đối chiếu (so cùng khoá động cơ ở bảng / NCC khác; khai tường minh = A / C / D / `fuel` mức B-M-D; yếu = tiêu đề trang / nhãn cột):** A diesel 741 bảng: khớp 670 (381 có khai tường minh khác khớp; 289 chỉ khớp tiêu đề), **mâu thuẫn 6**, không đối chiếu được 35 + 30 không có khoá động cơ; D diesel 196: khớp 163, mâu thuẫn 1; T / L diesel: mâu thuẫn 247 bảng, 349 / 510 dòng là với MỘT trang khí (yingtai-jiangsu n114 "燃气发电机组" liệt kê mã KTA50-G3 / KTA50-G8 / NT855GA… trùng mã diesel Cummins). Liệt kê hết: 510 dòng / 237 cặp bảng / 38 khoá ở `nhien-lieu-mau-thuan.tsv`; 15 dòng chạm A / C / D ở mục 3.
**Rủi ro (đo trên bản chụp bidhist 02–19/11: 928 gói máy phát; diesel 891, XĂNG 28, KHÍ 0, hỗn hợp 9):** ghi `fuel:"diesel"` chỉ tác dụng ở **28 gói xăng** (`fuelOff`, `config-bot.mjs:1270`, −600 điểm); 34 gói diesel + hỗn hợp: **0 dòng đổi** (đã đo, đủ 48 lượt, phương án rộng nhất). Ở 28 gói xăng, top 30 gốc có 918 dòng, chỉ 37 dòng (4 %) ghi xăng / dual, 881 dòng KHÔNG ghi fuel (đa số máy diesel). Theo phương án (34 lượt): **P1 nhãn Fuel** ra 3 / vào 2 dòng (3 lượt), `all` rời 93; **P3 + kiểu động cơ** ra 21 / vào 13, `all` rời 152; **P4 mức T lọc NCC** ra 225 / vào 171, `all` rời 2.306; **P5 mọi tiêu đề / nhãn cột** ra 672 / vào 483, `all` rời 4.313 (55 %). Số dòng rời đều là dòng mới có `fuel:"diesel"` và bị −600 ở gói xăng; "vào" là dòng không ghi fuel nhích lên.
**Phương án (mục 5):** P1 nhãn Fuel của chính bảng (898 bản ghi, 12 NCC) ← ĐỀ XUẤT làm trước; P2 = P1 + tờ hãng động cơ Volvo Penta theo cột (+825 bản ghi động cơ, 61 NCC, mức D đúng luật 24/11); P3 = P1 + kiểu động cơ (1.178 bản ghi, 22 NCC); P4 mức T cho NCC không có dấu khí / xăng (17.204 bản ghi, 113 NCC; cần Khoa); P5 mọi tiêu đề (36.602 bản ghi = 55 % catalog; KHÔNG khuyến nghị); P6 đảo mặc định (gói xăng / khí chỉ nhận dòng có `fuel` khớp; KHÔNG khuyến nghị).
**Câu chờ Khoa:** (1) Luật 24/11 ("diesel trong danh mục chỉ từ trang hãng động cơ") có nới thành "nhãn Fuel / Fuel type của CHÍNH bảng NCC, bảng không có dấu khí / xăng" (P1) không? Đề xuất: có, mức mới `A`; 6 bảng depco / hengke có mã động cơ đụng bảng khí để TRỐNG. (2) Có thêm tờ hãng Volvo Penta theo cột (P2) không? Đề xuất: có (đúng luật cũ). (3) Tên trang "Diesel Generator" có là nguồn diesel mức T như đã dùng cho khí (P4) không? Đề xuất: chưa; làm P1 + P2 trước, đo lại gói xăng mới rồi quyết. (4) 23 ô dầu nặng (HFO: gdf-guangzhou, wartsila), "Dual fuel" diesel + khí, "Diesel/HVO": giữ trống (enum `fuel` không có `hfo`, `dual` hiện = xăng + khí), đề xuất giữ trống; HVO vẫn tính diesel.
**Cần đo top 30:** có (PR đụng `candidates` ở 28 gói xăng; bản chụp bidhist cũ 02–19/11, đo lại trên bản mới trước khi merge).

# Chi tiết

## 0. Cách đo, giới hạn
- Script ở `dau-vao/nhien-lieu/` (README). Mọi ô của `specTables` (header + rows + title) quét bằng regex nhiên liệu (diesel / 柴油 / gasoil, gasoline / 汽油 / xăng, LPG / 液化气, natural gas / 天然气 / NG, biogas / 沼气, HFO, dual fuel / 双燃料, hydrogen…); mỗi ô gắn số dòng của `suppliers/sources/<NCC>/<n>.md` (cột `md_dong` của `nhien-lieu-o.tsv`: 100 % ô A / C / D / L có số dòng, T 54 % vì tiêu đề trang ghép từ nhiều dòng).
- "Bản ghi" = `CAT.fromSupplier` + `CAT.gensetsOf` (như `buoc-3-4-con-lai.md`): 66.700 (động cơ 51.219, đầu phát 13.781, tổ máy 1.700).
- Đối chiếu: khoá động cơ = `CAT.keyOf(model)` của bản ghi động cơ trong bảng; "khớp / mâu thuẫn" tính theo (bảng khai báo, khoá, bảng khác NCC / n khác). Nguồn mạnh = ô A / C / D hoặc `fuel` catalog mức B / M / D / K; yếu = L / T / `fuel` mức T. Loại khỏi đối chiếu: tiêu đề nêu cả diesel lẫn khí (menu), nhãn tiêu hao ("Diesel Consumption (L/H)", 124 ô lớp K), "Gas Feeding Model | Turbo Charged" (gb-power, 36 ô lớp N: kiểu nạp khí, không là nhiên liệu).
- Top 30: `do-gop.mjs` trên worktree tạm (một dòng chèn vào `web/catalog.js` ngoài nhánh mã), bản chụp bidhist có sẵn `dau-vao/cyl-ky/bidhist-snap.json` (không gọi mạng); chỉ các gói có `hintsOf().fuel` = xăng (28 gói, 34 lượt) cộng 34 gói diesel / hỗn hợp để kiểm 0 đổi. Là ƯỚC cho gói thật: bản chụp 02–19/11, chưa đo gói mới sau 19/11; 0 gói khí trong bản chụp nên chưa đo được ảnh hưởng ở gói khí (cùng cơ chế `fuelOff`, kỳ vọng tương tự).
- Giới hạn: regex theo từ, chưa soát từng ô lớp O / T bằng mắt; lớp A / C / D soát mẫu từng NCC (bảng dưới) nhưng 780 bảng A / C không đọc từng cái (depco 647 bảng cùng một mẫu).

## 1. Hiện trạng: `fuel` đọc từ đâu, dùng ở đâu
**Trường (tên giống nhau, nghĩa khác):** `fuel` / `fuelFrom` / `fuelWhy` trên bản ghi = LOẠI nhiên liệu ("gas" | "gasoline" | "dual" | "diesel"); khoá `fuel` / `fuel75` / `fuel50` trong `SPEC` = TIÊU HAO L/h (`web/catalog.js:226`); `tank` bồn; `fuelsys` hệ thống phun (`:279`).

| Việc | Chỗ trong mã |
|---|---|
| Nhãn loại nhiên liệu trong bảng (`Fuel`, `Fuel Type`, `Type of fuel`, `燃料(种类\|类型)`, `燃气种类`, `nhiên liệu`, `combustible`, `carburante fuel`) | `web/catalog.js:1231` (`FUEL_LABEL`), `:1232–1250` (`fuelCells`): giá trị khí / xăng vào `B`; **diesel vào `r.diesel` (`:1243`) chỉ để huỷ** |
| Từ khoá khí / xăng / diesel | `:1217–1229` (`F_GAS`, `F_GASOLINE`, `F_DIESEL`, `fuelKinds`) |
| Luật tổng hợp (mức B bảng, M mã dòng `-NG`, T tên trang / URL) | `:1266–1295` (`fuelFrom`): `add()` (`:1268`) chỉ nhận khí / xăng; `:1283` "không dấu khí / xăng thì null"; **`:1286` bất kỳ chữ diesel ở B / T / U thì null** |
| Danh sách tường minh theo trang (mức D từ trang hãng động cơ, K quyết định Khoa) | `:1313–1337` (`FUEL_PAGES`; diesel chỉ man-engines n104 D2676 / D2862 / D3872) |
| Gán vào bản ghi | `:2041–2046` (`fromSupplier`), `:4369` (`gensetsOf`, chỉ zc-power n109), gộp hàng `:3160` (hai bảng nói khác nhau thì bỏ) |
| Bản chuẩn | `suppliers/spec-standard.mjs:595` (`u.fuel` → `genset.fuel`), `suppliers/spec-fields.json:37` (enum diesel / gas / gasoline / dual); `engine` KHÔNG có trường loại nhiên liệu, chỉ `fuel_system` (`:72`) |
| Gợi ý: nhiên liệu của HSMT | `config-bot.mjs:1250–1267` (`fuelOfHsmt`: không nêu = "diesel"; nêu hai loại = null), `:1373` (`hints.fuel`) |
| Gợi ý: loại / chấm điểm | `:1268–1270` (`fuelOff`: diesel loại mọi dòng có `fuel` khác diesel; khí hợp gas + dual; xăng hợp gasoline + dual; dòng không ghi fuel không bao giờ bị loại), `:2392–2395` (−600, `ruled: "fuel"`), `:4182–4194` (check "Nhiên liệu (HSMT)" `not_met`) |
| Tờ hãng một model ghi diesel | `:5990`, `:6025`, `:6076` (`engineSheetsOf`; bảng không dòng tiêu đề, tiêu đề bảng nêu đúng một model, nhãn `Thermodynamic Cycle` / `Fuel type` / `Type of fuel`): 29 tờ, **1 khoá** (Baudouin, 8 bản ghi dùng) ghi diesel; chỉ dùng cho check, không ghi `fuel` |

**Số bản ghi (`nhien-lieu-bang-ban-ghi.tsv`, `dau-vao/nhien-lieu/nl2.mjs`):**
| | engine | đầu phát | tổ máy | tổng |
|---|--:|--:|--:|--:|
| bản ghi | 51.219 | 13.781 | 1.700 | 66.700 |
| có `fuel` | 768 | 81 | 9 | **858** (1,3 %) |
| gas | 711 | 51 | – | 762 (động cơ B 217 / M 73 / T 418 / D 3; đầu phát T 51) |
| gasoline | 27 | 24 | 9 | 60 (B 41, D 7, T 12) |
| dual (xăng + khí) | 22 | 6 | – | 28 (B 9, K 3, T 16) |
| diesel | 8 | – | – | 8 (man-engines n104, mức D) |
| trống | 50.451 | 13.700 | 1.691 | **65.842** |

Mức: T 497, B 267, M 73, D 18, K 3. 38 NCC có ghi (westinpower 95, ettes 118, aosif 85, rise-power 57, victory 59…). Khoá động cơ trong `build()`: 472 / 6.314 có ít nhất một dòng dùng ghi `fuel` (428 mọi dòng, 44 lẫn). Bản chuẩn `genset.fuel`: **665 / 32.838 mô hình tổ máy** (gas 626, gasoline 23, dual 16, diesel 0).
**Gói thầu (bản chụp bidhist 02–19/11, 928 gói):** diesel 891 (nêu rõ hoặc mặc định), xăng 28, khí 0, hỗn hợp 9. Ở gói diesel, `fuelOff("diesel", "diesel")` = sai, dòng ghi diesel KHÔNG bị loại; ở gói hỗn hợp `want = null` nên không áp. Vậy ghi diesel vào danh mục chỉ tác dụng ở gói xăng / khí.

## 2. Mọi cách ghi nhiên liệu trong nguồn (`nhien-lieu-o.tsv`: 9.853 ô, mỗi ô một dòng; cột `cls`, `kinds`, `scope`, `rec_fuel`, `md_dong`)
| Lớp | Cách ghi | ô | bảng | NCC | Giá trị | Đã đọc? | Ví dụ (nguyên văn dòng nguồn) |
|---|---|--:|--:|--:|---|---|---|
| A | nhãn Fuel / Fuel type / 燃油规格、等级 / Kraftstoff / 燃料 / 燃气种类 + giá trị cùng dòng | 835 | 779 | 25 | diesel 767, hfo 23, khí-xăng-LPG 45 | khí / xăng: có (nếu có dấu khí); diesel: KHÔNG | `depco-power/166.md:141` "\| Model \| 4B3.9-G1 \| Fuel \| Diesel"; `kubota-japan/101.md:79` "\| Fuel \| - \| Diesel fuel No.2 (ASTM D975)"; `volvo-penta/101.md:14` "\| Fuel type \| Diesel/HVO \| Diesel/HVO \| …"; `cameo-power/127.md:128` "\| Fuel Type \| Gasoline \| …"; `hengke-jiangsu/2001.md:140` "燃油规格、等级:中国0#(轻柴油)" |
| C | cột nhãn Fuel, giá trị từng dòng (rise-power n122, slong-power) | 33 | 4 | 2 | khí 20, LPG 6, xăng 4, biogas 3 | có (rise-power B) | `rise-power/122.md:36` "\| 75GFZ-T \| 4190T3-2 \| 75/93.75 \| … \| Natural gas" |
| D | kiểu động cơ (ô sau Type / Engine type / Thermodynamic Cycle) | 210 | 210 | 19 | diesel 196, khí 12, xăng 2 | KHÔNG | `himoinsa/101.md:122` "Engine Type: 4-stroke diesel"; `genlitec/105.md:103` "\| Engine Type \| 4-Stroke, Water-Cooled Diesel"; `ronsun-power/101.md:45` "Engine Model: Gas Series 6 Cylinder" |
| L | nhãn / tiêu đề cột có chữ nhiên liệu ("柴油机型号", "Diesel Engine Model", "Gas Engine Model", "燃气机类型") | 1.746 | 1.353 | 100 | diesel 1.682, khí 41+, xăng 5 | khí: có (B); diesel: không | `changchai/2003.md:97` "\| 柴油机型号 \| 4G33 \| 4G33TC \|…" (柴油机 = động cơ; chung với "diesel engine") |
| T | tên trang / tiêu đề bảng ("Diesel Generator…", "燃气发电机组", "Gasoline Generators") | 4.463 | 4.463 | 190 | diesel 3.988, khí 212, hỗn (menu) 127, biogas 39, xăng 35 | khí / xăng: có (mức T); diesel: không | `yingtai-jiangsu/114.md:4` "燃气发电机组-英泰集团有限公司" |
| K | nhãn tiêu hao có chữ nhiên liệu ("Full-Load Diesel Consumption (L/H)", "Gas Consumption") | 124 | 105 | 22 | – | không là loại nhiên liệu | `victory-generator/110.md:146` |
| O | ô khác (mô tả, "gas inlet pressure", "natural gas", "0#(summer), -10#(winter)") | 2.381 | 936 | 89 | diesel 1.499, khí 671… | không | `sevenpower-chengdu/101.md:191` "\| gas inlet pressure \| kPa \| 3-5" |
| P | văn xuôi ≥ 160 ký tự trong ô | 25 | 8 | 5 | diesel 24 | không | – |
| N | loại trừ: "Gas Feeding Model \| Turbo Charged" | 36 | 36 | 1 | – | – | `gb-power/1036.md:60` |
| m³/h | tiêu hao khí (m³/h, Nm³/h, m³/kWh) ở tiêu đề / ba dòng đầu | – | 41 | 12 | khí | có nếu bảng có chữ khí | sevenpower-chengdu 21 bảng, mwm 5, stemac 3 (đa số 0 bản ghi) |
| nguồn | dòng của tệp nguồn KHÔNG nằm trong `specTables` | 473 | – | 45 | diesel (đa số) | không | `westinpower/101.md:43` "Fuel Type : Diesel" (156 dòng); lees-power 53; endress-stromerzeuger 49 (`\| Fuel \| Diesel`); sevenpower-chengdu `\| fuel \| — \| Natural Gas` (30; `FUEL_LABEL` đọc ô kế dòng là "—"); calsion-hefei 17; cooltech 15 |

**Theo NCC (lớp A / C, ô; giá trị; bản ghi catalog ở bảng đó):** depco-power 647 (diesel; 824 bản ghi), volvo-penta 38 (diesel / HVO, 1 khí; 0), kubota-japan 28 (diesel; 27), slong-power 34 (xăng / LPG / NG; 9), gdf-guangzhou 17 (HFO 380cSt; 1), rise-power 17 (khí / biogas; 17), naipute-weifang 14 (NG / biogas / LPG; 14), hengke-jiangsu 13 (diesel 0#; 13), leton-power 10 (0; diesel; 0), hgi-generators 7 (diesel; 5), wartsila 7 (HFO; 12), geko-gemmingen 5 (diesel; 5), owell-generators 5 (0), yunnei-power 5 (diesel / xăng; 14), liangdi-fujian 4 (5), cameo-power 3 (xăng; 3), kena-chongqing 2 (2), yanmar 2 (khí; 0), gtl-power 2 (0), sunkings 2 (khí / diesel; 2), mỗi NCC 1 ô: byc-power, gordon-power, hyundai-power-products, power-hf, sevenpower-chengdu, tecgen-fujian.
**Ô gắn với model nào:** (a) tờ một tổ máy dạng dọc (depco 647 bảng, hengke, kubota…): ô Fuel nằm CÙNG dòng "Model | <mã động cơ>" của khối động cơ, gắn với tổ máy + động cơ của bảng đó (722 / 780 bảng A / C: 1 tổ máy + 1 động cơ; 10 bảng 1 tổ máy nhiều động cơ); (b) cột theo model (volvo-penta: "Fuel type" một ô cho mỗi mã TAD ở dòng tiêu đề; gdf; slong-power; cameo-power); (c) một ô cho cả bảng nhiều tổ máy: rise-power n122 (17 dòng khí), slong-power n143 (6 dòng "LPG & NG / Gasoline"); (d) bảng KHÔNG có bản ghi (44 bảng A / C): ô không gắn được model nào.
**Bảng lẫn nhiều nhiên liệu:** 73 bảng (16 NCC) có cả ô diesel lẫn ô khí-xăng (lớp A / C / D / L / O: chủ yếu bảng bộ điều khiển / catalog nói "gas engine" trong mô tả: deep-sea 11, comap 5, smartgen 5, datakom 3, deif 2; và coelmo 15, lees-power 12, gillette 6, green-power 3, wintpower 2), danh sách ở `nhien-lieu-bang-lan.tsv`; **không bảng nào trong 73 có ô nhãn Fuel**. Bảng có ô nhãn "Dual fuel" / HFO: 23 ô HFO (gdf-guangzhou 17, wartsila 6); "dual fuel" (diesel + khí) 6 tiêu đề, không có ô nhãn.

## 3. Độ tin cậy
Bảng đếm theo BẢNG khai báo (`nhien-lieu-doi-chieu.tsv`, cột `ket_luan`; mỗi bảng một dòng theo lớp + loại giá trị):
| Lớp / giá trị | khớp (có khai tường minh khác) | khớp (chỉ tiêu đề / nhãn cột) | MÂU THUẪN | không đối chiếu được | không khoá động cơ |
|---|--:|--:|--:|--:|--:|
| A diesel (741) | 381 | 289 | **6** (1 tường minh, 5 chỉ tiêu đề) | 35 | 30 |
| A HFO (11) | – | – | 1 | 3 | 7 |
| A / C khí-xăng (31) | 4 | 1 | 0 | 18 | 8 |
| D diesel (196) | 100 | 63 | **1** | 4 | 28 |
| D khí-xăng (14) | 2 | – | 0 | 1 | 11 |
| L diesel (1.304) | 495 | 442 | 79 | 29 | 259 |
| L khí-xăng (35) | 8 | – | 0 | 9 | 18 |
| T diesel (3.988) | 1.533 | 1.192 | **168** | 156 | 939 |
| T khí-xăng (330) | 25 | 11 | 9 | 48 | 237 |
(Tiêu đề hỗn "Diesel + Gas" 130 và hai nhiên liệu 11 bảng: không so. Số 0 mâu thuẫn ở A khí-xăng, L khí-xăng là kết quả đo, không phải bỏ sót.)

**Tất cả ca mâu thuẫn chạm lớp A / C / D (15 dòng, mỗi cặp bảng có thể hiện hai chiều = 10 cặp; 495 dòng còn lại là tiêu đề / nhãn cột ↔ tiêu đề, ở `nhien-lieu-mau-thuan.tsv`):**
1. `depco-power` n2645 bảng 649 [A: "Model | KTA50-G3 | Fuel | Diesel", dòng nguồn 137] ↔ `yingtai-jiangsu` n114 bảng 25 [T khí: trang "燃气发电机组", dòng 129 "\| 400GF-A \| … \| KTA50-G3 \| 12…"; trang cũng có "燃气种类 Gas type \| 天然气，LNG,CNG"]: khoá KTA50-G3; cũng KTA50-G8 (`depco-power` n2637, dòng 130 của yingtai), KTAA19G6 (n2493), NT855GA (n2527).
2. `hengke-jiangsu` n2012 [A "燃油规格、等级:中国0#(轻柴油)"] ↔ yingtai n114: khoá KTA50-G3.
3. `depco-power` n2456 bảng 460 [A diesel] ↔ `huayuan-weifang` n105 bảng 5 [`fuel` gas mức B, cột "燃气消耗(m3/kw.h)", dòng 46 / 61 "\| HY350ZK \| … \| KTA38G \|"]: khoá KTA38G (còn `ettes-power` n105 title "Natural Gas Power Generator" cùng khoá).
4. `voltgent` n1007 bảng 31 [D "4-stroke diesel"] ↔ `lees-power` n134 bảng 40 [T khí, "Gas Consumption", dòng 153 "\| LSC50NGE3 \| QSB5.9-G31 \| 50 \| 33% …"]: khoá QSB5.9-G31.
5. `gdf-guangzhou` n118 [A "180cSt/50°C HFO"] ↔ n104 [T "广州柴油机厂" = tên công ty có chữ 柴油]: không là mâu thuẫn thật (HFO ↔ tên công ty); còn 2 dòng `ettes-power` n105 (bảng 8 / 9) cùng khoá KTA38G như mục 3.
Đánh giá: các khoá động cơ KTA50-G3 / KTA38G / QSB5.9-G31 là động cơ diesel gốc của Cummins; NCC khí (yingtai, huayuan, ettes, lees) dùng đúng tên đó cho tổ máy khí (bản đổi khí hoặc ghi mượn tên). Nên **không được suy nhiên liệu theo MÃ ĐỘNG CƠ giữa các NCC**: phải theo bảng / dòng của chính tổ máy. Chưa rõ trang yingtai n114 ghi đúng hay ghi nhầm mã; không đoán.

**Không đối chiếu được (A diesel 35 + 30):** bảng không bản ghi động cơ (volvo-penta, leton, owell…) hoặc khoá chỉ có ở một NCC. **Có "Fuel | Diesel" ở bảng khí / xăng: 0** (xem tóm tắt). Giá trị khí / xăng của A / C: 31 bảng, 4 khớp tường minh, 1 khớp tiêu đề, 18 chưa đối chiếu được, 8 không khoá, 0 mâu thuẫn. Nguồn độc lập "tờ hãng động cơ ghi Fuel type": `engineSheetsOf` (1 khoá Baudouin) và dòng "Fuel type" theo cột của 3 NCC role `engine_maker` (`nhien-lieu-to-hang-cot.tsv`, 63 ô): volvo-penta Diesel/HVO 37 + Natural gas 1 (31 khoá diesel), gdf-guangzhou HFO / LDO-MDO 18 + 5 ô trống / 轻油, cameo-power Gasoline 3.

## 4. Rủi ro loại nhầm / nhận nhầm ở gói không phải diesel
Cơ chế: diesel chỉ làm `fuelOff` = đúng ở HSMT khí / xăng; gói diesel và hỗn hợp không đổi (đo: 34 gói = 25 diesel + 9 hỗn hợp, 48 lượt, phương án P5 rộng nhất: **0 dòng đổi ở top 30 và `all`**). Bản chụp: 28 gói xăng, 0 gói khí. "Ra" = dòng rời top 30 / `all`; "vào" = dòng chưa ghi fuel nhích lên (`all` không có dòng vào vì dòng chỉ bị loại).

| Phương án | bảng / NCC | bản ghi mới ghi diesel | lượt đổi (top 30) | dòng ra / vào top 30 | `all` rời | ra ở hạng 1–5 gốc | ra thuộc (NCC, khoá) có mâu thuẫn |
|---|---|--:|--:|--:|--:|--:|--:|
| P1 nhãn Fuel (A / C, bảng không dấu khí / xăng) | 711 / 12 | 898 (động cơ 720, đầu phát 178) | 3 / 34 | 3 / 2 (kubota 3) | 93 (depco 86, kubota 6, tecgen 1) | 1 | 0 |
| P2 = P1 + Volvo Penta theo cột | +182 bảng / +61 NCC | +825 bản ghi động cơ | 3 / 34 | 3 / 2 (như P1) | 93 | 1 | 0 |
| P3 = P1 + kiểu động cơ (D) | 881 / 22 | 1.178 (động cơ 904, đầu phát 274) | 15 / 34 | 21 / 13 (victory 18, kubota 3) | 152 | 7 | 0 |
| P4 mức T lọc (bảng tiêu đề diesel-only, NCC không có dấu khí / xăng ở đâu cả, không đụng khoá có mâu thuẫn) | 2.822 / 113 | 17.204 | 34 / 34 | 225 / 171 | 2.306 | 28 | 0 |
| P5 mọi A / C / D / L / T diesel-only | 3.787 / 167 | 36.602 (động cơ 27.344) | 34 / 34 | 672 / 483 (43 NCC) | 4.313 (55 % của 7.841) | 151 | 0 |
Gốc: 34 lượt / 27 gói, 918 dòng top 30, 7.841 dòng `all`. 37 / 918 dòng top (4 %) ghi xăng / dual, 881 không ghi (wintpower 95, jet-power 93, sanq-power 53, comappower 50, victory 47…).
- **Loại nhầm** (dòng thật là xăng / khí mà bị ghi diesel): P1 0 trong bảng (A diesel không dấu khí cùng bảng / trang); 6 bảng có khoá động cơ bị NCC khác ghi khí (mục 3) → đề xuất để trống thì P1 = 892 bản ghi. P3 thêm 1 bảng (voltgent n1007). P4 / P5 phụ thuộc tiêu đề "Diesel Generator" (mức T), bảng đã soát chỉ có dấu hiệu "không thấy chữ khí", NCC bán cả hai loại bị loại theo NCC chứ chưa theo từng trang.
- **Được nhận vào** gói xăng: chỉ dòng khác nhích lên; dòng xăng thật không đổi (37 dòng đã ghi xăng / dual vẫn ở nguyên). Số "vào" tăng theo số dòng ra.
- Lợi ích thật cho gói xăng nhỏ với P1 / P2 (3 dòng / 918): chủ yếu là sạch tiền đề; lợi ích chính thuộc P4 / P5 (rời 225–672 dòng) nhưng rủi ro tăng theo.
- Gói khí (0 trong bản chụp): P1 / P2 cho cùng cơ chế; chưa đo.
- ƯỚC, không phải số đo của gói mới; điều phối đo lại top 30 trên bidhist mới cho PR thật.
- Phía khí / xăng chưa ghi (không thuộc câu hỏi, ghi để biết): 19 bảng / 316 bản ghi / 8 NCC có dấu khí-xăng mà `fuel` còn trống (teksan 181, green-power 58, vpower-hk 26, frs-shenyang 23, uleengen 12, googol 11…; `nhien-lieu-khi-xang-chua-ghi.tsv`), đã nằm trong việc "D" của `may-khi-*.md`.

## 5. Phương án đọc cho đúng (xếp theo lợi ích / rủi ro)
**P1 (ĐỀ XUẤT làm trước): nhãn Fuel / Fuel type của CHÍNH bảng, bảng không dấu khí / xăng.**
- Luật: ô nhãn ∈ {Fuel, Fuel type, Type of fuel, Fuel grade, Fuel specification, 燃料, 燃油种类/规格/牌号/标号/等级, Kraftstoff, nhiên liệu} + giá trị chỉ diesel (diesel, 0#/-10# 柴油, light diesel oil, diesel/HVO; loại ô "Level", ô số, "Fuel level", "Fuel relay", "Fuel pump" của bộ điều khiển); mọi bản ghi của bảng nhận `fuel: "diesel"`, `fuelFrom: "A"` (mức mới "nhãn nhiên liệu của chính bảng", dưới B). Điều kiện: không ô nào trong bảng (tiêu đề, URL, ô khác, bản ghi) có dấu khí / xăng; không ô HFO / dual fuel. Ngoại lệ tường minh: 6 bảng depco n2456 / n2493 / n2527 / n2637 / n2645 + hengke n2012 để TRỐNG (mâu thuẫn khoá với yingtai n114 / huayuan n105).
- Đọc thêm: 711 bảng / 12 NCC / **898 bản ghi** (892 sau ngoại lệ) so với 0 hiện nay (depco 824, kubota 27, hengke 13, yunnei 12…). 44 bảng A / C không có bản ghi (volvo, leton, owell, geko…) không đọc được (không model).
- Mâu thuẫn còn lại: 6 bảng (để trống, không số đông, không ưu tiên NCC nào); `gensetsOf` (tờ tổ máy rời) không đổi.
- Ảnh hưởng Gợi ý: chỉ gói xăng / khí: 3 / 34 lượt đổi, `all` rời 93; gói diesel 0.
- Tệp sửa: `web/catalog.js` (`fuelCells` trả `diesel`, `fuelFrom` thêm nhánh diesel + mức `A` trong `F_RANK`, giữ nhánh huỷ ở `:1286` cho dấu khí), `suppliers/fuel.test.mjs`, `web/CLAUDE.md` + `suppliers/CLAUDE.md` (sửa luật 24/11: diesel theo nhãn của bảng); `config-bot.mjs` KHÔNG đổi (`fuelOff` đã xử lý diesel). Bản chuẩn: `genset.fuel` nhận diesel không cần sửa (`spec-standard.mjs:595`, enum có diesel).
- Cần Khoa duyệt nới luật 24/11 (nguồn là bảng NCC chứ không là trang hãng động cơ). Cần đo top 30 (PR đụng `candidates`).

**P2: P1 + tờ hãng động cơ theo cột (Volvo Penta, 31 khoá; đúng luật 24/11).**
- Luật: tờ của hãng động cơ (role `engine_maker`) có dòng "Fuel type" và dòng tiêu đề mã động cơ cùng số cột; ô cột của khoá `K` ghi diesel (Diesel/HVO) → mọi bản ghi ĐỘNG CƠ khoá `K` ở NCC khác nhận `fuel: "diesel"` mức `D` (mức có sẵn "datasheet hãng động cơ"), trừ bảng có dấu khí / xăng. Không áp cho đầu phát / tổ máy.
- Đọc thêm: 31 khoá trong catalog, 832 bản ghi động cơ (61 NCC, 182 bảng), 825 sau khi bỏ 7 bản ghi ở bảng có dấu khí / xăng; 0 trùng P1; 0 đã có `fuel`.
- Mâu thuẫn còn lại: 7 bản ghi (bảng có dấu khí); chưa kiểm khoá có NCC khí khác dùng (cần chạy lại nl4 cho 31 khoá, hiện 0 ca mạnh).
- Ảnh hưởng: không đổi ở 28 gói xăng của bản chụp so với P1 (825 bản ghi không có trong top).
- Tệp: `config-bot.mjs` `engineSheetsOf` (đọc cột; hiện chỉ tờ một model, `:6012–6037`) hoặc `catalog.js` + dữ liệu `FUEL_PAGES` theo khoá (31 mục); test mới. Tốn công hơn P1.
- Rủi ro: tờ Volvo Penta nói về động cơ; tổ máy của NCC khác lắp khoá đó có thể là bản khí (hiếm, Volvo Penta khí dùng mã khác). Cần Khoa quyết (câu 2).

**P3: P1 + kiểu động cơ (lớp D "Engine type: 4-stroke diesel").**
- Luật: ô sau nhãn Type / Engine type / Thermodynamic Cycle ghi diesel, không dấu khí; bảng nhiều model cùng một ô D cho cả bảng.
- Đọc thêm: +170 bảng / +10 NCC / +280 bản ghi (himoinsa 129, voltgent 50, hipower 38, shanhua 24, genlitec 14, victory 16: tờ nhiều cột, chung một ô "Type").
- Mâu thuẫn: 1 bảng (voltgent n1007 ↔ lees-power n134). Ảnh hưởng gói xăng: 15 / 34 lượt đổi, 21 ra (7 ở hạng 1–5) / 13 vào; `all` rời 152.
- Lợi: nhỏ hơn P4; rủi ro: ô "Type" của bảng nhiều model ghi cho cả bảng (victory n120–122: tờ chung 1-cylinder diesel nhưng cùng NCC có bảng xăng n130, đã tách riêng bảng). Chỉ nên thêm sau P1 nếu Khoa muốn.

**P4: mức T cho tiêu đề "Diesel Generator" (đối xứng với mức T của khí / xăng), lọc theo NCC.**
- Luật: tiêu đề trang / bảng chỉ có chữ diesel (không khí / xăng / menu "Diesel & Gas"), URL / ô trong bảng không dấu khí / xăng, NCC không có trang nào mang dấu khí / xăng, khoá động cơ không có mâu thuẫn.
- Đọc thêm: 2.822 bảng / 113 NCC / 17.204 bản ghi; mâu thuẫn còn lại 0 theo định nghĩa (đã loại). Ảnh hưởng gói xăng: 34 / 34 lượt, 225 ra / 171 vào, 28 ra ở hạng 1–5, `all` rời 2.306 (29 % của `all`).
- Rủi ro: dựa vào "không thấy chữ khí" ở cấp NCC (suy từ vắng mặt, gần với "suy từ tên hãng" mà luật cấm), tiêu đề diesel có ở trang của NCC bán cả máy khí (yingtai n114 là khí nhưng yingtai còn 100+ trang diesel). Nếu làm: danh sách NCC tường minh do Khoa duyệt, không luật chung. Cần đo top 30 và soát từng NCC.

**P5: mọi tiêu đề / nhãn cột (không khuyến nghị).** 36.602 bản ghi (55 %), 8.477 nằm ở bảng có khoá đụng mâu thuẫn (mục 3); 672 dòng ra / 4.313 dòng `all` rời; đây chính là "coi rỗng là diesel" mà Khoa đã bỏ 20/11. Ghi để so, KHÔNG làm.

**P6: đảo mặc định cho gói xăng / khí (không khuyến nghị).** Gói xăng / khí chỉ nhận dòng có `fuel` khớp: ở bản chụp 881 / 918 dòng top 30 (96 %) sẽ rời, giữ 37; catalog chỉ có 88 bản ghi xăng / dual và 762 khí. Mất cả máy xăng không ghi chữ nhiên liệu. Không làm khi chưa có thêm dữ liệu xăng.

**Nhiên liệu khác (mọi phương án):** HFO / "380cSt" (gdf-guangzhou 17 ô, wartsila 6): enum `fuel` không có `hfo`; để TRỐNG, không coi diesel. "Dual fuel" (diesel + khí, 6 tiêu đề): `dual` hiện là xăng + khí; để TRỐNG. HVO: tính diesel (cùng "Diesel/HVO"). Hydrogen / ammonia / methanol (wartsila "Fuel oil, ammonia"): trống.

## 6. Việc kèm theo
- Không sửa mã, không PR, không ghi Supabase, không đọc tệp key, không gọi API bot; bidhist là bản chụp có sẵn trong nhánh `dieu-phoi`. Cây tạm `/tmp/…/wt-t` đã gỡ cùng phiên.
- Bẫy mới: tên "Gas Feeding Model" (gb-power) là kiểu nạp khí; `\bng\b` khớp "bảng" trong Unicode nếu không dùng lookaround `\p{L}` (hai lỗi phép đo, đã sửa trong script). Ghi vào `suppliers/CLAUDE.md` khi có PR.
