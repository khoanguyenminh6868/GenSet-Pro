# Sửa PR #1609 (Winco) theo soát `soat-1609.md` — 13/12/2026

**KẾT LUẬN: ĐÃ SỬA ĐỦ 5 MỤC BRIEF, PR nháp #1609 nhánh `pdf/winco`, đầu nhánh `aae96747`** (gộp main `8f94f707` ở `a6daea53`, sửa ở `aae96747`). Không merge.
1. Gộp `origin/main` (8f94f707): xung đột 2 tệp, giữ cả hai bên: `suppliers/CLAUDE.md` (dòng "Tờ PDF một tổ máy" lấy bản MỚI của main + giữ dòng "Tờ Winco"), `web/catalog.js` (khối `wincoRecords` + khối pauway của main; khoá `mergeRepeats` gộp cả hai hậu tố `sheetSet` và `sheetParts`). Dữ liệu riêng (`cn/winco.json`, `sources/winco/*`) giữ nguyên khi gộp.
2. `WINCO_SPEC_SKIP` (catalog.js): không nạp ô tỉ số nén n1021 (NEF67TE2PV 16.5:1, một nguồn), n1027 / n1028 (TAD1641GE / 1642GE 17.0:1 ↔ 16.5:1 của kaihua-genset / lees-power / zhengdian-zhengzhou). Mỗi mục có dòng nguyên văn + lý do; chỉ áp khi dòng tờ còn y nguyên; ghi note `unread`. Tệp nguồn và dòng `rows` giữ nguyên.
3. `WINCO_KVA_TYPO`: DR20I4 dòng `| 120/240 | 3-PH | 0.8 | 18,000 | 22.5 | 54 | 20,000 | 2 | 60 | 70A` → standby {kW 20}, kVA bỏ; STANDBY AMPS 60 được nhận (khớp 20 kW / 0.8 / 240 V). Một dòng duy nhất (test đếm).
4. n1066 W6010KE-03/C, n1076 EC6010KE: dòng biểu ngữ "Kohler Industrial Diesel Engine" giữ trong `rows` (bộ lọc `WINCO_DIESEL_BANNER`) → KD440 `fuel: diesel`, `fuelFrom: A`, `fuelWhy: tờ ghi "Kohler Industrial Diesel Engine"`. `rows` của `cn/winco.json` và `datasheets/winco.json` thêm đúng 2 dòng đó (= `sheetPick` trên chữ tệp nguồn; 66 tờ còn lại giống từng dòng).
5. Honda / Vanguard / CRX: KHÔNG gắn xăng (test kiểm ≥ 12 bản ghi động cơ để trống, 0 bản ghi "gasoline"). DP3000HR (GX160) vẫn vào top 30 IB2300027073#1 như soát mục 4 — chờ Khoa quyết câu (b).
**Số đo (đủ bộ, bidhist 13/12/2026 07:50 UTC, 1.630 doc, 990 gói, 1.129 lượt, 0 lượt lỗi):**
- Gộp-trước-sửa (`a6daea53`) ↔ sau (`aae96747`): top 30 đổi **5 / 1.129** lượt; `all` đổi 6 lượt; **124 dòng ứng viên TAD1641GE (76) / TAD1642GE (48) bị bớt** ở 5 lượt soát nêu (IB2200083057#0, IB2300092659#0, IB2400041536#0, IB2500474803#0, IB2600478079#0) — đúng 124 dòng của soát; **0 dòng đổi điểm**; 1 dòng thêm = sr-genset NEF67TE2PV ở IB2200069185#0 (điểm 731, vào lại top 30). Mục 3 / 4: 0 dòng đổi ở Gợi ý.
- main (`8f94f707`) ↔ sau: top 30 đổi 99 / 1.129; `all` đổi 266; 92 dòng thêm (đều NCC winco), 9 dòng bớt (NEF67TE2PV 6 lượt — đều vì dung tích, không còn lượt nào vì nén; airman 4LE2T 3 lượt — dung tích 2.2 L); 1.487 dòng đổi điểm, đều tăng, đều có khoá động cơ / đầu phát của tờ Winco mới; 0 dòng TAD1641 / 1642GE đổi. Mọi lượt top đổi có ≥ 1 thay đổi gốc trong cùng lượt.
- Bộ kiểm `soat-1609-kiem-gia-tri.mjs`: 9.626 mục, 9.622 khớp, 4 thiếu, **0 lệch** (trước: 9.644 / 9.639 / 5 / 0). Khác biệt đủ bộ (26 dòng diff): −21 mục compr (n1021 ×5, n1027 ×8, n1028 ×8), DR20I4 standby kW THIẾU → KHỚP, +1 STANDBY AMPS 60, +2 nhiên liệu diesel KD440 (−21 + 3 = −18 mục); không mục nào khác đổi.
- verify 0 lỗi (438 NCC); `quality --check` không xấu đi; spec-diff main ↔ sau: 75.379 → 75.741, 0 đổi, 0 mất, 362 thêm, 1 NCC (winco); tab-to-may-so 0 lệch cả 10 mục; test suppliers 3.056 ca: 3.054 đạt, 0 hỏng, 2 bỏ qua; web spec-norm 251 / 251, nhóm node của test-web 61 + 1 đạt.
**Câu chờ Khoa (giữ từ soát):** (a)(c) bỏ nén ba tờ đã làm tạm theo điều phối — Khoa chốt giữ / bỏ; (b) xăng cho Honda / Vanguard: chưa làm; (d) thứ tự merge #1604.
Tệp chi tiết: `winco-sua.tsv` (phần `gộp-trước-sửa↔sau` 141 dòng, `main↔sau` 1.948 dòng, `kiểm-giá-trị` 26 dòng).

## Chi tiết

### Gộp-trước-sửa ↔ sau: mọi dòng top 30 đổi (17 dòng)
| Lượt | Thay đổi |
|---|---|
| IB2200069185#0 | VÀO sr-genset NEF67TE2PV/UCI274G (731, dòng soát mục 3 nói "có thể oan" — nay không bị loại vì nén); RỜI jet-power 1106A70TAG3 (467, cùng điểm, chọn lại) |
| IB2200083057#0 | RỜI kaihua-genset + powerzoo TAD1641GE (229, bị loại lại như trước PR); VÀO comappower TAD1650GE, uleengen YC6TD600LC20 (chọn lại) |
| IB2300092659#0 | RỜI kaihua-genset TAD1641GE (287), dingbo TAD1641GE (284); VÀO voltgent 6ETAA128G3101, victory-generator TAD1650GE |
| IB2400041536#0 | VÀO jet-power TAD1650GE (259); RỜI elitech-power YC6T600LD20 (chọn lại) |
| IB2500474803#0 | RỜI dingbo TAD1641GE (284), sr-genset TAD1641GE (232); VÀO rcg-power TAD1641GEB, jet-power K25G829D |
IB2600478079#0: chỉ `all` đổi (dòng TAD164x bớt ngoài top 30). Không lượt nào khác đổi.

### Vì sao tỉ số nén bỏ bằng ngoại lệ, không bằng luật chung
Theo `PHIEN-CON.md` (ca lẻ mâu thuẫn nguồn: tường minh từng ca). Bộ đọc vẫn đọc được ô (test kiểm `sheetPick` ra 16.5 / 17.0); chỉ bản ghi bỏ. Tờ đổi số (đọc lại ra dòng khác) thì ngoại lệ tự hết hiệu lực và test đỏ, không lặng lẽ bỏ số mới.

### Bẫy ghi vào `suppliers/CLAUDE.md` (mục Tờ Winco, (9))
Đổi bộ lọc dòng của `SHEET_PICK.winco` thì dựng lại `rows` của cả `cn/winco.json` và `datasheets/winco.json` (= `sheetPick` trên chữ sau dòng `From:`), không thì test "đọc lại từ dòng đã giữ" và `reread` lệch.

### Không làm / chưa kiểm
Không truy cập wincogen.com. Không gắn xăng. Playwright đủ bộ không chạy lại ở phiên này (soát đã chạy trên 73d3562f: 7 ca hỏng do môi trường, có sẵn ở gốc); CI của PR trên aae96747 xanh: web (gồm Playwright), suppliers, spec-diff, server.
