# Nghiệm thu: đường kính × hành trình, 5 câu Khoa quyết 01/12/2026 (duong-kinh-hanh-trinh-2)

- **Kết luận:** làm đủ 5 câu trên nhánh `duong-kinh-hanh-trinh`, đầu nhánh **d3646dcd** (trên f7d4569a, main 155604fa không đổi: không có gì mới để gộp). Đã push, CHƯA PR (theo brief). **Giá trị cũ bị đổi / mất so với main: 0.**
- **Số theo mục** (spec-diff `git:origin/main` ↔ nhánh, MỌI bản ghi: 65.000 → 65.000, **1.241** bản ghi đổi, 0 mất, 0 thêm, đảo vai 0 → 0, 26 NCC):
  - (1) đọc tiếp sau cặp: **258 giá trị mới**, 149 bản ghi, 4 NCC: dầu 78 + nước 78 + kích thước 30 (victory n104 / n112), dung tích 70 (kente 24, wintpower 45, jichai 1), tốc độ 2 (jichai). Ước của báo cáo trước có honny / frs / zhengdian và +1 xi lanh: là số do lượt đi THAY / trùng số của lượt khác, nay bị chặn (mục 1).
  - (2) inch có đơn vị: **38 bản ghi** hipower (19 bảng × động cơ + đầu phát), `mm_from_in` mới.
  - (3) ô hai đơn vị: **14 bản ghi** kubota (đọc phần mm). agco n1002: bảng không ra bản ghi nào → 0 (spec-norm đọc được ô nếu sau này có bản ghi).
  - (4) ô gộp: **333 giá trị `bore` + 333 `cyl`** (gordon 55, jinlongteng 128, weiman 140, changchai 6, jet n109 4); 0 dòng mâu thuẫn ô xi lanh riêng (không dòng nào có ô riêng).
  - (5) victory n114: **16 bản ghi** khối N2 không còn `bore` 105 × 120 (so với lượt trước; main vốn không có).
  - Phần lượt trước giữ nguyên: 361 cặp hoàn tất (số đường kính cũ giữ), 495 cặp thêm (511 − 16 của mục 5).
- **Soát mục 1 theo trường (TSV `duong-kinh-hanh-trinh-2.tsv`, 258 dòng):**

  | trường | khớp | lệch | không kiểm được |
  |---|--:|--:|--:|
  | dầu (ô nguồn, đúng cột, "(L)") | 78 | 0 | 0 |
  | nước làm mát (ô nguồn, "(L)") | 78 | 0 | 0 |
  | kích thước (ô nguồn, "(mm)" dòng đơn vị) | 30 | 0 | 0 |
  | tốc độ (ô nguồn "RPM,r/min") | 2 | 0 | 0 |
  | dung tích (hình học dòng + NCC khác đúng mã) | 54 (24 hình học + NCC khác, 30 chỉ hình học) | 16 (9 lệch hình học > 5 %, 7 mâu thuẫn NCC khác) | 0 |

  Khối chép victory n114: 0 giá trị mục 1 lọt vào (lượt đi n114 không qua cột tách đôi nào mới; dầu / nước / dung tích của n114 là số main đã đọc, ngoài phạm vi, xem nhánh `cot-chep-lech`).
