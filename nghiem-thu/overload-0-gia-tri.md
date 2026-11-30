# Trường quá tải có 0 giá trị (buoc-4-h, PR nháp #1252): điều tra chỉ đọc

Ngày 30/11/2026. Mã đọc: nhánh `buoc-4-h` @ `c2639bb`. Dữ liệu: TOÀN BỘ `suppliers/cn/*.json` (436 NCC) và `suppliers/datasheets/*.json`
(51 tệp), không lấy mẫu. Danh sách từng dòng: `overload-0-gia-tri.tsv` (cùng thư mục, 590 dòng).

## Kết luận ngắn

- Nghi vấn đúng một phần. Trong toàn bộ dữ liệu chỉ có **5 dòng quá tải thật của đầu phát** đọc được (liangdi ×4, senci ×1) và
  13 dòng nghi ngờ (hengke). Cả 5 dòng sạch đều nằm trong bảng **không sinh bản ghi** ("bảng không cho bản ghi nào" của `unread-tables`).
  Nhưng chỉ sinh được bản ghi thôi vẫn chưa đủ: luật đọc cặp nhãn thứ hai (`SECOND_PAIR`) bị điều kiện `!W` chặn đúng ở dạng tờ hai
  cột nhãn này (`web/catalog.js:974`).
- **Không có dòng quá tải nào của tổ máy viết dạng nhãn | giá trị.** Mọi dòng nói về quá tải của tổ máy đều là câu định nghĩa
  mức PRP / ESP (ISO 8528) hoặc câu văn quảng cáo. Vì vậy `genset.overload` sẽ còn 0 nếu không có quyết định mới của Khoa (câu hỏi Q2).
- Phần lớn dòng tìm thấy không phải thông số: tiêu hao ở 110 % tải (137 dòng), bảo vệ / cài đặt của BĐK (90 dòng), bảo vệ quá tải
  của tủ điện (4), khay hứng dầu "≥110 %" (13).
- Đã đo thử (chỉ trên bản sao `catalog.js` trong scratchpad, KHÔNG sửa repo): sửa M1 + M2 bên dưới → `spec-standard --stats` cho
  `alternator.overload` **0 → 1** giá trị (senci SC314G300D7 "过载 10%一小时"), `genset.overload` vẫn 0. Không làm mất giá trị nào.

## 1. Số dòng theo nhóm

Mẫu tìm (không phân biệt hoa thường): `over-load / overload / overlaod / 过载 / 超载 / 过负荷 / quá tải / sovraccaric / überlast /
sobrecarga / "1 h in|every 12" / 一小时 / 1小时 / 110 % / 1.1 倍|times / 1.5倍`. Kiểm thêm "Überlast", "sobrecarga",
"surcharge", "перегруз", "beban lebih", "10 % … 1 h" thì không có dòng mới ngoài các dòng dưới. Dòng 1小时 / 110 % được giữ lại để phân loại
(chúng chiếm phần lớn kết quả).

`suppliers/cn` (331 dòng, 24 NCC):

| Nhóm | Phần | Dòng | NCC | Nguồn `n` | NCC |
|---|---|---:|---:|---:|---|
| A | đầu phát: khả năng quá tải | 5 | 2 | 5 | liangdi-fujian (n101–n104), senci-jiangsu (n113) |
| A? | đầu phát (nghi, xem 2.3) | 13 | 1 | 13 | hengke-jiangsu (n2001–n2013) |
| B | tổ máy: định nghĩa mức PRP / ESP | 26 | 3 | 23 | gfe-power, long-gen, superwatt-swt |
| B | tổ máy: câu mô tả văn xuôi | 1 | 1 | 1 | usuper-power (n2006) |
| C | động cơ: công suất 1 giờ / công suất quá tải (kW) | 39 | 3 | 39 | chenxing-weifang (35), huayuan-weifang (1), stone-power (1, không có số) |
| C | động cơ: định nghĩa mức ESP | 2 | 1 | 1 | baudouin (n1019) |
| D | không phải thông số: BĐK (bảo vệ, cài đặt, cảnh báo) | 90 | 7 | 38 | comap, datakom, deep-sea-electronics, deif, sices, smartgen, woodward |
| D | không phải thông số: tiêu hao ở 110 % tải | 137 | 3 | 123 | westinpower, genlitec, mecca-power |
| D | không phải thông số: bảo vệ quá tải tủ / áp-tô-mát | 4 | 4 | 4 | tecgen-fujian, long-gen, hyundai-power-products, green-power-generators |
| D | không phải thông số: khác | 14 | 2 | 3 | avs-aggregatebau (khay hứng dầu, 13), gfe-power n1024 (1) |

