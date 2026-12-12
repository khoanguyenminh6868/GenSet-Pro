# Thêm trường chuẩn (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận:** làm xong 9 trường + điều kiện trần / vỏ của bồn, trên PR NHÁP #1484 (nhánh `claude/them-truong-chuan`, đầu nhánh `09e6c781` (gộp main bca5fcea sau 6036efec; đo lại với main mới: top 30 vẫn 995 / 995 giống từng byte)).
Không merge. Trường mới chỉ ở bản chuẩn và màn Thông số. Gợi ý cấu hình **không đổi**: đo `do-gop` top 30 gốc ↔ nhánh, cùng một bidhist, 995 / 995 lượt **giống từng byte**.
- Số model trước → sau (bản chuẩn, `spec-standard --stats`): nhiệt độ khí xả 0 → 50 (62 giá trị) · lưu lượng khí xả 0 → 12 (24) · áp suất ngược 0 → 9 (9) ·
  lưu lượng khí nạp 0 → 75 (89) · gió làm mát két nước 0 → 5 (5) · công suất đề 0 → 17 (17) · dòng sạc 0 → 16 (16) · dải chỉnh điện áp (đầu phát) 0 → 1 (1) ·
  tốc độ tổ máy 0 → 1.874 model (2.054 giá trị) · bồn 858 → 858 model, 935 → 935 giá trị: 4 trần, 7 có vỏ, 924 "nguồn không ghi".
- Trên bản ghi danh mục (`spec-diff` toàn bộ, 65.301 bản ghi): thêm 505 thông số (đề 167, khí nạp 136, nhiệt độ khí xả 115, lưu lượng khí xả 49, sạc 16, gió két 10,
  áp suất ngược 9, dải chỉnh 3). Đổi 0, mất 0, chỉ cũ 0, chỉ mới 0, đảo vai 0 → 0, "chưa đọc được" mọi lý do y gốc. Lớp chuẩn hoá: ngoài số mới chỉ có bồn thêm
  `missing enclosure` / `cond.enclosure` (1.736 thông số, số và đơn vị y gốc).
- Bản chuẩn: 9.870 / 9.870 doc y gốc từng byte sau khi bỏ trường mới; bồn 32.937 model y số / đơn vị / NCC / nguồn.
- Màn Thông số: mỗi trường một nhóm bản chuẩn (8 nhóm, `FIG_GROUPS`). Mọi model đường cũ có khoá mới đều có nhóm bản chuẩn, không thừa không thiếu (50 / 12 / 9 / 75 / 5 / 17 / 16 / 1).
- Test: suppliers 2.660 / 0 lỗi (2 skip); `web/test/spec-norm.test.mjs` 251 / 0; static + shim 33 / 0; Playwright 269 / 274 (5 ca tải / xem tệp hỏng y như vậy trên gốc trong container cloud, không liên quan); CI của PR xanh (spec-diff, suppliers, web, server). `verify.mjs` 0 lỗi; `quality --check` đạt (mốc bồn thêm `enclosure` 88,6 %: chủ ý).
- Soát MỌI giá trị: `them-truong-chuan.tsv` phần 1 (505 giá trị, nhãn + ô + ô đơn vị + số + đơn vị + điều kiện + dòng nguồn), nhóm theo nhãn + đơn vị ở mục "Soát" dưới.
- Phần tổ máy (tốc độ, bồn trần / vỏ) CHƯA hiện trên web: web chưa có màn thông số tổ máy (việc mới, xem câu 4).

**Câu cần Khoa quyết (kèm đề xuất):**
1. "Cooling Air Flow" trơn của himoinsa / himoinsa-china / teksan (94 ô) đang đọc vào gió làm mát ĐẦU PHÁT (`alternator.air_flow`, từ trước). Tờ himoinsa ghi nó dưới
   "NECESSARY AMOUNT OF AIR" ngay trên dòng riêng "Alternator fan air flow" (0,8 m³/s ↔ 0,105 m³/s): nghi là gió két nước. Đề xuất: chuyển sang `engine.cooling_air_flow`
   CHỈ cho dòng có dòng "Alternator fan air flow" riêng trong cùng bảng (đổi trường cũ nên phải đo top 30). Lượt này giữ y cũ.
2. "Engine air flow" của westinpower (148 ô, dưới đề mục "Air intake" của tờ): nhãn tự nó không nói khí nạp hay gió két nên KHÔNG đọc. Đề xuất: ngoại lệ tường minh
   theo NCC + đề mục "Air intake" → khí nạp.
3. "电压调整范围： Voltage regulation range" (longhong 15 ô, chữ Hán = dải chỉnh, chữ Anh = ổn định) đang ở `voltage_regulation` (từ trước). Đề xuất: theo chữ Hán, chuyển sang
   dải chỉnh (đổi trường cũ, đo top 30 vì `alt_vreg` là mã chấm). Lượt này giữ y cũ.