- **Giá trị cũ đổi: 0.** `cmp.mjs` so từng spec: 361 "đổi" đều là cặp hoàn tất của lượt trước (số đầu = số cũ; 6 dòng koten / repower chỉ khác chữ "mm"). Chuẩn hoá: 1.676 thông số đổi đều là spec mới / cặp hoàn tất.
- **`build()` (khoá động cơ, số qua spec-norm, `-build.tsv`):** 6.314 → 6.314 khoá. Lần đầu có số: bore 143, xi lanh 28, dung tích 19. Kết luận số đông đổi: bore 42 (đa số từ "1 NCC" → thắng, cùng số), xi lanh 2 (6126-68DE, BF6M1015C-G2A: thêm phiếu cùng số). Thành mâu thuẫn: dung tích 5 (N4105ZDS, N4105ZLDS, 4RT55-88D, 4RT55-110D, 4YT23-20D: đều là số wintpower ở danh sách nghi), bore 14 (13 của lượt trước). `win` chữ: xi lanh 23 khoá, bore 58, dung tích 1 đổi (đếm theo chữ, `candidates` đếm theo số).
- **Cờ hình học:** `geoKeep` đổi ở 10 khoá có cả dòng tốt lẫn xấu: KTA38-GA 2/0 → 2/1, 4RT55-88D 1/0 → 1/1, 4RT55-110D 1/0 → 1/2 (mới của lượt này) + 7 của lượt trước. `calcL`: 152 → 158 khoá (lượt trước 159; L12V200ZLT-2 nay có dung tích ghi 96,1 nên không tính nữa).
- **Kỳ vọng đo top 30** (thử `candidates` 12 gói giả, KHÔNG đo toàn bộ): G1, G2, G4, G6, W2, W3, W4: top 30 / dropped giống main. Đổi:
  - gói "≥ 12 L" quanh 250 kVA: dòng 6126A-260DE (7 dòng) và 6126-42DE (5 dòng) mới bị `ruled: disp` (−600) vì wintpower ghi 10,09 / 11,97 và 9,73 (nghi sai, câu 1, 2 dưới); top 30 thử không đổi.
  - gói "4 xi lanh": weiman D226B-3 / TD226B-3 thêm `ruled: cyl` (ô gộp ghi 3 xi lanh, đúng). Gói "≥ 6 L": 4RT55-88D vẫn bị loại (cyl), không còn `disp`.
  - Còn lại chỉ đổi điểm ≤ 2 dòng / gói, thứ tự top 30 có thể đảo ở dòng hoà. Lượt đo của điều phối: soi gói ≥ 10–12 L dải 200–300 kVA (Ricardo/Kofo 6126), gói ghi số xi lanh đúng (weiman, jinlongteng, gordon), gói Cummins KTA38 12 xi lanh.
- **Kiểm đã chạy:** `verify.mjs` 436 hồ sơ 0 lỗi; `quality --check` đạt, baseline KHÔNG đổi; `node --test suppliers/*.test.mjs` 2.165 / 2.167 (2 skip); `web/test/*.test.mjs` 238 / 238; `bot/test` 183 / 183; test mới `suppliers/duong-kinh-hanh-trinh-2.test.mjs` 11 test (dòng thật mỗi mục + ca âm); `spec-readers.test.mjs` đạt (conversions.js / spec-norm.js / catalog.js đã ở READERS, dấu phiên bản đổi theo băm tệp, không thêm tệp mới). **Chưa chạy:** CI (chưa PR), `spec-diff.yml`, Playwright, dựng `spec_std` thật, đo top 30.
- **Giá trị nghi sai, chờ Khoa quyết** (đều ĐANG được đọc như nguồn ghi, không tự bỏ):
  1. wintpower n103 6126-42DE / 6126-42D / 6126-68D dung tích 9.73 (6 bản ghi): 6 × 136 × 130 của chính dòng = 11,33 L (lệch 16,5 %), không NCC khác ghi dung tích. → Đề xuất `dropspec` disp (như N1 của dung-tich-285).
  2. wintpower n103 4RT55-88D 6.49, 4RT55-110D 6.75 (3): dòng ghi 4 × 105 × 125 = 4,33 L (lệch 33–36 %), powerpack / waeta ghi 5,32. → Đề xuất `dropspec` disp.
  3. wintpower n103 6126A-260DE hai dòng 10.09 (126 × 135) và 11.97 (126 × 160), mỗi dòng tự khớp, không NCC khác ghi. → Đề xuất giữ (nguồn ghi), hỏi NCC; biết trước: gói ≥ 12 L loại 6126A-260DE.
  4. wintpower n103 N4105ZDS / N4105ZLDS 4.33 (5) và 4YT23-20D 2.04 (2): dòng tự khớp, NCC khác ghi 4,15 (powerpack) / 2,31 (waeta), một NCC mỗi bên. → Đề xuất giữ (như N3).
  5. jinlongteng n101 KTA38-GA ô gộp "6×159×159": 6 xi lanh, 7 NCC ghi 12, dòng tự mâu thuẫn (18,9 ↔ 37,8 L; `geoKeep` đã rời phiếu xi lanh của dòng). → Đề xuất `dropspec` cyl, giữ bore 159 × 159.
  6. weiman n110 QSKT19-G3 ô gộp "6×170×170": 23,15 L ↔ dòng ghi 19 L (lệch 21,9 %); QSK19 các NCC khác 159 × 159. → Đề xuất `dropspec` bore.
  7. gordon n101 6126-42DE 126 × 130 ↔ wintpower 136 × 130; N4105ZD / ZLD 105 × 120 ↔ jet 105 × 115 / 125; R6108ZLD 108 × 135 ↔ hanyang 108 × 125 (một NCC mỗi bên). → Đề xuất giữ.
  8. victory n114 ba dòng WP4D66 (V45F, V55F 50 Hz; V55F 60 Hz) có `bore` 105 × 120 từ lượt trước, ngoài N2; cot-chep-lech ghi WP4D66 thật 105 × 130 (6 NCC). → Đề xuất thêm `dropspec` bore cùng mục 5.