`suppliers/datasheets` (259 dòng): **mọi dòng đều có y nguyên trong `cn/`** (`merge-specs` đã gộp), không có dòng riêng. Theo nhóm:
B 26, C 2, D-BĐK 90, D-tiêu hao 138, D-bảo vệ 2, D-khác 1. Không đếm hai lần trong các đề xuất dưới.

### Dòng nguyên văn nhóm A, A?, B, C (nhóm D xem TSV)

A, đầu phát (`suppliers/cn/<id>.json`, `specTables[bảng].rows[dòng]`):
- liangdi-fujian n101 b2 r4, n102 b5 r4, n103 b8 r4, n104 b11 r4: `| 发电机效率 | 86.20% | 过载能力 | 1.5倍2分钟`
- senci-jiangsu n113 b11 r26: `| 额定功率（KW） | 300 | 过载能力 | 过载 10%一小时`

A? (hengke-jiangsu n2001–n2013, b0–b12, dòng 40): `过载能力：3～5le≥5S` (ngay trên là `过电流：3～5le≥5S`).

B, tổ máy:
- gfe-power (16 trang, vd n1002 b27 r9): `| | output | utility power failure. No overload is permitted on these ratings.`
- gfe-power n1007 b31 r13 / r18 / r20: `| | power outage. No overload capability | Power applications must be in the form of`;
  `| | rating. Standby ratings should | A 10% overload capablility is available for`; `| | outages. Negotiated power | 10% overload power shall not exceed 25`
- gfe-power n1029 b66 r28, n1039 b76 r26, n1042 b80 r26: `| | Typical operational hours of the engine is 200 | An overload capability of 10% is available,`
- long-gen n1001 b20 r11: `| | This rating is for the supply of continuous | electrical power at variable load. A 10% overload capability | is available for a period of 1 hour within each | 12-…`
- superwatt-swt n106 b6 r3: `Continuous Operation : Capable of running continuously for 24 hours under variable loads, with a 10% overload capacity for 1 hour every 12 hours, ensuring flexibility.`
- superwatt-swt n125 b25 r10 / r11: `| | Prime Power (PRP) | The unit can run continuously for 24 hours under variable load. 10% overload is allowed for 1 hour every 12 hours.`;
  `| | Standby Power (ESP) | Designed for emergency use at an average load rate of 80%, for no more than 500 hours per year. No overload is allowed.`
- usuper-power n2006 b5 r1: `150kVA Yuchai generator … it supports 110% overload for 1 hour and -15°C cold start, …`

C, động cơ:
- chenxing-weifang n101–n140 (35 trang), vd n101 b0 r6: `| 稳态电压调整率（%） | ≤±1 | 1小时功率/转速 kW/r/min | 254/1500 | 绝缘等级 | H级`
- huayuan-weifang n113 b14 tiêu đề: `| 型号 | 常用 功率 (kw) | 过载 功率(kw) | 华柴道依茨柴油机 | 外形尺寸 (mm)`
- stone-power n101 b0 r23: `… | marine main engine | CCS/EIAPP | standard configuration/ overloaded power,Without silencer`
- baudouin n1019 b95 r22 / r23: `| | should not exceed 70% of the engine’s ESP power rating. | overload capability is allowed.`; `| | power rating. No overload capability is allowed. The engine | unlimited hours of usage in a variable load application.`

