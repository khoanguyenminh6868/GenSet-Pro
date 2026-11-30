# Dung tích ghi nhầm ô — điều tra + sửa (PR dung-tich-cot-nham, 01/12/2026)

**Kết luận:** soát 331 bản ghi dung tích nghi trên 11.622 bản ghi động cơ có dung tích: KHÔNG ca nào do bộ đọc `catalog.js` lệch cột (mọi bảng bị cờ đều thẳng ô dưới tiêu đề); tất cả là TRANG GỐC ghi sai. Sửa bằng ngoại lệ tường minh `DISP_EXCEPTIONS` (cùng cách khớp `ROW_EXCEPTIONS`), không đổi luật chung.
PR: #1283 NHÁP (đầu 37ea3c97, trên main 58600293); số đo trên nền c670a4ab (#1282 không đụng catalog.js / cn / config-bot). Đo spec-diff gốc ↔ nhánh: **48 bản ghi đổi** (đúng danh sách dự kiến, 0 ngoài), đảo vai 0 → 0. `quality --check` đạt, `verify.mjs` 0 lỗi.

| Ca | Nguyên nhân | Xử lý | Bản ghi |
|---|---|---|---|
| bdadl n129 + fukangsi n2009 (cùng bảng Mitsubishi, 14 dòng mỗi NCC) | Trang: 12 ô = 12 tiêu đề, nhưng ô "排量L" ghi lại số xi lanh, dung tích nằm ở ô "机油容积L" (dung tích dầu không có) | `oil` bỏ cả 28 dòng; `fixspec` dung tích = ô 机油容积L của chính dòng ở 10 model × 2 (đủ (a) hình học ≤ 2 % + (b) ≥ 2 NCC khác); `dropspec` 4 × 2: S6R-PTA (dòng chép 170×220 / 29.96 của S6R2), S12A2-PTA2 và S16R2-PTAW-E (chỉ 1 NCC khác), S12H-PTA (bore 157 → 40,66 L ≠ 37,10; bỏ cả bore) | 28 |
| S16R-PTAA2, S12H-PTA, S12R-PTA2, S6R2-PTA, S6R-PTA "16 / 12 / 6" | như trên | như trên | (trong 28) |
| S6R2-PTAA "6", S12A2-PTA "12" | như trên | `fixspec` → 29.96 / 33.93 | (trong 28) |
| aoke n134 / n136 1106A-70TAG3 "6" | Trang ghi 6 L (25/26 NCC ghi 7 / 7.01); n134 dầu "2419" | `dropspec` disp (+ oil n134) | 2 |
| wintpower n109 b13 1106A-70TG1 ×2, TAG2 "6" | Trang ghi 6 (bảng kế cùng trang 7.01) | `dropspec` disp | 3 |
| mingbang n126 1106C-E66TAG2/3/4 "6.0" | TAG2 chép dòng 1006TAG2 (6.0, 100*127); TAG3/4 105*127 → 6,60 L nhưng không ô nào ghi 6.6 | `dropspec` disp (+ bore TAG2) | 3 |
| huachai n112 F3L912D "2.282L" | Trang gõ nhầm (100×120×3 = 2,83 L); chỉ 1 NCC khác ghi 2.828, không phải mất dấu chấm | `dropspec` disp | 1 |
| QSL9-G2 / G3 8,8 (fdk n1020/n1021, yingtai n101+n2003) | 8,8 = cắt cụt của 8,88; Cummins ghi 8,9 | quyết định (10): `dropspec` disp | 6 |
| rise-power CAT C1.5 "1,5" / "15,2" | KHÔNG sai số: C1.5 (1,5 L) và C15 (15,2 L) là hai động cơ, `keyOf` bỏ dấu chấm gộp chung khoá | để nguyên — **Chờ Khoa (1)** | 0 |
| kubota n125 J324 (việc thêm) | tên trang "50Hz" ↔ tờ "Frequency Hz 60" | `SHEET_FREQ_TRUST`: freq ∅ → 60 | 1 |
| jinlongteng n101 4 dòng UCI274C(80KW) (việc thêm) | Khoa 30/11 22:20Z cho nối | `ALT_OTHER_SUP_CELLS`: `other` → UCI274C-80KW | 4 |

**Giá trị thắng số đông (cách `candidates`, theo dòng) đổi:** S6R2-PTAA dung tích ∅ → 29,96/30 (21 dòng); S12A2-PTA ∅ → 33,9/33,93 (26 dòng). 22 khoá chạm khác: dung tích và xi lanh không đổi; xi lanh không đổi ở mọi khoá. → PR CẦN đo top 30 (thêm: J324 rời 6 lượt HSMT 50 Hz; jinlongteng 4 dòng +43 điểm dự kiến).

