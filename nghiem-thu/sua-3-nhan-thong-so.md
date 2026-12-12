# Sửa 3 nhãn thông số (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận:** làm xong cả 3 mục theo đề xuất, PR NHÁP **#1491** (nhánh `claude/sua-3-nhan-thong-so`, đầu nhánh `c9674d0f`), **chồng trên #1484** (gốc so = đầu nhánh #1484 `09e6c781`; #1484 chưa merge, khi merge thì gộp `origin/main`). CI xanh (suppliers, spec-diff, web, server). Không merge.
- Mục 1 "Cooling Air Flow" trơn → gió két `engine.cooling_air_flow`: **124 thông số bản ghi** (himoinsa 68, himoinsa-china 56; 64 ô nguồn, mỗi ô vào bản ghi động cơ + đầu phát) đổi `airflow → coolAir`, chỉ ở bảng có dòng riêng "Alternator fan air flow".
  Giữ y cũ 30 ô: himoinsa-china 3 (n132 / 142 / 143: bảng không có dòng đó), teksan 15 ("Cooling Air Flow 50/60 Hz", không có dòng đó; brief ghi teksan nhưng 94 ô gồm hipower 12 chứ không phải teksan là nhãn trơn), hipower 12 (bảng có dòng đó nhưng ô "28,393 scfm" không đúng dạng lưu lượng: trước và sau đều không vào bản ghi).
- Mục 2 westinpower "Engine air flow" dưới "Air intake" → khí nạp: **141 thông số thêm** (n1001–1150, kể cả 3 bảng đi đường bảng dọc n1117 / 1119 / 1121). Không đọc 7 ô: "NA" ×4, ô cụt "1." ×3 (nguồn ngắt dòng "1." / "1.5m3/s").
  Đã mở lại 150 / 150 tệp nguồn: dòng ngay trên "| Engine air flow |" luôn là "Air intake" (test kiểm từng tệp). `specTables` KHÔNG giữ dòng đề mục nên ngoại lệ là danh sách NCC + dải n (`HEADING_KEYS`), không đọc đề mục lúc chạy.
- Mục 3 longhong-foshan "电压调整范围： Voltage regulation range | ≥5％" (15 ô, n2001–2015, đã mở lại nguồn) → dải chỉnh `vAdjust`. Bản ghi danh mục / bản chuẩn KHÔNG đổi (bảng tổ máy không cho bản ghi đầu phát); đổi ở `sheetFacts` (kiểm `alt_vreg` trên tờ). Nhãn chỉ chữ Anh giữ `vreg`.
- `spec-diff` toàn bộ 65.301 bản ghi: 265 thông số đổi, ĐÚNG ba nhóm trên; mất 0, chỉ cũ / chỉ mới 0, đảo vai 0 → 0, "chưa đọc được" mọi lý do y gốc. Kê từng ô: `sua-3-nhan-thong-so.tsv` phần 1 (đổi) + phần 2 (52 ô giữ, kèm lý do).
- Bản chuẩn (`spec-standard --out`): 71 / 9.870 doc đổi, chỉ 3 trường: `alternator.air_flow` (10 doc mất trường, ECP281S4C bớt 3 giá trị), `engine.cooling_air_flow` (8 doc thêm), `engine.intake_air_flow` (45 doc thêm, 7 doc thêm giá trị westinpower). Phần 3 của .tsv.
- `modelFacts`: mất 25 fact `airflow` đầu phát (himoinsa 13, himoinsa-china 12), không thêm fact nào (khoá mới vẫn là khoá chỉ-bản-chuẩn).
- **Top 30 do-gop** (cùng bidhist 09:30Z, 875 gói, 995 / 995 lượt, 0 lỗi mỗi bên): **152 lượt đổi** — 79 đổi tập top 30 (187 cấu hình ra / 187 vào), 12 chỉ đổi thứ tự, 61 top y nguyên (chỉ điểm ngoài top / topScore); hạng 1 đổi ở 23 lượt.
  Giải thích MỌI lượt (phần 4 .tsv): 1.661 điểm cấu hình đổi, tất cả **−3** (= mất một khoá fact đầu phát, `candidates` cộng 3 × số khoá fact đầu phát), tất cả ở cấu hình dùng đầu phát mà fact `airflow` DUY NHẤT là "Cooling Air Flow" của himoinsa:
  S0L1L1 849, S0L1P1 498, PI044H 162, S0L2F1 101, S1L2J1 51. 0 cấu hình đổi điểm ngoài nhóm đó; tập cấu hình mọi lượt y gốc. Mục 2 và mục 3 không đổi điểm lượt nào (`alt_vreg` không đổi vì longhong không có bản ghi đầu phát vào cấu hình).
  NCC ra khỏi top 30 nhiều nhất: fdk-energy 90, kaihua-genset 47, jet-power 28, uleengen 11 (họ chào đúng các đầu phát trên); vào: bobig-power 59, sanq-power 49, jet-power 39.
- Test: suppliers 2.699 / 0 lỗi (2 skip), trong đó `sua-3-nhan-thong-so.test.mjs` mới 5 ca (đúng + âm cho từng mục, dòng thật + mở tệp nguồn); `them-truong-chuan.test.mjs` sửa 1 ca (nhãn longhong nay `vAdjust`). `spec-norm.test.mjs` 251 / 0. `verify.mjs` 0 lỗi; `quality --check` đạt.

