# Soát độc lập lần 2 PR #1357 (nạp tờ hãng 08/12, PR 2) — đầu 13887e78 — 08/12/2026
## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT. 0 lỗi chặn.** Mọi phép đo tự chạy lại trên cây gộp thử origin/main 2922b94f + PR (sạch; main sau 72dcbd46 chỉ đổi tệp bộ nhớ bot).
- **L4 đã sửa đúng:** dòng "| Stroke | 155mm / 139mm" đã bỏ khỏi bảng P126TI / P086TI / P086TI-1; modelFacts HD Hyundai KHÔNG còn khoá `bore` nào (dòng "| Bore | …" lẻ bị luật
  `key === "bore"` bỏ qua, có sẵn trên main). Mọi `bore` mới đều là cặp đường kính × hành trình đúng cột: Perkins "160 x 190" (4016-61TRG1/2/3), "105 x 135" (1206A-E70TTAG3,
  1106D-E70TAG2–5), "137 x 171" (2506A-E15TAG2), "105 x 127" (1104D-E44TG1); Mitsubishi "170 x 180" (S16R-PTA/PTA2, S12R-PTA/PTA2/PTAA2), "150 x 175" (S12H-PTA). Khớp tờ.
  Nhỏ (không chặn): bỏ dòng Stroke làm mất luôn cặp đúng 123 × 155 / 111 × 139 mà `makerConstCells` (boreOnly + strokeOnly) lẽ ra ghép được.
- **231 dòng bị LOẠI ở 16 lượt — ĐÚNG, khớp số tác giả.** Cả 231: `ruled` CHỈ có `compr`, lý do "tỉ số nén 16.8 (bản chuẩn), HSMT ghi X:1" (228 dòng, 1106D-E70TAG2 / 3 / 4 / 5)
  hoặc "16.7 (bản chuẩn)" (3 dòng, 1104D-E44TG1). Main KHÔNG loại dòng nào trong số đó (main chưa có tỉ số nén cho 5 model này trong bản chuẩn).
  - Nguồn: bản chuẩn dựng tại chỗ, `compr` = 16.8, raw "16.8:1", src perkins 1048 bảng 196 dòng 6 (nguyên văn tờ "| Compression ratio | 16.8:1"), 1 NCC, cờ maker;
    1104D-E44TG1 = 16.7 từ perkins 1050 dòng 6. Đúng model: tờ 1048 có MỘT cột Specification chung cho "1106D-E70TAG2 | TAG3 | TAG4 | TAG5" (một giá trị cho cả họ, không theo biến thể / tốc độ);
    tờ 1050 có một giá trị cho TG1 / TAG1 / TAG2, chỉ TG1 nhận (TAG1, TAG2 không nhận gì — bảo thủ, đúng). Không có tờ nào ghi nhiều tỉ số nén → không gán nhầm biến thể.
  - HSMT 16 lượt đều ghi tỉ số nén TRƠ, một cỡ (`comprExact`, không `multiSize`): 16:1 (5 lượt), 16.5 (2), 16.6 (3), 17.3 (2), 17.5 (2), 18 (1), 18.2 (1), 19 (1).
    Mọi giá trị ≠ 16.8 / 16.7 → loại theo luật Khoa 21/11/2026 ("cần phải khớp với yêu cầu của hsmt"). Câu HSMT đã đọc từng lượt (mục 2). Đúng luật.
  - 10 / 231 dòng nằm trong top 30 của main (hạng tốt nhất 5); 0 dòng hạng 1.
- **+40 APM303 / APM403: ĐÚNG, không cộng trùng.** 96 dòng (theo đa tập điểm; 99 theo khoá dòng, khớp 53 rehlko + 46 lepron của tác giả) tăng ĐÚNG +40, lý do mới DUY NHẤT
  "bộ điều khiển có datasheet hãng" (config-bot.mjs:2405, `offers.some(...)` → một lần mỗi dòng dù NCC chào cả APM303 lẫn APM403). 0 lý do khác đổi.
  NCC ghi đích danh: lepron "Coffret standard : APM303 - APM403", rehlko "Kohler APM403 Controller", "APM303 controller". Trường BĐK đọc từ tờ (controllers-features):
  APM303 front_ip IP54, event_log 12, rs485, modbus_rtu, remote_monitoring; APM403 operating_temp "-20°C to +60°C", usb, rs485, can, snmp — khớp tờ (SNMP thuộc dòng "Standard").
  KHÔNG có load_sharing / synchronising từ câu "The APM403P offers … paralleling" (dòng đó vẫn là fact `ctl` thô của APM403 — nhỏ, không đổi điểm / check).
