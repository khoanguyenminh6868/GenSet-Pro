# Bộ đọc B: mục cảnh báo có đề mục loại của manual BĐK → protections / alarms (03/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** đã làm bộ đọc B theo 10 câu Khoa duyệt 03/12/2026 (`suppliers/controllers-features.mjs` `alarmSections`). PR nháp **#1318** nhánh `bdk-bo-doc-b`, đầu nhánh `54fbb746f79d21125cb0c37bc60dd2a42a77bd59`. Không đổi `spec-fields.json`, `config-bot.mjs`, `web/`.
- **So trước ↔ sau MỌI giá trị BĐK của bản chuẩn** (256 doc, main e0ba3716 ↔ nhánh, không lấy mẫu): 2.337 → 3.673 giá trị; **0 giá trị mất, 0 đổi**; thêm 661 `protections` + 675 `alarms`; mọi trường khác giữ nguyên (bool `prot_*`, `emergency_stop`, display…).
- **`protections`: 19 → 48 model (288 → 949 giá trị). `alarms`: 2 → 27 model (7 → 682).** Model mới có protections (29): SmartGen 26 (HGM4020T, HGM420, HGM6110/6120 N/NC/CAN/U/UC, HGM7110N, HGM7210/7220(+CAN), HGM9310/9320, HGM9420N, HGM9510/9510N/9520/9530/9530N, HGM9620), DSE7310MKII, DSE7320MKII, EASYGEN3100.
- Luật (theo đề mục nguồn, không tự phân loại): SmartGen SHUTDOWN / TRIP AND STOP / TRIP ALARM(S) → protections, WARNING ALARM(S) và "WARNINGS"/"WARNING" (đề mục cảnh báo viết hoa, cùng nghĩa) → alarms; DSE "7.4 ELECTRICAL TRIP ALARMS" / "7.5 SHUTDOWN ALARMS" → protections, "7.3 WARNING ALARMS" → alarms (cùng luật đề mục); Woodward dòng "Tên (ANSI NN)" dưới "Engine-Control/Protection" / "Generator Protection" → protections. Giá trị = chữ nguồn (SmartGen tên mục; DSE "chữ thiết bị (IEEE C37.2 NN)"; Woodward "Tên (ANSI NN)").
- DSE 26 / 63 / 71: chỉ nhận khi CHÍNH dòng nêu tên bảo vệ động cơ → 5 dòng ("High Coolant Temperature (IEEE C37.2 26)" ×3, "High / Low Fuel Level (IEEE C37.2 71)"); "63 Pressure Switch" (2 dòng) không nêu tên trên dòng → không nhận. Mã 5 / 48 không là bảo vệ → không nhận.
- **Soát tay MỌI cặp** (`bdk-bo-doc-b.tsv`, 1.505 dòng): 1.494 cặp (model, trường, giá trị, dòng nguồn) mới = 908 mục nguồn khác nhau; **1.212 đúng, 282 "nghi ngờ" (giữ, cần web (A) quyết có hiện), 11 mục LOẠI** (ghép sai / tên cụt) đã ghi vào `controllers-features-loai.json`.
- Test: thêm `suppliers/bdk-bo-doc-b.test.mjs` (5 test: đề mục, ghép tên, DSE IEEE, Woodward, dữ liệu thật). `node --test suppliers/*.test.mjs` 2.315 pass / 0 fail; `verify.mjs` 0 lỗi; `spec-standard-check.mjs` ctlSheetChecked 2.904, ctlSheetBad 0 (mọi giá trị mới đọc lại đúng từ dòng nguồn).
- **Bản chuẩn đổi dấu `readers`** (`controllers-features.mjs` + `controllers-features-loai.json` nằm trong danh sách tệp bộ đọc của `web/spec-std.js`): **sau merge cần chạy Supplier publish** để đăng lại bản chuẩn.
- **Top 30: không cần đo** — kiểm bằng grep: `controllers-features` chỉ được import bởi `suppliers/spec-standard.mjs`, `suppliers/spec-standard-check.mjs` (+ test `controllers-features.test.mjs`, `bdk-bo-doc-b.test.mjs`); `web/spec-std.js` và `spec-readers.test.mjs` chỉ liệt kê TÊN tệp để tính dấu readers. `config-bot.mjs` / candidates / modelFacts không import (grep toàn repo `*.mjs` / `*.js`).

