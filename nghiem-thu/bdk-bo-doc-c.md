# Bộ đọc C: mục cảnh báo BĐK còn sót sau #1318 + model anh em thiếu (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** xong cả hai phần của brief. PR nháp **#1321** (nhánh `bdk-bo-doc-c` từ main `a6a01959`), đầu nhánh **`9d723a8d853a89660dc7bbcdf7b8fb104c600db4`**. Chỉ đổi `suppliers/controllers-features.mjs`, `controllers-features-loai.json`, test mới `bdk-bo-doc-c.test.mjs` và một dòng bẫy trong `suppliers/CLAUDE.md`. Không đụng `web/`, `config-bot.mjs`, `spec-fields.json`. Chưa merge.
- **So MỌI giá trị BĐK** (bản chuẩn `spec-standard.mjs --out`, 256 doc controller, so nguyên item): 3.676 → 3.754. **0 mất, 0 đổi chữ, thêm 78.** 34 giá trị (HGM9510N / 9530N ×17) chỉ đổi dòng nguồn đại diện từ SHUTDOWN sang dòng TRIP cùng chữ (đổi `src.row` và `raw`, chữ giữ nguyên). Đây là cùng kiểu đổi với 911 ↔ 1026 của #1318. Chỉ 8 doc đổi.
- Cặp `controllers-features --list`: 6.225 → 6.389 (thêm 164, 0 mất). **Đã soát tay cả 164 cặp** đối chiếu dòng nguồn (`bdk-bo-doc-c.tsv`): 119 đúng; 15 đúng vì tờ chung (cùng dòng, cùng giá trị model anh em đã có); 30 đúng nhưng nghi ngờ (29 tên chung như 282 cặp của #1318, 1 "Gen Reverse Phase" của HGM9420N SHUTDOWN, vì phần cảnh báo cùng tờ ghi "Gen Reverse Phase Sequence").
- **(1) Luật mới:** đề mục SHUTDOWN / TRIP / TRIP AND STOP có chú thích bảng CÙNG TÊN ngay dưới ("Table 13 Trip Alarms", "Table 14 Trip and Stop Alarms") thì cho số bắt đầu lớn, cho nhảy số, và cho mã mô-đun làm tên ("| 60 | AIN8" + "| Comm. Fail | …"). Mục hết ở chú thích "Table NN" kế tiếp, ở đề mục kế, hoặc ở số không tăng. `ITEM_ROW` nhận tên bắt đầu bằng "N#" ("1#ATS Fail Warn").
- **Theo nhóm thiếu sót của soát #1318:**
  - T1 (120 mục TRIP / TRIP AND STOP 1005 + 1011): đọc thêm 1005 TRIP 25 + T&S 28 cặp mỗi model và 1011 TRIP 30 + T&S 21. Phần còn lại không đọc vì là mảnh tên ("| 47 | High", "| 45 | Failure", "BAC150CAN"), hai nghĩa ("| 46 | AIN24"), hoặc tên cụt đã loại.
  - T2 (9 mục nhảy số 1011 SHUTDOWN): đọc 5 mục ("Gen Reverse Phase", "Gen Loss of Phase", "DIN16 Comm. Fail", "AIN24 Comm. Fail", "AIN16-M02 Sensor Open"). Mục 35 "Flex." là mảnh nên bỏ; "Maintenance Time 1/2/3" thiếu chữ "Due" nên loại.
  - T3 (2 mục): đọc "1#ATS Fail Warn" và "2#ATS Fail Warn" (HGM4020T).
- **13 dòng tên cụt** đã soát tay và ghi vào `controllers-features-loai.json`: "Difference High" ×3 dòng (thiếu "AIN24 Cylinder Temp."), "Ground Relay Close / Open" ×3 (thiếu "Failure"), "Maintenance Time N" ×6 (thiếu "Due"). Danh sách nằm cuối `.tsv`.
- **(2) Model anh em:** thêm `SHARED_ALARM_SHEETS`, là ngoại lệ tường minh theo NCC + số nguồn + tiêu đề nguyên văn, chỉ cho protections / alarms:
  - woodward 1003 "easYgen-3100XT / easYgen-3200XT-P1(-LT)": EASYGEN3200 nhận đúng 9 protections giống EASYGEN3100.
  - smartgen 1002 "HGM6100U SERIES (…)": HGM6110U / 6110UC / 6120U nhận "Fail To Stop" và "Low Fuel Level" (alarms).
  - Nguyên nhân gốc: `controllerSheetFacts` gắn dòng cho model nhắc gần nhất. Hàm này không sửa (config-bot). Kiểm chéo `checkCtlFeatureValues` được cho nhận theo ngoại lệ, nên ctlSheetBad vẫn bằng 0. HGM410 / HGM9610 / HGM7120N không đụng (theo brief).
- **Kiểm:** `node --test suppliers/*.test.mjs` 2.335 test: 2.333 pass, 0 fail, 2 skip. `verify.mjs` 436 bản ghi 0 lỗi. `spec-standard-check.mjs` ctlSheetChecked 2.985, ctlSheetBad 0. Test mới 5/5 pass.
- Top 30 không cần đo: không đổi `config-bot.mjs`, candidates hay modelFacts (như #1318). Sau merge cần chạy **Supplier publish** vì dấu `readers` đổi.
- Lưu ý: `suppliers/CLAUDE.md` có sửa 1 dòng bẫy (chỉ tài liệu, theo PHIEN-CON). Brief ghi chỉ đổi tệp mã; nếu không muốn sửa tài liệu thì bỏ phần này khỏi PR.

## Câu cần Khoa quyết (đề xuất kèm theo)
A. **Có áp luật "bảng có chú thích" cho cả BLOCK / SAFETY TRIP / WARNING không?** Đã đo bằng bản áp chung (không có trong PR):
   - 1005 BLOCK: +25 cặp mỗi model (HGM9510N / 9530N).
   - 1005 SAFETY TRIP + SAFETY T&S: +3 mỗi model.
   - 1011 BLOCK: +25 (HGM9420N).
   - 1011 WARNING: +6 mã mô-đun ("AIN16-M02 Comm. Fail", "AIN8 …", "BAC150CAN Comm. Fail"), vì phần đuôi hiện bị cắt ở "| 65 | AIN16-M02".
   - **Đề xuất:** làm ở PR sau, kèm soát tay ≈ 87 cặp. Đề mục đã được duyệt phân loại và luật giống hệt, chỉ cần bỏ cổng `LATE_HEAD`.
B. **EASYGEN3200 vẫn thiếu mọi trường khác của tờ** (bool: synchronising, can, usb, load_sharing…; EASYGEN3100 có 15 trường). Lý do cũng là `controllerSheetFacts`. Brief chỉ giao protections / alarms. **Đề xuất:** sửa gốc ở `controllerSheetFacts` (dòng đầu "easYgen-3100XT/3200XT-P1" chỉ nhận ra 3100) trong việc config-bot cùng HGM410 / 9610 / 7120N, kèm đo top 30.

## 1. Luật (chi tiết; mã ở `alarmSections`)
- `CAPTION` = "Table NN <chữ>". Chú thích chỉ được tính khi đứng sau đề mục, trước mục đầu tiên, và có chữ trùng đề mục (bỏ S cuối, không phân biệt hoa thường). Đề mục phải thuộc `LATE_HEAD` = SHUTDOWN / TRIP AND STOP / TRIP ALARM(S).
- Trong mục có chú thích: số chỉ cần tăng (không giới hạn 1–3). Tên viết hoa có chữ số (`CODE_NAME`: AIN8, AIN16-M02, BAC150CAN) được nhận là mục; đứng một mình thì là mảnh và bị bỏ, trừ khi dòng dưới ghép đủ tên. Chú thích "Table NN" kế tiếp (vd. "Table 16 Terminal Connection Description") kết thúc mục.
- Mục không có chú thích: luật cũ giữ nguyên (test cũ `bdk-bo-doc-b.test.mjs` pass).

## 2. Lệnh đo (script tạm ở scratchpad, không commit)
```
node suppliers/controllers-features.mjs --list before.tsv / after.tsv   # 6.225 → 6.389; comm: 0 dòng chỉ có ở trước
node suppliers/spec-standard.mjs --out std-before | std-after            # diff -rq: 8 tệp controller
cmp.mjs std-before std-after   # mọi item: key\tfid\tvalue → 0 LOST, 34 CHANGED (chỉ raw + src.row), 78 added
```

## 3. `.tsv` (`bdk-bo-doc-c.tsv`)
Cột `loai`: `cap-moi` 164 (cột `soat` là kết quả soát tay), `doi-dong-nguon` 34, `loai-ten-cut` 8 dòng (13 dòng nguồn).
