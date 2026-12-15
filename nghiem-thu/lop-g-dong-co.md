# lop-g-dong-co — lớp ổn tần ISO 8528-5 của ĐỘNG CƠ (phiên con, 15/12/2026)

**Kết luận:** xong. PR nháp **#1778** (`feat/lop-g-dong-co`, đầu nhánh `dcaced92`), base `feat/on-ap-on-tan-doc` (#1771; #1770 đã squash vào main, base đã gộp main ở `38a7cdaa`, #1778 đã gộp base, không xung đột). Merge #1771 rồi đổi base #1778 sang `main`.
Khoa duyệt 15/12/2026 (cau-hoi `on-ap-on-tan-sua` C2): trường mới `engine.governing_class` (khoá `govClass`, enum G1–G4), KHÁC `genset.iso8528_class`.

**Số liệu chính (đo lại sau khi gộp base: trước = `38a7cdaa` ↔ sau = `dcaced92`, mọi bản ghi, tự chạy):**
- Bản ghi `CAT.fromSupplier` (439 NCC, 86.013 bản ghi): 0 đổi / 0 mất / 0 thêm (CI spec-diff trên `dcaced92` cùng kết quả).
- Fact `modelFacts`: chỉ THÊM 17 fact `govClass` mỗi chế độ (mặc định, `stdKeys`): 16 Perkins + 1 Baudouin; 0 fact cũ đổi / mất.
- Bản chuẩn (`spec-standard.mjs --out`, 11.520 doc): đúng 17 doc động cơ đổi (thêm `governing_class` cờ hãng, `makerKeys` thêm `govClass`); ngoài ra 3 chỉ số `src.row` lùi 1 (dòng câu chèn phía trên, cùng chữ dòng). Tự so 17 / 17 giá trị với chữ nguồn: khớp.
- Top 30 (`do-gop.mjs` trên cloud, cùng bidhist 1.630 doc, 990 gói, 1.129 lượt, 0 lỗi): **giống từng byte** ở cả hai lần đo (`6b702753` ↔ `13d38a86`; `38a7cdaa` ↔ `bc532109`). `bc532109` có thêm 4 dòng câu mà `dcaced92` bỏ; khoá không vào điểm nên kết quả áp cho `dcaced92`. Chỉ ghi chú ổn tần (`info`, do-gop không ghi) đổi ở dòng có động cơ đó.
- Ca soát: FG Wilson n1052 (2206A-E13TAG5, tờ tổ máy "ISO 8528 G3") ↔ Perkins n1067 (tờ động cơ "class G2") → "ổn tần: … cần xác nhận (chưa chấm điểm); dòng chào ghi ISO 8528-5 G3; nguồn ghi khác lớp: tổ máy G3, năng lực điều tốc động cơ G2" (test).
- Test: `suppliers/lop-g-dong-co.test.mjs` (5 test). CI trên `dcaced92`: suppliers (run 49569870756), web, server, spec-diff, khong-cat-chu xanh. `verify.mjs` 0 lỗi. CI từng đỏ hai lần, đã sửa: `web/to-may.js` thiếu trường (13d38a86); 4 bảng `perkins-sheets` (dcaced92, xem C4).

**Câu hỏi** (`cau-hoi/lop-g-dong-co.md`, không chặn): C1–C3 điều phối đã đáp theo đề xuất. C4 MỚI: 4 tờ #1696 (n1014 / 1015 / 1087 / 1088, 2506C-E15TAG1–4) ghi câu G3 nhưng bảng `perkins-sheets.mjs` chỉ giữ dòng của mục "Theo từng mã" → chưa thêm; đề xuất việc riêng nhỏ ở perkins-sheets.mjs.

Danh sách đầy đủ: `nghiem-thu/lop-g-dong-co.tsv` (bảng, fact, doc bản chuẩn, câu không đọc / chưa thêm).

## Chi tiết

