**Kết luận (main `c670a4ab`, mọi bảng `specTables` của 329 NCC = 10.585 bảng):** bước 3 còn **3.007 bảng không cho bản ghi** (24/11: 3.193), **46 bảng thiếu dòng** (58), **658 bảng thiếu ô** (775); **5.251 dòng máy chưa ra bản ghi** (6.232), trong đó khoảng 1.500 dòng là bảng lặp / bảng đã đọc ở nguồn. Bước 4 còn **2.522 nhãn chưa nhận (45.948 ô)**, 1.209 nhãn model / công suất / hãng (55.178 ô, chưa soát từng nhãn), 2.154 nhãn ĐÃ nhận mà ô không vào bản chuẩn (76.217 ô). Phần thêm luật nhãn an toàn chỉ khoảng **2.800 ô**. Số ô là **cận trên** (xem "Giới hạn"). Không sửa mã, không PR.

## 10 nhóm lớn nhất còn lại (ô số / ô chưa vào bản chuẩn; không cộng được với nhau vì có phần chồng)

| # | nhóm | ô | bảng / NCC / dòng máy chưa ra | loại | đổi `candidates`? |
|--:|---|--:|---|---|---|
| 1 | R2 dòng máy không có dòng tiêu đề (green-power catalog, mwm, man, wartsila) | 12.295 | 100 / 15 / 1.129 | b | có (223 dòng ở bảng có mã động cơ) |
| 2 | C2 bảng nhãn ra model, thông số không vào (powerlink, aosif, keypower) | 10.741 | 364 / 15 / – | b | có thể (thông số) |
| 3 | L1 model xoay ngang theo cột | 10.631 | 185 / 41 / 175 | b | có |
| 4 | Bộ đọc đã rút số nhưng bản chuẩn không giữ (6.903 ô ở bảng không bản ghi nào có tên tổ máy) | 10.360 | bảng đã đọc | c (câu 1) | không nếu chỉ sửa `spec-standard` |
| 5 | R6 + R5 bảng đầu phát / động cơ rời | 7.623 | 50 / – / 776 | b | R5 có; R6 không |
| 6 | C3 bảng ngang ra model, cột thông số không đọc (perkins, baudouin kWm) | 6.638 | 111 / 32 / – | b | có thể |
| 7 | P1 green-power dòng biến thể không ghi động cơ | 4.494 | 21 / 1 / 367 | c (câu 2) | có |
| 8 | B1 bảng phụ của tờ đã đọc (model ở bảng khác cùng nguồn) | 4.257 | 158 / 22 / 2 | d (rủi ro gán nhầm) | – |
| 9 | R3 + R1 + P2 + P4 tiêu đề lệch / ô viết lạ / đọc một phần | 9.233 | 94 / – / ~800 | b | có |
| 10 | Nhãn sửa được: khối lượng 725, nước làm mát 712, tiêu hao 100% 689, độ ồn 646, ổn định áp (depco "Volrage") 645, dòng điện / dung tích / bồn / IP / khác 751 | 4.168 | 1–11 NCC mỗi nhãn | a (2.834) + b (1.334) | cần đo top 30 |

## Đề xuất PR theo thứ tự (các PR đụng `web/catalog.js` làm tuần tự)
1. Nhãn a + ngoại lệ depco (nhóm 10): `SPECS`, `COLUMN_SPECS`. 2. Bản chuẩn giữ số đã rút (nhóm 4, sau câu 1): `spec-standard.mjs`.
3. R3 / R1 / R5 / R6 / P2 / P4 danh sách tường minh (gồm 13+ bảng mới của camda n157). 4. C3 cột kWm tờ hãng động cơ. 5. L1 + L5 + C2.
6. R2 nối tiêu đề theo danh sách NCC + n. 7. P1 (sau câu 2). 8. Tờ đầu phát còn lại (`ratings.mjs`, không đụng candidates). 9. Sửa tên 9 tờ DSE "Series Data Sheet".

