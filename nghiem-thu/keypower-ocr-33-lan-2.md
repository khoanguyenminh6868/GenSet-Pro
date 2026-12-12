# Keypower OCR giai đoạn 1 mở rộng: 33 tờ gốc, lần 2 (12/12/2026)

**Kết luận:** bộ đọc đã đọc đủ mọi ô của tờ (trang 1–2) và đạt chuẩn trên 33 tờ gốc: **0 số sai**. Đã đối chiếu bằng mắt mọi ô mới.
Có 3 ô chữ sai (không phải số), đều là lỗi chữ / ký hiệu; đã thêm luật để bỏ cả 3, bản cuối 0 ô sai. Chưa đổi dữ liệu NCC nào. Chưa
chạy ~900 tờ còn lại: DỪNG chờ điều phối soát.

- PR nháp **#1483** (nhánh `ocr/keypower-sheets`, đầu nhánh **3ea96a09**, đã gộp `origin/main`). KHÔNG merge.
- Kết quả đo: nhánh `ocr/keypower-run`, thư mục `ocr-data/keypower/` (48 JSON = 33 tờ gốc + 15 tờ mẫu). Kết quả cuối ở **0d8a7af9**
  (lượt đo 3bf9a573, rồi `--rejudge` với luật cuối).
- Số chính (33 tờ gốc):
  - 32 tờ được nhận, 1 tờ không nhận (p762, theo quyết định điều phối).
  - 1.469 ô nhận, cộng 11 câu cố định × 32 tờ và 32 ô IP lấy từ web.
  - Bảng mỗi trường bao nhiêu / 32 tờ: `keypower-ocr-33-lan-2-truong.tsv`. Từng ô của từng tờ: `keypower-ocr-33-lan-2.tsv`.
- Đủ 32 / 32 tờ:
  - tổ máy: công suất, tốc độ, điện áp, Hz, pha, cosφ, số bình ắc quy, điện áp phụ, loại máy (OPEN TYPE / SILENT TYPE), chu trình;
  - két 40 / 50 °C, khởi động;
  - đầu phát: kích từ ("Brushless, self-excited"), cosφ, cách điện, ổn định điện áp "≤±1.0%";
  - 11 câu cố định.
- 28–30 tờ: hãng động cơ, Ah, công suất đề, Speed stability, dải chỉnh điện áp "≥5%", kiểu xếp xi lanh.
- 18–22 tờ: khí xả (nhiệt độ / lưu lượng / áp suất ngược), khí nạp. Gió làm mát: 6 tờ (16 tờ ghi TBD / TBA / N/A).
- Ô mới chỉ có ở vài mẫu tờ:
  - Dòng sạc: 2 / 2 tờ Cummins có hàng này.
  - Combustion system, Rated output, Continuous rating: 2 / 2 tờ Yanmar trong 33 tờ gốc.
  - Fuel system: 1 tờ (p549).
  - Water flow to engine: tờ có hàng nhưng ghi TBD (p268), hoặc tờ ngoài 33 (p8).
- Trang 3–4 (bộ điều khiển): 48 / 48 tờ cùng một nội dung (2 kiểu kết xuất ảnh, đã nhìn). Bảng chung ở mục "Bộ điều khiển";
  không gán model.

Câu cần quyết:
1. Hãng động cơ: OCR không giữ chắc chữ hoa / thường (p133 "VOLVO" → "voLvo", p310 "ISUZU" → "Isuzu"), nên lưu VIẾT HOA, bỏ ®
   (vd. "CUMMINS"). Đề xuất: nhận cách lưu này. Nếu muốn giữ đúng chữ in, phải bỏ cả trường.
2. Ký hiệu ≤ ≥ ±: mô hình không có các ký tự này. Ký hiệu lấy theo HÌNH NÉT trong ảnh (`barredSymbols`), phần số theo phiếu OCR.
   Đã soát mắt cả 32 tờ: đúng hết. Đề xuất: giữ cách này cho giai đoạn 2.
