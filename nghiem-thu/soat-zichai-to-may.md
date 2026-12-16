# Soát zichai n107 / n108 / n109: "Type of the sets" là mã tổ máy, không phải động cơ

Soát ngày 2026-12-16, KHÔNG sửa mã. Gốc `origin/main` e905f0d4 (checkout đo ở e3f1e5e8, `web/catalog.js` và `suppliers/cn` giống nhau ở phần liên quan). Số liệu do script tự viết chạy `GenbidCatalog.fromSupplier` / `build` trên mọi 439 tệp `suppliers/cn/*.json` (script ở scratchpad, không commit).

## Kết luận
1. **CCFJ…-W…GF là mã TỔ MÁY, không phải mã động cơ.** Chứng cứ nguyên văn ở mục A. Cả ba bảng không có cột động cơ nào; ô đầu "Type of the sets".
2. **17 khoá động cơ giả** (32 dòng bảng) đang nằm trong danh sách Động cơ, toàn bộ của zichai: 15 khoá `CCFJ…-W…GF` + 2 khoá trần `1000GF`, `400GF`. (Đề bài ghi 17 khoá CCFJ; thực tế 15 CCFJ + 2 mã trần, cộng đủ 17.)
3. **Ảnh hưởng đo được khi bỏ 17 bản ghi** (so `build()` trước ↔ sau, mọi bản ghi): engines 7341 → 7324 (đúng −17), alternators 3949 → 3949, controllers 223 → 223, gensets 978 → 978; mọi khoá động cơ khác GIỐNG HỆT (không bản ghi nào đổi nội dung); không khoá nào thêm. `modelFacts` (config-bot) 5816 → 5816 mục, không có mục nào của 17 khoá. Bản ghi vốn không có công suất (kw / kva / freq rỗng) nên không vào `modelFacts`, suy ra không vào `candidates` (chưa chạy Top 30; nếu Khoa muốn chắc thì điều phối đo khi PR sửa đã có).
4. **Không NCC nào khác cùng kiểu**: soát 189 bảng "bản ghi riêng" (`own`) của 60 NCC `engine_maker`, chỉ zichai n107–109 có ô đầu là mã tổ máy mà bảng không có cột động cơ. Ca gần kiểu (cùng nguyên nhân gốc nhưng bảng CÓ cột động cơ / đầu phát) là googol n119 / n123 / n124 và wudong-wuxi n105 ở C1 (phiên khác đang sửa). Wärtsilä n101 (3 bảng "generating set") ô đầu là mã động cơ thật ("6L25DF"), không phải ca này.
5. **Đề xuất sửa:** thêm nhãn tổ máy "type of the sets" / "set model" vào cách `engineTable` nhận biết bảng tổ máy (mục D). Thử trên bản sao: 17 bản ghi mất, 0 thêm, không ghi chú lạ, không sinh bản ghi tổ máy nào (`gensets` của zichai vẫn 0). Phiên khác sửa `engineTable` thì CHẠM CÙNG DÒNG (mục E).

Việc cần Khoa quyết: xem `cau-hoi/soat-zichai-to-may.md` (C1). Số khoá, TSV chi tiết: `nghiem-thu/soat-zichai-to-may.tsv` (32 dòng).

---

