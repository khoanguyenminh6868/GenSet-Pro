# Ổn áp / ổn tần: đọc từ tổ máy hay từ đầu phát / động cơ (tìm hiểu, 15/12/2026)

Phiên con TÌM HIỂU, chỉ đọc: không sửa mã, không PR. Mã soát: `main` 0d20f2ee. Ví dụ nguyên văn: `on-ap-on-tan.tsv`. Câu hỏi: `cau-hoi/on-ap-on-tan.md`.

**Kết luận (tóm tắt)**
1. Theo ISO 8528-5, δU_st (độ lệch điện áp ổn định) và β_f / δf_st (dải tần số ổn định / độ sụt tần số) là chỉ tiêu của **TỔ MÁY**; lớp G1–G4 là lớp của tổ máy.
   Về kỹ thuật, ổn áp chủ yếu do **đầu phát + AVR** quyết định, ổn tần do **động cơ + bộ điều tốc** (và ECU). Nhưng hai bên phụ thuộc nhau: tờ Stamford ghi số ổn áp "With 4% ENGINE GOVERNING".
   Mức lớp theo bảng ISO 8528-5:2022 (Kohler và Cummins trích): δU_st G1 ±5 / G2 ±2,5 / G3 ±1 %; β_f G1 ±2,5 / G2 ±1,5 / G3 ±0,5 %; δf_st (độ sụt tần số) ≤ 8 / 5 / 3 %; G4 do hai bên thỏa thuận (AMC).
   Số trong brief (β_f G1 1,5 %, G2 0,5 %) là SAI; đúng là β_f G1 ±2,5 %, G2 ±1,5 %, G3 ±0,5 %.
2. Tờ hãng đầu phát ghi ổn áp THEO AVR, không ghi một số cho cả model. Stamford HCI534F [stamford-avk-china 1050]: MX321 ±0,5 %, MX341 / AS440 ±1,0 %. Leroy-Somer [leroy-somer-fuzhou 1001]: R120 1 %, R180 0,5 %.
   Tờ tổ máy ghi một số cho cả cấu hình, có khi không ghi loại AVR. supermaly SC700GFK [101] ghi "≤±0.5%", đầu phát HC534FS, "AVR" không ghi loại.
   Tờ động cơ Perkins ghi lớp điều tốc theo ISO 8528-5 (G2 / G3).
   Ca hai nguồn khác số: tổ máy FG Wilson 2206A-E13TAG5 / TAG6 ghi "ISO 8528 G3" [fg-wilson 1052 / 1054], tờ Perkins của chính hai động cơ đó ghi "class G2" [perkins 1067 / 1065].
3. HSMT (bidhist 15/12/2026; 1.426 gói có chữ Chương V):
   - 397 gói có dòng ổn áp kèm số %. Trong đó 160 dòng nêu "đầu phát", 118 dòng nêu "tổ máy", 84 dòng nêu cả hai; có 122 dòng kèm chữ AVR.
   - 126 gói có dòng ổn tần kèm số %. Trong đó 43 dòng nêu "tổ máy", 25 dòng "đầu phát", 23 dòng "động cơ"; chữ "ISO 8528-5 G2/G3" thường nằm dưới mục động cơ hoặc bộ điều tốc.
   - Như vậy HSMT hay ghi ổn áp ở mục ĐẦU PHÁT (thường kèm AVR), còn ổn tần ở mục TỔ MÁY hoặc ĐỘNG CƠ.
4. Code hiện tại:
   - Ổn áp `vreg` gắn phần ĐẦU PHÁT ở mọi chỗ: `SPECS`, `spec-fields` `alternator.voltage_regulation`, `POINTS.avr` (+30 / −300 theo fact của model đầu phát), `vregChecks` (số lỏng hơn HSMT → "cần xác nhận AVR khi đặt hàng").
   - Ổn tần `freg` gắn phần TỔ MÁY (`genset.freq_regulation`). Một mẫu tờ (`catalog.js` dòng 7633) gắn nó vào động cơ.
   - Bước chọn ứng viên không chấm ổn tần.
   - Nhãn ISO "Steady-state voltage deviation" không được bộ đọc chung nhận là `vreg`.
