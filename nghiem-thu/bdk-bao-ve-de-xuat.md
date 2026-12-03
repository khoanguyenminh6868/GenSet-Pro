# Khối "Bảo vệ, hiển thị" của bộ điều khiển: KHẢO SÁT + ĐỀ XUẤT (03/12/2026, chưa sửa mã, không PR)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** dữ liệu ĐỦ để thêm khối thứ tư "Bảo vệ, hiển thị" mà KHÔNG cần trường mới ở `spec-fields.json` (13 trường đã duyệt, đã có giá trị). Khối chỉ hiện ở **74 / 256** model, cả 74 đều đã có mục Thông số (#1314): **không model nào có mục mới**, chỉ thêm dòng. Đo trên MỌI doc bộ điều khiển (main e0ba3716, `suppliers/cn` 436 NCC, 256 doc, 0 doc ngoài danh mục), không lấy mẫu.
- Bản chuẩn hôm nay, số model có giá trị (giá trị): `protections` **19 (288)**, `alarms` 2 (7), `prot_overcurrent` 54, `prot_reverse_power` 38, `prot_earth_fault` 19, `prot_mains_decoupling` 18, `emergency_stop` 46, `display` 32 (42), `languages` 48 (53), `event_log` 13, `io` 13 (28), `max_sets` 8 (10), `ul` 10. Theo khối: bảo vệ 64 model, hiển thị (màn hình + ngôn ngữ) 51, nhật ký 13, io 13, max_sets 8, UL 10, cảnh báo 2.
- `protections`: 76 tên nguồn khác nhau → **31 tên chuẩn** khi gộp theo mã ANSI (bảng đề xuất mục 2; 0 giá trị không xếp được). Trong cùng model, 16 / 19 model có tên trùng nghĩa (INTELIGENNT: "Overfrequency (81H)" + "Overfrequaency (81O)", 3 dòng quá dòng); gộp thì 288 → 257 dòng, model dài nhất 23 → 20 dòng. Hãng: ComAp 14, DEIF 3, Datakom 2; **Deep Sea, SmartGen, Woodward, SICES = 0** (bộ đọc chỉ nhận bảng có chữ "ANSI" + nhãn Datakom).
- Bool `prot_*` luôn là TẬP CHA của danh sách: mọi model có quá dòng / chạm đất / công suất ngược / ROCOF-vector shift trong `protections` đều đã có bool tương ứng (chỉ-danh-sách = 0); chỉ-bool = 37 / 13 / 23 / 9 model. Hiện cả hai thì lặp → đề xuất gộp vào MỘT danh sách bảo vệ.
- Dữ liệu thô (dòng tờ hãng mà `controllerSheetFacts` gắn cho chính model, 91.725 cặp model-dòng, 7 hãng BĐK): có dòng nhắc quá tốc 62 model, thấp áp dầu 37, nhiệt độ nước cao 37, quá áp 55, quá dòng 59… — **gấp 3–4 lần** số model bản chuẩn có danh sách. Nguồn lớn nhất chưa đọc: manual SmartGen có mục "SHUTDOWN / TRIP AND STOP / TRIP / WARNING ALARM" đánh số (27 model; tên gắn LOẠI, đúng phân biệt bảo vệ ↔ cảnh báo Khoa đã chốt) và manual DSE7310/7320 MKII ghi "IEEE C37.2 - NN" (2 model). Đây là ĐẾM TỪ KHOÁ (trần trên, có rác: câu cài đặt, chú thích), không phải số model "có bảo vệ".
- Tiếng Trung: 0 dòng chữ Hán trong tờ của 7 hãng BĐK. Chữ Hán bảo vệ chỉ có ở bảng tổ máy song ngữ của NCC `shanhua` (超速 / 欠压 / 过压 / 低油压…), không phải tờ hãng BĐK → không là nguồn của doc BĐK (luật PR G). LED: 56 model có chữ "LED" nhưng là câu hướng dẫn (đèn nút, đèn AUTO), không phải thông số → đề xuất KHÔNG làm trường.
- Ước công: (A) chỉ web, hiện dữ liệu ĐANG có = 1 phiên (không đổi bộ đọc / bản chuẩn / `spec-fields.json`; `MAX_FIELDS` 30 → ≥ 41; phản hồi API thêm ~48 KB, nay ~96,5 KB). (B) bộ đọc mới cho mục cảnh báo SmartGen + IEEE DSE = 1–2 phiên + soát tay mọi cặp. **Không cần đo top 30**: `config-bot` / `candidates` / `modelFacts` không đọc `controllers-features.mjs` hay bản chuẩn BĐK (chỉ `spec-standard*` và `web/spec-std.js` dùng); đổi bộ đọc chỉ đổi dấu `readers` → đăng lại bản chuẩn.

