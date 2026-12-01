# Bản chuẩn ghi số HP của ô kW/Hp và cặp kW / tốc độ (ban-chuan-hp)

## Tóm tắt (01/12/2026 UTC)
- **XONG, CI xanh** (suppliers + server, 21:51Z). PR NHÁP #1307, nhánh `ban-chuan-hp` (gốc `origin/main` 440913c3, đầu d98b2160). Không merge.
- Sửa `suppliers/spec-standard.mjs` (+ `spec-standard-check.mjs`, test mới `suppliers/ban-chuan-hp.test.mjs`, một dòng
  `suppliers/CLAUDE.md`). KHÔNG sửa `web/spec-norm.js`, `catalog.js`, `config-bot.mjs`, `std-engine.mjs`, `stamp-gate.mjs`, tệp màn
  Thông số. config-bot không import spec-standard → `normFig` / `modelFacts` / `candidates` không chạm.
- (a) Ô spec-norm đã đọc kW + HP (`cond.hp` / `cond.PS`: nhãn kW/Hp, kw/hp/rpm, KW/HP) → thêm mục `power_hp` ĐÚNG số nguồn ghi,
  không quy đổi; chốt HP/kW 1,30–1,37 (226 / 226 lần đọc trên `cn/` nằm trong 1,313–1,366; ngoài chốt thì không ghi).
- (b) Ô ≥ 2 cặp "kW / tốc độ" ("11/1500 13/1800", "39 kW / 2500 rpm, 42 kW / 2650 rpm", "12/3000 13/3600") → mỗi cặp đọc lại
  bằng `SN.normalize` cùng nhãn → mục `power_kwm` có `cond.rpm`. Một cặp không đọc được / trùng tốc độ → cả ô không ghi.
- **So MỌI doc main ↔ nhánh** (dựng từ `suppliers/cn`): 9.852 doc cả hai; 137 doc đổi; chỉ THÊM 233 giá trị: `power_hp` 177
  (109 model), `power_kwm` 56 (28 model); 0 giá trị trường khác; **0 giá trị cũ đổi / mất**; 0 khoá ngoài `fields` đổi.
  Theo NCC nguồn: ettes-power 157 HP, ricardo-weifang 10 HP, jichai 9 HP, yangdong 1 HP, yongcai-elecmama 54 kWm, koop-changzhou 2 kWm.
  Đủ từng giá trị + ô nguồn: `ban-chuan-hp.tsv`.
- **114 model `moi-thieu` của #1304**: chạy chính `spec-std-compare.mjs --group power` của #1304 với spec-standard nhánh:
  `moi-thieu` 114 → **0**, `chi-cu` 68 → 57, `khop` 1.131 → 1.216, `gop-cach-viet` 210 → 248, `moi-them` 0 → 2. Bộ đọc riêng
  (mọi số kWm / HP / figure của doc): main thiếu 173 số ở 108 model, nhánh 0 (`ban-chuan-hp-114.tsv`). Không model nào còn thiếu.
- `moi-them` 2 (KT38-G, K38-DM): số 1000 HP thật của ô "746/1000" nhãn kW/Hp (ettes, tỉ số 1,34); bộ đọc ĐƯỜNG CŨ của #1304 bỏ
  1000 vì trùng một giá trị tốc độ. Không phải số sai của bản chuẩn.
- 57 `chi-cu` còn lại: 47 ô khoảng ("618-680", ngoài phạm vi theo brief) + 10 ô cố ý không ghi: "36/49/1500" nhãn kw/rpm
  (ricardo n103, kw-hp-sua giữ ambiguous), "10 . 6/1500 …" (3M78) và "13 . 5/3000 15/3600" (số vỡ dấu cách), 7 ô "NN/3000" nhãn
  "Rated power (HP)" (buoc-4-d: hai số trơ dưới nhãn HP không đọc).
- Kiểm: `spec-standard-check` thoát 0 (unexplained 0, absent 0, rawNotInLine 0; `hp-tu-o-kw-hp` 226, `cap-theo-toc-do` 70);
  `node --test suppliers/*.test.mjs` 2.195 qua / 0 lỗi; `verify.mjs` 0 lỗi; CI: xem `trang-thai/ban-chuan-hp.md`.
- Lưu ý merge: `spec-standard.mjs` thuộc READERS → dấu phiên bản đổi, lượt `supplier-publish` chạy lại sau merge (ghi 137 doc). Đã ghi thân PR.
- **Việc cho PR màn Thông số (không làm ở đây):** mục đọc sẵn GIỮ NGUYÊN, nên bên đọc phải bỏ trùng: (1) mục kW của ô kW/Hp vẫn
  mang `cond.hp` (đừng hiện HP hai lần); (2) mục `options` cả ô [11,1500,13,1800] vẫn còn cạnh hai mục mới 11 @1500 / 13 @1800
  (nên bỏ mục `options` có luật cặp, hoặc lọc số 300–6000 ra khỏi kWm).
- Câu cần Khoa quyết: không có. (Đề xuất kế tiếp, chờ giao: ô khoảng "618-680" ghi thành hai đầu khoảng có điều kiện.)
- Vi phạm quy tắc cần nói thẳng: một lệnh Bash rỗng có heredoc (`python3 - <<'EOF' EOF`, không sửa tệp nào); mọi sửa mã dùng Edit / Write.

## 1. Cách làm
- `hpOfPower(n)`: n.num có, n.unit = kW, không `conv`, có `cond.hp` (hoặc `cond.PS`), số HP / kW trong 1,30–1,37 → `{ value: HP,
  unit: "hp" | "PS", cond: cond bỏ hp / PS }`. Mục thêm có `raw` = chính ô, `rules: ["hp-tu-o-kw-hp"]`, `missing` = của mục kW.
- `speedPairsOf(sp, n)`: n có `options` + "ambiguous"; cả ô = ≥ 2 đoạn `số [kW] / số(3–4 chữ số) [rpm]` cách nhau dấu cách / "," / ";";
  mỗi đoạn `SN.normalize({ key: "engPower", label, value: đoạn }, {})` phải ra num, unit kW, `cond.rpm` = số sau "/", missing rỗng;
  tốc độ các cặp khác nhau. Nhãn không nói số sau là tốc độ ("Engine Power (kW)") thì spec-norm không ra rpm → không ghi.
- Hai mục thêm đi qua `Bag` như mục thường (gộp theo giá trị + đơn vị + điều kiện, `ids` = hợp NCC), `moveEnginePower` chuyển mục
  hp / PS sang `power_hp`. Đo: không mục thêm nào gộp vào mục cũ (0 mục cũ đổi `ids` / `suppliers`).

## 2. Tệp kèm
- `ban-chuan-hp.tsv`: 233 dòng, cột doc / trường / giá trị / đơn vị / điều kiện / thiếu / ô nguồn / nguồn (NCC, n, bảng, dòng) / NCC.
- `ban-chuan-hp-114.tsv`: 114 model `moi-thieu` của #1304: số thiếu ở main, số thiếu ở nhánh (rỗng hết), chữ đường cũ.
