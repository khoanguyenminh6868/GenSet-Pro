# Bước 5: kiểm kê và kế hoạch (web + Gợi ý cấu hình đọc bản chuẩn `spec_std`)

Phiên con bước 5, 30/11/2026, gốc `origin/main` 2b8fa933. Plan Khoa chốt 24/11/2026 (không hỏi lại): bản chuẩn ở bảng riêng
`spec_std`, đọc qua API riêng; chuyển TỪNG NHÓM số (công suất, xi lanh, dung tích, tỉ số nén, tiêu hao, tần số, định mức đầu
phát); mỗi nhóm đường mới khớp đường cũ mới bỏ đường cũ; đo top 30 do điều phối xếp; chấm chức năng BĐK vẫn theo dòng datasheet;
cắt bảng thô khỏi dữ liệu đăng là việc SAU CÙNG (không ở phiên này); HP giữ số nguồn; giá trị một nguồn chỉ hiển thị có nhãn.

Số liệu bản chuẩn sinh lại cục bộ trên `cn/` của gốc trên: 9.849 doc (47,7 MB), engine 6.309 model, alternator 3.057,
controller 256, genset 32.743 model tổ máy (theo NCC). Độ phủ theo trường (model có giá trị): `cylinders` 2.901,
`cyl_layout` 1.446, `displacement` 2.710, `compression` 1.056, `power_kwm` 1.509, `power_hp` 22, `speed` 1.579; đầu phát
`ratings` 274 model / 10.725 dòng định mức; tổ máy `power` 30.511, `frequency` 10.792, `fuel` 665 (ghi chú: `fuel_75` /
`fuel_50` xem `--stats`).

## 1. Hai đường đọc hiện có (để hiểu "cũ" là gì)

- **Web, màn "Thông số" (Thông số cấu hình)**: `catalog-worker.js` chạy `GenbidCatalog.build(supAll())` trên bản NCC đăng
  Supabase (có `specTables`). Mỗi model: `e.specs` = nhóm theo khoá `SPECS`, mỗi nhóm là danh sách CHỮ nguyên văn khác nhau
  (`value`, `label`, số NCC, số dòng), xếp theo số NCC rồi số dòng; khoá động cơ trong `VOTE_KEYS` có thêm `win` / `votes`
  (đếm theo CHỮ: "6", "6L", "V 12" là ba giá trị). `e.kva` / `e.kw` / `e.freq` gom từ các DÒNG tổ máy dùng model.
- **Gợi ý cấu hình (`suppliers/config-bot.mjs`)**: `CAT.build` toàn bộ `cn/` + `modelFacts` (dòng catalog + bảng hãng
  `makerConstCells` + tờ một model) + `sourceRatings` (đọc thẳng `sources/<id>/<n>.md`), đọc số qua `normFig` (spec-norm, bối
  cảnh bảng `NORM_CTX`), số đông `majorityOf` / `dispVoters` / `majorityRound` / `geoKeep`.
- **Bản chuẩn** (`spec-standard.mjs`): dựng từ CHÍNH `CAT.build` + `SN.normalizeRecord` (cùng bối cảnh bảng `rows`) +
  `sourceRatings` + `controllerFeatures` + `one-source.json`. Mỗi trường: danh sách giá trị đã chuẩn hoá, mỗi giá trị kèm số NCC
  (`suppliers`, CHỈ là số đếm, không có danh sách NCC), `raw` + `src` của dòng đầu, `missing`, `cond`. Giá trị không đọc ra số
  thì bỏ (không hiện). KHÔNG có giá trị thắng, KHÔNG có `dispVoters` / làm tròn / tự kiểm hình học.

Điểm khác nhau cố hữu (áp cho mọi nhóm):
- (K1) Đếm theo SỐ đã chuẩn hoá (bản chuẩn) ↔ đếm theo CHỮ (web cũ, `win` của catalog). Gộp cách viết làm đổi số đứng đầu.
- (K2) Bằng phiếu: bản chuẩn xếp bằng phiếu theo giá trị (12 trước 18), web cũ theo số dòng. Màn mới hiện CẢ các số bằng phiếu.
- (K3) Bản chuẩn không có luật số đông của config-bot (một NCC một phiếu đã có, nhưng thiếu `dispVoters` gộp NCC chép bảng mẫu,
  `roundCompat`, `dispExact`, `geoKeep`/`selfCheck`, `isEspCode` / `twinFacts` mượn số X ↔ X^): Gợi ý KHÔNG thể đổi sang bản
  chuẩn cho xi lanh / dung tích khi bản chuẩn chưa mang danh sách NCC theo giá trị (xem câu Q2).
