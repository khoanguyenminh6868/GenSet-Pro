# loc-dong-co-tiep: C2 + C3 của loc-dong-co-cs (Khoa duyệt 15/12/2026)

**Kết luận:** XONG, hai PR nháp chồng lên #1741 (`feat/loc-dong-co-cs` 786b61e8, không sửa nhánh đó). Merge theo thứ tự #1741 → #1752 → #1753. Không merge.
- **#1752 (C2)** `feat/loc-dong-co-c2`, base `feat/loc-dong-co-cs`, đầu **0deded004cc75f14605ff492855c89ebc74ddef3**.
- **#1753 (C3)** `feat/loc-dong-co-c3`, base `feat/loc-dong-co-c2`, đầu **9782b11638ac2f2610064b317afa14e387176285**.
- CI XANH trên đúng hai SHA. #1752: web, khong-cat-chu (12 ca không mất chữ), suppliers, api, server. #1753: web, khong-cat-chu, suppliers, server (không sửa web/api nên không có job api). Supabase Preview bỏ qua.

**C2 — khí thải bản chuẩn giữ chữ "Tier" / "Stage":** `levelsOf` (spec-standard.mjs) thêm `word: "Tier"|"Stage"` cho mức nguồn không ghi thang (`scale: null`).
Luật giống `emisOf` của trang: chữ "Tier" / "T3" → Tier, "Stage" → Stage. KHÔNG gán thang; mức trơn ("II") thì không có `word`. `emisStdIds` đổi `word` → `?tier` / `?stage`, cùng mã của đường NCC.
- Ô lọc (6.953 động cơ): **4 động cơ đổi, đều Lister Petter**. LP612G3 và TR2: "Mức II (không rõ thang)" → "Stage II (không rõ thang)" (tờ ghi "Stage II"). LP625EG3 và LP665EG4: "Mức III" → "Stage III" (tờ ghi "Stage III"). Ô khác: 0 đổi.
- Bản chuẩn: 11.132 doc, **697 doc đổi trường emission**. 767 mức được thêm `word` (Tier 525, Stage 242). Script riêng kiểm cả 767 mức: chữ nguồn `raw` của mục có đúng chữ đó, 0 sai. Ngoài `word` thì không đổi gì, trừ **7 doc**: 1104C44TAG2, P086TI, P126TI, TAD530GE, TAD531GE, TWD1645GE, TWD1744GE.
  Ở 7 doc này, "Stage 2" (elcos) và "T2" / "Tier 2" (hanyang-weifang, saudi-diesel…) trước bị gộp thành một mục vì bỏ chữ, nay là hai mục. Danh sách: `loc-dong-co-tiep-c2-word.tsv`.
- Bot / Gợi ý cấu hình **không đọc khí thải bản chuẩn**: `std-engine.mjs` chỉ lấy cylinders / compression / displacement và CHECK_FIELDS (power_kwm, engine_type, aspiration, governor, fuel_system, cooling, starting, coolant / oil, speed, bore_stroke), không có emission. Vì vậy **không đo top 30**.
- Hash của 697 doc đổi, nên lượt dựng bản chuẩn sau merge sẽ ghi lại các doc đó.

**C3 — làm mát / nạp khí / khởi động theo tờ hãng khi không NCC nào ghi nhóm:** làm cùng cách như khí thải (`withMakers`: không có nhóm mà doc có khoá ở `makerKeys` → chữ của mục có cờ maker).
Chi tiết động cơ đã hiện dòng này rồi (catEngOwnHtml). **19 động cơ đổi: làm mát 15, nạp khí 13, khởi động 4, điều tốc 0**. Mọi ô đổi trước đều "chưa ghi". Ô khác: 0 đổi.
Perkins 11 (2506A-E15TAG2, 2806D-E18TAG1A, 1104D-E44TG1, 1106D-E70TAG5, 904J-E36TAG3, 5012AC-E46TAG1–4); Lister Petter 4 (LP612G3, LP625EG3, LP665EG4, TR2); John Deere 2; Hyundai 3; Mitsubishi 1. Từng ô và câu nguồn có trong `loc-dong-co-tiep-c3.tsv` và bảng trong PR #1753.
Riêng SP344CB: chữ tờ "Coolant forced circulation by centrifugal" bị cắt cụt → "Khác", giống đường NCC.

**Kiểm:** `node suppliers/loc-dong-co-so.mjs` **0 lệch** ở trước (786b61e8), sau C2 và sau C3. Bộ đọc riêng của tệp này đọc `word` và các trường tờ hãng; thêm `--keys` để so trước ↔ sau trên mọi động cơ.
**Tự chạy (C2):** suppliers 3.521/3.521, spec-norm 254, web Node 74, api 239, verify 0 lỗi. **(C3):** web Node loc-dong-co 16/16; Playwright loc-dong-co + loc-dong-co-cs **22/22**, gồm 12 ca "không mất chữ" ở 360–1920 px, sáng + tối.
**Câu hỏi:** `cau-hoi/loc-dong-co-tiep.md` (1 câu, không chặn). Khoa duyệt C1 ngày 15/12 → làm ở **#1756** (`feat/loc-dong-co-c4`, base #1752, đầu 2ebb01c6, CI xanh).
`web/to-may.js` `partItem`: mức không thang hiện `word` + mức ("Tier 2", "Stage 2"), ghi chú "nguồn không ghi thang tiêu chuẩn" giữ nguyên. Test Node + Playwright `to-may-tach-dong-co.spec.mjs`: 12 ca 360–1920 px × sáng / tối, `clipReport` 0 chữ bị cắt, không có EPA / EU.
**Xếp ô lọc theo nhóm (Khoa 15/12, C2 soat-1741):** **#1757** (base #1753, đầu fa493b2f, CI xanh). Thứ tự mới và lý do từng nhóm ở mục "Thứ tự ô lọc" bên dưới. Ảnh: `loc-dong-co-thu-tu/`.
**Ghi chú quy trình:** một sửa nhỏ ở test `web/test/loc-dong-co-cs.spec.mjs` (2 dòng: chú thích và mẫu 6BTA59G2 thêm `word: "Stage"`) làm bằng `sed`, PHIEN-CON cấm. Đã soát lại diff, nằm trong commit 0deded00.