### Bộ đọc
`web/catalog.js`: khoá SPECS `govClass` (phần engine, nhãn NEVER: không bảng nào ra khoá này theo nhãn) và `govClassOf(line)` chỉ nhận ba dạng câu (tìm hết ở mọi NCC `engine_maker`):
1. "Governing to ISO 8528-5 class G2 with isochronous capability" — Perkins 15 tờ PDF + 2 trang sản phẩm (2005, 2006).
2. "Electronic governing (conforms to Class G3 ISO 8528-5)" — Perkins trang 115 / 116 (1104D-E44TG / TAG).
3. "| Governor steady state speed stability at constant load (ISO 8528-5 Class G3)2 | ≤ +/- 0.5 %" — Baudouin 6M31G825/5 n1021.

Không đọc (không suy theo kiểu điều tốc): câu hai lớp (5000 Series "G2 and G3"), câu nhận tải (404J-E22TAG n106), câu của tổ máy ("The generator set complies with ISO 8528-5, Class G3", rất nhiều NCC tổ máy), Baudouin n103 (trang tổ máy 20M55), HD Hyundai, Volvo Penta.

### Dữ liệu
Dòng câu thêm vào bảng tờ, nguyên văn đoạn câu (bỏ dấu đầu dòng "l\t" của PDF): `cn/perkins.json` 19 bảng, `datasheets/perkins.json` 15 bảng (trang sản phẩm 115 / 116 / 2005 / 2006 chỉ có ở `cn/`), `cn/` + `datasheets/baudouin.json` 1 bảng. Chèn theo thứ tự chữ nguồn. `maker-datasheets.mjs makerSheet` giữ câu khi dựng lại PDF. Cào lại trang sản phẩm bằng crawl-specs sẽ mất 4 dòng của trang (ghi bẫy ở `suppliers/CLAUDE.md`, test đếm 19).

### Nối luật ổn tần
`spec-wants.mjs fregNoteOf`: lớp G của động cơ = ô điều tốc có "8528 … Gx" (như #1771) + fact `govClass`. Thứ tự / chữ cũ giữ nguyên khi không có fact mới.

### Gợi ý cấu hình không đổi điểm
`config-bot.mjs`: `GOV_CLASS_KEY` bị bỏ khỏi `eKeys` (8 × số khoá fact) và khỏi khối fact in cho agent (`catalogMd`). Không cho vào `STD_ONLY_KEYS` vì khi đó `modelFacts` bỏ fact và luật ổn tần mất vế động cơ. Bẫy: `specKey("Governing to …")` = `gov` → vòng dòng của `modelFacts` gặp câu thì `continue` trước khi đọc nhãn (test: không fact `gov` nào mang dòng câu).

### Bản chuẩn
`spec-standard.mjs makerSheetUses`: fact `govClass` (`sheet`) nhận ở mọi bảng của nguồn, kể cả bảng có tiêu đề cột (2806J-E18TAG1 n2006) và bảng CAT.build đã đọc (Baudouin n1021); CAT.build không ra khoá này nên không đọc hai lần. Lượt đầu (chưa sửa) chỉ 15 / 17 doc. `spec-value-rules.json`: luật enum. Web: `web/to-may.js` thêm trường vào `PART_FIELDS.engine` + `ENGINE_CAT_KEY` (bản sao spec-fields; CI lượt đầu đỏ 3 test vì thiếu, đã sửa ở `13d38a86`); khối động cơ hiện "G2 · 1 NCC ghi".

### Không gán
Trang dòng máy Perkins 115 (1104D-E44TG), 116 (1104D-E44TAG), 2005 (4016-61TRG): danh mục chỉ có mã con (1104D-E44TG1, 1104D-E44TAG1/2, 4016-61TRG1/2/3) → không fact (cùng luật như mọi fact khác của bảng đó).

### Phép kiểm
- Tự chạy: so bản ghi / fact (script riêng, mọi NCC), bản chuẩn `--out` trước / sau, so giá trị mới với chữ nguồn, top 30 `do-gop.mjs` cả hai bản, `verify.mjs`, test liên quan.
- CI: run 49544953874 (suppliers) và các job cùng SHA `13d38a86` xanh; spec-diff bình luận trên PR 0 đổi.
