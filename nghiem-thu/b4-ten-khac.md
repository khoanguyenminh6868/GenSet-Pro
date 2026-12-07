# B4: tên bảo vệ / cảnh báo BĐK còn ở nhóm "Tên khác" (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN:** rà TOÀN BỘ bản chuẩn BĐK (dựng tại chỗ từ main 67ef74bb, 256 doc): **188 tên nguồn / 959 giá trị (682 cặp tên–model) / 32 model** đang ở "Tên khác" (SmartGen 186 tên, Deep Sea 2 tên DSE7310/7320 MKII). Chỉ **1 tên là bí danh chắc chắn của tên chuẩn đã có** → gom bằng luật (PR nháp **#1347**, nhánh `b4-ten-khac`, đầu `8294ce51`): "Gen Volt Imbalance" → Lệch áp / áp thứ tự nghịch (HGM9420LT / HGM9420N; cùng model đã có "Gen Volt Unbalance"; nguồn smartgen 1011 "| 56 | Gen Volt Imbalance" + "When … the voltage unbalanced value has exceeded the pre-set limit"). Mọi tên khác là Ý CHƯA có trong 31 tên Khoa duyệt 03/12 (chỉ đề xuất, không tự thêm) hoặc giữ nguyên văn.
- **Số liệu theo xử lý:** GOM 1 tên (2 cặp tên–model); ĐỀ XUẤT tên mới 106 tên / 423 cặp (19 ý, trong đó 8 ý đề xuất giữ tới khi HSMT đòi); GIỮ nguyên văn 81 tên / 257 cặp (ngõ vào / cảm biến lập trình 50 tên, tên có số thứ tự 15, mơ hồ 16). Danh sách từng tên: `b4-ten-khac.tsv` (tên, số model, NCC, trường, ý, xử lý, số gói HSMT, model, dòng nguồn mẫu).
- **Bằng chứng PR #1347:** (1) `spec-standard --out` main ↔ nhánh: 9.830 doc GIỐNG HỆT (chỉ dấu `readers` đổi vì `web/spec-std.js`); (2) `spec-std-compare-ctl.mjs` main ↔ nhánh: chỉ 2 model đổi, dòng "Tên khác: Gen Volt Imbalance" gộp vào dòng Cảnh báo "Lệch áp" (nguyên văn 959 → 957, dòng con 3.142 → 3.140, thiếu 0 / thừa 0, API không đổi; `b4-ten-khac/show.tsv`); (3) chạy lại `check` bước 1 (`ctl-hsmt-c/check-all.mjs`, configmatch tải 07/12 ~20:35Z, 21 gói / 24 lượt) main ↔ nhánh: **giống TỪNG BYTE, 0 lá đổi, 0 đổi hạng** (HGM9420 không ở cấu hình đã lưu nào); (4) test: suppliers 2.401 / 0 lỗi, web node 238 / 0, Playwright spec-std / spec-std-loi / spec-std-bdk / cot-thong-so-bdk 58 / 58. Không đụng `candidates` / `modelFacts` (không cần đo top 30).