## A. Chứng cứ "CCFJ… là tổ máy"
Trích nguyên văn từ `suppliers/sources/zichai/`:
- n107 / n108 / n109 (cùng một dòng tiêu đề): `| Type of the sets | （r/min） Rated speed | （kW）rated power | （U）Rated voltage | （Hz） Rated frequency` — "Type of the sets" = kiểu của các tổ máy; có điện áp ra 400 / 450 V, tần số 50 / 60 Hz. Cột tốc độ quay r/min đứng riêng, không có cột ghi mã động cơ.
- Cùng tờ, phần "Main Data" bên dưới ghi `Rated Power Factor | cosφ | 0.8 Lagging`, `Exciting Mode | | Brushless`, `Phase & Connection | | 3 4 3 phases 4 wires` (các thông số của máy phát) cạnh `Bore | mm | 250`, `Stroke | mm | 320` (xi lanh của động cơ cả dòng): bảng ở trên là các cấu hình tổ máy của một dòng động cơ, tên trang là tên dòng động cơ ("Z250ZLD", "Z170ZLD", "Z210ZLD").
- n106 (a270zld, cùng NCC, cùng tiền tố CCFJ): `| Set model | CCFJ(2100-2184)X-W | CCFJ(1900-2008)X-W | CCFJ(1750-1874)X-W` rồi tách hai khối: `| Electric generator | Rating power kW | 2100-2184 …` và `| Diesel engine | Continuous rating of the diesel engine kW | 2400 …`; câu trên bảng: `Form 1 prime motor is the marine motor set technical specification of diesel engine ZC8270`. Tức "Set model" = mã tổ máy CCFJ…, còn động cơ là "ZC8270" (khác mã tổ máy, khác cả tên trang "270ZLD").
- NCC khác cùng tiền tố CCFJ viết mã tổ máy RIÊNG, động cơ riêng một cột (đã có trong `web/catalog.js`): mecca-power n190 `| CCFJ-20 | 28 | 22 | 25 | 20 | 4BTA3.9-GM47 | …` ("Cummins Marine Diesel Generator Set 50HZ"); walter-yangzhou n114 `| CCFJ40YW | 40 | 50 | 50/400 | 4BTA3.9-GM47 | …`; fengfa-taizhou n101 (dòng `g:CCFJ30JW`, "same set CCFJ40JW"). Xác nhận CCFJ là mã tổ máy, động cơ nằm ở cột khác.
- Hậu tố "GF": zichai n101 liệt kê `Model NO.500GF*2` / `Model NO. 300GF-3000GF` / `Model NO.300GF-2000GF Rated Power:400kw` dưới "Generator Sets" / "Gas Generator Sets" (máy phát khí), tức "…GF" là cỡ tổ máy theo kW chứ không phải mã động cơ. Hai dòng `1000GF`, `400GF` ở n107, n108 là mã tổ máy viết tắt cùng kiểu.

Bảng KHÔNG ghi động cơ nào cho từng dòng tổ máy: tên dòng động cơ của trang (Z250ZLD …) KHÔNG phải mã chính xác của động cơ (n106: trang "270ZLD" mà động cơ là "ZC8270"), nên không suy được mã động cơ cho từng dòng từ bảng; theo luật dữ liệu thì để trống, không đoán.

## B. Hiện trạng trong `build()` (đo)
- `web/catalog.js:2949`: `engineTable = layoutRole(s) === "engine_maker" && !GENSET_LBL.test(headerText) && !/genset|generator set|机组/i.test(ô đầu tiêu đề)`. `GENSET_LBL` (dòng 143) = `/genset|gen-set|generator\s*set|机组/i`: "Type of the sets" không khớp, tiêu đề trang "diesel generator for sale Z250ZLD" cũng không (không có "generator set"). → `engineTable` đúng → `ei = codes[0]` (dòng 3051): ô đầu mỗi dòng là động cơ.
- Mỗi bản ghi: `kind: engine`, `power: null` (đường engineTable đặt `power = null`, 3154), `kw` / `kva` / `freq` rỗng, `own: true`, hãng "Zichai" (hãng sản xuất). `specs` lại có "Tốc độ quay" (phạm vi engine) và "Điện áp" (phạm vi genset): bản ghi tự mâu thuẫn là động cơ mà mang điện áp.
- Số: 32 dòng bảng (n107 11, n108 8, n109 13) → 17 khoá (chữ khác dấu gạch được gộp: `CCFJ600J-W600GF` xuất hiện 4 dòng ở n107 + n109 …). Toàn bộ chỉ có `supplierId = zichai` (không NCC khác dùng khoá này).
- Màn Động cơ (kho `engines`): hiện 17 dòng này như động cơ có hãng Zichai, không công suất. Màn Tổ máy (`gensets`): zichai có 0 bản ghi tổ máy (đo: `build([zichai]).gensets` rỗng; `gensetsOf` đọc theo danh sách bảng tường minh, chú thích trong catalog.js gọi là GENSET_TABLES / GENSET_SHEETS, chưa có zichai) nên thông tin tổ máy (mã, kW, V, Hz) hiện KHÔNG ở đâu cả ngoài 17 bản ghi sai kiểu này.