5. Đề xuất (Khoa quyết):
   - Ổn áp: đọc cả số của tờ tổ máy lẫn số của tờ đầu phát. Số của CHÍNH tờ tổ máy / dòng chào thắng cho dòng đó. Số tờ đầu phát chỉ dùng khi dòng không ghi, và phải kèm AVR. Tờ ghi nhiều AVR mà HSMT chặt hơn số lỏng nhất thì "cần xác nhận AVR" (như `vregChecks`).
   - Ổn tần: số tờ tổ máy thắng. Lớp G của tờ động cơ / điều tốc chỉ làm căn cứ phụ. Hai nguồn khác lớp thì "cần xác nhận".
   - Mọi thay đổi chấm điểm phải đo top 30. Chi tiết và ưu / nhược ở mục 5.

Câu chờ Khoa (`cau-hoi/on-ap-on-tan.md`): C1 nguồn thắng cho ổn áp; C2 nguồn thắng cho ổn tần; C3 có chấm điểm ổn tần ở bước chọn ứng viên không; C4 có nhận nhãn ISO "Steady-state voltage deviation" là ổn áp không. Cả bốn câu đều không chặn PR nào.

---

## 1. Kỹ thuật và tiêu chuẩn

Nguồn đã đọc:
- Mọi nguồn công khai, không đăng nhập.
- Trang iso.org không phân giải được tên miền từ phiên này, nên không đọc bản tiêu chuẩn. Không lách sang nguồn khác.
- Ba nguồn dưới đây là **đoạn trích của kết quả tìm kiếm**; chưa tải trọn tệp.

| Nguồn | Ý chính (nguyên văn ở .tsv) |
|---|---|
| Kohler, "ISO 8528-5 and Generator Transient Performance" (techcomm.kohler.com) | Bảng "Derived from Table 4 … ISO 8528-5:2022": δf_st ≤ 8 / 5 / 3 %; β_f ≤ ±2,5 / ±1,5 / ±0,5 %; δU_st ≤ ±5 / ±2,5 / ±1 % (G1 / G2 / G3), G4 = AMC. "Most industrial generator sets meet G3." |
| Cummins, "Transient Performance Of Generating Sets" (mart.cummins.com 0058629.pdf) | Cùng mức. "Performance classes are defined in part one of the ISO 8528"; lớp áp cho "generating set applications". |
| torospower.com.tr (NCC, không phải hãng) | "G1–G4 are genset-level electrical performance classes"; "Final genset G-class = engine capability + alternator + AVR + control system"; khuyên ghi "Engine transient capability supports G3" để tách số động cơ khỏi số tổ máy. |
| Tờ Stamford trong repo [stamford-avk-china 1050 / 1062] | "VOLTAGE REGULATION … With 4% ENGINE GOVERNING". Số ổn áp của đầu phát được đo kèm điều kiện điều tốc của động cơ. |

Ghi chú về hai tiêu chuẩn chưa đọc:
- **IEC 60034-1:** chưa đọc nguồn công khai nào. Không khẳng định gì từ tiêu chuẩn này.
- **ISO 8528-3** (đầu phát): chưa đọc. Ý "đầu phát có điều chỉnh điện áp riêng" trong báo cáo này chỉ dựa trên tờ hãng, không dựa trên tiêu chuẩn.

Hệ quả kỹ thuật:
- **Ổn áp ổn định:**
  - Phần chính là AVR (loại AVR và kiểu kích từ: tự kích / PMG / AREP) cùng với đầu phát.
  - Số của tổ máy không thể tốt hơn số AVR cho phép.
  - Số này còn phụ thuộc tốc độ (Stamford đặt điều kiện 4 %).