## Câu cần Khoa duyệt (mỗi câu có đề xuất)
1. **Tên hiện trên màn**: (a) chữ nguồn nguyên văn như #1314, hay (b) tên chuẩn tiếng Việt + mã ANSI ("Quá tần (ANSI 81O/81H)"), chữ nguồn ở dòng con / nguồn? **Đề xuất (b) CHO RIÊNG bảo vệ / cảnh báo** (76 → 31 tên, sửa lỗi gõ "Overfrequaency", bỏ 31 dòng trùng); màn hình / ngôn ngữ / max_sets giữ nguyên văn như Q3 đã chốt.
2. **Bool `prot_*` + `emergency_stop`**: gộp vào một danh sách "Bảo vệ" (bool → tên chuẩn: quá dòng, chạm đất, công suất ngược, ROCOF / vector shift, dừng khẩn; không lặp khi danh sách đã có)? **Đề xuất: CÓ** (danh sách ⊂ bool ở cả 4 cặp).
3. **Cảnh báo (`alarms`, 2 model Datakom)**: dòng riêng "Cảnh báo" trong khối, hay chưa hiện? **Đề xuất: hiện, dòng riêng** (không trộn với bảo vệ; tên chuẩn chung một bảng).
4. **Mục hiếm < 3 model** (thanh cái / lưới 4 mục × 2 model DEIF, sai thứ tự pha 2, quá dòng có hướng 1, quá kích từ 1, khởi động / dừng không thành 2, nhiệt độ thấp 2, sai thứ tự pha lưới 1): **Đề xuất: GIỮ, hiện như mục khác** (là điều nguồn ghi, không tốn chỗ); chỉ không đưa vào ô lọc nếu sau này làm lọc.
5. **Ca mơ hồ** (đề xuất từng ca ở mục 3): ANSI 47 "Phase sequence error" ≠ lệch áp → tách "Sai thứ tự pha"; "Fast over-current (Short circuit)" 50P → gộp quá dòng (không tách "ngắn mạch"); 50N / 51N "neutral over-current" → gộp chạm đất; Datakom "EXCESS POWER" → quá tải; bảo vệ phía thanh cái / lưới (DEIF "Busbar/mains …") → tên riêng, không gộp với máy phát.
6. **io**: bảng nhỏ "Vào số 8 · Ra số 10 · Vào tương tự 6" (13 model DSE / SmartGen)? **Đề xuất: CÓ**, chỉ số nguồn ghi, không cộng.
7. **max_sets**: "Hoà tối đa 32 tổ máy"; AGC-4 ba số kèm ứng dụng nguyên văn? **Đề xuất: CÓ**, mỗi số một dòng con kèm điều kiện.
8. **Làm bộ đọc mở rộng (B)** cho mục cảnh báo SmartGen ("SHUTDOWN / WARNING ALARM", ~27 model) + "IEEE C37.2" DSE? **Đề xuất: đợt sau**, sau khi (A) chạy; mở brief riêng (phải soát tay mọi cặp, kèm quyết định mã 26 / 63 / 71 ở câu 9).
9. **DSE "IEEE C37.2 - 26 / 63 / 71"** (thiết bị nhiệt / công tắc áp suất / mức chất lỏng = nhiệt độ nước cao, áp dầu thấp, mức nước thấp): luật hiện tại coi 63 / 71 là thiết bị trình tự, KHÔNG là bảo vệ. **Đề xuất: chỉ nhận khi chính dòng gắn với tên bảo vệ động cơ của manual** (vd. "Low Oil Pressure"), không nhận mã trơn; quyết khi làm (B).
10. **LED, "ngôn ngữ chung chung"**: LED không làm trường; ngôn ngữ chỉ "Multiple language support" (10 model) vẫn hiện nguyên văn. **Đề xuất: như vậy.**

## 1. Đếm trên bản chuẩn (mọi model)

