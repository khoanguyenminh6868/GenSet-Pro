# Giá trị "sai" còn lại: phân loại 67 ca (điều tra chỉ đọc, 02/12/2026)

**Kết luận:** bộ kiểm chạy lại trên main `9a50a9e4` ra đúng **67 ca sai** (63 dung tích, 4 trường khác); đã mở nguồn từng ca. Không ca nào là lỗi bộ đọc ở nhóm dung tích: 63 / 63 là nguồn tự ghi sai hoặc tự mâu thuẫn.
Phiên này không sửa mã, không PR. Danh sách từng ca: `gia-tri-sai-67.tsv` (cột `loai` 1–4, `can_cu`, `de_xuat`, `muc_da_co`).

| Loại | Ca | Theo NCC | Hành động đề xuất |
|---|---:|---|---|
| (1) lỗi bộ đọc | **3** | ricardo-weifang 1, tecgen-fujian 1, wintpower 1 | sửa bộ đọc (ước ~5 bản ghi đổi, mục 2) |
| (2) có giá trị đúng từ tờ hãng / ≥ 2 NCC | **3** | depco-power 3 | `fixspec` 3 ca (3 bản ghi động cơ đổi) |
| (3) không biết ô nào sai → để dành cho tab | **27** | depco 11, zhengdian 5, huatai 2, taihai 2, honny 2, fukangsi 1, pengpai 1, chenxing 1, huipu 1, bison 1 | giữ nguyên (0 đổi) |
| (4) đã trong danh sách "để lại có chủ đích" | **34** | huipu 14, wintpower 6, hanyang 5, depco 4, kangwo 3, jiuan 2 | giữ nguyên (0 đổi) |