## 2. Vì sao không ra giá trị (theo nhóm, có vị trí mã)

Đường đi của một giá trị: `fromSupplier` (bản ghi động cơ / đầu phát mang `specs`) → `specKey` / `partKey` cho khoá → `build()` giữ
spec đúng `scope` của bản ghi → `spec-standard` `addSpecs` tra `byKey[part][sp.key]` (`suppliers/spec-standard.mjs:153`, `:211`).
Hệ quả quan trọng: **`altOverload` chỉ tới bản chuẩn khi có bản ghi ĐẦU PHÁT (có mã)**; `overload` (tổ máy) chỉ tới khi bản ghi có
tên tổ máy (`addSet` cần `u.genset`). Khoá `overload` dưới mục động cơ bị bỏ ở `partKey` (`web/catalog.js:366`), không có trường.

### 2.1 liangdi-fujian (4 dòng): bảng không sinh bản ghi + không có mã đầu phát
- Mỗi trang bị `tablesOf` tách thành 3 bảng riêng: tổ máy (`| 型号 | GF-800C | 接线方式 | 三相四线`), động cơ (tiêu đề
  `| 生产商 | 重庆康明斯 | 额定转速 | 1500 r/min`, `| 型号 | KTA38-G2A | …`), đầu phát (tiêu đề `| 生产厂家/型号 | 闽冠 | |`).
  Bảng đầu phát chỉ ghi hãng 闽冠, không có mã → không bản ghi đầu phát; `unread()` ghi "bảng không cho bản ghi nào" cho b0 / b2 / b5 /
  b8 / b11 (`web/catalog.js:4243`).
- Bảng tổ máy và bảng đầu phát có tiêu đề không phải dạng bảng nhãn (`isLabelTable`, `web/catalog.js:1358`: tiêu đề phải là "Model" + mã
  cho mọi ô), nên không qua `fromLabelTable`.
- Thử gộp 3 bảng (bộ nhớ): ra bản ghi động cơ KTA38-G2A / tổ máy GF-800C, có `eff=86.20%` (cặp đầu) nhưng KHÔNG có quá tải, môi
  trường, độ cao: cặp thứ hai của dòng 4 ô bị chặn bởi `if (c.length === 4 && !M && !W)` (`web/catalog.js:974`). Tờ hai cột nhãn có mọi
  dòng 4 ô nên `W = 3` (`:871-873`) và luật `SECOND_PAIR` không bao giờ chạy. tecgen (ví dụ của luật) đọc được vì bảng của nó có độ rộng lẫn lộn.
- Kể cả khi đọc được: dưới tiêu đề đầu phát → `altOverload` nhưng không có bản ghi đầu phát (không mã) → mất ở `spec-standard`;
  không có tiêu đề phần → khoá `overload` của tổ máy, tức là lấy dòng của đầu phát gán cho tổ máy, trái ghi chú của trường.
- Bẫy phụ (ngoài phạm vi): bảng động cơ của liangdi đang sinh **bản ghi động cơ rác** "CF-40 15W" (cấp dầu nhớt, b1 / b4 / b7 / b10) và
  "10 KPa" (trở lực nạp, b1): ô giá trị của cặp thứ hai bị đọc làm mã động cơ.

### 2.2 senci-jiangsu n113 (1 dòng): bảng không sinh bản ghi vì tiêu đề phần và nhãn viết cách chữ
- Bảng không có tiêu đề (nên là bảng nhãn), nhưng tiêu đề phần là `| 柴 油 机 技 术 | | |` và `| 发电机技术 | | |`:
  `headingOf` (`web/catalog.js:793-797`) chỉ được gọi khi dòng có ĐÚNG MỘT ô (`:935`); chữ Hán cách nhau thì không qua kiểm "3 chữ liền"
  (`:795`); "发电机技术" / "柴油机技术" không khớp đuôi `参数|技术参数|技术规格` (`:796-797`) và rơi vào `"keep"`.