## Câu cần Khoa quyết (đề xuất kèm theo)
1. **Đề mục loại khác (chưa đọc, đúng brief):** "BLOCK ALARMS" (HGM9510N/9530N 1005, HGM9420N 1011: "only issues warning and the genset does not shut down"), "SAFETY TRIP ALARMS" / "SAFETY TRIP AND STOP ALARMS" (1005: "open breaker after soft unloading but not stop" / "… genset stops after cooling"), "GSM / SMS SHORT MESSAGE ALARM" (1006, 1008, 1011, 1012: chức năng nhắn tin). **Đề xuất:** BLOCK → alarms, SAFETY TRIP (AND STOP) → protections, GSM/SMS → không đọc. Lưu ý: bản PDF hai mục BLOCK / SAFETY gần như mất hết dòng tên (chỉ còn mô tả), nên dù duyệt cũng thêm rất ít.
2. **Woodward phía lưới** ("Mains Protection (Generator Decoupling)": Phase shift (ANSI 78), Phase Sequence (ANSI 47), Over/under frequency (ANSI 81O/U)): chưa đọc vì tên trên dòng không nói là phía lưới. **Đề xuất:** đọc, giá trị kèm chữ đề mục nguồn ("Mains Protection: Phase shift (ANSI 78)").
3. **Model anh em không nhận mục** (HGM410, HGM9610, HGM7120N): `controllerSheetFacts` (config-bot.mjs) gắn dòng mục cảnh báo cho model nhắc gần nhất (HGM420 / HGM9620 / HGM7110N). Sửa là đổi config-bot.mjs → chạm Gợi ý cấu hình, phải đo top 30. **Đề xuất:** để nguyên đợt này, mở việc riêng nếu Khoa muốn.
4. **282 giá trị "nghi ngờ" tên chung** (Digital Input, Input Shutdown, Maintenance Due, ECU Warn, MSC Too Few Sets, GSM Comm. Fail, Switch Fail Warn, Fail to Sync, Gen Breaker Alarm…): nguồn xếp vào đề mục shutdown / warning nên bộ đọc giữ. **Đề xuất:** giữ trong bản chuẩn; phiên web (A) quyết không hiện / gom vào "Khác".

## 1. Số liệu (lệnh ở mục 5)
| | trước (main e0ba3716) | sau (nhánh) |
|---|---:|---:|
| giá trị BĐK của bản chuẩn (256 doc) | 2.337 | 3.673 (+1.336, 0 mất, 0 đổi) |
| `protections` model / giá trị | 19 / 288 | 48 / 949 |
| `alarms` model / giá trị | 2 / 7 | 27 / 682 |
| cặp `--list` của controllers-features (mọi trường) | 4.726 | 6.220 (+1.494 protections / alarms, 0 mất) |

Theo hãng (model có protections sau): ComAp 14, SmartGen 26, DEIF 4 (giữ), Datakom 2, Deep Sea 2, Woodward 1. Alarms: SmartGen 23, Deep Sea 2, Datakom 2.
Model nhiều dòng nhất: HGM9510N / HGM9530N 54 protections + 64 alarms (manual 1005 ghi 67 mục shutdown, 65 mục warning).