## Câu cần Khoa (tên chuẩn MỚI, xếp theo số gói HSMT đòi; đề xuất kèm)
1. **Thêm 6 ý động cơ / máy phát của Q8 việc C vào màn Thông số** (tên Việt đã duyệt cho chấm HSMT ở `ctl-req.mjs` ENGINE_SRC, nhưng Q8 ghi "không đổi màn Thông số"): Áp suất dầu thấp (HSMT 336 gói; 6 tên nguồn / 36 cặp tên–model), Nhiệt độ nước làm mát / động cơ cao (320; 7 / 32), Mức nhiên liệu thấp (170; 5 / 24), Lỗi sạc ắc quy (46; 6 / 32), Mức nước làm mát thấp (28; 2 / 14), Mất pha (4; 2 / 15). Gom đúng các tên ctl-req đang gom (không thêm tên số thứ tự "High Temp. 1", tiền tố Aux, "Low Level"). **Đề xuất: CÓ** — nhóm con Động cơ (Mất pha ở Máy phát), mã DSE "(IEEE C37.2 26 / 71)" chỉ khi chính dòng nêu tên (như câu 9 ngày 03/12). Lợi: 153 cặp tên–model rời "Tên khác", màn khớp đúng chữ HSMT hay đòi nhất; dùng chung một bảng với ctl-req (bỏ bảng thứ hai).
2. **Tên mới khác** (đều SmartGen trừ ghi chú; HSMT đếm theo TỪ KHOÁ = trần trên). **Đề xuất CÓ** cho a–d, **CHƯA** cho e:
   a. "Đến hạn bảo dưỡng" — Maintenance Due / Time 1–3 Due / Time Warn / Shutdown (7 tên, 29 cặp, 24 model; HSMT ≤ 48 gói, phần lớn "đèn LED cảnh báo bảo dưỡng").
   b. "Hở mạch cảm biến" — Temp. / Oil Pressure / Fuel Level Sensor Open (Circuit), "Oil Pressure Sensor Wrong" (12 tên, 53 cặp, 24 model; HSMT "sự cố / lỗi cảm biến" ≤ 26 gói). Lưu ý: Khoa đã chốt ở việc C KHÔNG chấm "sự cố cảm biến" bằng tên này; đây chỉ là tên hiện trên màn.
   c. "Máy cắt / chuyển nguồn đóng / mở không thành" — Gen / Mains Close / Open Failure, (Breaker) Switch Fail(ure), Transfer Fail Warn, C/O Alarm, 1#/2#ATS Fail, Gen Breaker Alarm, Ground Relay Close Failure (14 tên, 30 cặp, 16 model; HSMT ≤ 12). KHÔNG gom vào "Hỏng máy cắt (ANSI 50BF)": SmartGen phát hiện theo tiếp điểm phụ sau lệnh đóng / mở (1005 "after close output the close status input is inactive"), 50BF là máy cắt không cắt được dòng sự cố.
   d. "Lỗi ECU / mất liên lạc ECU" (8 tên, 56 cặp, 21 model; HSMT ≤ 5) và "Mất tín hiệu tốc độ" — Loss of Speed Signal (3 tên, 27 cặp, 23 model; HSMT 1).
   e. Ít mẫu hoặc ít HSMT: THD cao (1 tên / 4; HSMT ≤ 12), Mức dầu bôi trơn thấp (1 / 1; ≤ 8), Hoà đồng bộ không thành (7 tên / 15, gồm "Freq. Error Too High" = lệch tần > 8 Hz khi đóng hoà; ≤ 1), Mất liên lạc mô-đun mở rộng (17 tên / 38; 0), AVR / điều tốc chạm giới hạn (2 / 4; 0), Rò khí / kích nổ máy khí (4 / 8; 0), Hệ số công suất thấp (1 / 4; 0), Nhiệt độ phòng máy cao (1 / 1; 0). **Đề xuất: GIỮ nguyên văn** tới khi HSMT đòi.
3. **Giữ nguyên văn, không hỏi lại** (Khoa đã chốt hoặc mơ hồ): "Directional Power (32)", "Frequency Relay (81)", "Bus Error" / "Volt Bus Error", "Pile Under Voltage Warn" (smartgen 1009: điện áp CỤM pin, không phải ắc quy khởi động), "Genset Failed" ("When genset frequency is 0"), "Low Level" (không nói chất gì), "High Fuel Level (71)", "MSC Mains Decoupling" (báo động NHẬN từ bộ khác qua MSC), MSC ID / Too Few Sets, Static Parallel Failure, Main Controller Failure; ngõ vào / cảm biến lập trình (Digital Input, Flexible / Config. Sensor, AIN8 / AIN24, Input Trip…); tên có số thứ tự (cảm biến lập trình, như việc C).

## 1. Cách làm
- `list.mjs`: mọi giá trị `protections` / `alarms` của 256 doc mà `protCanonAll` (web/spec-std.js main) rỗng = đúng tập "Tên khác" màn đang hiện. Không lấy mẫu.
- `concepts.mjs`: bảng TƯỜNG MINH tên nguồn → ý (regex trên trọn tên), soát tay mô tả trong manual nguồn cho các tên nghi (Gen Volt Imbalance, Close / Open Failure, Switch Fail, Bus Error, Genset Failed, Pile Under Voltage, MSC Mains Decoupling, Freq. Error Too High). 188 / 188 tên có ý.
- `hsmt.mjs`: Phân tích tải 07/12 (1.310 doc, 3.897 dòng BĐK của `ctl-hsmt-de-xuat/scan.mjs`); ý đã có id trong ctl-req đếm theo VẾ ĐỌC TRỌN của bộ đọc việc C; ý chưa có id đếm theo từ khoá trên chữ yêu cầu (trần trên; soát mẫu: "bảo dưỡng" phần lớn là "đèn LED cảnh báo bảo dưỡng"). Tệp kết quả chỉ có số gói.
- Không bí danh nào khác: đã soát mọi tên có chữ của 31 tên (over / under / unbalance / phase / breaker / power / temp…): chỉ "Imbalance" là cách viết khác của chính chữ trong bảng.