- Nhãn model `型 号` (có dấu cách) không khớp `/^(…|型号)$/` (`:945`, `:947`) → không có mã động cơ / đầu phát → không bản ghi.
- Không có dòng model tổ máy → kể cả khi có bản ghi, `genset.overload` vẫn không có chỗ (không doc tổ máy).
- Sau khi gỡ ba chỗ trên, quá tải vẫn mất vì `!W` (`:974`), như liangdi.

### 2.3 hengke-jiangsu (13 dòng): dòng "nhãn：giá trị" không có "|"
- Tiêu đề bảng một ô (`柴油发电机组 - 基本参数`) → không là bảng nhãn (`isLabelTable`, `:1358`); đường dòng bảng ghi note
  "dòng là cặp nhãn | giá trị" (`:1896`). Bản ghi động cơ MTA11-G2A (tổ máy HK220CC-II-II) của bảng không đọc dòng này.
- `specKey("过载能力：3～5le≥5S")` cho `overload` và giá trị qua được `ok` của khoá (`\d\s*s\b` khớp "5S"), nhưng nội dung là dòng
  ngắn hạn 3–5 lần Ie ≥ 5 s, trùng chữ dòng `过电流` ngay trên → nghi chép, không phải khả năng quá tải 10 % / 1 h. Không nên đọc.

### 2.4 Nhóm B (27 dòng tổ máy): không có nhãn | giá trị
- Câu định nghĩa mức công suất (ISO 8528) trải nhiều ô / nhiều dòng của PDF hai cột: nhãn ô là "output", "rating. Standby ratings should",
  "Typical operational hours …", "Prime Power (PRP)", không khớp mẫu `overload` (`web/catalog.js:246`). Ô có chữ "overload capability"
  là đoạn câu, giá trị nằm ở dòng sau. Đó là định nghĩa của loại mức, giống nhau cho mọi model của trang, không phải số đo của model.
- usuper: câu văn xuôi, không ô.

### 2.5 Nhóm C (41 dòng động cơ): không có trường
- chenxing "1小时功率/转速 kW/r/min | 254/1500": nhãn có 功率 → `specKeyOf` trả null (`web/catalog.js:379`); đó là công suất 1 giờ của động
  cơ (số kW), không phải khả năng quá tải; `spec-fields.json` không có trường động cơ cho nó. huayuan "过载 功率(kw)": `RATE_OTHER`
  (`:552`) cố ý không coi là mức. baudouin: định nghĩa ESP. Không đề xuất đọc.

### 2.6 Nhóm D (245 dòng): đúng là không phải thông số
- Mẫu `overload` có `not` = `/protect|timeout|alarm|trip|relay|action|measur|current|power|功率|load\s*shed|保护/` (`:246`); vẫn còn lọt
  nhãn "Overload" trơ của bảng ANSI BĐK (comap "| Overload | 32", deif "| Overload | x5 | 32F", woodward "| Overload | ✓ | ✓") và
  tecgen "| Protection System | Overload" ở ô thứ 4, nhưng giá trị không đúng dạng (`ok` cần số + % / 倍 / thời gian) nên không ghi; BĐK
  thuộc `controller_maker` nên không ra bản ghi tổ máy. Không cần sửa.

## 3. Đề xuất theo cơ chế

Đo bằng bản sao `catalog.js` trong scratchpad (không commit), so mọi bản ghi `fromSupplier` + `gensetsOf` trên toàn `cn/` với bản gốc,
rồi chạy `spec-standard --stats` thật trên cây thư mục tạm.