Lệnh (từ gốc repo, `D=nghiem-thu/bdk-bao-ve-de-xuat` trên nhánh `dieu-phoi`, `R` = worktree main e0ba3716, `O` = thư mục tạm):
```
node $D/dump.mjs $R $O/ctl.json          # in: 436 256 256 (NCC, model danh mục, doc BĐK)
node $D/count.mjs $O/ctl.json            # số model / giá trị theo trường + theo hãng
node $D/vals.mjs $O/ctl.json protections # mọi giá trị khác nhau + số model (thay tên trường)
node $D/norm.mjs $O/ctl.json $D/norm.tsv # bảng đồng nghĩa đề xuất + đối chiếu bool ↔ danh sách
node $D/tsv.mjs $O/ctl.json $O/x.tsv     # = nghiem-thu/bdk-bao-ve-de-xuat.tsv (đọc $D/norm.tsv)
node $D/raw.mjs $R $O/ctl.json $O/raw.tsv     # dữ liệu thô theo từ khoá
node $D/sections.mjs $R $O/sections.tsv       # mục cảnh báo SmartGen / IEEE DSE (bộ thử, có rác)
node $D/size.mjs $R $O/ctl.json               # cỡ phản hồi thêm
```

| trường | model | giá trị | hãng (số model) |
|---|---:|---:|---|
| protections | 19 | 288 | ComAp 14, DEIF 3, Datakom 2 |
| alarms | 2 | 7 | Datakom 2 |
| prot_overcurrent | 54 | 54 | SmartGen 29, ComAp 14, DEIF 3, DSE 3, Datakom 2, SICES 2, Woodward 1 |
| prot_reverse_power | 38 | 38 | SmartGen 16, ComAp 12, DSE 4, DEIF 3, Datakom 2, Woodward 1 |
| prot_earth_fault | 19 | 19 | SmartGen 9, ComAp 7, SICES 2, DEIF 1 |
| prot_mains_decoupling | 18 | 18 | ComAp 8, SmartGen 5, SICES 2, DEIF 2, DSE 1 |
| emergency_stop | 46 | 46 | SmartGen 28, DSE 9, ComAp 3, Datakom 3, DEIF 2, SICES 1 |
| display | 32 | 42 | SmartGen 15, DSE 8, ComAp 8, DEIF 1 |
| languages | 48 | 53 | SmartGen 24, DSE 11, ComAp 5, Woodward 4, DEIF 2, Datakom 1, SICES 1 |
| event_log | 13 | 13 | ComAp 6, DSE 5, DEIF 1, SmartGen 1 |
| io | 13 | 28 | DSE 9, SmartGen 4 |
| max_sets | 8 | 10 | ComAp 4, SICES 2, DEIF 1, Woodward 1 |
| ul | 10 | 10 | DSE 4, Datakom 2, Woodward 2, ComAp 2 |
| front_ip (đã hiện) | 43 | 43 | IP65 30, IP55 13 |

Mọi giá trị là `origin: ctl-sheet` (tờ hãng). Bool chỉ `true`. Danh sách từng giá trị: `bdk-bao-ve-de-xuat.tsv` (626 dòng: trường, hãng, model, giá trị, điều kiện, tên chuẩn đề xuất, NCC, n, số NCC, dòng nguồn).