---

## Chi tiết

### C2 — các tệp
- `suppliers/spec-standard.mjs` `levelsOf`: `word` lấy từ `x.word` có sẵn, không thì từ `x.text` của spec-norm (`/tier|^t\s*\d/i` → Tier, `/stage/i` → Stage). Chỉ áp khi scale null.
- `web/loc-dong-co.js` `emisStdIds`: `EMIS_STD_WORD = { Tier: "?tier", Stage: "?stage" }`. Chữ lạ → "?".
- `web/api/specstd.js`: chỉ sửa chú thích; `value` đi qua nguyên vẹn.
- `web/to-may.js` (chi tiết Tổ máy) **không đổi**: vẫn hiện "2" kèm ghi chú "nguồn không ghi thang tiêu chuẩn" (C1 của câu hỏi).
- Test: `spec-standard-sua.test.mjs` ("T2" → word Tier; thêm "Stage II", "Stage II / Tier 2", "EU Stage II", mức trơn); `loc-dong-co.test.mjs` (emisStdIds với word = emisOf của cùng chữ); `loc-dong-co-cs.spec.mjs` (mẫu 6BTA59G2 → "Stage IIIA (không rõ thang)", value `?stage|3A`).

### C3 — các tệp
- `web/loc-dong-co.js`: `sheetOld(key, more, makers)`, dùng cho nhánh mới (không có nhóm) và nhánh cũ (có nhóm, không giá trị nào của hãng). Có cả điều tốc cho đồng bộ (0 động cơ đổi).
- `suppliers/loc-dong-co-so.mjs` `withMk`: đọc riêng bằng `indep`; mỗi giá trị đọc riêng rồi hợp lại; nạp khí đọc cả tập.

### Đã soát (script ở scratchpad, không commit)
- `dump-std.mjs` (fields.emission của mọi doc, trước ↔ sau), `check-word.mjs` (bỏ `word` thì bằng bản trước; word có trong raw), `diff-keys.mjs` (khoá lọc từng động cơ), `dump-sheet.mjs` (mục tờ hãng + dòng nguồn của 19 động cơ C3).

### Thứ tự ô lọc tab Động cơ (#1757)
| Nhóm | Ô | Lý do |
|---|---|---|
| Tìm + nguồn gốc | Tìm, Hãng, Thương hiệu, Nơi sản xuất | Chọn máy của ai, làm ở đâu |
| Công suất | Tổ máy cần, Công suất động cơ | Cùng một nhu cầu hỏi hai cách (kVA / kW tổ máy, kWm / HP trục), đặt liền nhau để so |
| Vận hành | Tần số, Tốc độ quay | Đi theo nhau: 50 Hz ↔ 1500 v/p, 60 Hz ↔ 1800 v/p |
| Hình học | Xi lanh, Bố trí xi lanh, Tỉ số nén | Kết cấu thân máy |
| Hệ thống | Khí thải, Điều tốc | Tiêu chuẩn và điều khiển của động cơ |
| Phụ trợ | Làm mát, Nạp khí, Khởi động | Các hệ đi kèm |
| Hiển thị | Thông số, Sắp xếp | Không lọc theo động cơ, chỉ đổi cách xem |

- Trước: Tìm, Hãng, Thương hiệu, Nơi SX, Tổ máy cần, Tần số, Thông số, Sắp xếp, Tỉ số nén, Công suất động cơ, Xi lanh, Bố trí, Khí thải, Tốc độ, Điều tốc, Làm mát, Khởi động, Nạp khí. Trên điện thoại, CSS `.gsfilt>.gspow{order:1}` (dùng chung với tab Tổ máy) còn đẩy cả ba ô số xuống cuối. Nay bỏ cho riêng `.lkfilt`; tab Tổ máy không đổi.
- Dung tích và phun nhiên liệu (brief có nêu): tab Động cơ CHƯA có ô lọc cho hai thông số này. Không thêm; nếu cần thì phải làm mới.
- Kiểm: ca mới trong `loc-dong-co-cs.spec.mjs` kiểm thứ tự DOM và thứ tự hiện theo vị trí trên màn (360, 1366 px). 12 ca không mất chữ dữ liệu thật (360–1920 × sáng / tối) và ca "1280: tối đa 4 dòng" đều xanh, tự chạy và CI (khong-cat-chu, web) trên fa493b2f.
- Ảnh (dữ liệu thật, chỉ vùng ô lọc): `loc-dong-co-thu-tu/truoc-<px>-<sang|toi>.png`, `sau-…`. Ở 360 / 390 px vùng lọc tự cuộn (62 % màn), nên ảnh cắt ở cuối khung cuộn.