- **Ổn tần ổn định:**
  - Phần chính là bộ điều tốc và ECU của động cơ (isochronous hay droop).
  - δf_st (độ sụt tần số) và β_f (dải dao động) là hai đại lượng KHÁC nhau. HSMT và tờ NCC hay ghi lẫn lộn hai đại lượng này. Ví dụ pauway [1001] ghi riêng "频率降 ≤5%" và "稳态频率降 ≤1.5%".
- **Lớp G** là lớp của tổ máy. Tờ động cơ ghi "Governing to ISO 8528-5 class G2" là năng lực điều tốc của động cơ, chưa phải lớp của cả tổ máy.

## 2. Tờ hãng trong repo

Cách đếm:
- Quét `suppliers/sources/**/*.md` (21.063 tệp) bằng script riêng ở scratchpad, không commit.
- Dòng ổn áp: nhãn voltage regulation / steady-state voltage / voltage stability / 稳态电压调整率, có số %; bỏ dòng transient / dip / recovery / dải chỉnh.
- Dòng ổn tần: frequency regulation / frequency band / governing / 稳态频率.

Kết quả:
- **5.151 tệp** có dòng ổn áp; **1.873 tệp** có dòng ổn tần.
- Phân loại tờ thô theo chữ trong tệp:

| | Tờ tổ máy (có cả chữ động cơ và đầu phát) | Tờ đầu phát | Tờ động cơ |
|---|---|---|---|
| Số dòng ổn áp | 4.872 | 502 | 934 |
| Số dòng ổn tần | 1.610 | 176 | 608 |

  Tờ đầu phát nhận ra theo chữ Stamford / Leroy / Mecc / AVR / alternator. "Tờ động cơ" phần lớn là bảng tổ máy có cột nòng / hành trình.

Dạng hay gặp:
- **Tờ đầu phát Stamford:**
  - Mẫu dòng: "VOLTAGE REGULATION | ± N % | ± N % | With N% ENGINE GOVERNING" (≈ 70 dòng).
  - Mỗi cột ứng với một AVR ở dòng "A.V.R." ngay trên: MX321 ±0,5 %, MX341 / AS440 ±1,0 %. SX460 thì các NCC ghi khác nhau trong câu mô tả: keliang-fuan ghi "(SX460 / AS440) maintaining voltage stability within ±1.0%", shangyan-jiangsu ghi "SX460AVR with ±0.5% voltage regulation" (chưa đọc tờ Stamford SX460).
- **Tờ đầu phát Leroy-Somer:** mẫu dòng "Voltage regulation (*) | 1 % | 0.5 %", cột theo "AVR type | R120 | R180", chú thích "(*) Steady state".
- **Mecc Alte:** mecc-alte có dòng "| Voltage Regulation | +/-2%" (không kèm AVR); winco có dòng "| VOLTAGE REGULATION | CAPACITOR +/- 5%".
- **Tờ tổ máy:**
  - Nhãn tiếng Anh: "Voltage regulation NL-FL | ≤±N%" (397 dòng), "± N% voltage regulation no load to full load" (383).
  - Nhãn theo chữ ISO: "Steady-state voltage deviation | ≤±N%" (244, kaihua), "Steady-state frequency band | ≤N%" (244).
  - Nhãn song ngữ / tiếng Trung: "Steady State Frequency Regulation： ≤±N%" (146), "稳态频率降 | ≤N%" (481, pauway).
  - Lớp điều tốc: "Governing Class | ISO 8528 GN" (fg-wilson 62 tờ G2 / G3, 14 tờ chỉ "ISO 8528").
- **Tờ động cơ Perkins:** "Governing to ISO 8528-5 class G2 / G3 with isochronous capability" (17 tờ).

Ca hai nguồn khác nhau cho cùng cấu hình (nguyên văn ở .tsv):
- **Ổn tần, khác lớp:**
  - fg-wilson [1052] 2206A-E13TAG5 ghi "Governing Class | ISO 8528 G3"; perkins [1067] cùng động cơ ghi "class G2".
  - fg-wilson [1054] 2206A-E13TAG6 ghi G3; perkins [1065] ghi G2.
  - Ngược lại, 2506A-E15TAG3 thì fg-wilson [1056] và perkins [1056] cùng ghi G3.
  - Cách hiểu: tờ tổ máy ghi lớp của tổ máy (có thể với ECU / quán tính / bước tải của FG Wilson), tờ động cơ ghi năng lực của động cơ. Hai số không nhất thiết mâu thuẫn, nhưng là hai số khác nhau.