### Cách các hãng ghi
- **ComAp**: bảng "| Overspeed | 12" (ANSI ở cột riêng), có lỗi gõ ("Overfrequaency"), hai mã cho một ý (81H / 81O, 81L / 81U), "50/50TD". Màn hình: "132 × 64 px" + "Build-in monochromatic 3.2\"" (hai dòng cho một màn).
- **DEIF**: bảng ANSI có cột ứng dụng; tên kèm chuẩn "(according to IEC 60255-127)"; có bảo vệ phía thanh cái / lưới, nguồn phụ (27DC / 59DC), var import / export (32RV / 32FV).
- **Datakom**: chữ HOA có nhãn "(alarm)" / "(load_dump)" → bảo vệ, "(warning)" → cảnh báo: EXCESS POWER, OVERLOAD, START FAIL; LOW BATTERY VOLTAGE, LOW TEMPERATURE, STOP FAIL, MAINS PHASE ORDER FAIL.
- **SmartGen** (chưa vào danh sách): manual có mục đánh số "| 2 | Over Speed" dưới đề mục "SHUTDOWN ALARM" / "TRIP AND STOP ALARM" / "TRIP ALARM" / "WARNING ALARM" (tên tách dòng: "Gen" + "Over Current"; bộ thử `sections.mjs` ra 241 "tên" shutdown cho 27 model, nhiều mảnh rác: "oil", "generator", "voltage", dòng bảng đấu dây sau mục). Màn hình "132x64 LCD with backlight"; ngôn ngữ "Chinese, English, Spanish, …".
- **Deep Sea** (chưa vào danh sách): datasheet không có danh mục (bẫy đã ghi); manual DSE7310/7320 MKII [1016] có "IEEE C37.2 - 12 Overspeed Device", "- 26 Apparatus Thermal", "- 63 Pressure Switch", "- 71 Liquid Level Switch", "- 81 Frequency Relay", "- 59 / 27 / 32 / 46 / 47 / 50 / 51 / 48 / 14" (15 tên, 2 model). Màn hình "Enhanced 4-line text display".
- **Woodward**: bảng "| Over speed / # of level | ✓" (easYgen-1400) và câu "(ANSI 12 & 14)" (3100) — không có chữ "ANSI" ở tiêu đề bảng nên chưa đọc. **SICES**: "17 – Overspeed (from contact)", "DIF.4251 | Overspeed" (mã chức năng ngõ vào, không phải danh mục bảo vệ).

## 2. Bộ trường đề xuất (không trường mới; tên chuẩn chỉ ở `web/spec-std.js`)

Khối thứ tư `["Bảo vệ, hiển thị", …]` của `CTL_SECTIONS`, thứ tự dòng:

| dòng | trường nguồn | kiểu hiện | ghi chú |
|---|---|---|---|
| Bảo vệ | `protections` + bool `prot_overcurrent`, `prot_earth_fault`, `prot_reverse_power`, `prot_mains_decoupling`, `emergency_stop` | danh sách tên chuẩn (câu 1–2), nhóm con: Động cơ · Máy phát · Hoà lưới · Thanh cái / lưới · Nguồn phụ | bool chỉ thêm tên khi danh sách chưa có cùng tên chuẩn |
| Cảnh báo | `alarms` | danh sách tên chuẩn | không trộn với bảo vệ |
| Màn hình | `display` | chữ nguyên văn, mỗi giá trị một dòng con | |
| Ngôn ngữ | `languages` | chữ nguyên văn | |
| Nhật ký sự kiện | `event_log` | số + "sự kiện" | |
| Ngõ vào / ra | `io` | "Vào số N · Ra số N · Vào tương tự N · Ra tương tự N" | `kind` → nhãn Việt, thứ tự cố định |
| Hoà tối đa | `max_sets` | số + "tổ máy", điều kiện nguyên văn sau dấu "—" | |
| Chứng nhận UL | `ul` | "Có" | |

Luật hiện giữ như #1314: trường không ghi → không dòng; bool thiếu → không "Không"; model không trường nào của khối → không vẽ khối (khối, không phải cả mục). Mục hỏng → null như `ctlOf`.

Bảng đồng nghĩa (mã ANSI của nguồn → tên chuẩn; chữ cho mục không mã), đo: 288 + 7 giá trị, 0 không xếp được:

| id | tên chuẩn | mã / chữ nguồn | model | tên nguồn gộp |
|---|---|---|---:|---|
| overspeed | Quá tốc độ | 12 | 14 | Overspeed, Over-speed |
| underspeed | Thấp tốc độ | 14 | 13 | Underspeed, Under-speed |
| undervoltage | Thấp áp | 27, 27P | 17 | Undervoltage, Under-voltage (+ IEC 60255-127) |
| overvoltage | Quá áp | 59, 59P | 16 | Overvoltage, Over-voltage (+ IEC) |
| underfrequency | Thấp tần | 81U, 81L | 17 | Underfrequency, Under-frequency (+ IEC 60255-181) |
| overfrequency | Quá tần | 81O, 81H | 17 | Overfrequency, Over-frequency, "Overfrequaency" |
| overcurrent | Quá dòng | 50, 50TD, 50P, 50V, 51, 51V, 51C | 17 | 11 tên (Fast / IDMT / Voltage-dependent / restrained / Generator…) |
| earth_fault | Chạm đất | 50G, 50N, 51N, 64 | 6 | Earth fault, Inverse time earth / neutral over-current |
| reverse_power | Công suất ngược | 32R | 15 | Reverse power |
| overload | Quá tải | 32, 32P, 32F; Datakom OVERLOAD, EXCESS POWER | 19 | 5 tên |
| current_unbalance | Lệch dòng / dòng thứ tự nghịch | 46 | 15 | Current unbalance, Unbalanced current |
| voltage_unbalance | Lệch áp / áp thứ tự nghịch | 47 | 13 | 5 tên |
| phase_sequence | Sai thứ tự pha | 47 + chữ "phase sequence" | 2 | Phase sequence error (DEIF) |
| loss_excitation | Mất kích từ / nhận công suất phản kháng | 40, 32RV | 8 | Excitation loss, Under-excitation or var import |
| over_excitation | Quá kích từ / phát công suất phản kháng | 32FV | 1 | Over-excitation or var export |
| undercurrent | Thấp dòng | 37 | 6 | Undercurrent |
| thermal | Nhiệt độ (giám sát nhiệt) | 49, 49T | 6 | Temperature (monitoring) |
| breaker_fail | Hỏng máy cắt | 50BF | 8 | Breaker failure |
| directional_oc | Quá dòng có hướng | 67 | 1 | Directional over-current |
| rocof | Tốc độ biến thiên tần số (ROCOF) | 81R | 9 | ROCOF, ROCOF df/dt |
| vector_shift | Nhảy pha (vector shift) | 78 | 7 | Vector shift |
| aux_undervoltage | Thấp áp nguồn phụ / ắc quy | 27X, 27DC; LOW BATTERY VOLTAGE | 12 | 3 tên (bảo vệ ComAp / DEIF, cảnh báo Datakom) |
| aux_overvoltage | Quá áp nguồn phụ / ắc quy | 59X, 59DC | 10 | 3 tên |
| bus_undervoltage / bus_overvoltage / bus_underfrequency / bus_overfrequency | Thấp áp / Quá áp / Thấp tần / Quá tần thanh cái / lưới | "Busbar/mains" + 27P / 59P / 81U / 81O | 2 mỗi mục | DEIF AGC150, AGC4 |
| fail_to_start / fail_to_stop | Khởi động / Dừng không thành | START FAIL / STOP FAIL | 2 / 2 | Datakom |
| low_temperature | Nhiệt độ thấp | LOW TEMPERATURE | 2 | Datakom (cảnh báo) |
| mains_phase_order | Sai thứ tự pha lưới | MAINS PHASE ORDER FAIL | 1 | Datakom DKG309 (cảnh báo) |

Bool → tên chuẩn: `prot_overcurrent` → overcurrent, `prot_earth_fault` → earth_fault, `prot_reverse_power` → reverse_power, `prot_mains_decoupling` → "Bảo vệ mất lưới khi hoà (ROCOF / vector shift)" (bool không nói là cái nào: hiện tên chung, không tách), `emergency_stop` → "Dừng khẩn". Đối chiếu (`norm.mjs`): bool / danh sách / cả hai = quá dòng 54 / 17 / 17, chạm đất 19 / 6 / 6, công suất ngược 38 / 15 / 15, mất lưới 18 / 9 / 9.

## 3. Ca mơ hồ (đề xuất)
- ANSI 47 dùng cho ba ý: lệch áp, áp thứ tự nghịch, sai thứ tự pha → theo CHỮ: "phase sequence" → Sai thứ tự pha, còn lại → Lệch áp.
- "Fast over-current (Short circuit)" (AGC-4, 50P): gộp Quá dòng; không tách "Ngắn mạch" (chỉ 1 nguồn ghi chữ đó).
- 50N / 51N "neutral over-current": gộp Chạm đất (cùng nhóm bảo vệ dòng đất / trung tính); nếu Khoa muốn chính xác hơn thì tách "Quá dòng trung tính" (1 model, AGC150).
- 32 / 32P / 32F: Quá tải; 32R riêng; 32RV / 32FV là công suất phản kháng (kích từ), không phải quá tải.
- Thanh cái / lưới (DEIF): không gộp với bảo vệ máy phát cùng mã (là đo phía khác).
- Cùng một ý ở `protections` (ComAp "Aux Battery Under Voltage" = dừng) và `alarms` (Datakom "LOW BATTERY VOLTAGE" = cảnh báo): chung tên chuẩn, KHÁC dòng (giữ phân loại của nguồn, Khoa 25/11/2026).
- `display` hai giá trị cho một màn (ComAp "132 × 64 px" + "Build-in monochromatic 3.2\""; DEIF "240 x 128 pixels" + "240 x 128 px"): hiện cả hai dòng con nguyên văn (không ghép, không bỏ).

