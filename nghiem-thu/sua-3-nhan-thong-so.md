# Sửa 3 nhãn thông số (Khoa duyệt 12/12/2026, 2 lượt) — nghiệm thu

**Kết luận:** xong lượt 1 (3 nhãn) + lượt 2 (3 mục Khoa duyệt "ok, duyệt cả 4 theo đề xuất"), PR NHÁP **#1491**, đầu nhánh **`b8f1069d`** (từ 6b49a74a; #1484 đã merge, đã gộp main). CI xanh (suppliers, spec-diff, web, server). Không merge: chờ phiên soát độc lập.
- **Top 30 do-gop main ↔ nhánh: 995 / 995 lượt GIỐNG TỪNG BYTE** (cùng bidhist 09:30Z, 875 gói, 0 lỗi). 152 lượt đổi của lượt 1 về hết như main; 0 lượt đổi hạng 1. Lý do: tập khoá fact `modelFacts` của mọi model y main (5 đầu phát có lại `airflow`, nay là số của chính dòng gió đầu phát); mục shanhua không đổi điểm lượt nào.
  (Gốc đo `09e6c781`; main sau đó chỉ thêm trình cào / OCR, không đổi `catalog.js`, `spec-norm.js`, `config-bot.mjs`, `row-flags-lib.mjs`, `cn/` → kết quả gốc đúng cho main hiện tại `264f8307`.)
- `spec-diff` toàn bộ (65.301 bản ghi, main ↔ nhánh, CI cùng số): 356 bản ghi / 480 thông số đổi, ĐÚNG các nhóm duyệt; mất 0, chỉ cũ / chỉ mới 0, đảo vai 0 → 0, "chưa đọc được" mọi lý do y main. Kê từng ô: `.tsv` phần 1 (480 dòng) + phần 2 (111 ô giữ + lý do).
  1. "Cooling Air Flow" trơn → gió két `coolAir`: 124 (himoinsa 68, himoinsa-china 56; bảng có dòng "Alternator fan air flow").
  2. **"Alternator fan air flow" → gió đầu phát `airflow`** (lượt 2): 124 thông số (cùng bản ghi trên), vd S1L2J1 0,177 m³/s, S0L1L1 0,058 / 0,07, S0L1P1 0,058, PI044H 0,09, S0L2F1 0,105. 5 đầu phát của câu hỏi đều có lại số gió của chính mình.
     hipower 31 ô (12 "Cooling Air Flow" + 19 "Alternator fan air flow"): ô "28,393 scfm" / "2,839 scfm" luật hiện có coi là mã (`isCode`) nên không đọc — trước và sau như nhau, giữ "chưa đọc được", không mở luật.
  3. westinpower "Engine air flow" dưới "Air intake" → khí nạp: 141 thông số; **79 ô "L/min" → "chưa đọc được: đơn vị nghi sai ở nguồn"** (lượt 2: spec `unitDoubt`, spec-norm missing `unitDoubt`, không số, không quy đổi, `cond.unitWritten` "L/min", chữ nguồn giữ ở raw); 62 ô m³/min (39) và m³/s (23) đọc như thường. Không đọc 7 ô ("NA" ×4, ô cụt "1." ×3).
  4. longhong-foshan "电压调整范围： Voltage regulation range" (15 ô) → dải chỉnh: chỉ đổi `sheetFacts` (bảng tổ máy không cho bản ghi đầu phát).
  5. **shanhua "| Voltage regulation | (电压整定范围)： | ≥±5%"** (lượt 2; 87 dòng, đã mở lại nguồn, 87 / 87 đúng nguyên văn này): → dải chỉnh `vAdjust` **91 thông số** (47 bảng có bản ghi; số 5 %, cond ≥ ±); 40 bảng 12 dòng không cho bản ghi → chỉ `sheetFacts` đổi.
     Trước đây dòng này KHÔNG vào bản ghi (ô "(电压整定范围)：" bị tính là cột giá trị 1, số rơi sang cột 2) → nay bỏ ô nhãn chữ Hán khỏi dòng. `vreg` của bản ghi vẫn là dòng "电压调整Voltage Regulation | ±5%" như main. Ô chữ Hán khác ("(稳定电压调整率)：" = ổn định) giữ `vreg`.