- **Ổn áp, tổ máy chặt hơn đầu phát:**
  - supermaly SC700GFK [101] ghi "≤±0.5%", đầu phát "HC534FS", dòng AVR không ghi loại.
  - Tờ Stamford HCI534F [1050] chỉ cho ±0,5 % với MX321 (PMG); với MX341 / AS440 là ±1,0 %.
  - Số của tổ máy chỉ đúng nếu chào MX321, mà dòng chào không ghi.
- **Ổn áp, khớp:** fg-wilson [1052] ghi AVR "R150" và "+/- 1.0" %. Tờ Leroy-Somer cũng ghi R120 1 % / R180 0,5 %. Số tổ máy nằm trong dải của AVR (R150 không có trong tờ đã đọc; chỉ so được mức).
- **Ổn tần, tổ máy ghi lỏng:** supermaly [101] "Steady State Frequency Regulation： ≤±2%" với động cơ điện tử KTAA19-G6A. ±2 % lỏng hơn cả G1 β_f (±2,5 % là mức trần G1, ±2 % nằm giữa G1 và G2). Đây là số của NCC tổ máy, không phải của Cummins.

## 3. HSMT đòi thế nào

Cách đếm:
- bidhist tải 15/12/2026 qua API của web, chỉ đọc. Có 1.630 doc, 1.426 doc có `config.text`.
- Tệp tải và dòng trích lưu ở scratchpad, KHÔNG commit (PHIEN-CON.md: không commit chữ HSMT). Vì vậy báo cáo này chỉ ghi số đếm và dạng câu, không ghi nguyên văn.
- Dòng ổn áp: "ổn định / biến thiên / dao động / độ chính xác / sai số / điều chỉnh (của) điện áp" hoặc "voltage regulation…"; bỏ dòng quá độ / tức thời / đóng cắt tải.
- Dòng ổn tần: tương tự với "tần số", cộng thêm dòng "ISO 8528 … G1–G4".
- Phần (tổ máy / đầu phát / AVR / động cơ / điều tốc) đọc theo chữ của CHÍNH dòng, vì Chương V do AI đọc thường ghi dạng "Phần: Nhãn: Giá trị".

Kết quả với dòng có số %:

| | Ổn áp (397 gói) | Ổn tần (126 gói) |
|---|---|---|
| chỉ đầu phát | 160 | 25 |
| chỉ tổ máy | 118 | 43 |
| đầu phát + tổ máy | 84 | 17 |
| có chữ AVR | 122 | ≈ 5 (đếm trên mọi dòng) |
| động cơ / điều tốc | ≈ 10 | 31 (gồm "ISO 8528-5 G2/G3" dưới mục động cơ hoặc bộ điều tốc) |
| không nêu phần | 60 | 15 |

Cách đọc bảng:
- "Tổ máy" bị đếm thừa: dòng "Tổ máy 12,5 kVA: Đầu phát - dao động điện áp …" có tiền tố lô; chữ "máy phát điện" có thể là tổ máy hoặc đầu phát. Cột "đầu phát + tổ máy" vì vậy phần lớn là mục đầu phát.
- Mức ổn áp hay gặp: ±1 % (243 lần), ±0,5 % (79), ±1,5 % (71), ±5 % (35).
- Mức ổn tần hay gặp: ±5 % (45 lần, thường là độ sụt tần số / droop), ±1 % (31), ±0,5 % (25), ±0,25 % (14).
- Dạng câu hay gặp:
  - Ổn áp: "Đầu phát: <dao động điện áp>: ≤ ±x % (từ không tải đến đầy tải)"; "… tự kích từ, AVR, dao động điện áp ± x %".
  - Ổn áp ở mục tổ máy: "Tổ máy: <điều chỉnh / biến thiên điện áp ở chế độ xác lập> …".
  - Ổn tần: "Tổ máy: <biến thiên / độ ổn định tần số> ± x %"; "Động cơ: … ISO 8528-5 G2/G3"; "Bộ điều tốc: điện tử … đáp ứng ISO 8528 G2".
