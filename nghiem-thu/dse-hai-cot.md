# dse-hai-cot — tờ datasheet Deep Sea dùng chung hai model (Khoa duyệt 07/12/2026 "tờ DSE hai cột mở việc riêng")

## KẾT LUẬN
- LỖI CÓ THẬT, ĐÃ SỬA BẰNG LUẬT. Ở ba tờ DSEGenset viết hai model thành MỘT mã ở tiêu đề (deep-sea-electronics 1007 "DSE6010/20 MKII",
  1009 "DSE4610/20", 1011 "DSE7210/20"), chú thích ảnh / nhãn ô của cột trái dính vào dòng cột phải ("| DSE6010 MKII | 40 mA at 12 V, …",
  "| DSE6020 MKII | MAXIMUM OPERATING CURRENT", "DSE4610", "| DSE7210 | MAXIMUM STANDBY CURRENT") bị `controllerSheetFacts` coi là tiêu đề
  mục. Từ đó tới hết tờ (≈ 80 dòng mỗi tờ: thông số, Key Features, kích thước, nhiệt độ) chỉ gắn cho bản Auto Start; bản AMF
  (DSE6020 MKII, DSE4620, DSE7220) mất các chức năng chung.
- Luật mới (`controllerSheetFacts`, `suppliers/config-bot.mjs`): (1) ở tờ có tiêu đề một mã hai model, ô CHỈ là tên model (± ngoặc,
  "only") là nhãn của chính ô: không mở mục, không giới hạn ô khác; (2) tiêu đề chữ hoa kết thúc "<model> ONLY" ("MAINS (UTILITY)
  DSE4620 ONLY") giữ khối dải đo dưới nó cho riêng model đó tới tiêu đề chữ hoa kế ("OUTPUTS"; "… RANGE" là tiêu đề con).
- Tờ 7310/20 MKII (1001), 6110/20 MKIII (1002), 7410/20 MKII (1003), manual 7310/20 (1016): bố cục khác (mục "… Key Features" riêng
  từng model, đúng) → KHÔNG đổi. 1034 (tờ DSEG0123) đã bị `otherSheet` bỏ từ trước. Không có tờ dạng này ở NCC khác trong `cn/`.
- PR NHÁP #1345, nhánh `claude/dse-hai-cot`, đầu 9f6b4995 (gốc origin/main dde43bb9). Không merge.

## Số liệu chính
| Đo | main dde43bb ↔ nhánh 9f6b499 |
|---|---|
| Cặp (NCC, n, bảng, dòng, model) của `controllerSheetFacts`, mọi NCC controller_maker | 95.882 → 96.114: +239 / −7, CHỈ deep-sea-electronics 1007 / 1009 / 1011 |
| `controllers-features --list` (model, trường, giá trị, dòng) | 7.278 → 7.301: +23 / −0 |
| Bản chuẩn `spec-standard.mjs --out`, diff -r (9.830 doc) | 3 doc đổi, +13 giá trị, 0 giá trị cũ đổi / mất (ngoài `hash`) |
| Top 30 `do-gop.mjs` (995 lượt, 875 gói, chung bidhist 07/12 19:26Z) | 0 lượt đổi; tệp kết quả giống hệt từng byte |
| Test | mới `suppliers/dse-hai-cot.test.mjs` 5 ca (main 0/5); toàn bộ `suppliers/*.test.mjs` 2.391 đạt / 0 lỗi; `verify.mjs` 0 lỗi |

13 giá trị bản chuẩn thêm: DSE6020 MKII và DSE4620: `event_log` (50), `remote_start`, `scheduler`; DSE7220: `can`, `display`
("4-Line back-lit LCD text display"), `event_log` (100), `languages`, `plc`, `prot_reverse_power`, `scheduler`. Mọi giá trị đều từ dòng
chung của tờ (liệt kê ở phần sau). Sau sửa, mọi trường bản Auto Start nhận từ tờ chung thì bản AMF cũng nhận (test kiểm).

## Câu cần Khoa
Không có câu cần quyết. Còn lại (không cho trường nào, ghi ở phần "Còn lại") là mảnh mục của hai cột xen nhau không tách được bằng luật.

---

## Chi tiết

### Bố cục gây lỗi
Trang 2 của tờ DSEGenset hai model có ảnh sản phẩm cột trái, chú thích "DSE6020 MKII" / "DSE6010 MKII" (hoặc "DSE4620" / "DSE4610",
"DSE7220" / "DSE7210"); PDF ghép chú thích vào dòng cột phải cùng độ cao. Tệp nguồn `sources/deep-sea-electronics/1007.md` dòng 102–107:
```
| DSE6020 MKII | MAXIMUM OPERATING CURRENT
100 mA at 12 V, 105 mA at 24 V
MAXIMUM STANDBY CURRENT
60 mA at 12 V, 55 mA at 24 V
MAXIMUM SLEEP CURRENT
| DSE6010 MKII | 40 mA at 12 V, 35 mA at 24 V
```
Trước: dòng đầu mở mục DSE6020 MKII (dòng 89–92 chỉ của 6020), dòng cuối mở mục DSE6010 MKII tới hết tờ (dòng 94–172). 1009: "| DSE4620
| 85 mA …" rồi "DSE4610" một mình (dòng 93–159 chỉ của 4610). 1011: "| DSE7220 | during cranking." rồi "| DSE7210 | MAXIMUM STANDBY
CURRENT" (dòng 94–161 chỉ của 7210); "| DSE7220 ONLY | (Flexible with CAN)" (nhãn hộp sơ đồ) làm dòng 72–78 của sơ đồ chỉ của 7220.

### Luật (1): ô nhãn model
- Áp khi tiêu đề bảng viết các model thành MỘT mã Deep Sea ("DSE6010/20 MKII": `joint`), dòng không có "X:" đầu dòng, không nêu đủ mọi
  model ("| DSE7310 MKII Auto Start | & | DSE7320" là tiêu đề tách ô) và dòng sau không mở bằng "&" (tiêu đề cắt hai dòng).
- Ô nhãn = ô mà bỏ tên model (của tờ, ít hơn mọi model), ngoặc, chữ "only" thì không còn chữ / số: "DSE6020 MKII", "(DSE6020 MKII)",
  "(DSE6020 MKII only)", "DSE7220 ONLY", "DSE4610". Dòng có ô nhãn thuộc model mà CÁC Ô KHÁC nêu; không ô nào nêu → theo mục như mọi dòng.
- Ô có chữ khác nêu model vẫn giới hạn dòng như cũ: "| alarms | • | Automatic load transfer (DSE7220)" → DSE7220; "| • Tier 4 CAN engine
  support | balancing timer (DSE7210 only)" → DSE7210; "| PORT | INPUTS | (2 for DSE4610)" → DSE4610; "AUXILIARY OUTPUTS E & F DSE4620".
- Vì sao chỉ tờ một mã: thử áp cho mọi tờ thì đổi 97 cặp SmartGen / Woodward, nơi ô tên model là tiêu đề thật ("| HGM410 | Panel
  Indicators", "| HGM6110UC | Typical" + "Application Diagram", "| Fig.5 | HGM7110N") hoặc đầu cột ("| easYgen-1600 | easYgen-1800" trên
  "USB" / "ETHERNET" của 1800: áp chung sẽ cho EASYGEN1400 ethernet sai). Bản cuối: 0 cặp đổi ngoài ba tờ DSE.

### Luật (2): khối "<model> ONLY"
- Dòng chữ hoa (có từ ≥ 3 chữ cái, không chữ thường) kết thúc "ONLY", nêu một phần model của tờ, không là ô nhãn → mở khối của model đó.
- Khối kết thúc ở dòng chữ hoa kế không kết thúc "RANGE" (hoặc dòng nêu mọi model / tiêu đề đánh số); dòng đóng khối không nối câu trước.
- 1009: "MAINS (UTILITY) DSE4620 ONLY" → "VOLTAGE RANGE", "15 V to 415 V AC (Ph to N)", "26 V to 719 V AC (Ph to Ph)", "FREQUENCY RANGE",
  "3.5 Hz to 75 Hz" của DSE4620 (trước: 4 dòng sau cùng về DSE4610 = model KHÔNG có đo lưới); "OUTPUTS" về cả hai.
  1011: "MAINS (UTILITY) DSE7220 ONLY" tương tự ("15 V - 333 V AC (L-N)" không phải tiêu đề vì không có từ ≥ 3 chữ cái).
  Đây là 7 cặp "mất" của bảng TSV (dòng dải lưới rời bản Auto Start). Áp cho mọi tờ: 0 thay đổi ngoài DSE 1009 / 1011.

### Cặp đổi theo tờ (đủ ở `dse-hai-cot.tsv` phần 1)
| Tờ | thêm | mất | nội dung |
|---|---|---|---|
| 1007 DSE6010/20 MKII | 88 | 0 | DSE6020 MKII nhận dòng 94–172 (thông số, Key Features, kích thước, nhiệt độ); DSE6010 MKII nhận 89–92 (dòng điện), dòng nhãn 71 / 88 / 93 / 115 / 116 / 130 |
| 1009 DSE4610/20 | 74 | 4 | DSE4620 nhận 93–159 (trừ dòng ghi riêng 4610); DSE4610 nhận 69–70, 87–91, 117, 138–139; dải lưới 97–100 về riêng DSE4620 |
| 1011 DSE7210/20 | 77 | 3 | DSE7220 nhận 94–161; DSE7210 nhận sơ đồ 71–78, 90–92; dải lưới 99–101 về riêng DSE7220 |

### Trường đổi (đủ ở `dse-hai-cot.tsv` phần 2; cột dòng = chỉ số dòng trong bảng `specTables`)
| Model | Trường | Dòng nguồn |
|---|---|---|
| DSE6020MKII | event_log 50 | 1007 #164 "\| • \| Configurable event log (50) \| -40°C to +85°C" |
| DSE6020MKII | remote_start | 1007 #150 "\| • \| Configurable remote start input \| 184 mm x 137 mm" |
| DSE6020MKII | scheduler | 1007 #133 "\| • \| Engine run-time scheduler" |
| DSE6020MKII | can (đã có) | 1007 #118 "CAN, MPU and alternator", #149 "of CAN engines, including tier 4", #158 "configurable when using CAN" |
| DSE6020MKII | usb (đã có) | 1007 #117 "or PC using USB" |
| DSE4620 | event_log 50 | 1009 #144 "\| • \| Event log (50) \| 140 mm x 113 mm x 43 mm" |
| DSE4620 | remote_start | 1009 #131 "\| • \| Configurable remote start input" |
| DSE4620 | scheduler | 1009 #124 "\| • \| Engine run-time scheduler" |
| DSE4620 | usb (đã có) | 1009 #125 "or PC using USB" |
| DSE7220 | can | 1011 #147 "• CAN and Magnetic Pick-up/Alt.", #157 "compatible CAN engines)" |
| DSE7220 | display | 1011 #111 "• 4-Line back-lit LCD text display" |
| DSE7220 | event_log 100 | 1011 #136 "• Configurable event log (100)" |
| DSE7220 | languages | 1011 #151 "Configurable display languages" |
| DSE7220 | plc | 1011 #137 "• PLC editor allows user", #142 "• Integral PLC editor" |
| DSE7220 | prot_reverse_power | 1011 #119 "Reverse power (kW & kV Ar)" |
| DSE7220 | scheduler | 1011 #112 "Engine exerciser", #121 / #134 "Multiple date and time scheduler" |
| DSE7220 | usb (đã có) | 1011 #143 "USB connectivity" |
"(đã có)": trường đã có giá trị từ dòng khác, bản chuẩn không đổi (ctl-sheet chỉ vào trường trống). Không trường nào của bản Auto Start mất.

### Top 30
`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, gốc = worktree origin/main dde43bb9, nhánh = 9f6b4995, cùng `suppliers/cn`, cùng bidhist
(tải 2026-12-07T19:26:49Z, 1.623 doc → 875 gói, 995 lượt, 0 lượt lỗi). `main.json` và `br.json` giống hệt từng byte: 0 dòng vào / ra,
0 đổi thứ tự, 0 đổi điểm. Lý do: `candidates` không chấm theo dòng của tờ BĐK; fact `controller:*` chỉ đi vào `factsFor`
(catalog.md cho agent, `check`), nên Gợi ý cấu hình sẽ thấy thêm dòng của bản AMF ở lượt agent chạy sau, không qua top 30.

### Còn lại (không sửa, không cho trường nào)
- Hai cột xen nhau không tách được: mảnh mục "• | Configurable staged loading" + "outputs" và "• 3 phase mains (utility) sensing" đứng
  trước dòng "(DSE6020 MKII only)" / "(DSE4620 only)" nên vẫn của cả hai model (dòng "(… only)" là ô riêng, nối mục ở dòng khác).
  `featuresOfLine` không có trường cho "staged loading" / "mains sensing"; dòng chứa "only" bị bỏ (`chi-bien-the`).
- Đoạn mở đầu "The DSE7320 MKII will also monitor the mains (utility) supply. The modules include USB, RS232 and RS485 ports …" (1001
  #11, tương tự 1002 #10 / 1003 #10): dòng nêu model nên chỉ của bản AMF; bản Auto Start đã có usb / rs232 / rs485 từ dòng khác, bản chuẩn
  không thiếu.
- 1011 #162–171 (danh mục tài liệu "| DSE7220 Installation Instructions | 053-027" rồi địa chỉ hãng): chỉ của DSE7220 như trước; địa chỉ
  bị bỏ (`bo-cuc`).

### Bẫy mới
Ghi ở `suppliers/CLAUDE.md` (mục "Tờ DSE hai cột") trong PR #1345.

### Cách đo lại
Script tạm (không commit): `pairs.mjs <repo> <out.tsv>` (mọi cặp của `controllerSheetFacts`), `controllers-features.mjs --list`,
`spec-standard.mjs --out` + `diff -r`, `do-gop.mjs` (--save-bidhist / --bidhist) + so `top`.