| Cơ chế | Sửa | Đo trên `cn/` | Quá tải thêm | Rủi ro |
|---|---|---|---|---|
| M1 | `headingOf`: gộp dấu cách giữa hai chữ Hán, nhận đuôi `技术`; dòng chỉ có ô đầu (ô sau trống) cũng là dòng tiêu đề; `bare` của nhãn gộp dấu cách chữ Hán | +3 bản ghi: senci động cơ YCMJ12520-D40, đầu phát SC314G300D7, slong n107 động cơ SL390 | 0 (một mình) | slong n107 `| Engine | |` thành tiêu đề → bản ghi SL390 lấy MỌI số cột đầu của tờ (bình xăng, độ ồn, khối lượng của tổ máy xăng SL6500W-SE-DF); SL420 cột 2 không có. Nên chỉ nhận dòng ô trống khi ô đầu là chữ Hán, hoặc soát slong riêng |
| M2 | Cặp thứ hai khi `W === 3` (tờ hai cặp nhãn mỗi dòng), giữ điều kiện `!M` và `SECOND_PAIR` | 0 thay đổi một mình (mọi bảng `W = 3` có quá tải đều chưa sinh bản ghi) | +1 khi đi cùng M1 | Bảng nhiều model `W = 3` (3 cột model) có ô thứ 3 là GIÁ TRỊ của model 2, khó khớp nhãn `SECOND_PAIR`; vẫn nên kiểm thêm "ô 1 và ô 3 không là số / mã" |
| M1+M2 | | +3 bản ghi, 0 mất; bản chuẩn: alternator 3057 → 3058 model, `alternator.overload` 0 → 1, `genset.ambient` không đổi (senci không có model tổ máy) | **1** (senci SC314G300D7 "过载 10%一小时") | như trên |
| M3 | Ghép các bảng tách của cùng trang (liangdi n101–n104) theo danh sách tường minh NCC + n + tiêu đề nguyên văn, khai bảng nào là động cơ / đầu phát (như `HEADER_LINES`) | chưa đo hết; thử gộp bộ nhớ ra bản ghi KTA38-G2A / GF-800C | 0 nếu giữ ghi chú trường (đầu phát 闽冠 không mã) ; 4 `genset.overload` chỉ khi Khoa cho (Q1) | Lấy dòng của đầu phát gán cho tổ máy; đồng thời nên sửa bản ghi rác "CF-40 15W" / "10 KPa" |
| M4 | Đọc dòng "nhãn：giá trị" không "|" (hengke) | – | 13 (đều "3～5le≥5S") | Cao: giá trị chép từ dòng quá dòng, không phải quá tải. Đề xuất KHÔNG làm cho trường này |
| M5 | Đọc câu định nghĩa PRP / ESP | – | ≤ 8 trang (gfe 4, superwatt 2, long-gen 1, usuper 1) | Là định nghĩa chuẩn, không phải số đo của model; "suy ra" từ loại mức. Đề xuất KHÔNG làm (Q2) |

Rủi ro đọc nhầm chung (đã kiểm, KHÔNG được để lọt): "110 % Load" / "Fuel consumption110% (of the Prime Power)" của dòng tiêu hao
(genlitec, westinpower, mecca: 137 dòng); "Overload | 32 / 32F / ✓" của bảng ANSI BĐK; "Protection System | Overload" (tecgen);
"Overload Timeout | sec | 5" (datakom, có số + thời gian: nếu một ngày BĐK ra bản ghi thông số thì sẽ lọt, nên thêm `timeout` vào `not` đã có,
"Allowed overload | 18 A for 15 sec." của comap là dòng của ngõ ra BĐK); "Over Power | (0~200)% | 110%" của smartgen (cài đặt);
"Auffangwanne ≥110 %"; "1小时功率" của động cơ (số kW). Mẫu hiện tại của `overload` đã loại phần lớn qua `not` / `ok`; M1 / M2 không mở
rộng mẫu nhãn nên không thêm loại nào ở trên.

Ước lượng thực tế: **1 giá trị** (`alternator.overload`, senci) bằng M1 + M2; **thêm tối đa 4** (`genset.overload`, liangdi) nếu Khoa
chọn Q1 = có và làm M3. Trường quá tải sẽ thưa vì nguồn hiếm khi ghi; không có cơ chế nào đưa lên hàng chục giá trị mà không đọc nhầm.

