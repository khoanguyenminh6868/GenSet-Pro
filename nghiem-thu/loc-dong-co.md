# Bộ lọc động cơ (loc-dong-co) — báo cáo nghiệm thu

**Kết luận:** xong. Tab Động cơ của Danh mục có 7 ô lọc mới (tỉ số nén từ – đến + "chưa ghi", xi lanh + bố trí, khí thải, tốc độ quay, điều tốc, làm mát, khởi động), kết hợp VÀ với các ô cũ, lưới như tab Tổ máy, "Xoá lọc", số bộ lọc đúng.
**PR nháp:** #1668 `feat/loc-dong-co`, SHA cuối **08da8858** (lượt 2 sau soát ảnh). Không merge. `catalog.js` không đổi.
**Luật khớp (lượt 2, điều phối 14/12/2026):** xi lanh, bố trí, tỉ số nén lọc theo GIÁ TRỊ CHÍNH = giá trị danh sách / chi tiết in đậm (bằng số nguồn thì cả hai; số model cạnh lựa chọn đếm theo giá trị chính); tốc độ, khí thải, điều tốc, làm mát, khởi động khớp bất kỳ giá trị. Lọc 6 xi lanh không còn ra 4BTA3.9-G2 (in đậm 4 / 40 NCC, một nguồn ghi 6); lọc 4 ra. **220 model đổi kết quả** do luật mới: xi lanh 84, bố trí 59, tỉ số nén 110.
**Nguồn giá trị** = thứ chi tiết động cơ hiện: bản chuẩn có (catGroups) thì xi lanh / tỉ số nén / tốc độ theo bản chuẩn, không thì chữ danh mục. Số + thang khí thải đọc bằng `spec-norm.js` (không chép luật); điều tốc / làm mát / khởi động theo chữ nguồn, chữ không xếp được → "Khác".
**Cách làm không tải thêm nhiều byte:** khoá lọc dựng sẵn trong `catalog-worker.js` cùng danh mục (`e.lk`, băm loc-dong-co.js + spec-norm.js); trang dùng khi băm khớp, lệch / không có worker thì tự tính (test: kết quả y hệt).

**Số liệu chính** (438 NCC, 6.934 động cơ; bản chuẩn động cơ dựng tại chỗ bằng `standardOf`):
- So toàn bộ `node suppliers/loc-dong-co-so.mjs`: mọi giá trị của 7 ô (kể cả "chưa ghi") + 106 khoảng tỉ số nén → **0 lệch** với bộ đọc viết riêng.
- Model có giá trị: xi lanh 3.497 (theo bản chuẩn 3.497), bố trí 1.674, tỉ số nén 1.756 (1.752 có số, bản chuẩn 1.752), tốc độ 2.129 (bản chuẩn 2.083), khí thải 1.154, điều tốc 1.722, làm mát 1.235, khởi động 896.
- Mở tab Động cơ sau F5 (CPU ÷4, trung vị 4 lần): main 11,0 s ↔ nhánh 11,2 s (trong nhiễu 10,0–12,6 s).
- Lọc một ô (CPU ÷4, trung vị, đồng bộ): ô cũ 29 / 36 / 56 ms (main 30 / 33 / 49); ô mới 35–44 ms.
- Byte: loc-dong-co.js 13,3 KB (4,9 KB gzip) mỗi trang; worker nạp spec-norm.js 65 KB (23 KB gzip, trang vốn tải tệp này khi kiểm dấu bản chuẩn); danh mục lưu IndexedDB +234 KB / 192 MB (+0,12 %). keysOf 6.934 model: 89 ms (Node).
- Đổi `catalog-worker.js` → khoá danh mục đổi → mọi máy dựng lại danh mục MỘT lần sau deploy (như mọi lần sửa worker).
- Test: node `web/test/loc-dong-co.test.mjs` 9 ca; Playwright `loc-dong-co.spec.mjs` 6 ca (ca 4BTA3.9-G2: lọc 6 / chữ V / tỉ số nén 16–16,9 không ra, lọc 4 / thẳng hàng / 17–17,5 ra; mọi giá trị từng ô ↔ tính lại, khoảng + chưa ghi, kết hợp, Xoá lọc, đổi tab / quay lại, worker ↔ trang tự tính, không worker, điện thoại 375). Playwright toàn bộ cục bộ 415 xanh; 7 đỏ ở file-transfer / lam-ro / web3 (tải tệp / PDF): 5 ca đỏ y hệt trên origin/main trong container, 2 ca chập chờn (chạy riêng xanh).