## 2. Tổng hợp theo ý (từ `b4-ten-khac.tsv`, phần cuối)
| ý | xử lý | tên nguồn | cặp tên–model | model | HSMT gói | cách đếm |
|---|---|---:|---:|---:|---:|---|
| low_oil_pressure | đề xuất (Q8) | 6 | 36 | 30 | 336 | vế đọc trọn |
| high_coolant_temp | đề xuất (Q8) | 7 | 32 | 28 | 320 | vế đọc trọn |
| low_fuel_level | đề xuất (Q8) | 5 | 24 | 23 | 170 | vế đọc trọn |
| maintenance_due | đề xuất | 7 | 29 | 24 | 48 | từ khoá |
| charge_fail | đề xuất (Q8) | 6 | 32 | 26 | 46 | vế đọc trọn |
| low_coolant_level | đề xuất (Q8) | 2 | 14 | 14 | 28 | vế đọc trọn |
| sensor_open | đề xuất | 12 | 53 | 24 | 26 | từ khoá |
| breaker_op_fail | đề xuất | 14 | 30 | 16 | 12 | từ khoá |
| thd_high | giữ (e) | 1 | 4 | 4 | 12 | từ khoá |
| voltage_unbalance | **GOM (PR #1347)** | 1 | 2 | 2 | 12 | vế đọc trọn |
| low_oil_level | giữ (e) | 1 | 1 | 1 | 8 | từ khoá |
| ecu_fault | đề xuất | 8 | 56 | 21 | 5 | từ khoá |
| loss_of_phase | đề xuất (Q8) | 2 | 15 | 15 | 4 | vế đọc trọn |
| speed_signal_loss | đề xuất | 3 | 27 | 23 | 1 | từ khoá |
| sync_fail | giữ (e) | 7 | 15 | 7 | 1 | từ khoá |
| module_comm, gas_engine, low_pf, avr_gov_limit, room_temp | giữ (e) | 25 | 55 | — | 0 | từ khoá |
| prog_input / giu_so_thu_tu / mo_ho | giữ | 81 | 257 | — | — | — |

## 3. Nếu Khoa duyệt câu 1–2
Một PR: thêm id vào `PROT_CANON` (nhóm con, regex chữ = đúng tập tên trong tsv), test `spec-std-ctl.test.mjs`, đo lại `spec-std-compare-ctl.mjs` (đo 4) + `check-all.mjs` (ctl-req dùng `protCanonAll` trước ENGINE_SRC nên id phải giữ y như ENGINE_SRC để lá chấm không đổi), đăng lại bản chuẩn (dấu `readers`). Ước 1 phiên.

## 4. Tái lập (`nghiem-thu/b4-ten-khac/`, cần `ctl-hsmt-c/` + `ctl-hsmt-de-xuat/`)
```
node ../ctl-hsmt-c/dumpall.mjs <repo main> ctlall-main.json
node list.mjs <repo main> ctlall-main.json raw.json
NODE_USE_ENV_PROXY=1 node ../ctl-hsmt-c/fetchan.mjs && node ../ctl-hsmt-de-xuat/scan.mjs analysis.json ctlrows.json
node hsmt.mjs <repo> ctlrows.json hsmt.json && node tsv.mjs raw.json hsmt.json b4-ten-khac.tsv
node showdiff.mjs <repo main> <repo nhánh> ctlall-main.json show.tsv
NODE_USE_ENV_PROXY=1 node fetchcm.mjs configmatch.json
node ../ctl-hsmt-c/check-all.mjs <repo main|nhánh> configmatch.json ctlall-main.json c.tsv c.json   # so hai tệp
```