## 2. Bộ đọc (tóm tắt luật, chi tiết + bẫy ở `suppliers/CLAUDE.md`)
- **Đề mục**: cả dòng VIẾT HOA, không phải mục lục (".....") — "Common Alarm", "Shutdown" của bảng ngõ ra không phải đề mục. Hết mục ở đề mục kế ("| 6 | CONNECTIONS", "6.3 …", số mục không tăng 1–3, tên viết hoa).
- **SmartGen mục đánh số** "| n | Tên": số tăng 1–3 bắt đầu ≤ 3 (bảng đấu dây sau đề mục bị loại). **Ghép tên tách dòng**: dòng tên ngay sau số mục ("| 10 | Oil Pressure" + "| Sensor | When …" + "| Open | warning …" → "Oil Pressure Sensor Open"); dòng có mô tả chạy tiếp câu ("| Failure | the pre-set value" → "Charge Alternator Failure"); đầu tên ở dòng trên số mục khi tên mục sau là mảnh ("| Negative Sequence | When …" + "| 35 | Current"; "| AIN24 | Cylinder" + "| Temp. | When …" + "| 55 | High"). Ca hai nghĩa → bỏ cả hai mục; mảnh ("| 2 | Current", "Flexible Sensor 2", tên lặp chữ) → bỏ.
- **DSE**: dòng "IEEE (C)37.2 – NN chữ thiết bị" trong đề mục loại; giá trị là chữ thiết bị của CHÍNH dòng (tên cảnh báo ở dòng trên hay lệch mã: "Gen Under Frequency" đứng trên "27 AC Undervoltage"). "50 Instantaneous" (tên cụt, "Overcurrent Relay" ở dòng sau) không đọc.
- **Woodward**: dòng trọn "Tên (ANSI NN)" (ô đầu là ký tự U+F0B7); dòng cụt ("Directional power (ANSI 32) and reverse" + "| power (ANSI | 32R)", "Rate of change of frequency (ANSI 81" + "ROCOF)"), "(40Q)" không chữ ANSI, mã 55 / 25 → không đọc. Nhận 6 giá trị cho EASYGEN3100.
- Mỗi giá trị có `raw` = các dòng nguồn từ `src.row` tới `src.rowEnd` (tên tách dòng) và đọc lại được bằng `valuesAt` (kiểm chéo `checkCtlFeatureValues` 0 lỗi).

## 3. 11 mục LOẠI (soát tay, ghi `controllers-features-loai.json`)
| NCC n | mục | bộ đọc ra | lý do |
|---|---|---|---|
| smartgen 1001 | 24 | Over Speed Shutdown Input Alarm | không chắc tên ("Over Speed Shutdown Input" + cột mô tả?) |
| smartgen 1010 | 11 | Gen Frequency | mất Over / Under |
| smartgen 1010 | 24 | Low Fuel Level Maintenance | ghép nhầm đầu tên mục 25 |
| smartgen 1013 | 11 | Battery Voltage (alarms) | chữ "Over" nằm trong dòng mô tả |
| smartgen 1013 | 18 | Gen Sequence Wrong (alarms) | mất "Phase" |
| smartgen 1013 | 4 | Loss Signal | dòng "| of | Speed |" không đọc được |
| smartgen 1012 | 8 | Genset Voltage | mất "Under" |
| smartgen 1005 | 56 | Difference High | mất "AIN24 Cylinder Temp." |
| smartgen 1005 | 67 | Ground Failure | mất "Relay Close" |
| smartgen 1005 | 65 | Ground Relay Open (alarms) | mất "Failure" |
| smartgen 1006 | 18 | Gen Phase Sequence (alarms) | "Wrong" ở dòng riêng sau mô tả |

## 4. Ca nghi ngờ còn giữ (cột `soat` của .tsv)
- 282 cặp tên chung (câu 4 ở trên). "Over Voltage Wan" (HGM7200, lỗi gõ nguồn, giữ nguyên văn). "Gen. Reverse Phase" (HGM7100N, có thể thiếu "Sequence"). DSE "Frequency Relay (IEEE C37.2 81)" không nói quá / thấp. "Low Level …" không nói mức gì.
- HGM9510 có hai manual (1003, 1014) ra cùng danh sách: gộp theo giá trị như cũ.
- Bản HGM6100U (1002) và HGM400 (1010) vỡ bố cục nặng: nhiều mục bị bỏ vì hai nghĩa (HGM6110U/6120U chỉ 9 giá trị; HGM420 19).

## 5. Lệnh đo (gốc repo; R0 = checkout main e0ba3716, R1 = worktree nhánh; script tạm không commit)
```
node suppliers/controllers-features.mjs --list before.tsv   # ở R0: 4.726 dòng; ở R1: 6.220
dumpall.mjs <repo> <out.tsv>    # mọi giá trị của mọi doc controller (standardOf) → diff R0 ↔ R1
review.mjs  <repo> before.tsv new.tsv   # mọi cặp protections / alarms mới + dòng nguồn
node suppliers/spec-standard-check.mjs   # ctlSheetChecked 2904, ctlSheetBad 0
grep -rln "controllers-features" --include=*.mjs --include=*.js .
```