- **Hồ sơ mới đúng vai, đúng nguồn hãng:** cummins-engines (engine_maker, cummins.com + 4 tờ mart.cummins.com "©2021 Cummins Inc."), mitsubishi-engines (engine_maker,
  tên MHIET có trong tờ "*MHIET: Mitsubishi Heavy Industries Engine & Turbocharger"), rehlko-controls (controller_maker, powersystems.rehlko.com, 2 tờ "© 2024 by Rehlko").
  Như lần 1: tên "Discovery Energy, LLC dba Rehlko" lấy từ hồ sơ `rehlko` [300], không có trong nguồn của rehlko-controls (không bịa; không chặn).
- **verify.mjs** 439 bản ghi 0 lỗi, one-source 236 / 0 lỗi. **Test** suppliers 2.468 (2.466 qua, 0 lỗi, 2 bỏ qua); web spec-norm 207 / 207. Nguyên văn: 319 / 319 dòng của bảng mới có trong `sources/`.
- **check-all** (configmatch + HSMT tải 08/12 14:43Z, 21 gói / 27 lượt kể cả cỡ, 4.726 lá): main ↔ main+PR **0 lá đổi, 0 cấu hình / hạng đổi** (có 1 gói nêu APM: 0 đổi). Khớp "chấm BĐK 0 đổi".
- **Top 30** (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng bidhist tải 14:40Z, 875 gói / 995 lượt, 0 lượt lỗi; main 2922b94f ↔ gộp 612de04f):
  **91 lượt đổi (22 đổi dòng, 69 chỉ thứ tự), 0 đổi hạng 1.** Tác giả báo 73 (22 + 51) trên main ca870924 cũ — khác nền main, số đổi dòng trùng (22). Không chặn.
  Điểm đổi (so theo đa tập vì do-gop có 3.233 khoá dòng trùng): TẤT CẢ TĂNG; chỉ model của PR (P086TI-1 +8 ×808, 1106D-E70TAG2/3/4 +16, TAG5 +32, 2506A-E15TAG2 +8, 1104D-E44TG1 +32)
  và +40 APM ở trên. 0 dòng ngoài PR đổi điểm (vài "đổi" kanpor-fuan / koten-power / victory-generator khi so bằng Map là do khoá trùng: chạy lại cùng cây cũng lệch y vậy).
- **Câu cần Khoa quyết:** không có câu mới. Ghi chú cho tác giả (không chặn): sửa mô tả PR số top 30 theo main mới (91 / 22 / 69); có thể giữ lại dòng "Stroke" HD Hyundai
  vì luật hiện tại đã ghép cặp đúng (tuỳ, PR sau).

## 1. L4 (bore / stroke)
- So modelFacts main ↔ PR trên MỌI khoá: 256 fact thêm, 0 mất. Không fact `bore` nào của hd-hyundai-infracore. HD nhận: disp 11.05 / 8.07, elecv 24V, fuelsys, oil "Max. 23 liters , Min. 20 liters" / "Max. 15.5 …", cooling — khớp tờ.
- Nguồn HD 1001–1003 dòng 35–36 vẫn có "| Bore | 123mm" / "| Stroke | 155mm" (P126TI), 111 / 139 (P086TI, P086TI-1): bảng giữ đúng dòng Bore.
- Danh sách bore / compr / disp / cyl / engType mới (50 fact) soát tay với tờ: đúng cột, đúng model. Cummins `cyl` "16 cylinder" / "12 cylinder" từ "| Cylinder block | …".