- Có câu đặt điều kiện tốc độ cho ổn áp: "(tốc độ thay đổi từ -2 % đến +5 % …)". Điều này khớp với điều kiện "engine governing" của tờ Stamford.

## 4. Code hiện tại

**Ổn áp `vreg`:**
- `web/catalog.js` `SPECS` dòng 373: `["vreg", "alternator", …, /voltage\s*(regul|stab|stead)|调压/]`. Mọi dòng tổ máy ghi ổn áp đều vào phần ĐẦU PHÁT.
- Các mẫu tờ riêng: dòng 4042 (Steady state voltage regulation), 4258 (NL-FL), 4510, 5051 (AVR / CAPACITOR), 5480, 5771, 6659 gắn `vreg` vào đầu phát. Riêng dòng 6777 gắn `genset` ("Voltage Regulation, Stead State").
- `suppliers/spec-fields.json`: `alternator.voltage_regulation` (key `vreg`, `cond: ["excitation"]`, req `alt_vreg`). Phần tổ máy không có trường ổn áp.
- `reqcodes.mjs` dòng 26 / 121: `alt_vreg` thuộc phần alternator, ghi chú "do đầu phát + AVR của model".
- `spec-wants.mjs`:
  - Cấu hình: `POINTS.avr = 30`, `FACT_KEY.avr = "vreg"`, `PART.avr = "alternator"`.
  - `scoreRow` đọc `af` (fact của MODEL đầu phát): mọi nguồn đạt → +30; mọi nguồn trượt → −300; ghi khác nhau → 0, "cần xác nhận".
  - Tờ Stamford ghi ±0,5 / ±1,0 thì: HSMT ±1 % → đạt; HSMT ±0,5 % → "nguồn ghi khác nhau".
  - Sau C7 (`web-dot-6`), ô ổn áp của tổ máy supermaly chỉ còn trên dòng tổ máy, nên `scoreRow` không thấy (C8).
- `config-bot.mjs`:
  - `vregChecks` (dòng 6335): số nguồn lỏng hơn HSMT thì chuyển thành "confirm (order)" với ghi chú "phụ thuộc AVR chọn khi đặt hàng".
  - `sheetChecks` (dòng 8810): tờ tổ máy một model, mọi số `vreg` trong ±y % thì "met".
  - `alt*` (dòng 7010): "tờ hãng ghi ổn định điện áp ±x %, HSMT đòi ±y %".
- Không đọc: nhãn ISO "Steady-state voltage deviation" (kaihua 244 dòng). SPECS đòi "voltage regul / stab / stead" liền nhau, nên nhãn này không vào `vreg`.

**Ổn tần `freg`:**
- `SPECS` dòng 374: `["freg", "genset", …]`.
- Các mẫu tờ: dòng 4402 (kaihua "Steady-state frequency band") và 6777 gắn `genset`. Riêng dòng 7633 gắn `engine` ("Frequency regulation , steady state").
- `spec-fields.json`: `genset.freq_regulation`.
- `reqcodes.mjs`: `freq_regulation` thuộc phần genset, ghi chú "do bộ điều tốc của động cơ".
- Bước chọn ứng viên (`POINTS`) KHÔNG chấm ổn tần. Bước chấm (`check`) để agent đọc, code không có luật riêng cho ổn tần.

**Lớp G:**
- Khoá `iso8528` (`genset.iso8528_class`) chỉ do bộ đọc tờ `parts` đặt.
- "Governing Class | ISO 8528 G2" của fg-wilson chưa thành fact động cơ hay tổ máy để so với HSMT.