**Ba câu dưới: điều phối chốt giữ như đề xuất (14/12/2026).**
1. Ô khởi động chỉ ghi điện áp ("24V", "DC24V", "24 V": 165 lượt model) → "Điện 24 V". Đề xuất: giữ (hệ khởi động có điện áp là khởi động điện).
2. Điều tốc "Electrical" / "Electric" (634 lượt model) gộp với "Electronic" vào "Điện tử". Đề xuất: giữ (cùng nghĩa, không phải ECU).
3. Bộ đọc khí thải của spec-norm (dùng lại, không sửa): "TIER IV FINAL" (5) ra EPA Tier 4 (mất Final), "U.S. EPA T4i" ra EPA Tier 4, "国二 T2" ra China 2 (T2 theo thang của cùng ô). Đề xuất: việc riêng sửa spec-norm (đổi bản chuẩn, phải đăng lại) — chưa làm.
4. Làm mát "Không khí": 0 model ghi ở trường làm mát (ô ẩn giá trị 0 model). Model làm mát gió có thể ghi ở "Kiểu động cơ" — không suy từ trường khác.

Chi tiết: bảng xếp nhóm bên dưới; mọi cách ghi (742 dòng: trường, cách ghi, số model, số dòng, nhóm) ở `nghiem-thu/loc-dong-co.tsv`; ảnh ở `nghiem-thu/loc-dong-co/`.

---

## 1. Bảng xếp nhóm (chữ nguồn trên toàn bộ suppliers/cn, đường cũ e.specs)

Cách ghi = giá trị nguyên văn trong `e.specs` của danh mục; "lượt model" cộng theo từng cách ghi (một model ghi hai cách đếm hai lần).

| Trường | Số cách ghi | Lượt model | Số dòng |
|---|---|---|---|
| Tỉ số nén | 288 | 2.599 | 5.767 |
| Xi lanh | 175 | 5.916 | 20.469 |
| Tốc độ quay | 42 | 3.541 | 7.707 |
| Khí thải | 66 | 1.676 | 2.429 |
| Điều tốc | 75 | 3.183 | 6.733 |
| Làm mát | 32 | 2.117 | 2.939 |
| Khởi động | 64 | 1.263 | 2.135 |

Tỉ số nén: 286 / 288 cách ghi đọc ra số (spec-norm `compr`, dải 4–30); "16.8±1:1" (3), "16.6±1:1" (1) không ra số → có ghi nhưng không khớp khoảng nào. Xi lanh: 174 / 175 ra số, "In-line" (1) → Khác. Tốc độ: 42 / 42 ra số (ô "3000 3600", "1500/1800", "3000~3600" → mỗi số một giá trị).

### Điều tốc (luật: ECU / ECM / EMS / common rail / unit pump → ECU; còn "electr" / 电子 / 电调 → Điện tử; "mechan" / 机械 → Cơ khí; hai chữ thì cả hai)
| Nhóm | Cách ghi | Lượt model | Ví dụ (lượt model) |
|---|---|---|---|
| Điện tử | 43 | 2.120 | Electronic (670); Electrical (533); 电子式 (300); Electronic control (102); EFC Electrical (50); Electronic/M (26) |
| ECU (phun điện tử) | 9 | 583 | ECU (531); Electronically Controlled Common Rail System (16); EMS2 / ECU (13); Electric Unit Pump System (8) |
| Cơ khí | 12 | 442 | Mechanical (308); Mechanic (46); Mechanically (21); 机械调速M (10) |
| Điện tử + Cơ khí | 9 | 26 | Mechanical/ Electrical (7); 机械/电子式 (3); Mechanically actuated electronically controlled (3) |
| Khác | 2 | 12 | GAC governor (11); G-Drive Governor (1) — tên hãng / dòng bộ điều tốc, không đoán kiểu |

### Làm mát (water / liquid / radiator / 水冷 / wassergekühlt → Nước; "air cooled" / 风冷 → Không khí; ô hai môi chất → Khác)
| Nhóm | Cách ghi | Lượt model | Ví dụ |
|---|---|---|---|
| Nước (két nước) | 28 | 2.103 | Water (524); 水冷 (421); Water-cooled (420); Water cooled (227); Radiator (20); Liquid (water + 50% glycol) (10) |
| Khác | 4 | 14 | air-water (11); 1 Pump / 2 Loop Cooling System (1); 2-Pump, 2-Loop Cooling System (1); OIL TO AIR & AIR TO AIR (1) |
| Không khí | 0 | 0 | — |