## 2. 231 dòng bị loại (chi tiết từng dòng: `soat-1357-lan2.tsv`)
| lượt | HSMT tỉ số nén | dòng | model |
|---|---|---|---|
| IB2200021336#0 | 17.5 | 14 | 1106D-E70TAG2 |
| IB2200069185#0 | 17.5 | 43 | 1106D-E70TAG2/3/4 |
| IB2300022380#0 | 16.0 | 1 | 1104D-E44TG1 |
| IB2300147640#0 | 16 | 11 | 1106D-E70TAG3/4/5 |
| IB2300247709#0 | 17.3 | 1 | 1104D-E44TG1 |
| IB2300277166#0 | 16 | 19 | 1106D-E70TAG2/3/4 |
| IB2300307974#0 | 16 | 15 | 1106D-E70TAG2 |
| IB2300359120#0 | 19.0 | 29 | 1106D-E70TAG2/3/4 |
| IB2400303471#0 | "18:01" (đọc 18) | 45 | 1106D-E70TAG2/3/4 |
| IB2400325367#0 | 17.3 | 1 | 1104D-E44TG1 |
| IB2400362865#0 | 18.2 | 3 | 1106D-E70TAG2/3 |
| IB2400546306#0 | 16.5 | 30 | 1106D-E70TAG2/3 |
| IB2500129189#0 | 16,5 | 4 | 1106D-E70TAG5 |
| IB2500206907#0 | 16.6 | 5 | 1106D-E70TAG5 |
| IB2600072892#0 | 16.6 | 5 | 1106D-E70TAG5 |
| IB2600470479#0 | 16.6 | 5 | 1106D-E70TAG5 |
- Tổng 231 = 228 dòng 1106D (16.8) + 3 dòng 1104D-E44TG1 (16.7). 24 NCC (mamo-power 22, eastern-lion-fuan 20, yanan-power / ettes-power / comappower 18, …).
- Mỗi HSMT đọc đúng mục động cơ một cỡ (vd "Động cơ - Tỷ số nén: 17.5: 1", "tỉ số nén 16:1", "Tỉ số nén: 18:01"). Nhiều HSMT tả động cơ khác hẳn 1106D (đường kính 102–114 mm, 3.9–10 lít), loại là hợp lý.
- Tỉ số nén lấy đúng model (tờ ghi model ở đầu cột chung), đúng nguyên văn; không hậu tố nào bị gộp (1104D-E44TAG1 / TAG2 không nhận 16.7). 2506A-E15TAG2 16:1 (tờ 1049) trùng giá trị powerpack có sẵn → 0 dòng loại mới.

## 3. +40 APM
- `whydiff` (chạy lại 232 lượt bị ảnh hưởng, hai cây): 99 / 99 dòng rehlko / lepron đổi có đúng một lý do thêm "bộ điều khiển có datasheet hãng", Δ = 40, 0 lý do mất.
- Không cộng trùng: luật là `some()` trên danh sách bộ điều khiển của dòng; `factsFor` không có luật GENERATION cho APM nên "APM403S" / "APM403P" không nhận tờ APM403.

## 4. Hồ sơ hãng mới
- Ba hồ sơ `status: partial`, founded / hq / certifications trống, `missing[]` ghi rõ chỉ chứa tờ; relatedIds nối cummins-inc / dcec, mhiet / shanghai-mhi-engine, rehlko. Mọi nguồn tier A trên tên miền hãng
  (hubspot của MTEE đã được chứng minh ở lần 1). Vai đúng: hai engine_maker, một controller_maker.

## 5. Cách đo (tái lập)
- Cây: worktree origin/main 2922b94f; worktree pr1357 13887e78 + `git merge origin/main` (sạch, 612de04f).
- Top 30: do-gop hai cây cùng `--bidhist` (lưu ở lần chạy main). So `top` + `topScore` từng lượt; điểm theo đa tập (sorted list theo khoá). Dòng mất = khoá (bỏ cột alt) có ở main.all, không có ở pr.all.
- Lý do loại: bản sao do-gop chỉ chạy các lượt cần, xuất `R.dropped` (ruled + why), `hints.compr / comprExact / multiSize` và câu HSMT quanh "tỉ số nén" (không lưu vào sổ).
- Bản chuẩn compr: `std-engine.mjs localSource` hai cây. check-all: check + rankConfigs như dau-vao/bdk-manual-2/check-all.mjs trên bản chụp tải mới (chỉ GET).
