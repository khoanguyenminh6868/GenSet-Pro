# Soát độc lập lần 2 PR #1324 (ctl-sheet-facts, đầu 6ab8c04a) — 07/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT.** Ghi chú kèm theo: còn 6 cặp gắn nhầm nhẹ, không thuộc loại lỗi lần 1. Đó là phím bảng điều khiển, không đổi chức năng, và nhánh lần 1 cũng đã có (lần 1 không báo). Đề xuất xử lý ở câu 1 dưới đây.
- **1. 33 cặp lỗi lần 1 đã hết.** Cả 22 dòng của bảng B (HGM9610 6, HGM410 5, HGM6110U/UC 11) nay chỉ còn thuộc model có lưới (HGM9620 / HGM420 / HGM6120UC), giống main (.tsv bảng B).
  - Luật NOTE: dòng 1006:334 "Status of genset, mains, and ATS." và 1006:344 "★Mains, including as below," nay chỉ thuộc HGM9620.
- **Bảng A vẫn đúng.** Chạy `spec-standard.mjs --out` trên main `9210f6b1` và trên bản gộp thử, so cả 9.830 doc:
  - chỉ 5 doc controller đổi, **0 mất, 165 thêm, 6 đổi nguồn**;
  - cả 171 dòng trùng bảng A lần 1 ở loại, model, trường, giá trị và dòng nguồn (so bằng máy).
- **2. Mức dòng, soát TOÀN BỘ** (mọi (NCC, n, dòng, model) của 436 tệp `cn/`): 92.802 → 95.872 cặp, **74 mất / 3.144 thêm**, khớp số của phiên làm. Mỗi cặp có một dòng đánh giá trong .tsv (bảng C).
  - 74 cặp mất đều về đúng model:
    - 1006: 592–616, mục 5.6.2 HGM9610;
    - 1007: mục 5.1 HGM7120N, câu nối "HGM7110N, especially …", mục lục;
    - 1002: 243–248, thân mục "2) HGM6110UC".
  - 3.144 cặp thêm. Tôi đọc từng dòng theo tờ: 1001 HGM6100N, 1002 HGM6100U, 1006 HGM9600, 1007 HGM7100N, 1010 HGM400, dse/1002, woodward 1001 / 1002 / 1003.
    - 2.273 cặp là dòng chung của tờ, trước bị khoá vào một model vì mục không bao giờ đóng: bảo vệ, thông số, phím, J1939, lắp đặt.
    - 74 cặp đúng mục model: 5.1 HGM7120N, 5.6.2 HGM9610, mục "2) HGM6110UC", phím Mains Close/Open / Open / C/O.
    - 4 cặp theo luật cũ "dòng nêu model thuộc model đó": "HGM9610)", "HGM9620)", "HGM6110N series …". Xem mục Còn lại.
    - 787 cặp là dòng chung có chữ mains / ATS / J1939 (bước 3 chung của trình tự dừng, menu, bảng sự cố, mục 13 nối J1939 của HGM6100N). Lần 1 đã chấp nhận cùng loại này, và main vốn đã gắn những dòng cùng loại cho bản không lưới / không CAN.
    - **6 cặp gắn nhầm nhẹ:**
      - 1006:293–296 "| Close | Control close breaker in manual mode (unavailable for HGM9620)" nay gắn thêm cho HGM9620;
      - 1007:196 và 1007:198, phím "Close" / "Open" (only suit for HGM7110N), nay gắn thêm cho HGM7120N.
      - Nguyên nhân: đuôi "(unavailable for X)" / "(only suit for X)" nằm ở dòng sau và không được xử lý. Trước PR, các dòng này đúng chỉ nhờ mục không bao giờ đóng.
      - Ảnh hưởng: không vào bản chuẩn, không phải AMF. Cả hai model đều đóng/cắt được aptomat bằng phím khác (Gen/Mains Close/Open, C/O).
  - Luật mới không gây gắn nhầm kiểu khác:
    - luật mục đánh số (a) chỉ tác động các mục "1) / a) MODEL:" của SmartGen;
    - luật "| c) |" (b) đưa c)–h) của 1007 về chung;
    - luật NOTE (c) chỉ tác động 2 dòng của 1006;
    - ngoài 13 bảng nhiều model đã nêu, không bảng nào đổi.