- Bản chuẩn (`spec-standard --out`, main ↔ nhánh): 87 / 9.870 doc đổi, chỉ 4 trường: `alternator.air_flow` 11 doc (số Cooling Air Flow → số gió đầu phát; ECP281S4C còn thêm 0,693 từ 2 bảng không có dòng gió đầu phát), `alternator.voltage_adjust_range` 38 doc thêm (shanhua), `engine.cooling_air_flow` 8 doc thêm, `engine.intake_air_flow` 30 doc thêm (westinpower m³; mục "L/min" không số nên bản chuẩn không ghi). Phần 3 .tsv.
- Test: suppliers 2.700 / 0 lỗi (2 skip); `sua-3-nhan-thong-so.test.mjs` 6 ca (đúng + âm từng mục: gió đầu phát, bảng không dòng gió, hipower, westinpower L/min ↔ m³ ↔ NCC khác, shanhua ↔ ô chữ Hán ổn định / sheetFacts); `spec-norm.test.mjs` 251 / 0. `verify.mjs` 0 lỗi; `quality --check` đạt.

**Câu cần Khoa quyết:** không còn câu mới. (Nếu muốn đọc ô "scfm" của hipower thì phải nới luật `isCode` cho số có phẩy nghìn + đơn vị lưu lượng: việc riêng, phải đo.)

---

## Đã làm lượt 2 (commit b8f1069d)
- `web/catalog.js`: bỏ chặn dòng "Alternator fan air flow" (`coolCols` / `altFanQuiet` của lượt 1); `HEADING_KEYS.doubt` + `headingDoubts` (westinpower, ô `^\d+ L/min$` của khí nạp → `unitDoubt { why, khoa }`); `ADJUST_CELL` / `adjustCell` / `lineKey` (ô chữ Hán dải chỉnh trong ngoặc sau ô chữ Anh "Voltage regulation"), `fromLabelTable` đổi khoá + bỏ ô nhãn đó khỏi dòng; API thêm `adjustCell`, `lineKey`.
- `suppliers/config-bot.mjs`: `sheetFacts` và `modelFacts` gọi `CAT.lineKey` (không ghi tên khoá mới trong config-bot, đúng test của them-truong-chuan).
- `web/spec-norm.js`: `spec.unitDoubt` → bỏ số / đơn vị, missing `unitDoubt`, `cond.unitWritten`. `web/spec-std.js` `FIG_MISS.unitDoubt` = "chưa đọc được: đơn vị nghi sai ở nguồn".
- `spec-fields.json` (ghi chú intake_air_flow, voltage_adjust_range), `suppliers/CLAUDE.md` (bẫy: đổi khoá một dòng thì xem dòng bị trùng khoá có phải vào thay không; ô nhãn chữ Hán riêng phải bỏ khỏi dòng).

## Lượt 1 (commit c9674d0f, giữ để đối chiếu)
- Lượt 1 không đọc "Alternator fan air flow" nên 5 đầu phát mất fact `airflow` → do-gop 152 / 995 lượt đổi (mỗi cấu hình −3, 23 lượt đổi hạng 1). Lượt 2 sửa đúng chỗ đó → 0 lượt đổi.
- `PLAIN_COOL_AIR` (Cooling Air Flow trơn + bảng có dòng gió đầu phát → coolAir), `HEADING_KEYS` (westinpower n1001–1150, test mở lại 150 / 150 tệp nguồn kiểm dòng "Air intake" ngay trên), mẫu `vAdjust` (chữ Hán dải chỉnh thắng chữ Anh "regulation").

## Cách đo
- `node suppliers/spec-diff.mjs git:origin/main .`; bản chuẩn `spec-standard.mjs --out` hai bên, so theo (doc, trường); `modelFacts` hai bên so từng fact và tập khoá theo model.
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn out.json --bidhist <tệp chung>` (gốc `--save-bidhist`), so `cmp` từng byte.
- Script tạm ở phiên (không commit).