## 4. Ước công
- **(A) Web, dữ liệu đang có — 1 phiên.** `web/spec-std.js`: khối thứ tư, `ANSI_CANON` (bảng trên), kiểu dòng "danh sách" + "io"; `ctlOf` hỗ trợ khối không có dữ liệu; `web/api/specstd.js` `MAX_FIELDS` ≥ 41 (28 + 13) — trang và API phải lên cùng lúc như #1314; mở rộng `spec-std-compare-ctl.mjs` (so mọi giá trị hiện ↔ bản chuẩn, 0 thiếu / 0 thừa), test + Playwright 1280 / 375. Cỡ phản hồi: +47.995 byte (~47 KB, `size.mjs`, rowOf slim, đo không có `ids`) trên 98.765 byte hiện nay. Bản chuẩn, bộ đọc, `spec-fields.json`: không đổi. Đổi `web/spec-std.js` → đăng lại bản chuẩn cho khớp dấu `readers`.
- **(B) Bộ đọc mở rộng — 1–2 phiên + soát tay.** `controllers-features.mjs`: mục cảnh báo SmartGen (đề mục loại + mục đánh số, ghép tên tách dòng, dừng ở đề mục kế; phân loại theo ĐỀ MỤC của nguồn: shutdown / trip and stop / trip → `protections`, warning → `alarms`, "block" → hỏi Khoa) và dòng "IEEE C37.2" DSE; Woodward "(ANSI 12 & 14)". So trước ↔ sau mọi giá trị, soát tay mọi cặp mới (như 3.092 cặp PR G). Ước: `protections` từ 19 lên ~45–50 model (trần trên theo từ khoá: quá tốc 62 model có dòng).
- **Top 30: không cần** (cả A và B): `candidates` / `modelFacts` / `check` không đọc bản chuẩn BĐK; `controllers-features.mjs` chỉ được `spec-standard.mjs`, `spec-standard-check.mjs` import. Đường `GENBID_STD_ENGINE` (mặc định tắt) chỉ đọc doc động cơ.

## 5. Dữ liệu thô theo từ khoá (trần trên, `raw.mjs`)
Số model có ít nhất một dòng tờ hãng (gắn cho chính model, không bị `skipOf` loại) khớp từ khoá EN / ANSI / 中文; cột cuối = số model trong đó bản chuẩn đã có giá trị.

| khái niệm | model có dòng | bản chuẩn đã có |
|---|---:|---|
| quá tốc / thấp tốc | 62 / 52 | protections 17 / 15 |
| áp dầu thấp / nhiệt độ cao / mức nước / mức nhiên liệu | 37 / 37 / 25 / 47 | protections 2 / 3 / 2 / 3 |
| khởi động / dừng không thành / sạc hỏng / mất tín hiệu tốc độ | 36 / 31 / 41 / 27 | 4 / 4 / 11 / 0 |
| quá áp / thấp áp / quá tần / thấp tần | 55 / 56 / 54 / 55 | 17 mỗi mục |
| quá dòng / chạm đất / công suất ngược / ROCOF-VS | 59 / 36 / 42 / 20 | bool 54 / 19 / 38 / 18 |
| quá tải / lệch dòng / lệch áp / thứ tự pha / mất kích từ / hỏng máy cắt | 43 / 26 / 31 / 38 / 23 / 10 | protections 19 / 16 / 17 / 6 / 9 / 9 |
| dừng khẩn | 52 | bool 46 |
| màn hình (LCD / TFT / px / backlit) | 76 | display 32 (nhiều dòng thô là kích thước lỗ khoét "187 × 132 mm": rác) |
| LED | 56 | — (câu hướng dẫn, không thông số) |
| ngôn ngữ | 60 | 48 |
| io số / tương tự | 77 / 44 | 13 / 7 |
| số tổ máy hoà ("up to N …") | 13 | 8 |