- (K4) Bản chuẩn là THEO MODEL. Số theo DÒNG của từng NCC (công suất tổ máy của dòng, tiêu hao của dòng, tần số / tốc độ của
  dòng, khối lượng, kích thước, độ ồn, số xi lanh ghi ngay trên dòng) không thay được bằng số của model. Bản chuẩn có doc
  `genset:<NCC>` giữ các số đó theo model tổ máy của từng NCC, nhưng doc này không trỏ được tới đúng DÒNG (`src` chỉ là dòng
  đầu của mỗi giá trị) nên KHÔNG dùng được cho luật chấm theo dòng của Gợi ý.
- (K5) Bản chuẩn trên Supabase đăng từ `cn/` của `main` (workflow Supplier publish), bản NCC web cũng vậy; lệch thời điểm giữa
  hai lần đăng thì một model có thể có ở bên này mà chưa có ở bên kia (web phải chịu được: thiếu thì dùng đường cũ).

## 2. Kiểm kê theo 7 nhóm

Ký hiệu: **D** = số theo dòng NCC, bản chuẩn KHÔNG thay được; **M** = hằng số model, thay được; "có" = trường bản chuẩn đã có.

### (1) Công suất
Web (`web/index.html`):
- `renderCatList` / `catDetailHtml` "Tổ máy dùng model này" (`e.kva`, `e.kw` = dải kVA / kW của các DÒNG tổ máy), sắp xếp
  "Công suất tổ máy tăng dần", bộ lọc "Tổ máy cần" (`catMatches`, `u.power` từng dòng ±35 %): **D**. Bản chuẩn: doc
  `genset:<NCC>` trường `power` (theo model tổ máy, không theo model động cơ) — không thay.
- `catDetailHtml` bảng "Các dòng bảng ghi model này" (`u.power`, `u.specs`, `u.line`): **D**, giữ nguyên (đây là chỗ đối chiếu nguồn).
- `supModelsHtml` / `supGensetsPart` (hồ sơ NCC, dải công suất của dòng NCC đó): **D**.
- `catSpecsDetail` nhóm `engPower` "Công suất động cơ" (chữ nguyên văn): **M**, có (`power_kwm` bảng {rating, rpm, kwm} +
  `power_hp`; số không đơn vị ở cột `figure`, `missing: unit`). Khác đã biết: bản chuẩn tách prime / standby / tốc độ,
  bỏ ô không đọc được, HP giữ nguyên (Khoa 24/11).
Gợi ý (`config-bot.mjs`, số dòng theo gốc trên):
- `candidates` band / prime / `rowPower` / gap (2170, 2330–2375, 2437, 2982), `powerChecks` / `pfChecks` / `currentChecks`
  (5786–5843), `ratedRowPower` (5767), quá tải `khoaRules`, kiểm số chào ở `check` (4065), `webPowerOf` (3396), Tìm NCC
  `fitsCap` (7141): **D**.