## Câu chờ Khoa
1. Tờ một máy không có tên tổ máy: có cho tạo mục tổ máy với model lấy từ TÊN TRANG không? Đề xuất: có, chỉ tờ của hãng một model, danh sách tường minh (như kubota 25/11); gộp luôn 208 bảng V1 không mã động cơ.
2. green-power: dòng bản cách âm có được lấy động cơ / công suất của dòng bản trần ngay trên? Đề xuất: có, chỉ NCC này, từng bảng khai tường minh.
3. Bảng chia cột "Open / Soundproof / Trailer" (1.872 ô nhãn): sinh "Loại máy" từ tiêu đề cột? Đề xuất: có, danh sách bảng; chưa lấy kích thước từng bản.
4. Ô "Fuel | Diesel" (853 ô, 18 NCC): ghi nhiên liệu? Đề xuất: chỉ ghi vào bản chuẩn, không đổi `fuel` của catalog (luật 24/11: diesel trong catalog phải từ trang hãng; ghi vào đó sẽ loại dòng khỏi gói khí / xăng).

---

# Chi tiết

## 0. Cách đo
- Script tạm (không vào nhánh mã; theo sổ lên nhánh `dieu-phoi`): `dau-vao/buoc-3-4-dt/do.mjs` (`node do.mjs <repo> <TSV 24/11> <thư mục ra>`, ~8 phút), `xep.mjs <thư mục ra>` (xếp nhóm nhãn), `soi.mjs` (soi tay).
- Mỗi bảng: `CAT.fromSupplier` + `gensetsOf` (bản ghi, ghi chú), `standardOf(…, { audit })` (giá trị thật sự vào bản chuẩn). "Dòng máy" = dòng có ô `CAT.isCode` và ≥ 2 ô số trơn. "Thiếu dòng" = ≥ 3 dòng máy và ≥ 20 % không ra bản ghi; "thiếu ô" = ≥ 10 ô số mà < 20 % vào chuẩn (cùng định nghĩa 24/11, viết lại nên lệch nhỏ).
- Họ bố cục lấy từ `buoc-3-bo-cuc-chua-doc.tsv` (24/11), ghép theo NCC + n + vị trí / tên bảng; **không soát lại bằng mắt**. 71 bảng mới (chưa đọc) chưa gán họ: koten-power 41, camda-generator 13, perkins 7, pauway-tianjin 4, khác 6.
- Nhãn: gộp NFKC + chữ thường + bỏ dấu ":" cuối. Bảng dòng máy lấy nhãn ở dòng tiêu đề đúng số ô; bảng nhãn lấy ô đầu (và cặp thứ hai của dòng 4 ô). Chỉ `specTables`, không quét tệp `sources/`.

## 1. Bước 3: bảng / bố cục

| loại | bảng | NCC | dòng | dòng máy chưa ra | ô số chưa vào chuẩn | bảng có mã động cơ |
|---|--:|--:|--:|--:|--:|--:|
| đọc bình thường | 6.715 | 259 | 147.727 | 116 | 88.933 (tính cả ở đây, chưa phân họ) | 4.704 |
| 0 bản ghi | 3.007 | 186 | 36.019 | 4.226 | 91.865 | 207 |
| thiếu ô | 658 | 72 | 18.647 | 20 | 21.739 | 438 |
| thiếu dòng | 46 | 13 | 1.877 | 1.005 | 10.884 | 38 |
| lặp bảng đã đọc (`also`) | 73 | 30 | 2.607 | 3 | (không tính) | 73 |
| hãng BĐK | 86 | 7 | 59.720 | – | (đo riêng) | – |

Từ 24/11: 167 bảng "0 bản ghi" nay đọc bình thường, 220 bảng "thiếu ô" nay đọc đủ, 14 bảng "thiếu dòng" nay đủ; 97 bảng trước "đọc" nay xếp "thiếu ô" (một phần do cách viết lại phép đo, chưa tách được).

### 1.1. 3.007 bảng 0 bản ghi
- **Không cần sửa, 501 bảng (d):** lặp bảng đã đọc 251 (cùng NCC 205, bản dịch kente 36, NCC khác 10); đọc ở tệp nguồn bằng `ratings.mjs` 136; qua tờ hãng `modelFacts` 34; tổng quan dòng máy 14; máy cũ / không số 66.
- **Để thiếu, 1.050 bảng (d, không gắn được model):** T1 266, V6 233, Z8 195, B1 158, Z7 129, M1 69.
- **Còn cần xử lý, 1.456 bảng:**