### Khởi động (điện áp 12 / 24 V ghi trong ô → Điện 12 / 24 V; "electr" / 电 không ghi điện áp → Điện, không ghi điện áp; air start → Khí nén; recoil / manual → Đề tay)
| Nhóm | Cách ghi | Lượt model | Ví dụ |
|---|---|---|---|
| Điện, không ghi điện áp | 15 | 860 | Electrical (662); Electric start (80); Electric (45); 电起动 (22) |
| Điện 24 V | 30 | 328 | 24V (78); DC24V (69); 24V Electrical starting (26); Electric 24 volt DC (25) |
| Điện 12 V | 8 | 43 | 12V ELECTRIC (16); 12V DC Electric Start (11) |
| Điện + Đề tay | 8 | 17 | Recoil or Electric (5); Recoil/Electric (4) |
| Điện 12 V + 24 V | 2 | 14 | 12V/24V options (10); 12/24V options (4) |
| Điện 24 V + Khí nén | 1 | 1 | 24V DC Electric Start / Air Start |
Ghi chú: "Gas/Electric start" (1) → chỉ Điện (chữ "Gas" không xếp được, không đoán).

### Khí thải (spec-norm `emission`: thang chỉ khi nguồn ghi EPA / US / EU / 国 / China / CN / Euro / IMO ở ô hoặc nhãn; không quy đổi)
| Nhóm | Cách ghi | Lượt model | Ví dụ |
|---|---|---|---|
| China 2 | 5 | 482 | 国 II (223); 国Ⅱ (165); 国二 T2 (46); 国二 (37) |
| Tier 3 (không rõ thang) | 3 | 257 | T3 (255) |
| Tier 2 (không rõ thang) | 5 | 216 | T2 (201); TIER 2 (10) |
| China 3 | 7 | 160 | 国 III (64); 国Ⅲ (50); CN III (27); 国三 (11) |
| Stage V (không rõ thang) | 3 | 119 | Stage V (51); STAGE V (48); Stage 5 (20) |
| Miễn (không áp tiêu chuẩn) | 1 | 62 | Non-Road Emission Exempt (62) |
| Stage IIIA (không rõ thang) | 4 | 58 | Stage 3A (27); Stage IIIA (15) |
| Stage II (không rõ thang) | 3 | 51 | Stage 2 (36); Stage II (14) |
| EPA Tier 4 Final | 4 | 44 | EPA TIER 4 FINAL (27); EPA Tier 4F (9); Tier 4 Final (7, nhãn cột ghi EPA) |
| EPA Tier 3 | 5 | 27 | US TIER3 (11); EPA Tier 3 (8); TIER III (STANDBY) (4); III (3, nhãn cột ghi EPA) |
| EPA Tier 2 | 3 | 25 | EPA Tier II (18) |
| EU Stage II | 1 | 25 | EU2007(EU97/68/EC Stage Ⅱ ) |
| EU Stage V | 2 | 17 | EU Stage V (9); V (8, nhãn cột ghi EU) |
| IMO II / China 4 / EPA Tier 4 / Tier 4, Tier 1, Stage III (không rõ thang) / Euro III | | 14 / 11 / 7 / 4, 2, 2 / 1 | |
| Ô nhiều mức (mỗi mức một nhóm) | 11 | 91 | Non-emission/EPA Tier II (22); TIER 2/ CHINA STAGE3 (20); TIER 3/ STAGE 3A/ CHINA STAGE3 (20) |
| Khác | 1 | 1 | CHINA STAGE (không mức) |

## 2. Số model mỗi giá trị trên ô (toàn danh mục, có bản chuẩn; luật giá trị chính cho xi lanh / bố trí / tỉ số nén)

- Xi lanh: 1 (11), 2 (18), 3 (127), 4 (821), 5 (12), 6 (1.427), 8 (136), 10 (34), 12 (552), 16 (274), 18 (16), 20 (87); chưa ghi 3.437. (Lượt 1, khớp bất kỳ: 4 = 835, 6 = 1.448, 12 = 582, 16 = 284.)
- Bố trí: thẳng hàng 1.154, chữ V 527; chưa ghi 5.260 (bố trí là trường riêng của bản chuẩn, không ghép với số; giá trị chính = bố trí nhiều NCC nhất).

