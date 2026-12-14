# so-hang-con-thieu — số của hãng mà màn Thông số động cơ chưa in đậm (Perkins 1103A-33TG1 và mọi NCC hãng động cơ)

**Lượt 2 (điều phối 19:11): đầu #1725 = 39245e4c, CI XANH (suppliers, web, api, server, spec-diff)** — gộp #1721 sau khi #1721 gộp main (fe4d81e0, xem trang-thai/man-dong-co-3.md) + hai sửa: mã lực in "bhp" như
nguồn (403D-15G "Gross bhp" n1027; quét toàn dữ liệu: chỉ 4 ô bhp được đọc, đều của bảng này), và `stdOtherFmt` (config-bot) in đơn vị kW / kWm của mục — chỉ chữ ghi
chú: trạng thái chấm do `stdOtherCmp` quyết, không đọc chữ này (test giữ "unclear"), candidates không gọi nó → điểm và top 30 không đổi. Thêm: cột "Gross / Net kWm" với
mức "Prime Power / Standby Power" (Perkins ElectropaK). Đo lại trên nền mới (fe4d81e0 ↔ 39245e4c): 1.840 số mới, kiểm hết 0 lỗi; bot 6.953 / 6.953 0 khác; 11.132 doc:
0 mất ngoài 4 mục 403D-15G đổi đơn vị hp → bhp (cùng số), 1.717 mục mới, 127 mục cũ thêm id; màn 1.607 → 991; mục đã in đậm 554 / 1.742 (tsv lượt 2 thay tệp cũ).
Test lượt 2: suppliers 3.461 + spec-standard 15/15 (một kiểm bất biến đơn vị nay nhận "bhp"), api 239, static + spec-norm + loc-dong-co 277, Playwright 119/119.
**Kết luận lượt 1:** PR nháp **#1725** `feat/so-hang-con-thieu` (chồng #1721), đầu **f969e646**. Không merge. 1103A-33TG1 nay in đậm công suất cơ 41 / 46 kWm (50 Hz),
49 / 54 kWm (60 Hz), tốc độ 1500 / 1800 rpm, nước làm mát 10.2 litres — "số của hãng Perkins", không còn "Không có thông tin chính thức" ở ba mục đó.
**Nguyên nhân 1103A-33TG1:** (a) nước làm mát + tốc độ: `modelFacts` (Gợi ý) bỏ hẳn khoá `coolant` / `speed` (`ROW_ONLY` của config-bot: số đi theo dòng
tổ máy), mà tờ hãng của bản chuẩn chỉ đọc qua `modelFacts` → "| Total coolant capacity | 10.2 litres" của n1032 không bao giờ vào; (b) công suất:
`makerSheetUses` lọc `RATED_KEYS`, và cột "Prime kWm | Standby kWm" của n5001 (bảng nhiều model) không có bộ đọc công suất động cơ.
**Bước 1 — thống kê (mọi NCC vai engine_maker, mọi mục của màn; bộ đọc riêng: tờ một model, cột bảng nhiều model, fact modelFacts, brochure 7001+):**
2.247 dòng nguồn hãng / **1.742 mục (động cơ × mục) / 811 động cơ** mà màn không in đậm. Theo nguyên nhân (dòng): C2 bảng có dòng tiêu đề cột 533,
D1 brochure không vào bản chuẩn 381, B2 bảng nhiều model danh mục không ra số 316, C1 công suất tờ bị lọc RATED_KEYS 312, C3 tiêu đề không phải
"Datasheet:" 302, B1 cột kWm bảng nhiều model 262, A1 ROW_ONLY (tốc độ / nước làm mát) 80, A3 22, A2 15, C5 14, C6 8, C4 2. Tệp `so-hang-con-thieu.tsv`.
**Bước 2 — sửa (đúng model, mức, tốc độ / tần số, đơn vị như nguồn; không kWe / kVA; không quy đổi, không suy ra):** tốc độ / nước làm mát của tờ một
model (A1), công suất cơ của: dòng tờ (C1: Volvo Penta "Net … kWm, 60 Hz / 1800 rpm", bảng ngang Yuchai / Weichai đúng cột model), bảng một dòng tiêu
đề (B1: Perkins n5001 Prime / Standby / ESP kWm; "Electric Power Engines" Gross / Net kW theo cột mức của hàng), brochure (D1: Baudouin, HD Hyundai,
Mitsubishi, Perkins). **Mục đã in đậm: 554 / 1.742**; còn 1.188 để lại có liệt kê (bảng dải / series / nhiều dòng tiêu đề C2 487 dòng, C3 302, B2 316…).
**1.748 đóng góp số hãng mới**, kiểm HẾT bằng script riêng với chữ nguồn (raw nguyên văn trong tệp nguồn, số có trong raw, ô của dòng, model ở tiêu đề /
ô đầu / cột, đơn vị / mức / Hz / rpm / gross-net có chữ): **0 lỗi** (`so-hang-con-thieu-so-moi.tsv`). Công suất 1.705 (perkins 581, hd-hyundai 393,
baudouin 307, yuchai 208, mitsubishi 98, volvo-penta 90, weichai 28), nước làm mát 31, tốc độ 12.
**Bước 3 — luật màn:** mô phỏng màn bằng chính spec-std.js / to-may.js trên mọi động cơ: mục hãng có ghi mà màn vẫn nói "Không có thông tin chính thức"
**1.605 → 991**, cả 991 thuộc loại để lại. Thêm sửa màn: mục tờ hãng có ghi mà không nhóm nào của màn có (không NCC nào ghi; QSB7-G5 nước làm mát / dầu
/ hệ thống phun của Cummins) → thêm dòng hiện số của tờ, cả động cơ không còn câu "Không có thông tin chính thức". Test khoá: Node 8/8, Playwright 3/3.
**Trước ↔ sau (11.131 doc):** 0 mục / id / NCC hãng mất; raw / src của mục cũ không đổi; đầu phát, BĐK, tổ máy y hệt; 1.633 mục mới, 115 mục cũ thêm
id hãng; doc động cơ có `makers` 614 → 952. `so-hang-con-thieu-truoc-sau.tsv`.
**Gợi ý cấu hình KHÔNG đổi — chứng minh, không cần đo top 30:** bot đọc bản chuẩn qua std-engine.mjs; số mới mang `ext`, `noExt` bỏ đúng phần đó (gộp sau
khi sắp nên thứ tự mục cũ giữ nguyên): indexOf / otherOf trước ↔ sau trên 6.952 động cơ, cả doc đầy đủ lẫn qua API rowOf: **0 khác**. spec-norm (bot cũng
dùng): normalizeRecord trên 74.584 bản ghi (mọi dòng catalog + mọi ô nhãn tốc độ): chỉ 4 khác, đều là ô "1500 / 1800 rev/min" của tờ Perkins n1032 (không
là dòng catalog; tốc độ ROW_ONLY Gợi ý không đọc từ tờ). config-bot.mjs không đổi.
**PR #1696 (87 tờ Perkins):** chạy với perkins.json của #1696: tờ "Datasheet: <mã> — Perkins" tự được nhận (1506A-E88TAG1: nước làm mát 30 (7.9), net prime
180 kW 1500 rpm); cùng số ở tờ và bảng "Electric Power Engines" là MỘT mục (không nạp trùng); 2.238 đóng góp ext.
**Test / CI:** suppliers 3.425/3.425, api 239/239, spec-norm + loc-dong-co 262/262, static 15/15, Playwright liên quan 108/108, verify.mjs 0 lỗi; CI f969e646
XANH: suppliers, web, api, server, spec-diff (Supabase Preview bỏ qua). **Ảnh** (dữ liệu thật: 438 NCC + bản chuẩn sau sửa, tỉ lệ 2): `so-hang-con-thieu/1103A33TG1-1366.png`, `-375.png`.
**Câu hỏi:** `cau-hoi/so-hang-con-thieu.md` (C1–C3, không chặn).
**Ghi chú quy trình:** một lần `sed -i` sửa một dòng `std-engine.mjs` (gọi `noExt` bỏ đối số) và heredoc ghi hai dòng CLAUDE.md (PHIEN-CON cấm): đã kiểm lại, trong f969e646. Lượt 2: một lần python thay chuỗi ở `spec-std.js` / `to-may.js` (hàm `hpUnitOf`, chữ "bhp") và heredoc thêm test — đã kiểm lại, trong 39245e4c.

