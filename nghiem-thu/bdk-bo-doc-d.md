# Bộ đọc D: bảng có chú thích cho BLOCK / SAFETY / WARNING, HGM9420LT, GC315 gốc, GC400 (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** xong (1) và (2). (3) GC400 tìm được datasheet chính hãng nhưng chưa tải được: proxy cloud chặn meccalte.com.
- **PR nháp #1326** (nhánh `bdk-bo-doc-d`, gốc main `dea3adde`), đầu nhánh **`64a59642e94a031a0dd449a408568e77407e4f29`**. Chưa merge. Chỉ đổi `controllers-features.mjs`, `controllers-features-loai.json`, test mới `bdk-bo-doc-d.test.mjs` và 2 test của bộ đọc C.
- **So MỌI giá trị BĐK** (bản chuẩn `spec-standard.mjs --out`, 9.830 doc, so nguyên item theo trường + giá trị + điều kiện): 3.754 → 3.926. **0 mất, 0 đổi chữ, thêm 172** (HGM9420LT 139, GC315 15, HGM9420N 8, HGM9510N 5, HGM9530N 5). Doc không phải controller: 0 đổi.
- **6 giá trị chỉ đổi dòng nguồn đại diện**, chữ giữ nguyên. Bản chuẩn lấy nguồn đầu tiên của giá trị, và mục mới đứng trước:
  - HGM9420N "Flex. Sensor 1 Open / High": WARNING 877 / 879 (hai dòng) → BLOCK 1061 / 1063.
  - HGM9510N / 9530N "MSC Too Few Sets": 940 → 889 (SAFETY TRIP).
  - HGM9510N / 9530N "AIN24 Comm. Failure": 947 → 918 (SAFETY T&S).
- Cặp `controllers-features --list`: 6.389 → 6.871, **+482, 0 mất. Đã soát tay cả 482** (`bdk-bo-doc-d.tsv`, cột `soat`).
- **(1) BLOCK / SAFETY TRIP / SAFETY T&S / WARNING:** bỏ cổng `LATE_HEAD`. Ra đúng +87 cặp như ước. Soát tay 87: **77 đúng**, 10 cặp sai (7 dòng nguồn) ghi vào bảng loại:
  - 1005: BLOCK "Difference High" (mất "AIN24 Cylinder Temp."), BLOCK "Ground Relay Open" (mất "Failure"), SAFETY TRIP "Ground" + "Failure" (mất "Relay Close").
  - 1011: BLOCK "Maintenance" + "Due" ×3 (mất "Time N"), BLOCK "Flex. Sensor 1 Wrong Open" ("Open" là đuôi câu của mục sau).
- **(2) A1 HGM9420LT:** `sheetFactsOf` và `mentionsOf` đọc trên bản chép đổi "_" giữa chữ / số thành cách. Dòng gốc giữ làm `raw` / `src.row`; kiểm chéo dùng cùng hàm. Không sửa config-bot.
  - LT nhận 378 cặp (140 giá trị khác nhau), đều đúng cặp HGM9420N cùng dòng. N hơn LT đúng một dòng: "| Working Temperature | HGM9420N: (-25~+70)°C".
  - `operating_temp` của LT vẫn trống (câu 4 cũ, để sau). N không đổi gì.
  - Hai dòng "Table 50 Order Model" (HGM9420LT-S04 / S05 … SGE02-4G) đã ghi vào bảng loại `cellular_sms`, nên LT không có `cellular_sms`.
- **(2) A2 hẹp E2b GC315:** chỉ datasheet sices 1002. Dòng không nêu model và không có Plus / Link / ETH / GSM / GPRS / LTE / 2G / 5G thì là của GC315.
  - Ra đúng 16 trường như ước. Soát tay 27 cặp: 26 đúng; `modbus_rtu` dòng 99 bị loại (bảng cổng nối tiếp xen với "| GC315 Plus | RS485"). Còn **15 trường**.
  - GC315PLUS / GC315LINK / GC400: 0 giá trị. Manual chung GC315-GC400 (1003) giữ luật cũ.
- **(3) GC400:** URL chính hãng `https://www.meccalte.com/downloads/ControllersTechDataSheets_GC400.pdf`, tìm được qua tìm kiếm, cũng có ở trang "Download area" của meccalte.com.
  - Tải từ cloud: `curl: (56) CONNECT tunnel failed, response 403`. Proxy của môi trường chặn host này.
  - Theo PHIEN-CON không lách (không đọc qua Firecrawl), không suy từ manual dùng chung. GC400 vẫn 0 giá trị.