| họ | bảng | NCC | dòng | dòng máy chưa ra | mã chưa có (ước) | ô số | loại | candidates |
|---|--:|--:|--:|--:|--:|--:|---|---|
| L8 chữ thô pdftotext | 224 | 31 | 2.125 | 0 (ô dính, không đếm được) | ? | 962 | b: cào lại `-table` | có |
| V1 tờ dọc không mã động cơ | 208 | 23 | 2.316 | 5 | 5 | 2.241 | c (câu 1) | không |
| L1 model xoay ngang | 179 | 40 | 2.145 | 102 | 66 | 9.970 | b | có |
| L5 dọc kép (haut 139) | 171 | 12 | 743 | 0 | 0 | 1.076 | b | có (thông số) |
| L4 dấu chấm dẫn (lees) | 140 | 2 | 5.670 | 0 | 0 | 755 | b | thông số |
| V5 model chỉ ở tên trang | 122 | 17 | 2.094 | 0 | 0 | 1.548 | c (câu 1) | không |
| R2 không tiêu đề | 100 | 15 | 2.209 | 1.129 | 657 | 12.295 | b | có |
| mới sau 24/11 | 71 | 9 | 698 | 91 | 91 | 2.020 | b (camda n157 trông như R3) | có |
| V2 + V3 + V4 tờ dọc khác | 93 | – | 1.606 | 0 | 0 | 1.372 | b | khi có mã |
| R3 tiêu đề nhiều tầng | 42 | 13 | 342 | 204 | 191 | 3.511 | b | có |
| R1 không cột động cơ đọc được | 38 | 14 | 458 | 336 | 153 | 2.954 | b (`LOOSE_` / `GENSET_TABLES`) | một phần |
| R6 đầu phát rời | 35 | 9 | 800 | 565 | 528 | 5.216 | b | không |
| R5 động cơ rời | 15 | 7 | 273 | 211 | 52 | 2.407 | b | có (số đông) |
| L3 + khác | 18 | – | 154 | 0 | 0 | 8 | d | – |

"Mã chưa có" đếm mã ở dòng máy chưa ra mà không là khoá model nào; còn nhiễu.

### 1.2. Thiếu dòng (46 bảng) và thiếu ô (658 bảng)
| họ | bảng | NCC | dòng máy chưa ra | ô số chưa vào | loại |
|---|--:|--:|--:|--:|---|
| P1 green-power biến thể | 21 | 1 | 367 | 4.494 | c |
| P2 ô viết lạ (cgm, fengmao, ettes…) | 8 | 7 | 106 | 1.025 | b, từng ô; ghi ngoại lệ |
| P4 bảng rời đọc một phần (yingtai, keliang, lanzhou) | 6 | 3 | 153 | 1.743 | b |
| P6 green-power catalog ghép cột | 1 | 1 | 132 | 1.815 | b |
| L1 đọc một cột (mwm) | 6 | 1 | 73 | 661 | b |
| cgm-italia n1001 b13–b15 (ô "vỏ máy", bỏ CÓ CHỦ ĐÍCH) | 3 | 1 | 168 | 1.100 | d |
| P3 huadong dòng con | 1 | 1 | 6 | 46 | b |
| C2 (thiếu ô) | 364 | 15 | 2 | 10.741 | b |
| C3 (thiếu ô) | 111 | 32 | 7 | 6.638 | b |
| C1 (thiếu ô) | 80 | 16 | 0 | 1.701 | b (nhãn và giá trị khác dòng) |
| thiếu ô khác (trước đây đọc bình thường) | 97 | 18 | 11 | 2.438 | chưa phân họ |

### 1.3. NCC nhiều nhất
- 0 bản ghi (bảng): lees-power 141, haut-power 139, aosif 133, longkai-power 130, perkins 130, koten-power 92, mwm 86, shanhua 84, stamford 74 (đọc ở nguồn), genlitec 72, teksan 68, gfe 65.
- Thiếu dòng: green-power 22 bảng / 499 dòng, cgm-italia 4 / 200, yingtai-jiangsu 3 / 119.
- Danh sách từng bảng: `buoc-3-4-con-lai.tsv` (cột `ho_24_11`, `loai_nay`, `dong_may_khong_ra`, `o_ma_dong_co`, lý do ghi chú, dòng ví dụ).