3. Nhánh ảnh tạm (proxy cấm xoá ref), nhờ xoá tay cả 12 nhánh: `tmp/keypower-crops-48945076678`, `-48946233451`,
   `-48946957995`, `-48947987658`, `-48948830969`, `-48951329255`, `-48953186607`, `-48954419688`, `-48954736456`,
   `-48954748266`, `-48957579563`, `-48957819122`.
   - Nhánh `-48951329255` là lượt khảo sát: ảnh 150 dpi của cả 4 trang 48 tờ, để dựng khung.
   - Các nhánh còn lại chỉ có ảnh cắt khối bảng.
4. Giai đoạn 2 (~900 tờ, ~19 lượt × 50 tờ) chờ điều phối nhắn.

## Quyết định đã áp (điều phối 12/12/2026)
- p762 (tờ in KPX-I20P cho trang KPX-I25P): KHÔNG nhận tờ, 0 trường. Luật chung `judge.reject`:
  - Tờ có model khác model trang thì không nhận. Trong 48 tờ chỉ có p762.
  - Model không đọc được thì chỉ nhận tờ khi công suất PRP + ESP + Hz đọc được đều khớp trang (p249, p268).
  - Model chỉ khác ở I / 1 ("KP-125P" ↔ "KP-I25P", p310: chữ I mảnh như ô IP) thì coi là chưa đọc.
- IP lấy "Protection grade" của trang máy, ghi `fromWeb.ip = { value, src: "web: Protection grade" }`: 32 / 32 (đều IP23).
  Ô IP của tờ vẫn đọc ra "P23" ở mọi lượt (0 / 48) nên để trống.
- Công suất khác web theo PDF sau khi nhìn ảnh: chỉ p1144 khác.
  - PDF: 1350/1687.5 | 1500/1875 (đã nhìn ảnh ở lần 1, lần này đọc lại y số).
  - Web: 1500/1875 | 1600/2000.
- Tỉ số nén in "NN:01" (lỗi in) để trống, liệt kê: p451 "16:01", p268 "18:01", p349 "18:01", p861 "17:01".
  Ngoài 33 tờ: p249 "23:01", p333 "18:01", p392 "17:01".
- TBD / TBA / N/A / NA = trống (cột kia của bảng kích thước vẫn nhận).
- Speed stability lưu ở trường riêng `speedStab` ("≤5%", "≤3%", "≤1%"), KHÔNG gán vào ổn định tần số.
- Nước làm mát giữ điều kiện như tờ in:
  - `coolant` = "Coolant capacity (with radiator)";
  - `coolantPlain` = "Coolant capacity" (tờ Yanmar / p549), là trường riêng.
- Đơn vị gốc giữ nguyên như tờ in: m3/min, m3/s, m3/h, L/S, kPa, mbar, mBar, kpa. Chưa gán tên trường `spec-fields.json`
  (giai đoạn 2).
- Tờ không ghi hãng / model đầu phát: các ô đầu phát chỉ thuộc tổ máy đó. Mục "Features" / "Options" là tuỳ chọn: KHÔNG đọc.

## Ô mới đọc (trang 1–2)
Khung ở `suppliers/sheet-templates/keypower.json`, 64 khoá ô + 11 câu. Bố cục dựng từ ảnh khảo sát 48 tờ. Các biến thể đã gặp:

| Mẫu tờ | Hàng riêng |
|---|---|
| Chung | Starting power (kW), Recommended battery (Ah), Number of batteries, Auxiliary voltage (VDC); Cooling system (open type) / (silent type); Speed stability (%), Maximum exhaust temperature, Exhaust gas flow, Maximum allowed back pressure, Intake air flow, Cooling air flow; đầu phát Power factor, Voltage adjust range, Voltage regulation NL-FL |
| Cummins p43, p549 | Battery charging system, negative ground (A) |
| Yanmar p259, p268, p721 | Combustion system, Rated output/Speed, Continuous rating/Speed, Coolant capacity (không "with radiator"), Water flow to engine |
| p549 | Fuel system, Limiting ambient temp., Coolant ratio, Fan power, Cooling system air flow, Cooling system design (đều TBD trừ Fuel system "Cummins HPI" (đã nhận), Coolant ratio "50% ethylene glycol; 50% water" và Cooling system design "2 pump - 2 loop" (đọc đúng nhưng ngoài dạng chữ của khung → trống)) |
| p8 | Water flow to engine |
| Ô tiêu đề tối | "ENGINE \| <hãng>®" (hãng động cơ), "OPEN TYPE" / "SILENT TYPE" (loại máy) |
| Đoạn chữ trang 1 | EN 12100: 2010, EN ISO 8528-13: 2016, EN 60204-1: 2018, EN 61000-6-2: 2019, 2006/42/CE Machinery safety, 2014/35/EU Low voltage, 2014/30/EU Electromagnetic compatibility, CE certified, Power according to ISO 8528 and ISO 3046, PRP "Ten percent overload capability is available in accordance with ISO 3046, AS 2789, DIN 6271 and BS 5514" (chỉ trong đoạn PRP), Ambient reference conditions 1000 mbar, 25°C, 30% relative humidity |

Câu cố định: đọc cả vùng 6 lượt. Một câu được nhận khi khớp trọn mẫu ở ít nhất 3 lượt (mẫu đòi đúng từng chữ số); giá trị lưu là câu
in trên tờ. Kết quả 48 / 48 tờ đủ 11 câu. Đã nhìn đoạn chữ của p451, p8, p549: đúng.

## Đối chiếu bằng mắt
- 13 tờ gốc chưa từng đo (p43, p106, p171, p257, p268, p349, p390, p492, p556, p587, p707, p861, p1000): MỌI ô đã nhận (~610 ô).
- 20 tờ gốc còn lại: mọi ô trường mới (~300 ô) + 22 ô mới nhận ở trường cũ. Các ô cũ khác giữ đúng giá trị đã soát ở lần 1
  (so từng ô: chỉ khác dấu cách như "kW /rpm" ↔ "kW/rpm").
- Cách soát: ảnh [khoá | ô cắt đúng toạ độ bộ đọc dùng | giá trị nhận] mỗi tờ. 15 tờ mẫu thêm chưa soát mắt các ô mới.
- Sai tìm được (đã thêm luật, bản cuối 0 sai):
  - p106: tờ in "2206C-E13TAG3", bộ đọc ra "2206CE13TAG3" (mất gạch nối). Phép so web bỏ dấu câu nên lọt. Luật mới: model / mã động
    cơ phải trùng web từng ký tự (chỉ bỏ dấu cách, không phân biệt hoa thường). p492 model "KP-H625P" (web "KPH625P") cũng bị bỏ
    theo luật này: tờ đúng, web viết thiếu gạch.
  - p133: hãng "VOLVO®" đọc "voLvo®"; p310: "ISUZU®" đọc "Isuzu®". Nay lưu viết hoa (câu 1).
- Bẫy khác đã gặp và xử lý:
  - Mô hình không có ≤ ≥ ±: "≤5%" đọc "<5%"; "≥5%" đọc "25%" (thừa chữ số, 34 tờ!); "≤±1.0%" đọc "<+1.0%".
  - Ký hiệu nhận theo hình nét: cột nét đầu gồm 2 vùng mực, vùng dưới là nét mảnh (phông Keypower in ⩽ ⩾ gạch XIÊN, ± gạch ngang).
    Hướng "<" / ">" lấy theo điểm mực trái nhất; "+" lấy theo nét dọc và nét ngang cắt nhau.
  - Thêm điều kiện: số vùng mực sau ký hiệu phải bằng số nét phần số, nên "25%" bị cắt còn "5%" chỉ khi ảnh đúng có 1 chữ số.
  - "®" là 2 nét (vòng tròn + chữ R): lượt đầu bỏ oan phần lớn ô hãng (nhận 11 / 39 tờ).
  - Tiêu đề trang Keypower viết sai tên hãng ("Kholer", "Mitsubushi"): hãng ≥ 6 chữ cho lệch ≤ 2 chữ với một từ của tiêu đề.
  - Kết quả một ô ĐỔI khi thêm / bớt ô khác của tờ, vì mọi ô xếp chung một ảnh cho Tesseract. Thêm 27 trường làm một số ô cũ
    chia phiếu (vd. p1074 "64.5" / "84.5" L/H, p330 "406.6" / "408.6") → trống. Không ô cũ nào đổi sang số khác.
  - Mất so với lần 1 (33 tờ gốc, không kể p762):
    - 8 ô chia phiếu: p1074 engine + fuel75, p196 engPrime, p206 fuel75, p330 fuel + fuel100, p629 engPrime, p259 PRP.
    - 6 cặp kích thước "chỉ đọc được một cột": p1144 / p629 / p824 height, p451 weight, p721 weight, p829 width.
  - Thêm so với lần 1: 22 ô, đã soát.