### 2b. Model đổi kết quả do luật giá trị chính (so lượt 1: khớp bất kỳ giá trị)
- Tổng 220 model (ít nhất một trong ba ô).
- Xi lanh 84 model; giá trị không còn khớp: 3 (1), 4 (14), 6 (21), 8 (6), 10 (6), 12 (30), 16 (10), 20 (1). Ví dụ: 4BTA39G2 [4, 6] → [4]; KTA50G3 [16, 12, 10] → [16]; KTA38G2 [12, 6] → [12]; 401661TRG3 [16, 12] → [16].
- Bố trí 59 model: thẳng hàng mất 50, chữ V mất 9. Ví dụ KTA50G3 / KTA38G2 [V, thẳng hàng] → [V].
- Tỉ số nén 110 model (số nguồn ghi ít hơn giá trị chính không còn vào khoảng). Ví dụ: 4BTA39G2 [17,3; 16,5; 17,5; 18] → [17,3]; 6LTAA89G2 [16,6; 16; 16,5; 17; 18] → [16,6]; 401246TWG2A [13,1; 13; 13,6; 12,8] → [13,1; 13] (13 / 13,1 chỉ khác độ làm tròn: cùng giá trị).
- Tốc độ: 1500 (1.574), 1800 (833), 3000 (73), 3600 (60), 1000 (17), 1200 (10), 1450 (2), 2000 (5), 2200 (34), 2350 (1); chưa ghi 4.805.
- Khí thải: China 2 (404), Tier 3 không rõ thang (279), Tier 2 không rõ thang (239), China 3 (174), Stage V không rõ thang (106), Miễn (84), Stage IIIA không rõ thang (83), EPA Tier 2 (53), Stage II không rõ thang (48), EPA Tier 4 Final (44), EU Stage II (30), EPA Tier 3 (26), EU Stage V (17), IMO II (14), China 4 (11), EPA Tier 4 (7), EU Stage III (6), Tier 4 không rõ thang (4), Tier 1 / Stage III không rõ thang (2 / 2), Euro III (1), Khác (1); chưa ghi 5.780.
- Điều tốc: Điện tử 1.212, ECU 549, Cơ khí 377, Khác 12; chưa ghi 5.212.
- Làm mát: Nước 1.223, Khác 14; chưa ghi 5.699.
- Khởi động: Điện không ghi điện áp 792, Điện 24 V 246, Điện 12 V 50, Đề tay 17, Khí nén 1; chưa ghi 6.038.
- Tỉ số nén: có số 1.752, ghi mà chưa đọc ra số 4, chưa ghi 5.178.

## 3. Thiết kế
- `web/loc-dong-co.js` (hàm thuần, trang + worker + Node): `keysOf(e)` (e.specs), `withStd(k, catGroups(e))` (bản chuẩn thay ba trường; tỉ số nén gộp làm tròn giữ MỌI số nguồn ghi `members`), `matches` (VÀ giữa ô, BẤT KỲ giá trị trong ô; "none" = chưa ghi; "khac" là có ghi), `facets` (số model mỗi giá trị).
- `catalog-worker.js`: nạp spec-norm.js + loc-dong-co.js (trong `try`), `e.lk` mỗi động cơ có khoá, `cat.lkCode`. Trang (`catLkPrep`): băm hai tệp ("no-cache"), khớp → dùng `e.lk`; lệch / worker cũ / bản lưu cũ / trang tự dựng → nạp spec-norm.js rồi `keysOf` trên trang.
- index.html: `catView.lk` (`LK0`), xoá khi đổi tab / mở từ link như ô hãng; giữ khi mở chi tiết rồi quay lại; F5 mất như mọi ô cũ. Bản chuẩn về (`catStdRedraw`) thì vẽ lại số model các ô chọn, không vẽ lại ô gõ.
- Bẫy mới ghi vào `web/CLAUDE.md` (mục "Bảy ô lọc tab Động cơ").

## 4. Ảnh (dữ liệu thật, bản chuẩn dựng tại chỗ)
- `loc-dong-co/may-tinh-1-mo.png` mở tab; `may-tinh-2-loc.png` (lượt 2) 6 xi lanh + tỉ số nén 16–18: 448 model, 60 dòng đầu đều in đậm "Số xi lanh: 6"; `may-tinh-3-khi-thai.png` (lượt 2) thêm EPA Tier 3.
- `loc-dong-co/dien-thoai-1-gap.png` (375 px, gập sẵn), `dien-thoai-2-mo.png` (mở, hai ô đang lọc, "2 bộ lọc · 174 model"), `dien-thoai-3-o-loc.png`.