### 1.4. Ghi chú của bộ đọc (mục / bảng / NCC), phần lớn nhất
dòng máy có mã nhưng không dựng được bản ghi 753 / 84 / 36; bỏ thông số theo bảng (zhengchi, chủ đích) 558; ngoại lệ theo dòng 388; công suất lặp (một NCC) 342; cặp nhãn | giá trị 297 / 205 / 17; bảng dọc không mã động cơ 252; dòng điện / điện áp lệch công suất 222; cột vỏ máy 197 (chủ đích); một ô hai mã 195 / 61 / 25.

### 1.5. Tờ đầu phát và bộ điều khiển
- `ratings.mjs`: 183 / 571 tệp ra định mức; **65 tệp** không ra mà có ≥ 2 dòng kVA / kW + ≥ 3 số (24/11: 111): eastern-lion 11 (đoạn giới thiệu), sincro-soga 10, kwise 8 (n2001–2008 chữ thô), faraday 6, mecc-alte 5, shangyan 4 (n111–113, n117: cố ý không đọc), firstall 3, hutai 3, shengfeng 3 (bảng tổ máy), khác 12. Bộ lọc thô, chưa mở từng tệp. Loại b (sincro, kwise, faraday) / d. Danh sách: `dau-vao/buoc-3-4-dt/dau-phat.tsv`.
- BĐK: 19 / 86 bảng không gắn được dòng nào cho model: 10 là tờ mô-đun / tuỳ chọn / phần mềm (d, đúng thiết kế), 9 là tờ Deep Sea "Series Data Sheet" chưa sửa tên (b).

## 2. Bước 4: nhãn

Danh sách đủ 5.885 nhãn: `buoc-3-4-con-lai-nhan.tsv` (nhãn, nhóm, loại, trường đề xuất, số ô, số NCC, ô ở bảng đã đọc / bảng 0 bản ghi, ô bộ đọc đã rút, NCC, ví dụ). Cột `o_bang_co_dong_co` là ô ở bảng có mã động cơ.

### 2.1. Nhãn chưa nhận + nhãn model / công suất / hãng (101.126 ô)
| loại | nhóm | ô | NCC | xử lý |
|---|---|--:|--:|---|
| a | khối lượng: `N.W (kg)` 582 (depco), `Veight(kg)`, `Leergewicht Aggregat` | 725 | 5 | luật nhãn |
| a | nước làm mát: `Cooling System Capacity`, `Radiator & engine capacity`, yingtai `冷却液容量 … coolind capacity` | 712 | 5 | luật nhãn |
| a | độ ồn: `Sound decibel` | 646 | 2 | luật nhãn |
| a | dòng điện `Current` / `Rated currency` 192; `Dspl.` 130; `Tank l` 132; `Steady state volt deviation` 107; `Continuous operation hours` 84; `Protection rating` 57; `Performance class acc. ISO-8528/5` 49 | 751 | 1–11 | luật nhãn ("Current" chỉ ở bảng tổ máy) |
| b | `Fuel Con.(L/H)` (không ghi tải → 100%, ghi missing load) | 689 | 4 | luật nhãn theo quy ước 14/11 |
| b | depco `Volrage` = "±1%" là ổn định điện áp | 645 | 1 | ngoại lệ NCC |
| b | `mm` / `Overall Dimmension` / `LxLxH` 448; mwm dòng Model nhiều thứ tiếng 363; `Cooling (method)` 118 | 929 | – | theo bảng |
| c | tiêu đề cột loại vỏ (câu 3) | 1.872 | 6 | Khoa |
| c | nhiên liệu (câu 4) | 853 | 18 | Khoa |
| c | `Connection type` (kiểu đấu dây, chưa có trường) | 443 | 4 | đề xuất: không thêm trường |
| c | tiêu hao 70% / 25% tải (chưa có trường) | 405 | 4 | đề xuất: không thêm |
| c | tiêu hao chỉ ghi đơn vị (`lt/hr`, `US gal/hr`) | 324 | 3 | đề xuất: để thiếu |
| c | 147 nhãn ≥ 20 ô chưa xếp (`50Hz`, `Type`, `Combustion`, `M/E`…) | 4.836 | 75 | cần soát tay; phần lớn là tiêu đề cột / nhãn trơ |
| d | 1.664 nhãn < 20 ô mỗi nhãn | 8.012 | 143 | đuôi dài, có cả lỗi gõ (`curren`) |
| d | ô dữ liệu bị lấy làm tiêu đề (việc bố cục) | 7.339 | 25 | thuộc bước 3 |
| d | liên kết (`download`, `data sheet`, `详细`) | 4.510 | 16 | |
| d | tiền tố `Details X` của depco (phép đo lấy nhầm, bộ đọc đã xử lý) | 4.485 | 1 | |
| d | thông số ngoài bộ trường (warranty, áp suất, điện kháng…) | 2.465 | 30 | không thêm trường khi Khoa chưa duyệt |
| d | câu văn / gạch đầu dòng PDF | 1.858 | 28 | |
| d | hiệu suất nhiệt / điện máy khí | 1.379 | 6 | |
| chưa soát | 1.263 nhãn model / công suất / hãng / tần số (đọc bằng bộ đọc riêng, không qua `specKey`) | 57.248 | 218 | phần chưa vào chuẩn chủ yếu do bố cục; chưa soát từng nhãn |