## C. Bản ghi nên là gì
- Không phải động cơ: bỏ khỏi danh sách động cơ.
- Là tổ máy KHÔNG động cơ: n107–109 có đủ mã tổ máy + r/min + kW + V + Hz, thuộc loại "bảng tổ máy không nêu mã động cơ" mà `gensetsOf` đang đọc cho NCC khác (`maps.genset`, "genset tables naming no engine model"). Muốn có chúng ở màn Tổ máy phải thêm n107 / n108 / n109 vào danh sách bảng tổ máy của `gensetsOf` (đây là việc MỚI, hiện chưa có; chưa thử). Khác biệt với tờ NCC khác: bảng này không ghi động cơ nên bản ghi tổ máy cũng không có động cơ. Đây là quyết định của Khoa (C1) vì liên quan Top 30 / tab Tổ máy.
- Mức ưu tiên: bước 1 (bỏ 17 bản ghi sai) độc lập với bước 2 (thêm tổ máy).

## D. Đề xuất sửa (không làm trong phiên này)
Một dòng ở `web/catalog.js:143` (hoặc điều kiện ở dòng 2949): thêm vào `GENSET_LBL` `|type\s+of\s+the\s+sets|set\s+model`. `GENSET_LBL` còn dùng ở dòng 2944 (`hasEngineCol`) và 2949 (`engineTable`) cùng với các nơi khác: phải chạy lại so trước ↔ sau trên MỌI bản ghi.
- Đã thử trên bản sao `web/catalog.js` (không commit): chỉ đổi `GENSET_LBL`, build cả danh mục chỉ với zichai: engines 65 → 48 (−17 đúng), 0 bản ghi CCFJ / …GF còn lại, 0 ghi chú (`notes`) mới của n107–109, `gensets` vẫn 0. Chưa chạy `build()` cả danh mục sau sửa + `node --test` + Top 30 (việc của PR sửa).
- Nên có test hành vi: bảng "Type of the sets" của engine_maker không sinh bản ghi động cơ; giữ nguyên n110 / n113–115 (cột "Model" là động cơ thật, 4 bảng zichai, 41 bản ghi không đổi).
- Nếu muốn có tổ máy ở màn Tổ máy: thêm n107–n109 vào danh sách bảng tổ máy của `gensetsOf` (chưa xác định tên biến chính xác, cần đọc mã khi làm), kèm test; do Khoa quyết (C1).

## E. Chạm cùng chỗ với PR "engineTable cho bảng có cột động cơ + đầu phát"
Sửa đó nhắm `web/catalog.js:2944–2949` (điều kiện `engineTable` / `hasEngineCol`). Đề xuất ở D sửa `GENSET_LBL` (dòng 143), nó đổi kết quả của CHÍNH điều kiện đó:
- Nếu PR kia viết lại `engineTable` theo đầu cột (ô đầu là "tổ máy" khi bảng có cả cột động cơ lẫn đầu phát ngoài ô đầu), n107–109 KHÔNG có cột động cơ / đầu phát nên rơi vào nhánh "bảng chỉ có một cột mã" như cũ → vẫn là động cơ (17 khoá còn nguyên). Sửa của soát này vẫn cần, và phải nhận biết bằng NHÃN ("type of the sets") chứ không bằng đếm cột.
- Hai sửa cùng dòng 2949 và 143 nên khả năng xung đột merge cao: làm SAU PR kia, hoặc gộp nhãn vào cùng PR (đổi một regex). Không sửa độc lập hai nơi.
- Googol / wudong-wuxi (C1 kia) và zichai (soát này) khác cơ chế: kia là bảng CÓ cột động cơ + đầu phát nhưng ô đầu bị coi là động cơ; đây là bảng không có cột nào ngoài ô đầu.

## F. Sai sót / chưa kiểm
- Chưa chạy Top 30 / `candidates` (đo suy qua `modelFacts`: 17 khoá không có mặt).
- Chưa chạy `node suppliers/verify.mjs`, `node --test` (không sửa dữ liệu hay mã).
- "Không NCC nào khác" dựa trên so điều kiện `own` trong `fromSupplier` của 60 NCC `engine_maker` ở `suppliers/cn`; mwm (đổi vai `genset_oem` ở `LAYOUT_ROLE`) không thuộc nhóm này.
- Tên trang → mã động cơ: chỉ n106 có ghi "ZC8270"; không suy cho n107–109.