- **Kiểm:** `node --test suppliers/*.test.mjs` 2.339 test: 2.337 pass, 0 fail, 2 skip. `verify.mjs` 436 bản ghi, 0 lỗi. `spec-standard-check.mjs` ctlSheetChecked 3.157, ctlSheetBad 0, oneSourceBad 0.
- Top 30 không cần đo: không đổi config-bot / candidates / modelFacts. Sau merge cần chạy **Supplier publish** vì dấu `readers` đổi.

## Câu cần Khoa quyết (kèm đề xuất)
A. **GC400:** tải datasheet trên máy Windows (mạng nhà), bằng `node suppliers/maker-datasheets.mjs sices https://www.meccalte.com/downloads/ControllersTechDataSheets_GC400.pdf` → `merge-specs.mjs sices` → `verify.mjs` (PATH có xpdf của Git đứng đầu, theo bẫy pdftotext của `suppliers/CLAUDE.md`), rồi soát cặp mới của GC400. **Đề xuất:** giao một phiên trên máy Windows. Cloud không làm được: không có mạng tới host, và chỉ có poppler (không có `-table`).
B. **`suppliers/CLAUDE.md` dòng "Bộ đọc B … Bộ đọc C" còn ghi "BLOCK / SAFETY / WARNING có chú thích CHƯA áp (chờ Khoa)"**, nay đã sai. Brief chỉ cho sửa tệp mã + test nên chưa sửa. **Đề xuất:** thêm một dòng sửa tài liệu vào PR #1326 (bộ đọc D, `sheetFactsOf` gạch dưới, `baseGC315Line`), hoặc để phiên điều phối sửa.

## 1. Chi tiết luật (mã)
- `alarmSections`: điều kiện `sec.caption` chỉ còn "chú thích ngay sau đề mục, trước mục đầu, cùng tên đề mục" (`sameHead`), cho mọi đề mục loại. Luật bộ đọc C khác giữ nguyên.
- `UNDERSCORE = /(?<=[A-Za-z0-9])_(?=[A-Za-z0-9])/g`. `spaced()` thay một ký tự bằng một ký tự, nên vị trí trong `mentionsOf` không lệch.
  - `sheetFactsOf(s, t)`: tờ không có "_" như vậy thì gọi thẳng `controllerSheetFacts`. Có thì gọi trên bản chép rồi trả `f.line` / `value` / `text` về dòng gốc.
  - Cả `controllerFeatures` lẫn `checkCtlFeatureValues` dùng `sheetFactsOf`.
- `baseGC315Line(title, model, line)`: đúng khi model = GC315, tiêu đề khớp "GC315 (GC315Plus, GC315Link)" (chỉ 1002), dòng không có chữ biến thể và `mentionsOf` rỗng. `valuesAt` khi đó tắt `mustName`.

## 2. Lệnh đo (script tạm ở scratchpad, không commit)
```
node suppliers/controllers-features.mjs --list before.tsv / final.tsv   # 6.389 → 6.871; dòng chỉ có ở trước: 0
node suppliers/spec-standard.mjs --out std-before | std-after             # cmp.mjs: 0 LOST, 6 CHANGED (src.row + raw), 172 added, 0 doc khác đổi
```

## 3. `.tsv` (`bdk-bo-doc-d.tsv`)
- `cap-moi` 482 dòng:
  - `dung` 104: 77 của (1) + 27 của GC315. Cột `dong_nguon` đã soát đối chiếu dòng trong `cn/*.json`.
  - `dung-to-chung` 378: HGM9420LT, mỗi cặp trùng cặp HGM9420N cùng dòng của tờ chung, và dòng không nêu riêng N.
- `doi-dong-nguon` 6: giá trị chỉ đổi dòng nguồn đại diện, kèm giải thích.
- `loai` 10: dòng mới ghi vào `controllers-features-loai.json`, kèm lý do. 7 dòng của (1), 2 dòng `cellular_sms` của LT, 1 dòng `modbus_rtu` của GC315. Trong đó, 3 dòng của 1005 loại 6 cặp (hai model).
