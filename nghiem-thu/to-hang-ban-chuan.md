# Tờ hãng vào bản chuẩn (to-hang-ban-chuan) — 08/12/2026

## Tóm tắt (30 dòng đầu)
- **PR #1361 (NHÁP, nhánh `to-hang-ban-chuan` ca5026eb):** ba loại tờ của soát #1356/#1357 mục 5 vào bản chuẩn có cờ `maker`. Một PR (sửa gọn, cùng một lần đo).
  (i) bảng "Datasheet:" của `engine_maker` → `spec-standard.mjs makerSheetUses` (đọc đúng fact `modelFacts` đã gắn model, chuẩn hoá như dòng NCC);
  (ii) Stamford 2024 / một pha → `ratings.mjs stamfordRatings` (dòng "| - |" theo nhóm, tiêu đề cắt ô, "Series (V)" + Power Factor chỉ cột 0,8, "Double Delta" một pha);
  (iii) Rehlko APM303 / APM403 → `catalog.js CONTROLLERS` (APM403S / P là model riêng), dòng GSM tuỳ chọn ở `controllers-features-loai.json`.
  Kèm sửa **L4** của soát #1357: `modelFacts` không còn đưa dòng "| Stroke | 155mm" vào khoá `bore`; cặp 123 × 155 do `makerConstCells`.
- **Cây đo:** main 1c81434e + gộp tạm nhánh #1357 `to-hang-0812-hang` (gồm #1356) = 783d1827; tệp `cn/` của hai PR KHÔNG vào PR này.
- **Bản chuẩn gốc ↔ nhánh (cây đo): 71 doc, 377 mục** = 246 thêm + 131 chỉ đổi `ids` / `maker` / `src` (NCC hãng nhập vào giá trị NCC đã có, cùng số); **0 mất, 0 đổi giá trị**.
  62 động cơ (Perkins 24 doc / 19 tờ, Cummins 4, Mitsubishi 6, HD Hyundai 3, Volvo Penta 25 doc từ tờ CÓ SẴN trên main), 7 đầu phát (116 dòng định mức + `insulation` H), 2 BĐK (mỗi model 5 trường).
  Soát tay MỌI mục với dòng nguồn: `to-hang-ban-chuan.tsv` (377 dòng). Trên dữ liệu main riêng: 26 doc (25 Volvo, S1L2-R1 4 dòng từ bản chép gfe-power n1040, không cờ).
- **Bẫy bắt được khi soát (đã sửa trong PR):** "15W40 to API CG4" vào dung tích dầu (chặn SAE); Volvo nhiều bảng cùng n1010 → `src` trỏ bảng TAD1341GE-B cho TAD1342GE-B (nay bảng của đúng model);
  `raw` định mức "| 50 | Series (V) | 230" cho kVA 30 ("230" chứa "30") → dòng kVA đặt đầu; GSM của Websupervisor APM403 là TUỲ CHỌN → loại.
- **Không vào (cố ý):** HD "Max. 15.5 liters , Min. 12 liters" (hai số); Perkins tờ chung 1046/1048/1050 dòng ba ô (dầu "(US | gal)"); cột 1,0 pf / khối 1.0pf (bản chuẩn không có cột hệ số công suất);
  công suất kWm của tờ (fact engPrime / engStandby, chỉ Volvo có) chưa nối; model chỉ có ở tờ hãng (không NCC chào) vẫn không có doc (Perkins 1039 4016TAG2A, 1104D-E44TAG1/TAG2…).
- **Nguồn tự lệch, giữ số nguồn:** S0L2-P1 n1077 60 Hz 230 V standby 163/27 °C "| kW | … | 16.2 21.4 17.1" → kW 21,4 > kVA 21,0 (luật hiện hành: giữ số nguồn). Bộ kiểm giá trị có thể cảnh báo.
- **Test / CI tại chỗ:** `node --test suppliers/*.test.mjs` 2.448 / 0 lỗi; test mới `to-hang-ban-chuan.test.mjs` 10; `verify` 0 lỗi; `quality --check` không xấu đi; `spec-diff` 0 bản ghi đổi;
  `ratingsOf` trên 9.664 tệp nguồn: 8 tệp đổi, 120 dòng thêm, 0 dòng cũ đổi; `spec-standard-check` 0 ca mới (1 ca "H 级" SC314G300D7 có sẵn ở gốc).