## Bộ điều khiển (trang 3–4), dùng chung mọi tờ
- So 48 tờ: ảnh 50 dpi, độ lệch điểm ảnh theo 10 dải ngang.
  - 42 tờ giống hệt p451 ngoài dải tiêu đề (model / logo hãng).
  - 6 tờ (p307, p582, p587, p756, p996, p1000) giống nhau và khác p451 ~0,1 % điểm ảnh rải đều (kết xuất chữ khác).
- Đã nhìn p1000 trang 3 và p307 trang 4: cùng nội dung. Đáy trang 4 lệch vài điểm ảnh (khối địa chỉ). Không gán model bộ điều khiển.
- Hãng bộ điều khiển (danh sách chọn): KEYPOWER, Deep Sea (DSE), ComAp, SmartGen, DEIF, Woodward.
- Cột: Stand-alone Basic | Stand-alone Advanced | Synchronization Basic | Synchronization Advanced. ● = Standard, ○ = Optional,
  "—" = không có.

| Chức năng | SA Basic | SA Adv | Sync Basic | Sync Adv |
|---|---|---|---|---|
| Voltage between phases; Voltage between neutral and phase; Current intensities; Frequency; Apparent power (kVA); Active power (kW); Reactive power (kVAr); Power factor; Coolant temperature; Oil pressure; Battery voltage; R.P.M.; Battery charge alternator voltage; High water temperature by sensor; Low oil pressure by sensor; Unexpected shutdown; Fuel storage by sensor; Stop failure/Start failure; Overspeed/Underspeed | ● | ● | ● | ● |
| Emergency stop; High/Low frequency; High/Low voltage; Short-circuit; Incorrect phase sequence; Inverse power; Overload; Total hour counter; Kilowatt meter; Starts valid counters; Maintenance; USB; Software for PC; Alarm history; External start; Start inhibition; Mains failure start; Pre-heating engine control; Fuel transfer control; Engine temperature control; Programmable alarms; Genset start function in test mode; Programmable outputs; Multilingual | ● | ● | ● | ● |
| RS485; Modbus IP; J1939 | — | ● | ● | ● |
| Synchronization | — | — | ● | ● |
| Mains synchronization | — | — | — | ● |
| Fuel level (%); Low water level; GSM/GPRS modem; Remote screen | ○ | ○ | ○ | ○ |

## Động cơ: tờ bù ô trống của dữ liệu hãng trong repo
- Tra mọi bảng `cn/`, `specs/`, `datasheets/` của NCC là hãng động cơ, khớp ĐÚNG mã (bỏ dấu cách / gạch).
  Chi tiết: `keypower-ocr-33-lan-2-dong-co-repo.tsv`.
- Có dữ liệu hãng đúng mã ở 8 / 32 tờ gốc. 21 mã của 48 tờ không có dữ liệu hãng nào (vd. KTA19-G3 chỉ có -G4; QSK60-G7 chỉ có -G6;
  TAD1345GE chỉ có TAD1345GE-B; 20V4000G84F; JE493DB…): mọi ô động cơ của tờ là bù.
- Số ở tờ KHÔNG đè datasheet hãng, chỉ bù ô trống. Đối chiếu từng mã:

| Tờ / mã | Trùng hãng | KHÁC hãng (liệt kê, không đè) | Tờ bù ô hãng đang trống |
|---|---|---|---|
| p106 2206C-E13TAG3 (perkins) | Gross 368 / 413 kWm ≈ tờ 368.4 / 412.5 | n5001 ghi Net 349 / 392 (cách đo khác, không phải lệch) | kiểu xếp, tỉ số nén 16.3:1, điều tốc ECU, dầu 40 L, nước 51.4 L, khởi động, khí xả 72 m3/min, áp suất ngược 10.0 kPa, 24V, đề 7.8 kW |
| p556 403A-15G2 (perkins) | 16.33 / 17.96 kWm (60 Hz) | — | xi lanh 3, kiểu xếp, nạp khí, 84*90 mm, 1.496 L, 22.5:1, điều tốc, khí xả 480°C / 2.6 m3/min, 10.2 kPa |
| p629 6M11G176/6 (baudouin) | 6 xi lanh, In line, 105×130, 6.75 L, Electronic, ESP 200 kWm | nạp khí: hãng "Turbocharged & air-to-air cooled", tờ "Turbocharged and Aftercooled" (cùng nghĩa, chữ khác) | tỉ số nén 18:1, dầu 20 L, nước 8 L, khí xả 700°C / 34.5 m3/min, 60 mBar, khí nạp 12.72, gió 358 m3/min, 12V |
| p330 S16R-PTA2-C (sdec, bảng tổ máy) | 1600 kW, Electronic | hãng không ghi PRP / ESP | gần hết ô động cơ |
| p492 DP180LB (hd-hyundai) | V10 / "V-type", nạp khí | **PRP: hãng 556 kWm @1500, tờ 540/1500** | tỉ số nén 15:1, điều tốc, dầu 34 L, khí xả, khí nạp, gió 700 m3/min |
| p1000 P126TI (hd-hyundai) | ESP 298 @1800, dầu 23 L (hãng "Max 23 / Min 20"), 24V | — | nước 51 L (hãng trống), khí xả 42.9 m3/min, 5.9 kPa, khí nạp 19.35 m3/min, đề 6 kW |
| p1074 YC6MJ500-D30 (yuchai) | 6-131×145, 11.73 L, TAA, 334 / 367 kWm | — | tỉ số nén 16.8:1, điều tốc ECU, dầu 37 L, nước 62 L, khí xả 550°C / 55.9 m3/min, 10 kPa, khí nạp |
| p1144 YC16VTD2510-D32 (yuchai) | 16-152×180, 52.26 L, TAW, 1680 / 1850 kWm | — | tỉ số nén 14:1, dầu 310 L, nước 554 L, khí xả, khí nạp |

- Ở mọi mã có dữ liệu hãng: khí xả, khí nạp, gió làm mát, công suất đề, dòng sạc và tỉ số nén (trừ mã gần giống) đều TRỐNG.
  Tờ bù được các ô này.
- Lệch duy nhất: p492 PRP động cơ (556 ↔ 540). Cả hai giữ nguyên nguồn, chờ quyết nếu cần.

## Mã và cách chạy (PR #1483)
- `suppliers/sheet-templates/<ncc>.json`: `blocks` (khung, nhãn, `form` regex dạng chuỗi, `unit`, `sym` cho ô có ký hiệu, `upper`),
  `texts` (câu cố định), `site` (sitemap, regex trang máy, regex link PDF, regex số web). NCC mới = thêm một tệp.
- `node suppliers/ocr-sheets-run.mjs --ncc <ncc> --queue … --out …`: `--rejudge` tính lại luật trên JSON đã đọc, không OCR.
- Workflow `sheets-ocr.yml`: chạy khi push nhánh `ocr/<ncc>-run`. NCC lấy theo tên nhánh, phải có khung tờ. MAX 50 tờ / lượt,
  giãn 6 giây. Ảnh cắt lên `tmp/<ncc>-crops-<run>`.
- Test: `ocr-sheets.test.mjs` 23 / 23. Toàn bộ `suppliers/*.test.mjs`: 2.684 qua, 0 lỗi. `verify.mjs`: 0 lỗi.