- Báo cáo đầy đủ: mục dưới. TSV: `duong-kinh-hanh-trinh-2.tsv` (258 giá trị mục 1 + soát), `-ban-ghi.tsv` (mọi giá trị đổi main ↔ nhánh, cột "mục"), `-muc-2-4.tsv` (soát mục 2–4: hình học, NCC khác), `-build.tsv` (khoá `build()` đổi). Script: `dau-vao/duong-kinh-hanh-trinh-2/` (đường dẫn tuyệt đối của phiên cloud).

---

## 1. Đọc tiếp sau cặp (câu 1)

- `walkedSpecs`: gặp cặp đường kính / hành trình (`boreStroke` đọc được) thì bước qua ô bạn (ô kế tiếp trên hướng đi) và đi tiếp; ô bạn nằm phía sau lượt đi (lượt bắt đầu giữa hai ô) thì dừng như cũ.
- Số đọc sau cặp mang cờ `past` và CHỈ THÊM: khoá chưa lượt nào khác đọc hay bỏ, ô không lượt nào dùng, các lượt `past` cùng khoá phải cùng ô; không tham gia luật "một ô hai nhãn" và "hai cột cùng loại lấy cột trái", không tính vào ngưỡng "≥ 2 số" của lượt từ mép phải.
- Vì sao chặt vậy: bản thả lỏng (số sau cặp như số thường) làm kente n159 / n175 đổi nhãn kích thước của 20 bản ghi từ "L×W×H（MM）" sang "Open Typ Dimensioun" (cùng ô, spec-norm mất đơn vị mm) và thêm +1 xi lanh, +1 bore của jichai 12V175PZL qua lượt mép phải: không còn.
- Victory n104 / n112: tiêu đề "BORE (mm) | STROKE (mm) | LUB-OIL CAPACITY (L) | COOLANT CAPACITY (L) | Open type Dimensions L*W*H" thẳng ô từ ô động cơ (soát từng ô bằng chỉ số tiêu đề + độ lệch ô động cơ: 186 / 186 đúng ô).
- kente n102, wintpower n103 / n103 b8 "displacement" dưới dòng đơn vị "L"; jichai n113 "Total piston displacement,L", "RPM,r/min". L20V190ZLT-2 144,6 L không đọc (ngoài dải `likely` ≤ 100 L khi bản ghi không có kW tổ máy, như mọi bảng).

## 2. Inch (câu 2)