- **spec-std-compare:** tỉ số nén +14 model "chỉ đường mới"; 4016-61TRG1/2 hoà 13 / 13.6 → 13 (Perkins 1046 "13:1"); TAD1650GE đầu 18.1 → 16.5 (Volvo "16.5:1"); 4008TAG1A dung tích nhóm dau-hoa → dau-khac (đầu vẫn 30.561);
  TAD840GE-B dung tích 7.15 → hoà 7.15 / 7.7 (Volvo "Displacement, l | 7.7"; NCC ghi 7.15).
- **check-all (21 gói / 24 lượt configmatch tải 03:34Z, cờ GENBID_STD_CTL bật):** 1 lá đổi — IB2600592684 cỡ 30, S0L2-P1 "Số cực đầu phát" chưa rõ → đạt ("| Number of Poles | 4", tờ 1077); 0 đổi hạng / cấu hình.
- **Top 30 (do-gop, chung bidhist 03:47Z, 875 gói / 995 lượt, 0 lỗi):** **61 lượt đổi**; 74 dòng TĂNG +40, 0 giảm, 0 bị loại; 330 chỉ đổi hạng, 4 ra / 2 vào do bị vượt.
  MỌI dòng tăng là rehlko (46) / lepron (28) chào BĐK APM303 / APM403: nay có datasheet hãng → "+40 bộ điều khiển có datasheet hãng" (luật sẵn có). Tờ động cơ / Stamford: 0 dòng đổi điểm.
  Bảng đủ: `to-hang-ban-chuan-top30.tsv`.
- **Câu cần Khoa quyết:** không bắt buộc. Lưu ý Q-a: rehlko / lepron +40 ở 61 lượt là hệ quả đúng luật (BĐK có tờ hãng); đề xuất chấp nhận. Q-b: công suất kWm từ tờ Volvo chưa nối bản chuẩn — đề xuất PR sau nếu cần.
- **Sau merge:** workflow đăng lại bản chuẩn (dấu `READERS` đổi: tới khi đăng lại, bot đi đường cũ). Tờ #1356 / #1357 chỉ vào bản chuẩn khi hai PR merge (#1357 cần rebase, xem soát).

## Chi tiết
### (i) Động cơ
- Nguồn: fact `modelFacts` của bảng "Datasheet:" NCC `engine_maker` (Perkins 1031–1050, cummins-engines 1001–1004, mitsubishi-engines 1001–1006, hd-hyundai-infracore 1001–1003, volvo-penta 1001–1016).
- Trường vào: bore_stroke, displacement, compression, aspiration, cooling, engine_type, fuel_system, electrical_vdc, oil_capacity (chữ nguồn, missing number-text như dòng NCC), cylinders (Cummins "12 cylinder"), emission.
- HD Hyundai: bore_stroke P086TI / P086TI-1 "111 × 139" (thêm), P126TI "123 × 155" (đã có, thêm cờ). `oil` hai số không vào.
- Baudouin n1021: CAT.build đã đọc → không đọc lại (trước khi chặn, chỉ `src.row` đổi).
### (ii) Stamford
- 1075 S1L2-Y1 12 dòng (60 Hz, 380/400/416, 4 nhóm), 1081 S0L1-H1 4 dòng (60 Hz 600 V), 1085 S1L2-R1 4 dòng (50 Hz 230 V, pha 1, cột 0,8),
  1076/1077/1078/1080 mỗi tờ 24 dòng (50 + 60 Hz × 3 điện áp Double Delta × 4 nhóm, pha 1). gfe-power 1040 (bản chép S1L2-R1, có trên main) 4 dòng cùng số → gộp, ids gfe-power + stamford.
- Đối chiếu từng khối với tệp nguồn (kVA / kW / hiệu suất / cấp nhiệt / chế độ): khớp, trừ dòng tự lệch S0L2-P1 nêu trên (khớp nguồn).
### (iii) BĐK Rehlko
- APM303 (1001): front_ip IP54, event_log 12, rs485, modbus_rtu ("Modbus RTU RS485 Management"), remote_monitoring ("Remote monitoring of generator set").
- APM403 (1002): usb, rs485, can ("| Standard | CAN USB Host, USB, RS-485,"), snmp ("SNMP, ModBus" dòng nối), operating_temp "-20°C to +60°C". Không lấy: GSM / Ethernet (Optional), hoà đồng bộ (APM403P).
### Lệnh tái lập
- Bản chuẩn: `node suppliers/spec-standard.mjs --out <dir>` hai cây, so bằng script stddiff (scratch). check-all: `check-dump.mjs` (bản sửa của `ctl-hsmt-c/check-all.mjs`, mọi lá + hạng) hai cây.
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --bidhist <chung>`.