## 4. Câu cần Khoa quyết

- **Q1.** liangdi: dòng "过载能力 | 1.5倍2分钟" nằm trong bảng đầu phát (hãng 闽冠, KHÔNG có mã đầu phát). Ghi vào `genset.overload` của
  tổ máy GF-800C… (vì không có doc đầu phát), hay để trống (giữ đúng ghi chú "không lấy từ phần tổ máy" theo chiều ngược lại)?
- **Q2.** Câu định nghĩa mức PRP "10% overload … 1 hour in 12" (gfe, superwatt, long-gen) và câu quảng cáo usuper: có coi là
  `genset.overload` của các model trên trang không? Đề xuất: không (là định nghĩa loại mức, không phải số của model).
- **Q3.** chenxing "1小时功率" (35 động cơ, công suất 1 giờ kW): không phải khả năng quá tải; có cần một trường động cơ riêng không
  (hiện không có)? Đề xuất: không, ngoài phạm vi trường quá tải.

## 5. Phụ lục: cách đo lại

Script tạm không commit (để ở scratchpad của phiên). Phần chính để chạy lại:

```js
// ovl-scan.mjs <repo> <out.json>: mọi dòng tiêu đề + dòng của mọi specTables của cn/ và datasheets/ khớp RE;
// với cn/: chạy C.fromSupplier(s, notes) + C.gensetsOf(s, notes), ghi số bản ghi của bảng, note unread của bảng,
// C.specKey(từng ô), spec overload / altOverload của bản ghi.
const RE = /over\s*-?\s*load|overlaod|过载|超载|过负荷|quá\s*tải|sovraccaric|überlast|sobrecarga|1\s*h(ou)?r?s?\s*(in|every|out\s*of)\s*(every\s*)?12|一小时|1\s*小时|11\s*0\s*[%％]|1[.,]1\s*(倍|times|x\b)|1[.,]5\s*倍/i;
```

Bản sửa thử (M1 + M2) trên bản sao `web/catalog.js`:

```diff
-    const s = String(text || "").trim().replace(/[:：]$/, "");
+    const s = String(text || "").trim().replace(/[:：]$/, "").replace(/(?<=[一-鿿])\s+(?=[一-鿿])/g, "");
-    … ^(发动机|柴油机)(参数|技术参数|技术规格)?$ …   /   … ^(发电机|电球)(参数|技术参数|技术规格)?$ …
+    … ^(发动机|柴油机)(参数|技术参数|技术规格|技术)?$ …   /   … ^(发电机|电球)(参数|技术参数|技术规格|技术)?$ …
-      const head = c.length === 1 ? headingOf(c[0]) : split ? headingOf(c[0]) : undefined;
+      const head = c.length === 1 || (c[0] && c.slice(1).every((x) => !x)) ? headingOf(c[0]) : split ? headingOf(c[0]) : undefined;
-      const bare = L.replace(/[:：\s]+$/, "");
+      const bare = L.replace(/[:：\s]+$/, "").replace(/(?<=[一-鿿])\s+(?=[一-鿿])/g, "");
-      if (c.length === 4 && !M && !W) {
+      if (c.length === 4 && !M && (!W || W === 3)) {
```

So sánh: mọi bản ghi `fromSupplier` + `gensetsOf` (khoá NCC, n, bảng, vai, model, tổ máy, spec, giá trị) gốc ↔ bản thử; `spec-standard --stats`
chạy trên cây tạm (symlink `suppliers/`, `bot/`, `web/` trừ `catalog.js`) với `node --preserve-symlinks --preserve-symlinks-main`.
Gốc: `[alternator] … chưa sinh: … overload …`, `[genset] … chưa sinh: … overload …`; bản thử: `overload | 1 | 1 | 0 | 0 | 0` ở alternator.