4. Màn thông số tổ máy chưa có: tốc độ tổ máy và bồn trần / vỏ chỉ nằm ở bản chuẩn (doc `genset:<NCC>`). Đề xuất: làm màn riêng ở việc sau (thiết kế: tab Tổ máy của Danh mục).
5. Dải chỉnh điện áp chỉ 1 model: hầu hết nhãn nằm ở bảng tổ máy không có bản ghi đầu phát (shanhua 87, kc-generatorset 24, naipute 14…). Đề xuất: thêm
   `genset.voltage_adjust_range` (cùng khoá) để giá trị ở bảng tổ máy vào doc tổ máy.

---

## Đã làm
- `suppliers/spec-fields.json`: engine.exhaust_temp (°C, cond rating), exhaust_flow (m³/min, rating), exhaust_back_pressure (kPa, rating), intake_air_flow (m³/min, rating),
  cooling_air_flow (m³/min, hz), starter_power (kW), charging_current (A); alternator.voltage_adjust_range (%); genset.speed (rpm, khoá `speed`); genset.tank `cond: ["enclosure"]`.
  Mỗi trường ghi "Khoa duyệt 12/12/2026", không có `req` (không vào reqcodes / Gợi ý).
- `web/catalog.js` `NEW_SPECS`: 8 khoá mềm, nhãn hẹp, xét TRƯỚC mẫu cũ (và trước bộ chặn nhãn "power / capacity"). Nhãn mà khoá cũ đang đọc ra số thì loại khỏi mẫu mới
  (giữ y cũ): "Cooling Air Flow" (airflow), "电压调整范围： Voltage regulation range" (vreg), "Starting motor capactiy (V.kw)" (start), 排气量 (dung tích).
  Ô chỉ ghi đơn vị ("m³/min (cfm)", "°C (°F)", "kPa (in Hg)", "m3/min") vào `unitCell`; hai mức Prime / Standby là hai giá trị; nhãn trước đó không có khoá đi tiếp như cũ
  (`keepOn`: ô "35A" của "Battery Charging Alternator" vẫn là `other` của bản ghi aosif).
- `web/spec-norm.js` `figure`: một số (hoặc khoảng "95% ~ 105%"), đơn vị nguồn ghi ở ô / ô đơn vị / nhãn, không quy đổi (m³/min, L/s, m³/h, cfm, kPa, mbar, mm H2O, °C, kW, CV, A, %);
  "193 (6816)" lấy số đầu; "405/410" giữ hai số + `ambiguous`; ≤ / ≥ / ± ở `cond.op` / `cond.pm`; mức công suất / tần số chỉ từ nhãn. Bồn: `cond.enclosure` theo `encOf`
  (như kích thước / khối lượng).
- `suppliers/config-bot.mjs`: `STD_ONLY_KEYS` (= `CAT.NEW_KEYS`): `modelFacts` bỏ khoá mới, `catalogMd` không in chúng. Lý do: `candidates` cộng `8 × số khoá fact`;
  bản đầu (chưa chặn) làm 425 / 995 lượt top 30 đổi điểm. `spec-standard.mjs` gọi `modelFacts(…, { stdKeys: true })`.
- `web/spec-std.js` `FIG_GROUPS` / `figOf`: mỗi trường một nhóm (một lượt tải `has`), dòng "≤ 650 °C — nguồn không ghi mức công suất (2 nhà cung cấp)"; mục hỏng → đường cũ.
  API không đổi (`api/specstd.js` không lọc tên trường). Phần động cơ nay 12 lượt tải nhóm, đầu phát 2.
- Test: `suppliers/them-truong-chuan.test.mjs` (mới, 5 ca), `web/test/spec-norm.test.mjs` (+44 ca: dòng thật, trừ 4 ca dựng để kiểm "không đoán đơn vị" / nhãn teksan / tên bảng), `spec-std*.spec.mjs` (số lượt tải, hiện nhóm mới),
  `catalog-luu-ncc.test.mjs` (Map `oldKeys` là hàm thuần của nhãn). Bẫy ghi vào `suppliers/CLAUDE.md`, `web/CLAUDE.md`.
- Không sửa crawl-specs, merge-specs, crawl-datasheets, ocr-sheets; không đổi dữ liệu `cn/`.