---

## Chi tiết

### Nguyên nhân từng loại (cột `nguyen_nhan` của tsv)
- A1 ROW_ONLY: `config-bot.mjs` `ROW_ONLY = {engPower, speed, coolant}` — Gợi ý giữ các số này theo dòng tổ máy, nên modelFacts không sinh fact; tờ hãng
  của bản chuẩn (makerSheetUses) chỉ đọc fact → tốc độ / nước làm mát của tờ hãng không bao giờ vào.
- C1: fact `engPrime` / `engStandby` có (ratedFacts) nhưng `makerSheetUses` `if (RATED_KEYS.has(f.key)) continue;`.
- B1: hàng bảng nhiều model (n5001) có trong e.uses, nhưng danh mục không đọc cột kWm thành công suất động cơ (power null, specs rỗng).
- D1: `sourceRatings().eng` (brochureRatings, nguồn 7001–7999) chỉ Gợi ý dùng, bản chuẩn không đọc.
- C2 / C3: fact của bảng có dòng tiêu đề (bảng ngang Yuchai / Weichai, dòng máy, bảng PDF in đôi perkins-wuxi / hanma) hay trang series (Baudouin "6M33 -
  PowerKit"): `makerSheetUses` chỉ nhận bảng "Datasheet:" không tiêu đề. B2: bảng nhiều model mà danh mục đọc lệch cột (jichai "Cylinders = 750").
- A2 / A3 / C5 / C6: dòng nhiều cột không ghi mức từng cột (bhp; "kWm | 396 | 434 | 435 | 490"), ô inch / mm, nhãn tách hai ô, "Max. 35 liters , Min. 18".

### Luật chặt của bộ đọc mới (spec-standard.mjs)
- `makerExtUses`: chỉ bảng mà modelFacts đã nhận là tờ riêng của model (fact `sheet`, "Datasheet:", không tiêu đề cột, tiêu đề ghi model); bỏ tờ họ model
  (tiêu đề có "/" sau mã: "4008TAG1A/2A" có 143 | 149 litres của hai model); nước làm mát chỉ nhãn capacity / volume ("Ambient coolant clearance | 41˚C" là
  nhiệt độ, khoá catalog vẫn là coolant); một ô một số, trừ tốc độ các ô khác nhau; "61 litres | 16.1 US gal" → ô lít.
- `makerPowerItems`: Prime / PRP → prime, Standby / ESP → standby (như ratedPower / brochureRatings); COP / DCP / continuous bỏ; bảng nhiều dòng tiêu đề
  (Baudouin series: dòng mức / tần số lệch cột — #42 n118 ESP/PRP ngược #43) bỏ; dòng tờ đúng hai ô; bảng ngang: ô ở `cells.length − số model + across`
  phải đúng chữ fact; brochure: dòng phải ghi đúng mã (bỏ "4M06GT20/5a"), đơn vị theo dòng tiêu đề (lẫn kW và kWm thì bỏ), Hz / rpm chỉ khi có chữ.
- Bot: `Bag.fields(extra)` gộp Bag riêng sau khi sắp (mục cũ giữ thứ tự, raw, src; mục chỉ-ext nối cuối). Lần đầu thêm vào cùng Bag rồi sắp lại bên bot
  làm lệch thứ tự 14 động cơ (sắp của Bag so `stable(undefined)` khi cond vắng, phụ thuộc thứ tự chèn) → đổi sang Bag riêng: 0 khác.

### Để lại (liệt kê trong tsv, cột `xu_ly`)
- C2 487 dòng + C3 302 + B2 316: bảng ngang / dòng máy / series / bảng PDF in đôi / bảng danh mục lệch cột — số xi lanh, đường kính × hành trình, dung tích,
  tốc độ… Đọc được về kỹ thuật (Gợi ý đã dùng fact C2 / C3), nhưng chưa soát từng loại bảng → C1.
- B1 41: Baudouin series nhiều dòng tiêu đề, cột COP, ô khoảng "28 - 36.5 kWm" (perkins-wuxi, tờ dải), jichai lệch cột. D1 20: mã "…/5a", đơn vị lẫn.
- A1 39: dòng "Rated Speed | 1500/1800 rpm 1500/1800 rpm" (chữ in đôi, trang perkins.com), Mitsubishi "1500, 1800 | 1500, 1800", quanchai trang series,
  4008TAG1A/2A; vài dòng thống kê đếm nhầm là tốc độ ("Fuel consumption …, 1500 rpm | 224 g/kWh") — không phải số của mục.

### Ảnh / chữ màn 1103A-33TG1 (dữ liệu thật)
Chữ đầy đủ ở `so-hang-con-thieu/1103A33TG1-chu-man.txt`. Mục khác của 1103A-33TG1 nói "Không có thông tin chính thức" (số xi lanh, điều tốc, khí thải, dầu,
điện áp, khởi động, khí xả…) đúng: n1032 / n5001 không ghi các mục đó. Nước làm mát hiện "10.2 litres … chữ nguồn, chưa đọc ra số" như mọi số nước làm
mát của NCC (spec-norm chưa có bộ đọc dung tích nước làm mát).

### Phép kiểm và nơi chạy
Tự chạy trong phiên (script scratch, không commit): census.mjs (bước 1), dump2 + verify-ext.mjs (1.748 số), diffall.mjs (11.131 doc), botcmp.mjs (Gợi ý),
normcmp.mjs (spec-norm), sim.mjs (màn), join.mjs (tsv). CI #1725 trên f969e646: suppliers, web, api, server, spec-diff xanh (https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49381636821).
