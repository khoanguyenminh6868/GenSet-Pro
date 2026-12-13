# PDF câu 8 — hạ tầng chung tờ PDF một tổ máy (Khoa quyết 13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- PR 1 (nháp, không merge): #1565 `pdf-cau-8/chung` đầu 28bfb829 (sửa soát N1 ở 92c289c1; đã gộp main gồm #1544, #1546, #1583). #1582 đầu a9dc995b.
- Hạ tầng chung (mọi NCC PDF sau dùng): `sheetTake` (sheet-datasheets.mjs), `sheetConfigs` + `cfgRow` (catalog.js), `configsOf` có cfgRow (to-may.js + spec-standard.mjs), `sheetParts` chặn `mergeRepeats` gộp hai tờ.
- (a) model chưa có trên web: nạp pauway 2 / voltgent 1 / kaihua 34 (2 tờ HC-500GF2 KTA19-G3 hai bản cùng model + động cơ: không nạp).
- (b) động cơ khác web → cấu hình riêng `<model>@<động cơ>`: pauway 19 / voltgent 15 / kaihua 68. Loại trước: mã tờ là mã web VIẾT CẮT mà chính tờ ghi đủ ở chỗ khác — pauway 2 ("D31", "D30"), voltgent 14 (R24/R38 "…A0", "CURSOR13TE2A."); kaihua 2 tờ HC-550GF2 KTA19-G4 hai bản: không nạp. Brief 21/29/70 = 19+2 / 15+14 / 68+2 ✓.
- (c) pauway "基本功率" để trống, không là prime: test trên 106 tờ 柴油发电机组 (không prime, không giữ dòng, không nhãn).
- (d) kaihua 14 dòng web hai mã: 14 tờ vào đúng cấu hình của dòng web (n119), model không tách.
- Lỗi trộn tìm ra khi đo và đã sửa: `mergeRepeats` gộp đầu phát của hai tờ cùng tên tổ máy hai động cơ (KH-250GF / KH-220GF: chung dòng đầu "Model: …kVA KH-…" + chung đầu phát) → số của hai cấu hình lẫn (vd tank 614, fuel 76.74 của tờ QSM11-G1 vào tờ NTA855-G1). Sau sửa: bản ghi tờ không gộp tờ khác.
- SỬA theo soát #1565 N1 (13/12/2026): bản đầu gộp 11 model pauway "403D-15G" (tờ) với "403D-15G L" (web) thành một cấu hình — sai luật "không gộp mã gần giống". Nay `cfgRow` chỉ khi dòng web có MÃ khác (có số, ≥ 5 ký tự); 11 model giữ hai cấu hình y như main (bản chuẩn so từng model = main), test khoá. Đo lại (đầu aaa5d57f ↔ sửa): spec-diff 0 khác, tab-to-may-so 0 lệch, test 3.288 / 0 lỗi, top 30 0 / 1.126 lượt đổi. Rà mọi cặp mã tờ là đầu / đuôi mã web (hoặc ngược lại) ở 3 NCC: 29 cặp (`.tsv` phần "cap-dau-duoi") — 11 pauway "… L" (nay cấu hình riêng), 9 kaihua (d) đuôi của ô hai mã Weichai + Baudouin (gắn cấu hình dòng web, đúng 8d), 8 MTU đuôi F / S + KH-250GF NTA855-G1 (cấu hình riêng), voltgent VYM22-6 4TNV88-GGE (web có dòng cùng mã đúng, không trộn).
- So chữ tờ (153 tờ mới, không lấy mẫu): 9.069 / 9.069 dòng rows nguyên văn trong `sources/<id>/<n>.md`; 8.427 / 8.427 giá trị bản ghi có trong chữ đúng tờ (167 giá trị số + đơn vị ô / dòng kế). 0 thiếu.
- spec-diff (cây gộp ba PR ↔ nhánh): 0 khác, 0 mất, 290 bản ghi thêm / 153 bảng; đảo vai 0 → 0; chuẩn hoá 0 đổi. Bản ghi tờ đợt 1: 0 đổi.
- Bản chuẩn: doc NCC khác 0 đổi. Tổ máy: 69 / 69 model bị tách có cấu hình con không chứa tờ = đúng model cũ; 139 cấu hình chỉ chứa một tờ mới (0 nguồn khác); 14 cấu hình (d) = n119 + tờ. Bộ phận: 14 động cơ + 5 đầu phát mới, 114 doc đổi, giá trị cũ mất 0 (trừ 4 `made_in` "?" → GB / CN theo hãng tờ ghi).
- tab-to-may-so 0 lệch (mọi loại) · verify 0 lỗi · test suppliers 2.945 đạt / 0 lỗi / 2 bỏ qua · web/test 322 đạt · quality --check qua sau ghi mốc (voltage thiếu đơn vị 10,4 → 12,3 %: tờ HC "400/230"; engPower thiếu tốc độ 65,8 → 66,3 %).
- Top 30 (cùng bidhist, gốc = cây gộp ba PR 40325c1b): 485 / 1.126 lượt đổi; 883 dòng vào / 883 ra; MỌI dòng đổi có lý do, 0 chưa giải thích (bảng dưới, `pdf-cau-8.tsv` phần top30).
- PR 2 XONG (nháp): #1582 `pdf-cau-8/pr2` a49c2b26 (base `pdf-cau-8/chung`). genset_type: pauway "开式" 354, voltgent "OPEN + SILENT" 457 / "SILENT" 71, kaihua "open type" 242 / "Soundproof Type" 159 / "Open" 27 / "Silent" 27; iso8528_class pauway G3 434 / G2 47. Thương hiệu, nơi sản xuất, bước tải: KHÔNG tờ nào ghi nguyên văn → không khoá. spec-diff 2.027 bản ghi chỉ thêm hai khoá; tab-to-may-so 0; test 3.272 / 0 lỗi; top 30 0 / 1.126 đổi.
- PR 3 (voltgent Industrial Range + ô nạp khí cắt dòng): CHƯA LÀM — bàn giao `nghiem-thu/pdf-cau-8-ban-giao.md` (phiên đã quá 45 % bộ nhớ).
- Câu cần Khoa quyết:
  1. Đuôi chữ mã MTU tờ ghi mà web không ghi (kaihua 16V4000G23F ↔ 16V4000G23, 12V4000G43S ↔ 12V4000G43 …, 8 tờ): đang là cấu hình riêng (không đoán một mã). Đề xuất giữ.
  2. Tên in trên tờ bị cắt "PWY2500TF-6", "PWY2750TF-6" (tệp …-60.pdf): nạp theo tên in. Đề xuất giữ.
  3. 4 tờ hai bản cùng model + động cơ (HC-500GF2-500 / -512, HC-550GF2-G3A / -G4 cùng in KTA19-G…): không nạp. Đề xuất để vậy đến khi soát mắt PDF.
