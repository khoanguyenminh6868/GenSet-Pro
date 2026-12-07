# ctl-sheet-facts: controllerSheetFacts gắn dòng tờ BĐK đúng model (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** đã sửa gốc ở `controllerSheetFacts` + `ctlNames` (`suppliers/config-bot.mjs`), theo duyệt của Khoa ngày 07/12. PR nháp **#1324**, nhánh `ctl-sheet-facts` (từ main `a6a01959`), đầu nhánh **`6ab8c04a3e06449c0e357d32247d6b808533d3cf`** (đã gộp main `e1c2d0ba`: #1326 bộ đọc D, #1322, #1320, #1323, #1325, #1331; không xung đột). Chưa merge.
  - **Sửa theo soát #1324 (`nghiem-thu/soat-1324.md`, bảng B):**
    - Ba luật mới trong `controllerSheetFacts`:
      - (a) Mục đánh số có nhãn model ("1) HGM420: …", "| 1. | HGM9620: …", "| 1) | HGM6120UC, …") giữ model đó cho các dòng sau, dù dòng mở đầu bằng chữ hoa hay dấu ngoặc kép. Phạm vi kết thúc ở mục kế hoặc tiêu đề kế.
      - (b) Dòng mở đầu bằng ký hiệu mục ("| c) | …") không bị coi là dòng nối của dòng trước.
      - (c) "NOTE: HGM9610 has no … / has no this page." bỏ HGM9610 khỏi dòng ngay trước.
    - **Cả 33 cặp (22 dòng) của bảng B đã hết.** Test `ctl-sheet-facts.test.mjs` kiểm từng dòng.
    - So với nhánh trước khi sửa: 69 cặp bỏ, đều là dòng lưới hoặc dòng của mục model khác. 20 cặp thêm cho HGM7120N (1007: 236–251, 267, 296–298), đều là các bước chung c)–g) của trình tự. Trước đó các bước này chỉ thuộc HGM7110N vì "c)" viết chữ thường nên bị coi là dòng nối; lỗi này có sẵn ở main.
  - **So TOÀN BỘ main `e1c2d0ba` ↔ nhánh `6ab8c04a`:**
    - Bản chuẩn BĐK (mọi doc controller): **0 mất, 165 thêm, 6 đổi nguồn.** 165/165 trùng model anh em. Cả 171 mục (thêm + đổi nguồn) giống hệt bảng A của bản soát (loại, model, trường, giá trị, dòng nguồn).
    - Mức dòng: 92.732 → 95.802 cặp, 74 mất / 3.144 thêm. 74 cặp mất đều là dòng về đúng model:
      - HGM9620: 25, mục 5.6.2 của HGM9610;
      - HGM7110N: 41, gồm mục 5.1 của HGM7120N và mục "a) HGM7120N";
      - HGM7120N: 2, mục lục;
      - HGM6120UC: 6, mục "2) HGM6110UC".
    - Test toàn bộ `suppliers`: 2.366 pass / 0 fail. Test mới 10/10. `verify.mjs` 0 lỗi. ctlSheetChecked 3.322, ctlSheetBad 0.
  - **Lần đo trước, so với `dea3adde`:** bản chuẩn 0 mất, thêm 165 (EASYGEN3200 14 trường ngoài 9 protections #1321 đã cho, HGM9610 62, HGM7120N 65, HGM410 19, DSE6120 MKIII 5; alarms HGM6100U nay #1321 đã có), đổi nguồn 6; 165/165 trùng model anh em. Test toàn bộ 2.341 pass / 0 fail. Một test của #1321 (`bdk-bo-doc-c.test.mjs`: "EASYGEN3200 chỉ có protections") ghi giới hạn cũ mà việc này sửa: đổi thành "cùng bộ trường như EASYGEN3100". Số liệu bên dưới là so với `a6a01959`.
- **Gốc lỗi:** dòng nào bắt đầu bằng mã model là mở một "mục" riêng của model đó, và mục này **không bao giờ đóng**:
  - "HGM9620)" (đuôi của "(unavailable for HGM9620)") mở mục HGM9620 từ dòng 297 tới dòng 797, nên HGM9610 mất 458 dòng, trong đó có cả mục cảnh báo và mục dừng máy.
  - "HGM7110N, especially …" (nửa sau câu mô tả HGM7120N) khiến HGM7120N mất 413 dòng.
  - "HGM420 Panel Indicators" khiến HGM410 mất 296 dòng.
  - "easYgen-3100XT/3200XT-P1" chỉ được nhận ra là 3100, nên EASYGEN3200 có đúng 1 dòng.
  - Tiêu đề "DSE6110 MKIII Auto Start" + "& DSE6120" bị cắt làm hai dòng, nên DSE6120 MKIII mất 55 dòng thông số.
- **Luật mới:**
  - (1) `ctlNames` tách đủ các model trong "easYgen-3100XT/3200XT", "easYgen-1700/-1800".
  - (2) Tiêu đề đánh số của manual (số + chữ HOA) đóng mục của một model. Tiêu đề đánh số có nêu model mở mục của model đó tới tiêu đề cùng cấp hoặc cao cấp hơn.
  - (3) "MODEL)" và "MODEL series …" không mở mục. "MODEL, …" mà nối câu dở của dòng một model khác thì theo dòng đó.
  - (4) Tiêu đề bị cắt làm hai dòng, dòng sau bắt đầu bằng "&", là của model ở cả hai dòng.
- **So trước ↔ sau trên MỌI bản ghi** (86 bảng của 7 NCC hãng BĐK, không lấy mẫu):
  - Cặp (NCC, n, dòng, model): 92.732 → 95.851. Có 61 cặp mất, cả 61 là dòng chuyển về đúng model (bảng B trong .tsv). Có 3.180 cặp thêm.
  - Chỉ 13 bảng nhiều model đổi. Mọi tờ một model, ComAp, DEIF, Datakom, SICES, cùng 9 tờ DSE nhiều model (7310/7320, 7410/7420, 6010/20, 4610/20, 7210/20, 8610…) giữ nguyên từng cặp.
- **Bản chuẩn BĐK** (`spec-standard.mjs --out`, 256 doc controller, so từng giá trị):
  - 3.676 giá trị → 3.856. **0 mất.** 180 giá trị thêm, 6 giá trị chỉ đổi dòng nguồn đại diện (cùng giá trị).
  - Thêm theo model: EASYGEN3200 23 (cũ 0 trường; nay đủ 15 trường như 3100, cộng 9 protections), HGM9610 62, HGM7120N 65, HGM410 19, DSE6120 MKIII 5 (can, io ×2, kích thước, nhiệt độ), HGM6110U / 6110UC / 6120U 2 mỗi model (alarms "Fail To Stop", "Low Fuel Level").
  - **Cả 180 giá trị thêm đều trùng giá trị model anh em cùng tờ đã có** (kiểm bằng máy: 180/180). HGM9610 không nhận giá trị nào về lưới.
- `controllers-features --list`: 6.225 → 6.621 cặp, 0 mất.
- **Kiểm:** `node --test suppliers/*.test.mjs` 2.335 pass / 0 fail / 2 skip (main: 2.328 / 0). Test mới `suppliers/ctl-sheet-facts.test.mjs` 8/8. `verify.mjs` 436 bản ghi, 0 lỗi. `spec-standard-check` ctlSheetChecked 3.087, ctlSheetBad 0.
- **CẦN ĐO TOP 30** (đổi config-bot / `modelFacts`). Các đường đọc được liệt kê ở mục 2. Sau khi merge cần chạy Supplier publish (bản chuẩn đổi).

## Câu cần Khoa quyết (đề xuất kèm theo)
1. **Tờ DSE hai cột vỡ** (DSE6010/20 MKII n1007, DSE4610/20 n1009, DSE7210/20 n1011; PR này không đổi):
   - Một dòng nhãn kiểu "| DSE6010 MKII | 40 mA at 12 V" mở mục tới cuối tờ. Vì vậy model 6010 / 4610 / 7210 nhận riêng 77 / 64 / 65 dòng, phần lớn là "KEY FEATURES" chung của cả hai model.
   - Hệ quả: DSE6020 MKII / DSE4620 / DSE7220 thiếu các chức năng đó. Đồng thời dòng "MAINS (UTILITY) … ONLY" bị gắn cho model không có lưới.
   - **Đề xuất:** làm việc riêng. Đề mục chữ HOA không đánh số ("MAXIMUM STANDBY CURRENT", "OUTPUTS") đóng mục, kèm soát tay từng dòng, vì hai cột lẫn nhau nên luật nào cũng chỉ gần đúng.
2. **HGM6100U "HGM6110UC/6120UC is taken as an example":** dòng ghi tên bản UC vẫn chỉ gắn cho UC. PR #1321 (`SHARED_ALARM_SHEETS`) đã lo phần alarms. **Đề xuất:** giữ như hiện tại.
3. **Quan hệ với PR #1321:** ngoại lệ woodward 1003 của #1321 trở nên thừa sau PR này (cùng giá trị, khử trùng theo giá trị). #1321 đã merge; nhánh này đã gộp main và sửa test của #1321 như trên. **Đề xuất:** bỏ ngoại lệ woodward ở một PR dọn sau.

## 1. Luật (mã: `numHead`, `carried`, nhánh đề mục trong `controllerSheetFacts`)
- `numHead`: dòng (bỏ dấu "|") có dạng `số[.số…] CHỮ HOA…`, không có chữ thường, chữ đầu gồm ≥2 chữ cái, tổng ≥4 chữ cái. Dạng dính như "4.3AUTOMATIC" chỉ nhận khi số có dấu chấm. Không nhận dòng bảng ("| 42 | Mains Voltage L2", "| 60 | AIN8") hay giá trị ("15 V - 333 V AC (L-N)"). Bản thử đầu nhận nhầm dòng giá trị này và làm đổi cả khối DSE7210/20, nên đã siết lại; bản cuối không đổi gì ở DSE7210/20.
- Mục mở bởi đề mục không đánh số (`level` 0) đóng ở tiêu đề đánh số kế tiếp. Mục mở bởi tiêu đề đánh số cấp L đóng ở tiêu đề cấp ≤ L. Dòng nêu đủ model của tờ, "Common", "Specifications" vẫn trả phạm vi về mọi model như cũ.
- `carried`: dòng bắt đầu "MODEL," được tính là nối câu (không mở mục) chỉ khi đủ ba điều kiện: dòng trước dừng giữa câu (kết thúc bằng chữ thường), dòng trước thuộc một phần model của tờ, và không có dấu ":" đầu. Ví dụ "HGM7110N, especially suitable …" sau "HGM7120N: … based on". Hai ca vẫn mở mục như cũ: "HGM9610, used for single automation …" (sau một đề mục) và cột đôi Woodward "| easYgen-1800, advanced AMF controller …".

## 2. Đường của Gợi ý cấu hình đọc `controllerSheetFacts` (qua `modelFacts` → khoá `controller:<model>`, `factsFor(facts, "controller", m)`)
- `candidates` (config-bot.mjs ~2276): +40 điểm "bộ điều khiển có datasheet hãng". Chỉ xét có / không. Không model nào đổi từ không sang có (EASYGEN3200 trước đã có 1 dòng), nên điểm không đổi.
- Prompt agent (~2815–2930):
  - danh sách BĐK có datasheet (`hasSheet`, `MAX_CTL` đếm theo tờ);
  - `sheetMd`: 15 dòng đầu vào catalog.md, mọi dòng vào controllers.md (**nội dung đổi**);
  - `makerOnes` (bdk-amf);
  - `ctlLookupMd` (tra cứu chức năng HSMT × datasheet);
  - `lowestCtlMd` / `CM.bestPair` / `CM.compatModules` (mô-đun truyền thông từ dòng tờ).
- `check`:
  - `ctlLineFor` (~3520, gợi ý dòng "CÓ THỂ TRA ĐƯỢC");
  - phương án BĐK khác `tryAlt` (~3570–3580);
  - chọn BĐK thay / bản hai (~3727–3732, `ctlKeysOf` ~3976);
  - `CM.commWords` / `CM.ctlOptions` (~4167–4190);
  - khớp chữ nguồn (~4258).
- Không đọc: `CM.ctlKinds` (đọc thẳng specTables). `controllers-features.mjs` (bản chuẩn) có đọc, kết quả đã đo ở trên.

## 3. Còn lại (không đổi ở PR này)
- Dòng có tên model ở dạng phủ định ("(HGM9610 without)", "HGM9610)" của "(unavailable for HGM9610)") vẫn gắn cho chính model đó. Đây là luật cũ, dòng nêu model thì thuộc model đó.
- Dòng nối của mục đánh số theo model mà mở đầu bằng chữ hoa (HGM6100U "“Start Delay” begins." sau "1) HGM6120UC: …") nay thuộc mọi model. Trước đây chúng thuộc model của mục không đóng. Nội dung chung nên không sai.
- `mentionsOf` (controllers-features.mjs) chưa tách "easYgen-3100XT/3200XT". Hai dòng có dạng này không cho trường nào nên không ảnh hưởng. PR không sửa tệp đó vì #1321 đang sửa.

## 4. Lệnh đo (script tạm ở scratchpad, không commit)
```
rows.mjs <repo> out.tsv        # mọi (ncc, n, dòng, model) của controllerSheetFacts → comm trước/sau (bảng B, C của .tsv)
node suppliers/controllers-features.mjs --list cf.tsv    # 6.225 → 6.621
node suppliers/spec-standard.mjs --out std-<x>; cmpstd.mjs std-base std-after   # added 180, lost 0, changed 6
sib.mjs std-after diff.tsv     # 180/180 giá trị thêm trùng model anh em
node --test suppliers/*.test.mjs; node suppliers/verify.mjs; node suppliers/spec-standard-check.mjs
```