- `conversions.js` `mm_from_in`: L (mm) = L (in) × 25,4, căn cứ "1 in = 25,4 mm (định nghĩa 1959; NIST SP 811)"; tích làm tròn đúng (số chữ số thập phân của số inch + 1): 5.67 → 144.018, 6.5 → 165.1.
- `catalog.js` `BORE_VALUE`: thêm dạng "a x b in / inch / inches" (đơn vị ghi trong ô). `spec-norm` `bore()`: ô inch, nhãn / ô đơn vị không ghi mm → đổi cả hai số, `unit: "mm"`, `conv: { formula: "mm_from_in", from: { bore, stroke, unit: "in" } }`. Ô inch mà nhãn / ô đơn vị ghi mm → không đơn vị. Số trơ không ghi in → như cũ (thiếu đơn vị).
- Bản chuẩn: giá trị "144.018 × 165.1" mm, luật `dau-nhan` như mọi cặp; `spec-standard-check` so với `normText` (cùng số) nên giải thích được. READERS không đổi (tệp đã có).

## 3. Hai đơn vị (câu 3)

- kubota (tờ dọc): ô đơn vị "mm (in.)" (`BORE_TWO_UNIT`) không còn bị coi là giá trị; spec giữ ô nguyên văn + `unitCell: "mm (in.)"`. spec-norm: ô "A x B (C x D)" và ngoặc / nhãn / ô đơn vị nói cặp trong ngoặc là inch, phần trước ngoặc có mm (ô, nhãn hoặc ô đơn vị) → đọc A × B mm như ghi.
- agco "110 mm / 132 mm (4,33in / 5,20in)": spec-norm đọc 110 × 132 mm (test); bảng n1002 không ra bản ghi → 0 giá trị.

## 4. Ô gộp (câu 4)

- Khảo toàn `cn/` (`combo.mjs`): 725 ô dạng "N-d×s" / "N×d×s", phần lớn là kích thước cm. Nhãn ghi đủ ba thành phần đúng thứ tự: gordon "Cylinder- Bore×Stroke / Qty.-mm", weiman / jinlongteng / keliang "Cylinder *Bore*Stroke (Qty*mm*mm)", changchai "缸数-缸径x行程(mm)" / "气缸数/缸径X行程mm", jet "Cylinder NO.-bore×stroke (mm)", rise "Cylinder number-cylinder bore× stroke(mm)", huayuan "缸数*缸径*行程", sdec "No. of Cylinders×Bore×Stroke", yuchai "Number of cylinders, Bore×Stroke(mm)". Không đọc (nhãn không nêu số xi lanh): cameo "Cylinder bore x stroke", koop "Cylinder diameter*stroke", frs n108 "缸径*行程".
- Ra bản ghi: gordon, jinlongteng, weiman n109–n111, changchai n2002 / n2003, jet n109. Không ra: huayuan, rise n114, sdec n2012, yuchai n123, jet n108 / n110 (bảng không cho bản ghi nào), keliang, weiman n114 (tiêu đề hai tầng lệch ô, lượt đi không tới đúng ô: không ép).
- Ô gộp cho một spec `bore` "d × s" (`joinedCells` = ô nguyên văn) mang `comboCyl`; `comboCyls` (cuối `fromSupplier`, trước `rowExceptions`) thêm `cyl` khi dòng không có ô xi lanh riêng; trùng số → chỉ cặp; khác số → bỏ ô gộp + note "ô gộp xi lanh-đường kính×hành trình". Lượt đi vẫn DỪNG ở ô gộp (không thêm số sau nó).
- Soát (`-muc-2-4.tsv`, 295 bản ghi động cơ mục 2–4): mục 4 khớp NCC khác 148, khớp một phần 55, khớp hình học (không NCC khác) 22, không kiểm được 26, khác NCC khác 9 (câu 7), lệch hình học 2 (câu 5, 6). Xi lanh: chỉ KTA38-GA trái NCC khác.

## 5. victory n114 (câu 5)

- Thêm khối mục `dropspec` `bore` sinh từ chính danh sách `DISP_285` nhóm N2 victory (16 dòng, khớp như N2: NCC + n + tổ máy + dòng nguyên văn), không sửa dòng nào của khối cũ.

## 6. Chưa làm / bị chặn

- Chưa PR (brief). Không bị chặn quyền. Script dùng `/home/user/GenSet-Pro`, `/tmp/base` (worktree origin/main), `/tmp/prev` (f7d4569a).