- Chi tiết: phần dưới; danh sách `pdf-cau-8.tsv` (phần "to": 173 tờ nạp / không nạp; phần "top30": 3.440 dòng đổi trừ "chỉ đổi chỗ").

## 1. Luật nạp (sheet-datasheets.mjs `sheetTake`)
- Nhận: cùng web (như đợt 1) · `moi` model chưa có · `cau-hinh-rieng` động cơ khác · `hai-dong-co` dòng web ghi thêm mã khác. Vẫn không nạp: tần số khác web, hai tờ cùng model + động cơ, tờ tự mâu thuẫn động cơ (voltgent 3).
- Mã cắt: mã tờ (keyOf) là đầu / đuôi thật sự của một mã web cùng model VÀ chữ của chính tờ có mã web đầy đủ như một từ. Không có mã dài trong tờ → động cơ khác (KH-250GF NTA855-G1 vs NTA855-G1A: nạp cấu hình riêng).
- Tờ cũ giữ `n` theo URL; tờ mới: pauway 1461–1481, voltgent 1536–1551, kaihua 1154–1269. Bảng chèn thẳng `cn/` (nguồn tier A, câu trích = dòng đầu), không merge-specs.

## 2. Cấu hình (catalog.js `sheetConfigs`, configsOf)
- Bản ghi tờ (`parts`) mà dòng web cùng model ghi mã của tờ như một từ kèm mã / chữ khác, và không dòng web nào ghi riêng mã đó, mọi dòng như vậy cùng khoá → `cfgRow` = dòng web. configsOf (hai bản sao) lấy khoá động cơ của dòng web cho dòng tờ.
- Đếm: kaihua 28 bản ghi (14 tờ × động cơ + đầu phát), pauway 22 (11 tờ "L"), voltgent 0.

## 3. Top 30 — phân loại mọi dòng đổi (485 lượt)
| loại | số dòng |
|---|---|
| vào: dòng của tờ mới | 491 |
| vào: động cơ / đầu phát / cả hai có tờ mới | 33 / 133 / 51 |
| vào lại (điểm giữ nguyên, dòng khác ra) | 175 |
| ra: động cơ / đầu phát / cả hai có tờ mới | 246 / 105 / 97 |
| ra: bị đẩy ra (điểm giữ nguyên, dòng khác vào) | 430 |
| ra: dòng tờ cũ cùng dòng đầu với tờ mới (HC "MODEL: HC-150GF …") | 5 |
| đổi điểm: động cơ / đầu phát / cả hai có tờ mới | 13 / 38 / 14 |
| đổi chỗ: dòng tờ mới / động cơ / đầu phát / cả hai có tờ mới | 65 / 608 / 686 / 250 |
| chỉ đổi chỗ (điểm giữ nguyên) | 5.256 |
| chưa giải thích | 0 |

## 4. Đo
- Cây: gốc `40325c1b` (#1552 + #1544 + #1546 gộp tay), nhánh `0109f584`. Bidhist tải một lần qua proxy, lưu ngoài repo, dùng chung hai lượt (988 gói, 1.126 lượt).
- So chữ tờ: bản ghi `fromSupplier` của mọi tờ n mới: genset, model, specs, encSpecs, công suất kW / kVA, Hz.
- Bẫy mới ghi ở `suppliers/CLAUDE.md` (dòng PDF đợt 1) và `web/CLAUDE.md` (tab Tổ máy tách động cơ: ngoại lệ cfgRow).