**Câu cần Khoa quyết (kèm đề xuất):**
1. Dòng "Alternator fan air flow" (himoinsa / himoinsa-china 64 ô, vd "0,177 m3/s"; hipower 12 ô "scfm") nay là gió làm mát đầu phát đúng nghĩa nhưng vẫn KHÔNG đọc (giữ y cũ theo brief "chỉ đổi đúng các ô trên"). Chính việc thiếu dòng này làm 5 đầu phát mất fact `airflow` → 152 lượt top 30 đổi.
   Đề xuất: đọc nó vào `alternator.air_flow` ở việc sau (5 đầu phát lấy lại fact đúng, điểm nhiều khả năng về gần gốc; phải đo lại top 30).
2. westinpower ghi "L/min" ở 79 / 141 ô khí nạp ("175L/min" cho máy 2.183 kW). Với 7 động cơ Perkins có cả số genlitec, số westinpower gần bằng số genlitec ở m³/min (1103A-33TG1 3.1 ↔ 2,9 / 3,1; 1106A-70TAG4 13.2 ↔ 12,6 / 13,2; 4006-23TAG3A 71 ↔ 69 / 73): nghi nguồn viết sai đơn vị.
   Lượt này giữ đúng chữ nguồn ("L/min", không đoán, không quy đổi). Đề xuất: ngoại lệ tường minh westinpower "L/min" → để "chưa đọc được: đơn vị" (thà thiếu) cho tới khi có tờ hãng; KHÔNG đổi sang m³/min.
3. Điều phối soát 23 lượt đổi hạng 1 (phần 4 .tsv, cột "hạng 1 gốc → nhánh") trước khi duyệt merge #1491; nếu Khoa chọn câu 1 thì đo lại sau khi làm câu 1 rồi mới soát.

---

## Đã làm (`web/catalog.js`)
- `PLAIN_COOL_AIR` / `ALT_FAN_AIR`: `fromSupplier` tính cho mỗi bảng `altFanRow` (có dòng nhãn đúng "Alternator fan air flow" trong `t.rows`), truyền vào `fromLabelTable`. Dòng nhãn đúng "Cooling Air Flow" mà khoá cũ là `airflow`,
  bảng có `altFanRow` và MỌI ô giá trị đúng dạng `coolAir` (FLOW_OK) → `coolAir`. Dòng "Alternator fan air flow" của cột vừa đổi (`coolCols`) không vào (y cũ: trước đó trùng khoá `airflow` nên bị bỏ).
- `HEADING_KEYS` (như `MERGED_CELL_TO` / `COLUMN_SPAN`): `{ westinpower, n 1001–1150, heading "Air intake", nhãn /^engine\s*air\s*flow$/i → intakeAir, khoa }`. Áp ở `fromLabelTable` và `verticalSheet`; chỉ khi khoá theo nhãn là null
  và ô đúng dạng, loại ô "1." (FLOW_OK nhận "1." vì `\.?`). `keepOn` giữ nguyên (nhãn trước đó không khoá → các nhánh sau vẫn chạy như cũ).
- `vAdjust` (NEW_SPECS): chữ "regulation" chỉ loại nhãn khi nhãn KHÔNG có chữ Hán dải chỉnh (电压整定/调整/调节/设定范围, 调压范围). Thuần nhãn → `CAT.specKey`, `sheetFacts`, `modelFacts` cùng đổi.
- `CAT.specKey("Cooling Air Flow")` vẫn `airflow`, `CAT.specKey("Engine air flow")` vẫn null: mục 1, 2 phụ thuộc bảng / NCC nên chỉ bộ đọc bảng của catalog áp (config-bot đọc dòng thô qua `specKey` thì như cũ: chỉ ảnh hưởng tờ hãng, không gặp ở các NCC này).
- `spec-fields.json`: ghi chú `intake_air_flow`, `cooling_air_flow`, `voltage_adjust_range` theo quyết định mới. `suppliers/CLAUDE.md`: bẫy (khoá theo bảng không có ở `specKey`; `specTables` mất dòng đề mục; ô "1.").
- Không sửa crawl / merge-specs / dữ liệu `cn/`.

## Soát từng nhóm (dòng nguồn đã mở lại)
| mục | NCC | n | dòng nguồn | ô | thông số bản ghi | chuẩn hoá |
|---|---|---|---|--:|--:|---|
| 1 | himoinsa | 101–146 (34 bảng) | "- NECESSARY AMOUNT OF AIR." → "Cooling Air Flow: 0,8 m3/s" → "Alternator fan air flow: 0,177 m3/s" | 34 | 68 | m³/s, số đúng ô |
| 1 | himoinsa-china | 30 bảng | cùng mẫu | 30 | 56 | m³/s |
| 2 | westinpower | 1001–1150 | "Air intake" → "\| Engine air flow \| 175L/min" | 141 | 141 | L/min 79, m³/min 39, m³/s 23 (đơn vị nguồn, không quy đổi) |
| 3 | longhong-foshan | 2001–2015 | "\| 电压调整范围： Voltage regulation range \| ≥5％" | 15 | 0 (không bản ghi đầu phát) | 5 %, cond.op ≥ |

## Cách đo
- `node suppliers/spec-diff.mjs ../wt-base .` (wt-base = `09e6c781`); bản chuẩn `spec-standard.mjs --out` hai bên, so theo (doc, trường) bằng script; `modelFacts` hai bên so từng fact.
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn out.json` gốc `--save-bidhist`, nhánh `--bidhist` cùng tệp (~15 phút mỗi bên); so `all` từng cấu hình: Δ điểm, đầu phát.
- Script tạm ở phiên (không commit): quét nhãn theo bản ghi, kê ô nguồn, so bản chuẩn, so do-gop.