**Chờ Khoa (đề xuất):**
1. CAT C1.5 ↔ C15 cùng khoá: đề xuất danh sách tường minh tách khoá Caterpillar "C<số>.<số>" (C1.1/C11, C1.5/C15, C4.4/C44, C7.1/C71) — cần đo vì đổi khoá danh mục.
2. 285 bản ghi còn lại bị cờ B/C (cờ A còn 1: mingbang 1006TAG2 6.0 L là số thật) (TSV `dung-tich-cot-nham-con-lai.tsv`): trang ghi số của model khác / bảng chép sai (agestar n104/n118 cột dung tích lệch một nhóm model, mingbang n124 bảng Mitsubishi số vô nghĩa, mhiet n105, victory n114, kangwo n110, depco S6R-PTA n2122 …). Đề xuất một lượt "gia-tri-sai" riêng: `dropspec` từng dòng, cùng luật này.
3. Bảng có hai cột "缸径 | 行程" riêng chỉ giữ đường kính (`bore` trùng khoá, ô hành trình bỏ): đọc thành "bore × stroke" là sửa luật chung → cần duyệt + đo.
4. S12A2-PTA2, S16R2-PTAW-E: số 33,93 / 79,9 nằm ngay trong dòng, hình học khớp, nhưng chỉ 1 NCC khác ghi; có tờ Mitsubishi thì `fixspec` được.

---

## Chi tiết

### Cách quét
Script `scan.mjs` (thư mục tạm của phiên): mọi bản ghi `fromSupplier` vai engine có `disp`, đọc số lít (cc theo nhãn / > 400), cờ A = dung tích bằng đúng số xi lanh của chính dòng, B = lệch hình học bore × stroke × xi lanh > 5 %, C = lệch > 20 % so với số đông (mỗi NCC một phiếu, ≥ 2 NCC) của khoá. Kết quả gốc: 331 bản ghi (A 37, B 117, C 215, có chồng). Kiểm cột: với bảng mà dòng và tiêu đề cùng số ô, ô của giá trị dung tích nằm đúng dưới tiêu đề dung tích (mọi ca); bảng tiêu đề nhiều tầng có tỉ lệ cờ cao (mingbang n124/n125, agestar n104/n118, mhiet n105, kangwo n110, victory n114) mở tay: ô cũng thẳng, số trên trang sai.

### bdadl n129 / fukangsi n2009
Tiêu đề: `| 机组型号 | 输出功率 | 柴油机品牌 | 发动机型号 | 缸数 | 缸径mm | 行程mm | 排量L | 机油容积L | 燃油消耗 | 机组尺寸 | 重量kg` (12 ô), dòng 12 ô, ví dụ `| BDA-SL600 | 540 /600 | 日本三菱 | S6R2-PTA | 6 | 170 | 220 | 6 | 29.96 | ≤205 | … | 4600`. Số "6" thật nằm dưới tiêu đề 排量L (trang ghi); 29.96 dưới 机油容积L. Bộ đọc gán đúng ô theo tiêu đề nên ra disp = 6, oil = 29.96. Thông số khác của dòng (xi lanh, đường kính, tiêu hao, kích thước, khối lượng) đúng trường. Hành trình 行程mm không vào trường nào (chưa đọc, xem Chờ Khoa 3). fukangsi n2009 là bản chép (ô tiêu hao không có "≤").
Căn cứ (b) từng model: S6R2-PTA depco n2251 29.96, jinjia n108 29.96, wintpower n102 30; S6R2-PTAA depco n2250, jinjia 30; S12A2-PTA depco n2121/n2249 33.93, wintpower 33.9; S12R-PTA/PTA2/PTAA2 depco 49.03, jinjia 49.03/49, wintpower 49; S16R-PTA/PTA2/PTAA2 depco 65.37, jinjia 65.4/65.37, wintpower 65.4; S16R2-PTAW depco, jinjia, wintpower 79.9.

### Kiểm
- `node suppliers/spec-diff.mjs git:origin/main . --gate`: 65.000 → 65.000 bản ghi, khác 48 (disp bỏ 23, disp đổi 20, oil bỏ 29, bore bỏ 3, other 4, freq 1), đảo vai 0 → 0. Danh sách đủ ở TSV `dung-tich-cot-nham.tsv`.
- So độc lập `fromSupplier` / `gensetsOf` / `build()` (script `tsv.mjs`, gốc = worktree origin/main c670a4ab): `fromSupplier` 65.000 → 65.000, 48 bản ghi đổi, 79 giá trị (TSV; cột `sau` trống = bỏ) — khớp spec-diff. `gensetsOf` giống từng byte. `build()`: engines 6.314 → 6.314, 28 khoá khác (24 khoá dung tích / dầu / bore + 4 khoá động cơ của jinlongteng đổi `other`: 4BTA39G13, 4BTAA39G3, 6BT59G1, 6BT59G2; V1305 do tần số); alternators 3.052 → 3.052, 2 khoá khác UCDI274J / UCDI274K (bản ghi đầu phát của bảng nhãn fdk n1020 / n1021 mang chung mảng thông số của tờ, nên `dropspec` disp bỏ cả ở đó — 2 trong 48 bản ghi); controllers, gensets 0 khác.
- Giá trị thắng: script `win.mjs` (cách `candidates`: fact khoá + spec dòng, `geoKeep`, `dispVoters`, `majorityRound` / `majorityOf`), 24 khoá chạm, gốc = worktree `origin/main` c670a4ab.
- Test: `suppliers/dung-tich-cot-nham.test.mjs` (dòng thật), sửa `buoc-3-to-doc-tan-so.test.mjs` (kubota) và `trung-ma-30-11.test.mjs` (jinlongteng).