Mục (4) theo nguồn quyết định: 6LTAA9.5-G1 / G3 ×5 (Khoa 24/11/2026, `DISP_285`); wintpower 6126-42DE / 42D / 68D ×6 (chủ dự án 01/12/2026, #1303, nhóm 1 của `duong-kinh-hanh-trinh-3`); depco 4D35ZD ×2, S8000AM1.S550 ×1, huipu HP425D / HP441D ×2 (`dong-nghi-sai` "để lại có chủ đích"); 17 ca "gỡ sau soát độc lập #1293 vì thiếu căn cứ" (hanyang n120 ×3, huipu n101 ×10, huipu n104 ×2, kangwo n110 L28M ×2); kangwo n104 110AC-44TAG2 ×1 ("dung tích của dòng mới là ô đúng"). Danh sách #1293 ghi 19 mục thiếu căn cứ, ở đây còn 17 (huipu n101 10/11, kangwo n110 2/4): mục còn lại không còn bị cờ "sai".

**Câu cần Khoa quyết**
1. **Q1 (loại 2, 3 ca)**: duyệt `fixspec` tường minh cho depco n2622 V3300 (`bore` 98 X 100 → 98 X 110; tờ hãng kubota-japan + jet), depco n2051 LR4B5-D (`bore` 105 X 120 → 108 X 135; yto + acepow), depco n2020 WP12D317E201 (`cyl` 4 → 6; jianghao + shanhua). Cả ba hình học 0 % với dung tích nguồn ghi. Đề xuất: **duyệt**.
2. **Q2 (10 ca depco loại 3 + 2 ca 4D35ZD loại 4)**: depco có TRANG CHỊ EM cùng mã ghi đúng (n2045, n2052, n2262–2264, n2283–2287, n2373, n2543, n2570–2571, n2623) và 1 NCC khác ghi cùng số, hình học 0 %; thiếu một NCC độc lập thứ hai theo luật "≥ 2 NCC khác". Có chấp nhận trang chị em cùng NCC làm căn cứ thứ hai, bằng ngoại lệ tường minh từng ca (không đổi luật chung)? Đề xuất: **không**, vì chị em cùng một NCC không độc lập; để 10 ca cho tab. Nếu duyệt: 10 `fixspec` (xem cột `de_xuat` có ngoặc []) + 2 ca 4D35ZD (98 X 105 → 98 X 115, chỉ có chị em, không NCC khác).
3. **Q3 (loại 1)**: giao phiên sửa 3 lỗi bộ đọc (mục 2). Đề xuất: **giao**, một phiên, đo trước ↔ sau trên mọi bản ghi.
4. **Q4**: 27 ca loại 3 và 34 ca loại 4 vào tab "Giá trị nghi sai" như đã định (B). Khối nặng nhất 14 huipu + 5 zhengdian + 11 depco cần người xem nguồn; không có ca nào để tab "tự quyết" được từ dữ liệu hiện có. Đề xuất: làm tab, lọc mặc định theo loại 3.

---

## 1. Cách làm
- Chạy lại `node suppliers/spec-value-check.mjs` trên worktree từ main `9a50a9e4` (có #1311), lấy `violations.jsonl` mức `sai`: 67 dòng, khớp 63 + 4 điều phối nêu. Mở dòng / bảng nguồn ở `suppliers/cn/<ncc>.json` (`specTables`) cho cả 67 ca.
- Đối chiếu bằng bản ghi động cơ của MỌI NCC (`C.fromSupplier`, 51.200 bản ghi) theo mã chuẩn hoá: đường kính × hành trình, xi lanh, dung tích; tính hình học π/4 × b² × s × z. Tờ hãng trong repo cho các mã này: chỉ kubota-japan (V3300 98.0 × 110.0, 3.318 L), yto (LR4B5-D 108×135, 4,95 L), weichai-heavy-machinery (họ WP4.1: 105×118). Không có tờ hãng cho 6LTAA9.5, TAD940GE, QSK78, 6126, 6135, TBD226B, YC6TD780.
- Ước "số bản ghi đổi" chưa đo bằng `spec-diff` (phiên này chỉ đọc); số ghi ở đây đếm bản ghi động cơ của đúng ca, chưa kể bản ghi đầu phát cùng dòng bảng.

## 2. Loại 1: lỗi bộ đọc (3 ca)
| Ca | Ô / cột / luật | Hiện tượng | Sửa đề xuất | Ước bản ghi |
|---|---|---|---|---:|
| ricardo-weifang n103 bảng 2, 495ZD | ô `Rated Power/Speed(kw/rpm) \| 36/49/1500` | luật `lan-toc-do` báo đúng; bộ đọc nhét cả 3 số vào `power_kwm` = [36, 49, 1500] | lấy 36 là kW, 1500 là tốc độ; 49 không đơn vị (36 kW × 1,36 = 49 ps, chỉ là suy ra) thì không đưa vào công suất | 1 |
| tecgen-fujian n127 bảng 24, TG34YDS | tiêu đề 4 model (`TG34YD \| TG34YDS \| TG41YD \| TG41YDS`, dưới `Open \| Silent \| Open \| Silent`) nhưng chỉ 2 cột giá trị | mỗi cột giá trị phủ 2 nhãn; bộ đọc gán cột 2 (Y4105D, prime 30/38, standby 33/34, bình 90 L, đầu phát TGI184S30) cho TG34YDS; cột đó là của họ TG41 | tổ hợp nhãn Open / Silent cùng model phủ 1 cột: TG34YD + TG34YDS = cột 1, TG41YD + TG41YDS = cột 2. `34 kVA` ở cột 2 là nguồn gõ sai (n130 ghi TG41YDS standby 33 kW / 41 kVA) | ~3 đổi + 1 thêm |
| wintpower n105 bảng 10 dòng 11, WT-YTO261 | tiêu đề phụ `Prime Power \| Standby Power \| Cons 100% (L/H)` | mọi dòng bảng chỉ có 2 cặp kW/kVA, không ô Cons; dòng 261 có cặp 2 `190/248` (nguồn gõ sai, 248 × 0,8 = 198) không qua kiểm cosφ nên rơi sang Cons 100% → `fuel_100` = [190, 248] | không để cặp kW/kVA rơi sang Cons khi dòng thiếu ô; hoặc `dropspec` `fuel_100` riêng dòng này. Chưa dò tới dòng lệnh của luật rơi | 1 |

## 3. Loại 2: có giá trị đúng (3 ca, đều depco)
Bảng nhãn depco ghi `Bore and Stroke(mm)` + `Displacement(L)` + `Cylinder` trong cùng trang; bộ đọc đúng, trang ghi sai ô đường kính × hành trình hoặc xi lanh.
| Ca | Sai | Đúng | Căn cứ | Hình học | Luật |
|---|---|---|---|---|---|
| n2622 V3300 | bore 98 X 100 | 98 X 110 | **tờ hãng** kubota-japan (98.0 x 110.0, 3.318 L) + jet; chị em depco n2264 | 3,318 L (0 %) | `fixspec` |
| n2051 LR4B5-D | bore 105 X 120 | 108 X 135 | **yto** n102 (hãng) + acepow n128 (108×135); chị em n2543 | 4,95 L (0 %) | `fixspec` |
| n2020 WP12D317E201 | cyl 4 | 6 | jianghao n109 (125*155, 6 xi lanh, 11,596 L) + shanhua n1028 (126 × 155, 6 xi lanh) | 11,596 L (0 %) | `fixspec` cyl |
Không có ca nào đủ cho `dropspec` kiểu "≥ 3 NCC khác ghi cùng số mà dòng sai": các ca có nhiều NCC (6LTAA9.5, YC6TD780) đều ở nhóm 4 / nhóm 3 vì hai họ số cùng tồn tại.

## 4. Loại 3: không biết ô nào sai (27 ca)
- **depco ×11, trang có chị em đúng (10 ca) + 1 không** (xem Q2): BF6M1013EC G1 (cyl 4 ↔ 6), LR6A3L-D, YT3A2Z-D, V3300-T, V2003-T (bore), CR13TE7W / CURSOR13TE3A / CURSOR13TE2A / CR13TE6W (bore 130 X 150 ↔ 135 X 150), CR16TE1W (130 X 150 ↔ 141 X 170); 6WTAA35.1-G32 (180 X 215, frs-shenyang 186×215, không chị em).
- **YC6TD780L-D20 (fukangsi n2002, pengpai n129)**: hai họ số cho cùng mã: 152×180 (4 NCC) với 19,6 L (7 NCC) và 145×165 (jianghao, kangwo, sanq) với 16,35 L (bdadl, kangwo, sanq). Dòng này ghi 152*180 và 16,35: lai hai họ. Không có tờ Yuchai cho mã.
- **zhengdian ×5, 0 NCC cùng mã**: 6135JZD (135×140; 12,88 L = 135×150), NT6135ZLDU2, T6138ZLDU, SC5D160D (114×135×4 = 5,51 vs 8,27), TAD940GE (hành trình 138 cho đúng 9,36 L; không có tờ Volvo Penta trong repo).
- **1 NCC khác ghi số khớp hình học (không đủ ≥ 2)**: taihai n108 6135AZD-1 (dòng thứ hai cùng bảng 135*150 đúng), taihai n101 QSK78-G6 (aosif ghi 18V, 78 L; dòng ghi 16V), huatai n102 TBD226B-6D5 (zhengdian 105 × 120 = 6,23 L), huatai n105 YC6B100-D20, chenxing n120 YC4FA55Z-D20 (mingbang 96*103 = 2,982 L khớp), huipu n104 WP4.6D44E2.
- **honny n102 ×2**: ô xi lanh `V16`; 42 L = 20 xi lanh (tên mã PTAA20V; honny n101 ghi V20). Không NCC khác.
- **bison n1003 bảng 36, 1E45F**: PDF vỡ cột, hai cột cùng tên 1E45F (0,40 kW 3,6/1,8 A và 0,65 kW 5,9/2,9 A) bị gộp một bản ghi; dòng `current` 5,9/2,9 đúng cho 0,65 kW. Không có tên model phân biệt.

## 5. Loại 4: dòng nằm trong danh sách "để lại có chủ đích" (34 ca)
Từng ca ghi mục ở cột `muc_da_co` của TSV. Ghi chú thêm cho Khoa: 4D35ZD ×2 có chị em depco n2570 / n2571 ghi 98 X 115 (3,47 L, 0 %), nhưng không NCC khác ghi mã (Q2). R6108ZLD (hanyang n120): gordon ghi 108×135 = 7,42 L (khớp 1 %), 1 NCC.

## 6. Việc chưa làm
- Chưa đo `spec-diff` cho 3 `fixspec` / 3 sửa bộ đọc (phiên chỉ đọc).
- Đếm "NCC khác" chỉ tính NCC có ghi số đường kính / dung tích / xi lanh cho đúng mã (bản ghi không có ô đó không tính); bản chép chung bdadl / fukangsi / pengpai tính một.
- Tệp tạm: `genbid-work\gts67\` (violations.jsonl, engines.json, build.mjs, các script soát). Không commit vào nhánh mã.