- **3. Gộp thử với origin/main mới nhất** `9210f6b1` (đã có #1319, #1326, #1334, #1327): **không xung đột.**
  - `node --test suppliers/*.test.mjs`: 2.377 test, 2.375 pass / **0 fail** / 2 skip;
  - `ctl-sheet-facts.test.mjs`: 10/10;
  - `bot/test`: 184/184;
  - `web/test/*.test.mjs`: 238/238;
  - `verify.mjs`: 436 bản ghi, 0 lỗi; one-source 0 lỗi;
  - `spec-standard-check`: ctlSheetChecked 3.322, ctlSheetBad 0;
  - CI của PR tại `6ab8c04a`: suppliers success, server success.
  - Không chạy Playwright web (PR không đụng web).
- Chưa đo top 30. Việc này do phiên khác làm.

## Câu cần Khoa quyết
1. **6 cặp phím gắn nhầm nhẹ** (1006:293–296 → HGM9620; 1007:196, 198 → HGM7120N). Lựa chọn:
   - (A) Merge #1324 như hiện tại, mở việc nhỏ sau: dòng "(unavailable for X)" / "(only suit for X)" bỏ X khỏi dòng phím ngay trước (cùng kiểu luật NOTE).
   - (B) Sửa trong #1324 trước khi merge.
   - **Đề xuất: (A).** Các dòng này không đổi chức năng nào của bộ điều khiển và không vào bản chuẩn. Nhánh lần 1 đã có chúng. Sửa ngay thì phải đo lại toàn bộ.

## Chi tiết
### Cách đo (script tạm ở scratchpad, không commit)
- Worktree:
  - `wt-main` = origin/main `9210f6b1`;
  - `wt-merge` = `9210f6b1` + merge `origin/ctl-sheet-facts` (`6ab8c04a`), merge tự động;
  - `wt-old` = `d9b8da10` (nhánh lúc soát lần 1).
- `pairs.mjs`: gọi `controllerSheetFacts` cho mọi bảng của mọi tệp `suppliers/cn/*.json`, ghi (NCC, n, bảng, dòng, model), rồi `comm` main ↔ gộp. Dòng là chỉ số 0 của `rows`, cùng cách đánh số của lần 1: 1006:334 = "Status of genset, mains, and ATS.".
- `view.mjs`: in từng tờ, cột model main | gộp, để đọc tay mọi dòng đổi.
- `cmpstd.py`: so từng (trường, giá trị) và `src` của mọi doc `--out`. So với cột A của `soat-1324.tsv` sau khi chuẩn hoá tên model ("DSE6120 MKIII" ↔ "DSE6120MKIII", "easYgen-3200" ↔ "EASYGEN3200").

### Các dòng có chữ mains / ATS nay thuộc cả bản không lưới (dòng chung, không tính lỗi)
- 1006:
  - 532–534, bước 3 chung của trình tự dừng ("After transfer rest time, close mains relay is energized");
  - 350–352, 378–381 (chú thích công suất), 415, 430 (menu), 554 (ghi chú ATS chế độ tay).
- 1010: 240–243 (bước 3 chung), 1275–1277 (bảng sự cố ATS).
- 1002: 221–223 (bước 3 chung).
- 1007: 85–91, 101–104, 114–115, 128–130 (danh sách tính năng chung có cột Mains), 225–226 (chú thích đèn), 267–269 (bước c chung). Các dòng này trước đã thuộc HGM7110N; nay HGM7120N (có lưới) nhận thêm, nên đúng.
- 1001: mục 13 "CONNECTIONS OF CONTROLLER WITH J1939 ENGINE" (1236–1474) nay thuộc cả HGM6110NC / 6120N / 6120NC (không cổng CAN). Main đã gắn các dòng J1939 chung (117, 119, 367, 418) cho các bản này, nên không đổi chất. Các dòng này trước chỉ thuộc HGM6110N, cũng là bản không CAN.

### Còn lại, giữ như báo cáo phiên làm (không tính lỗi PR)
- 1006:291 "HGM9610)" và 1006:297 "HGM9620)", dạng phủ định, gắn chính model đó.
- 1006:292 "Mains Close/Open" vẫn thuộc HGM9610 như main.
- 1001:1206, 1223 "HGM6110N series controller …" chỉ gắn HGM6110N. Đây là gắn thiếu, không phải gắn nhầm.
- HGM6110U / HGM6120U (bản không C) không nhận các mục "1) HGM6120UC" / "2) HGM6110UC". Đây là câu 2 của báo cáo phiên làm, đã đề xuất giữ.

### Bảng trong `soat-1324-lan2.tsv`
- A: 171 dòng bản chuẩn.
- B: 22 dòng lỗi lần 1, kèm trạng thái hiện tại.
- C: 3.218 cặp đổi mức dòng (74 mất + 3.144 thêm), mỗi cặp có đánh giá. 6 dòng có chữ "NHẦM NHẸ".