- `enginePowerOf` (4768, số động cơ ghi trên dòng, `ROW_ONLY`): **D**.
- `kwmOf` nhánh model (4842: `engPrime` / `engStandby` của `modelFacts` + `sourceRatings.eng`, khớp 3 %, cần tờ hãng hoặc
  ≥ 2 NCC) dùng cho cân công suất `comboChecks` (5423): **M**, có (`power_kwm`). Khác: bản chuẩn không mang `maker` / số NCC
  theo tốc độ đủ để làm luật "tờ hãng hoặc ≥ 2 NCC" (có `suppliers` + `src`; tờ hãng phải nhận qua `src.supplierId` có
  `role: engine_maker`). `sourceRatings.eng` KHÔNG vào bản chuẩn hôm nay (chỉ `alt` / `attr`): thiếu, phải thêm ở
  `spec-standard.mjs` (đang bị PR #1252 sửa: làm sau khi #1252 merge).
- `row-flags-lib` `absurdOf` (công suất động cơ so công suất dòng): **D**.

### (2) Xi lanh
Web:
- `catSpecsCell` (ô "Thông số" của danh sách, `CAT_KEY_SPECS.engine` đứng đầu), `catSpecsDetail`, bộ lọc "Có số xi lanh"
  (`specOpts`, `catMatches` → `catSpec`): **M**, có (`cylinders`, `cyl_layout`).
Gợi ý:
- `candidates` `below("cyl")` (2281) số đông `majorityOf` + `geoKeep`: **M** nhưng cần K3.
- `candidates` cylExact (2321) ưu tiên ô xi lanh CỦA DÒNG, rồi số đông: phần dòng **D**, phần số đông **M**.
- `candidates` cylLayout (2380, `layoutOf`, ≥ 2 NCC mỗi bố trí): **M**, có (`cyl_layout` + `suppliers`).
- `calcL` (2286, xi lanh × đường kính × hành trình khi thiếu dung tích): **M**, có (`bore_stroke`).
- `makerSheetChecks` (6155, tờ hãng thắng): **M** nhưng bản chuẩn không phân biệt giá trị của tờ hãng (chỉ `src` dòng đầu):
  cần cờ "có ở tờ hãng" theo giá trị (Q2).
- `row-flags-lib` `cylMaj` (chỉ cờ "show"): so dòng ↔ số đông: phần dòng **D**.

### (3) Dung tích
Web: `catSpecsCell` (`disp`), `catSpecsDetail`: **M**, có (`displacement`, đơn vị L; cc ghi ở ô / nhãn đã đổi sang L, cc theo
dải mặc định giữ "cc" + `unitFrom` bỏ khỏi `cond`). Khác: chữ "5.9" / "5.88" là hai giá trị ở cả hai đường; chữ "8.9L" /
"8.9" gộp ở bản chuẩn (K1).
Gợi ý: `dispVoters` / `majorityRound` / `dispExact` (147–226, 2181, 2274), `below("disp")`, `maxDisp` (2298–2317),
`comboChecks` BMEP (5462, ô của DÒNG trước), `makerSheetChecks` (6188), `absurdOf` (L / kW của dòng): số đông là **M** cần K3;
BMEP phần dòng và `absurdOf` là **D**.

### (4) Tỉ số nén
Web: `catSpecsDetail` (`compr`): **M**, có (`compression`).
Gợi ý: `candidates` `comprOff` (2419), `comprChecks` (6372; mọi nguồn phải khớp tới làm tròn, `COMPR_SAME` bí danh),
`makerSheetChecks` (6183), `factConflicts` (794): **M**, có. Khác: `modelFacts` có thêm số của bảng hãng `makerConstCells`
và tờ một model (`titleModelKeys`) mà bản chuẩn chỉ có khi các bảng đó đi qua `CAT.build` → so khớp phải đếm từng nguồn lệch.
Bí danh `COMPR_SAME` không có ở bản chuẩn.

### (5) Tiêu hao
Web: `catSpecsCell` dòng "Tổ máy có: tiêu hao…", `catSpecsDetail` nhóm "Thông số tổ máy dùng model này" (`fuel`, `fuel75`,
`fuel50`), bộ lọc "Có tiêu hao": **D** (số của tổ máy theo dòng; Khoa / catalog đã ghi "là của từng tổ máy"). Bản chuẩn có ở doc
`genset:<NCC>` (`fuel`, `fuel_75`, `fuel_50` theo model tổ máy); hiện theo model động cơ thì phải nối qua `engine_model` của
doc tổ máy — cách hiện mới, không phải thay đường cũ (Q4).
Gợi ý: `candidates` vòng tiêu hao (2336) và `fuelChecks` (5671): số L/h của DÒNG trước (**D**), dự phòng `sheetFuel` = tờ hãng
động cơ (**M**; bản chuẩn đặt tiêu hao của bảng hãng ở doc tổ máy của NCC hãng, không ở doc động cơ: cần xem từng bảng).
`fuelTolOf` đọc dung sai từ dòng bảng `NORM_CTX`: **D**.

### (6) Tần số / tốc độ
Web: `e.freq` (tần số các dòng), bộ lọc "Tần số", cột "Tần số": **D** (tần số của tổ máy theo dòng). `catSpecsDetail` nhóm
`speed` "Tốc độ quay": **M**, có (`speed`).
Gợi ý: `u.freq` loại dòng khác tần số (2195), `hzOfRow` / `freqVerdict` / `rowRunOf` / `freqChecks` / BMEP: **D**.
`engineSheetChecks` (6069, tốc độ của tờ hãng một tốc độ) và `ownSheetRun` (`engineSheetsOf` `speeds`): **M**, có (`speed`)
nhưng cần biết giá trị nào từ tờ hãng (Q2). Danh sách `MAKER_ONE_HZ` / `FREQ_ASK_ROWS` / `hzOfCode`: luật, giữ.

### (7) Định mức đầu phát
Web: hôm nay màn "Thông số" KHÔNG hiện định mức theo điện áp (chỉ nhóm `eff`, `insul`, `ip`, `excit`, `vreg` chữ nguyên văn và
dải kVA của các dòng tổ máy **D**). Bản chuẩn có `ratings` (274 model, 10.725 dòng, từ `sourceRatings`, 212 dòng một nguồn có
nhãn): HIỂN THỊ MỚI, không có đường cũ để so trên web; so với Gợi ý (cùng nguồn `sourceRatings.alt`).
Gợi ý: `altColumns` (4998), `contKva` (5073), `makerAlts` (5105), `makerAltFix` (5267), `makerAltChecks` (5326),
`comboChecks` altKva (5445), `effRange` (4864): **M**, có (`ratings`, hiệu suất trong `efficiency_pct`). Khác đã biết:
`ratingsFor` (4938) tra cả bí danh `SAME_SHEET` / `MECC_SAME`, bản chuẩn chỉ gắn theo khoá catalog (`rt.alt.get(e.key)`):
model chỉ có định mức qua bí danh sẽ thiếu ở bản chuẩn. `altKvaOf` / `altKvaRange` (4886, đọc dòng kVA trong `specTables`
nêu model đầu phát): **M** nhưng bản chuẩn chưa có (đọc thô từ bảng NCC, không qua `CAT.build`). `makerDerate` đọc chữ tệp
nguồn: không có ở bản chuẩn. `sheetChecks` alt_power (tờ một model của TỔ MÁY): **D**.

### Ngoài 7 nhóm (ghi lại, không chuyển ở bước 5 trừ khi Khoa giao)
- `khoaRules` khối lượng / kích thước / độ ồn, số pha, nhiên liệu của dòng: **D**.
- Chấm chức năng BĐK: theo dòng datasheet (Khoa 24/11: chưa chuyển).
- Giá trị một nguồn: Gợi ý đọc `one-source.json` qua `oneSourceOf` (2618) chỉ để hiện; bản chuẩn có cùng giá trị
  `origin: "one-source"`. Web chưa hiện (màn mới sẽ hiện có nhãn "một nguồn", không cộng điểm).
- `catalogMd` "Thông số theo model" (2767, tối đa 2 giá trị mỗi khoá, `factConflicts` cảnh báo): **M**, chỗ hiển thị cho
  agent, thay được bằng bản chuẩn sớm nhất (chỉ đổi chữ agent đọc, đo top 30).
- `copyModelChecks` (2592), `hintFor` (3456), hạ "met" khi `factConflicts` (4072): **M**, đi theo `catalogMd`.
- `web/catalog.js`: KHÔNG sửa ở bước 5 (PR nháp #1245, #1252, #1263 đang sửa). Không cần đổi gì ở đó cho nhóm xi lanh. Khi cắt
  bảng thô (sau cùng) thì `build()` trên web không còn đầu vào: phải đổi `catalog-worker.js` / màn "Thông số" sang chỉ bản chuẩn
  + một bản "dòng" rút gọn (u.power, u.line…) — việc riêng, chưa thiết kế.

## 3. API đọc `spec_std` (làm mới, chưa có)

`web/api/specstd.js` (Vercel, cùng kiểu `api/lite.js`; thư mục `server/` hiện chỉ là bộ đọc muasamcong chạy tay, không phục vụ
trang): `GET /api/specstd?part=engine&fields=cylinders,cyl_layout[&has=cylinders][&from=N][&ids=a,b]`
- Đọc bằng token của thành viên (RLS `spec_std_read` của schema quyết quyền), không dùng service key.
- Chỉ trả các trường xin (`select=id,hash,model:data->model,make:data->make,f_<trường>:data->fields-><trường>`), bỏ doc
  `gone`, `has` lọc phía máy chủ (`data->fields->X=not.is.null`): nhóm xi lanh ~2.900 dòng thay vì 6.309 doc đủ (47 MB) → giữ
  egress (Supabase Free 5 GB/tháng). Trang 1.000 dòng, `order=id`.
- Trả `[{ id, key, hash, model, make, fields: {…} }]`. 401 khi không có token.
- Sau này (không ở PR này): `since=<updated_at>` để tải bù + lưu IndexedDB theo hash, khi nhiều nhóm cùng tải.
Gợi ý cấu hình: xem Q1 (đề xuất tự sinh bản chuẩn từ `cn/` cùng commit, không đọc Supabase).

## 4. Thứ tự chuyển và cách so khớp

Nguyên tắc so: chạy trên MỌI model (không lấy mẫu); cả hai đường dựng từ cùng `cn/`; mỗi model xếp một loại (khớp / gộp cách
viết / bằng phiếu / số đầu khác / bản chuẩn thiếu số / bản chuẩn thêm số / chỉ một bên có); mọi loại khác "khớp" liệt kê đủ
trong TSV. Script `suppliers/spec-std-compare.mjs --group <nhóm>` (PR B có nhóm `cyl`). Từ nhóm dung tích trở đi dùng thêm
`opts.audit` của `standardOf`: mọi ô cũ phải hoặc thành giá trị bản chuẩn, hoặc có lý do bỏ (`drop`), đếm theo lý do.

Web (màn "Thông số"), mỗi nhóm một PR, đường cũ giữ làm dự phòng tới khi Khoa duyệt bỏ:
1. **Xi lanh** (PR B, phiên này): hằng số model thuần, web đang hiện ở ô danh sách, so độc lập được bằng số đọc từ chữ.
2. **Tỉ số nén**, 3. **Dung tích** (cc ↔ L, K1), 4. **Công suất động cơ** (`power_kwm` / `power_hp`, bảng theo mức / tốc độ;
   dải công suất tổ máy của dòng giữ), 5. **Tốc độ quay** (nhóm tần số: phần model), 6. **Định mức đầu phát** (hiện mới),
   7. **Tiêu hao** (chỉ nếu Khoa chọn hiện từ doc tổ máy, Q4).
Gợi ý cấu hình (PR NHÁP, điều phối đo top 30 gộp một lần cho cả đợt như Khoa dặn):
1. `catalogMd` "Thông số theo model" → bản chuẩn (chỉ chữ agent đọc). So: diff chữ catalog.md trên mọi gói lịch sử có sẵn
   (không gọi agent) + top 30.
2. **Tỉ số nén** `comprOff` / `comprChecks`: so tập giá trị `modelFacts` ↔ `compression` theo từng model, rồi chạy `comprOff`
   hai đường với mọi ngưỡng HSMT thật của gói lịch sử.
3. **Định mức đầu phát** (`altColumns` / `contKva` / `makerAlts`): so `sourceRatings.alt` ↔ `ratings` từng model (kể cả bí danh).
4. **Công suất động cơ** `kwmOf` nhánh model: cần `sourceRatings.eng` vào bản chuẩn (sau #1252).
5. **Xi lanh / dung tích** số đông: chỉ sau Q2 (bản chuẩn mang danh sách NCC + cờ tờ hãng theo giá trị); so `majorityOf` hai
   đường trên mọi model + top 30.
6. **Tốc độ** `engineSheetChecks`: sau Q2 (cờ tờ hãng).
Phần **D** ở mọi nhóm giữ đọc dòng (không chuyển).

## 5. Câu cần Khoa quyết (chưa có trả lời)

- **Q1. Gợi ý cấu hình đọc bản chuẩn từ đâu?** (a) Đề xuất: config-bot tự sinh bản chuẩn từ `cn/` của chính commit nó chạy
  (`standardOf`, cùng code, ~1 phút, không egress, không token mới, luôn khớp `CAT.build` mà phần **D** vẫn dùng); `spec_std`
  trên Supabase chỉ cho web. (b) Đọc `spec_std` trên Supabase qua API: cần thêm cách xác thực cho bot (token thành viên hoặc
  khoá riêng), và bản đăng có thể lệch commit với `cn/` trên máy bot.
- **Q2. Bản chuẩn có mang thêm danh sách NCC theo từng giá trị (và cờ "có ở tờ hãng") không?** Không có thì Gợi ý KHÔNG thể
  chuyển luật số đông xi lanh / dung tích (dispVoters, làm tròn, tờ hãng thắng) sang bản chuẩn: chỉ còn số đếm NCC. Thêm vào
  làm doc lớn hơn (ước tính vài MB / 47,7 MB; sẽ đo trước khi làm) và phải sửa `spec-standard.mjs` (sau khi #1252 merge).
  Phương án khác: bản chuẩn tự tính "giá trị thắng" bằng đúng luật của config-bot và ghi `win` vào trường.
- **Q3. Số đứng đầu khi bằng phiếu.** Màn mới hiện cả các số bằng phiếu ("12 / 18", 27 model động cơ), không chọn một số
  như đường cũ (đường cũ chọn theo số dòng). Đồng ý hiện như vậy không, hay áp luật giá trị thắng của catalog (≥ 3 NCC, gấp
  ≥ 3 lần) và chỉ hiện số thắng?
- **Q4. Tiêu hao / độ ồn / kích thước / khối lượng trên màn động cơ** là số của tổ máy theo dòng: giữ như hôm nay (chỉ ở bảng
  "Các dòng bảng ghi model này" và mục "Thông số tổ máy dùng model này" chữ nguyên văn), hay hiện bản chuẩn của doc tổ máy
  (theo NCC + model tổ máy, nối qua `engine_model`)?