## Soát (nhóm theo nhãn + đơn vị; dòng nguồn ở tệp .tsv phần 1)
| trường | nhãn nguồn | đơn vị đọc | điều kiện | số giá trị | NCC |
|---|---|---|---|--:|---|
| công suất đề | Starting power | kW | — | 167 | himoinsa, himoinsa-china, hipower (mục "STARTING SYSTEM"; dòng "1,9 CV / 9.39 HP" cùng nhãn ngay sau không lấy: một nhãn một số) |
| khí nạp | 进气流量 Air intake flow (L/sec) | L/s | — | 31 | shanhua |
| khí nạp | Intake air flow | m³/min | — | 28 | voltgent |
| khí nạp | Intake air flow | (không ghi) | — | 22 | voltgent (ô trơn "3.22", "1169.9": không đoán đơn vị) |
| khí nạp | Combustion Air Flow Prime / Standby | m³/min (ô đơn vị "m³/min (cfm)") | prime / standby | 24 + 24 | genlitec |
| khí nạp | INTAKE AIR CONSUMPTION | cfm | — | 4 | winco |
| khí nạp | Intake Air Flow (L/s); • Intake Air Flow@Standby Rating | L/s | — / standby | 2 + 1 | hosem-power, sanq-power |
| nhiệt độ khí xả | Exhaust Gas Temp. | °C (dòng đơn vị tiêu đề "ºC") | — | 48 | wintpower n145 |
| nhiệt độ khí xả | Exhaust Gas Temperature: Prime / Standby | °C (ô đơn vị "°C (°F)") | prime / standby | 24 + 24 | genlitec |
| nhiệt độ khí xả | 排气温度（℃） | °C | ≤ | 17 | wudong-wuxi |
| nhiệt độ khí xả | Exhaust Gas Temperature (Standby); • Exhaust Temperature @Standby Rating | °C | standby | 1 + 1 | aosif, sanq-power |
| lưu lượng khí xả | Exhaust Gas Flow: Prime / Standby | m³/min | prime / standby | 24 + 24 | genlitec |
| lưu lượng khí xả | • Exhaust Gas Flow @Standby Rating | L/s | standby | 1 | sanq-power |
| dòng sạc | Battery Charging Alternator; Charging Alternator | A | — | 14 + 2 | aosif ("35A", "24V × 45A", "24V, 35A, negative": chỉ số kèm A) |
| gió làm mát két | Cooling Fan Air Flow | m³/min (ô đơn vị "m3/min") | — | 10 | hosem-power |
| áp suất ngược | Max Back Pressure (at) Standby Power (…Turbo) | kPa | standby | 9 | aosif |
| dải chỉnh điện áp | Voltage adjust range | % | ≥ | 3 | biao-xiamen, sunkings (bản chuẩn: 1 model đầu phát) |
Đã đối chiếu từng nhóm với dòng nguồn: cột / ô thẳng hàng (wintpower n145 kiểm theo tiêu đề 3 tầng), đơn vị đúng ô nguồn, không có giá trị lệch cột. Tốc độ tổ máy
(2.054 giá trị, phần 4 của .tsv) là CHÍNH số `speed` đã đọc cho động cơ cùng dòng: 1500 (1.356), 1800 (578), 3000 (48), 3600 (21), 1000 / 1200 (10), ô hai tốc độ (41).

## Nhãn có trong dữ liệu mà chưa vào (phần 2, 3 của .tsv)
- 477 ô nhãn của trường mới chưa vào: 362 ở bảng không cho bản ghi nào (lees-power 137 áp suất ngược, genlitec 96 ở bảng "Datasheet: Download as PDF" tách rời,
  shanhua 42, sevenpower 29 máy khí, gfe-power 20…), 115 ở bảng có bản ghi nhưng ô không vào (shanhua 48 "| Voltage regulation | (电压整定范围)： | ≥±5%": ô nhãn ĐẦU là
  "Voltage regulation" (vreg) nên khoá mới không nhận; kc-generatorset 17 / naipute 14 / changchai 2 dải chỉnh ở bảng tổ máy không có bản ghi đầu phát (câu 5);
  hengke 26 ô; aosif 4, senci 2, hosem 2).
  Không sửa bộ đọc bảng / dữ liệu ở lượt này (crawl / merge-specs do phiên khác giữ).
- Nhãn cố ý không đọc: "Engine air flow" (câu 2), "Exhaust air flow" (gió nóng ra, không phải khí xả), các sức cản ("Restriction"), "Starting motor capacity (V-kW)"
  (ô ghép điện áp + kW), "Voltage fluctuation range" (dao động), "Speed stability" / "Steady state speed regulation" (không là ổn định tần số, không có số đọc).

## Cách đo
- `spec-diff.mjs git:origin/main .` (~1 phút); `spec-standard.mjs --stats --out` gốc (worktree `origin/main` c91343e8) ↔ nhánh, so doc bằng script (bỏ trường mới).
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cn> out.json --bidhist <tệp chung>` (bidhist tải 07:29Z, 1.623 doc, 875 gói, 995 lượt, 0 lỗi, ~16 phút mỗi bên).
- Script tạm ở phiên (không commit): quét nhãn, liệt kê theo bản ghi, so bản chuẩn, so màn.