Trường trong `spec-fields.json` vẫn chưa có code đọc: genset `series`, `made_in`, `genset_type`, `load_step`, `iso8528_class`; engine `genset_power`; alternator `cooling`, `standards`, `thd_linear_load`.

### 2.2. Nhãn đã nhận nhưng ô không vào bản chuẩn (76.217 ô)
- Bảng 0 bản ghi: ~30.300 ô (thuộc bước 3).
- NCC có tờ định mức đầu phát (đọc từ tệp nguồn, kể cả một phần bảng 0 bản ghi): 9.464 ô, d.
- **Bộ đọc đã rút nhưng bản chuẩn không giữ: 10.360 ô** (tính cả một phần nhãn nhóm 2.1), trong đó 6.903 ở bảng không bản ghi nào có tên tổ máy: voltage 1.163, weight 672, phase 603, fuel 464, tank 463, pf 455, controller 417, breaker 312, noise 233, dims 213, fuel75 / 50 379… Phần còn lại: thông số đầu phát trên dòng tổ máy không có bản ghi đầu phát (depco ổ đỡ 469, số đầu dây 220).
- Còn lại: bảng đã đọc mà bộ đọc không rút. Soi tay 18 cặp NCC + khoá thấy ba kiểu: PDF hai cột xen dòng (longkai "Displacement | Liquid | 4.3"), nhiều bảng cùng tờ mà bản ghi chỉ ở bảng khác, và nhãn nhận nhầm có chủ đích bỏ (depco "Cyle | 4 Staoke"). Chưa phân tỷ lệ.

Theo khoá (ô): voltage 7.963, fuel 5.558, eff 5.331 (4.624 ở NCC đầu phát), weight 5.067, speed 4.293, dims 3.795, cyl 3.211, disp 2.751, bore 2.647, phase 2.427, tank 2.258.

## 3. Ảnh hưởng `candidates`
Chưa đo top 30. Dòng máy chưa ra nằm ở bảng có mã động cơ (khả năng thành ứng viên mới), bỏ bảng lặp: P1 343, R2 223, R5 211, R1 200 (một phần trùng R5: yingtai ghi cùng bảng ở n10x và n200x), cgm 170 (chủ đích), P4 104, P2 102, L1 83, mới 74, R3 46. PR nhãn đổi `facts` nên cũng phải đo.

## 4. Giới hạn
- "Ô vào bản chuẩn" so bằng chữ của ô với giá trị bản ghi / bản chuẩn: ô ghép, đổi cách viết có thể bị đếm là chưa vào (số là cận trên). Dòng lặp ở bảng khác cũng có thể bị đếm.
- **1.542 bảng đã đọc (44.143 ô số chưa vào) và 326 bảng 0 bản ghi (20.524 ô) không có dòng tiêu đề đúng số ô**, nên không gán được ô nào cho nhãn: không nằm trong số của mục 2.
- Nhóm nhãn xếp bằng luật regex viết cho lượt này; chỉ soát mắt các nhãn lớn. Loại a / b là đề xuất, chưa chạy thử bộ đọc.
- Không quét nhãn trong tệp `sources/`; không đo nhãn / trường của bộ điều khiển.