**Hệ quả:**
- (a) Ổn áp tính điểm theo model đầu phát. Khi tờ hãng ghi nhiều AVR, model đó không bao giờ đạt mức ±0,5 % mà không cần xác nhận. Ghi như vậy là đúng kỹ thuật.
- (b) Số của chính tờ tổ máy (supermaly, kaihua, fg-wilson) không được chấm cho chính dòng đó (C8). Dòng có tờ tổ máy tốt không hơn dòng không có tờ.
- (c) Ổn tần không có điểm. Lớp G của tờ động cơ ↔ tờ tổ máy khác nhau mà không ai thấy.
- (d) Một mẫu tờ gắn `freg` vào động cơ, các mẫu khác gắn vào tổ máy. Cùng một đại lượng nằm ở hai phần.

## 5. Đề xuất (chưa làm, Khoa quyết)

**Ổn áp:**
- **Phương án A (đề xuất):** số của chính dòng chào hoặc tờ tổ máy của chính cấu hình thắng cho dòng đó.
  - Dòng không ghi thì dùng số tờ đầu phát của model, kèm AVR.
  - Tờ đầu phát ghi nhiều AVR (±0,5 / ±1) mà HSMT đòi chặt hơn số lỏng nhất → 0 điểm, "cần xác nhận AVR khi đặt hàng" (giữ ý `vregChecks`).
  - Tờ tổ máy ghi chặt hơn mọi AVR mà tờ hãng đầu phát cho → "cần xác nhận" (ca supermaly HC534FS ±0,5 % không ghi AVR).
  - Ưu: đúng ISO (chỉ tiêu của tổ máy), dùng được số NCC đã cam kết cho cấu hình.
  - Nhược: đổi luật chấm chung cho mọi NCC, phải đo top 30. NCC tổ máy có thể ghi số đẹp không có căn cứ AVR, nên cần luật kiểm chéo với tờ hãng.
- **Phương án B:** giữ như hiện tại, chỉ đọc model đầu phát.
  - Ưu: không đổi top 30; số tờ hãng đáng tin hơn.
  - Nhược: bỏ phí số tổ máy (C8). Model một AVR ghi ±1 % sẽ trượt HSMT ±0,5 % dù NCC chào AVR tốt hơn.

**Ổn tần:**
- **Phương án A (đề xuất):** số của tờ tổ máy hoặc dòng chào thắng (β_f hoặc lớp G của tổ máy).
  - Không có thì lấy lớp G của tờ động cơ / điều tốc. Khi dùng số này, ghi rõ "năng lực điều tốc của động cơ, cần xác nhận cho tổ máy".
  - Hai nguồn khác lớp (FG Wilson G3 ↔ Perkins G2) → không cộng, "cần xác nhận".
  - Thống nhất `freg` về phần tổ máy (catalog.js dòng 7633 đang gắn động cơ).
- **Phương án B:** chỉ hiển thị, không chấm (như hiện tại).

**Lưu ý khi so với HSMT:**
- Phải tách độ sụt tần số δf_st ("± 5 %", thường là droop) khỏi dải ổn định β_f ("± 0,5 %"). Không tách thì đạt / trượt giả.
- Ổn áp HSMT ghi kèm điều kiện tốc độ hoặc tải: chỉ so số ổn định, không so số quá độ (code đã bỏ dòng quá độ).

**Ca luôn "cần xác nhận":**
- Tờ đầu phát nhiều AVR mà HSMT chặt hơn số lỏng nhất.
- Tờ tổ máy không ghi AVR mà số chặt hơn mọi AVR của tờ hãng.
- Lớp G của tờ tổ máy ≠ tờ động cơ.
- Nguồn chỉ ghi "ISO 8528" không ghi lớp (fg-wilson 14 tờ).
- HSMT ghi "± 5 %" cho tần số mà không rõ là độ sụt hay dải.

**Việc kèm (nếu Khoa chọn A):**
- Nhận nhãn ISO "Steady-state voltage deviation" là ổn áp. Đổi bộ đọc thì phải so trước ↔ sau trên mọi bản ghi, chạy `quality --check`, đo top 30.
- Đọc "Governing Class | ISO 8528 Gx" thành fact.
