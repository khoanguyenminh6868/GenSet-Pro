# Cột chép lệch của victory-generator n114 và agestar (điều tra, 01/12/2026, KHÔNG sửa mã, KHÔNG PR)

- **Kết luận:** khối chép có thật ở 2 bảng victory (n114 b23 50 Hz, b24 60 Hz) và 4 bảng agestar (n104 b5, n118 b29 chép phần phải từ b4, b28; n110 b15 chép kích thước từ n121). Căn cứ đủ để áp **81 mục `dropspec`** (gói 1) hoặc **119 mục** (gói 2, kèm 38 mục ngoài brief). Đầu phát (agestar) cần cơ chế mới nên tách riêng. Không bản ghi nào mất / thêm (65.000 → 65.000).
- **Số bảng đã quét:** victory 56, agestar 35 (mọi bảng `specTables`). Khối chép thật: victory 2 bảng (26 dòng); agestar 4 bảng (b5, b29, n110 b15, n103/n107 vài ô khối lượng). Mọi bảng khác có bộ số lặp là lặp hợp lệ (cùng họ động cơ, cùng khung): xem mục 6.
- **victory n114, khối ô** `6 | 105 | 120 | 6.25 | 14 | 25.8` (xi lanh, đường kính, hành trình, dung tích, dầu, nước làm mát) chỉ đúng cho D226B / TD226B (3 xi lanh); bảng chép cho WP4D…WP13D (4,5 – 12,5 L). 26 dòng × 10 cột = 260 ô (ma trận: `cot-chep-lech-ma-tran.tsv`).
- **Ô sai victory, theo cột:** xi lanh 6 (đã ở PR #1295) · dung tích 19 (16 đã bỏ ở #1293, **3 mới**: V45F, V55F 50 Hz; V55F 60 Hz, vì 4.16 = 105×120×4 mà WP4D66 thật 105×130 = 4.5 L) · dầu bôi trơn **14 mới** · nước làm mát 14 nghi (mức B) · hành trình 19, đường kính 5 (bản đọc KHÔNG đọc hai cột này) · tiêu hao 227 g/kWh, điện áp khởi động, kích thước, khối lượng: để lại (mục 2).
- **Ô sai agestar n104 / n118:** dung tích 78 ô sai, đã bỏ hết ở #1293 (0 còn sót). **Mới:** b5 / b29 chép nguyên "điều tốc, dung tích, đầu phát, kích thước, khối lượng" của dòng cùng chỉ số ở b4 / b28 dù tổ máy khác: mức A 6 dòng, mức A2 26 dòng, mức B 11 dòng (để lại), 31 dòng không dấu hiệu. Thêm mức C: 10 ô khối lượng / kích thước của b4 / b28 dòng GC-440 / 480 / 495 (nhẹ hơn máy 313 kVA) nhưng chưa biết ô nào sai: để lại.
- **Ngoài brief nhưng cùng loại (agestar):** n110 b15 (60 Hz mở) ghi kích thước của bản có vỏ cách âm n121 b33 ở **33/33 dòng** (khối lượng vẫn của bản mở); n103 b3, n107 b10 / b11: khối lượng GW344 / GW413 sai (5 ô). Tách `pham_vi = ngoai-brief` trong TSV.
- **Số ô theo mức căn cứ (TSV 175 mục):** A 66 (28 trong brief, 38 ngoài) · A1 5 · A2 80 (victory 2, agestar 78) · B 14 (nước làm mát victory, tuỳ chọn) · C 10. A = ≥ 2 NCC khác ghi số khác cho ĐÚNG mã, hoặc cùng mã tổ máy / cùng công suất ở bảng 50 Hz cùng trang ghi khác; A1 = 1 NCC khác; A2 = không NCC ghi mã đó nhưng dòng nằm trong khối đã chứng minh sai ≥ 3 dòng; B = dấu hiệu yếu; C = tự mâu thuẫn trong bảng.
- **Bộ đọc:** victory n114 ra bản ghi `engine` (không có tổ máy / đầu phát) với `fuel, cyl, weight, dims, start, coolant, oil, disp`; agestar ra `engine` + `alternator` mỗi dòng, hai bản mang cùng `dims`, `weight`, `disp`, `other` (mã đầu phát / động cơ ghép). `candidates` chỉ dùng `disp / cyl / bore` (điểm, loại) và `alt` (điểm đầu phát); `oil / coolant / dims / weight / start` chỉ hiện ở Thông số / bản chuẩn, `dims / weight` còn vào `khoaRules` của cấu hình đã chọn (không chấm điểm). Chi tiết mục 3.
- **Đề xuất cách sửa:** `dropspec` từng dòng theo khuôn `DISP_285` (dòng nguồn nguyên văn, tổ máy, khoá bỏ); TSV có sẵn cột `dong_nguon` để dán. 175/175 mục trúng bản ghi (kiểm bằng bản thử, không commit). Đầu phát: cần `act: "dropalt"` mới (chưa có).
- **Ảnh hưởng (so MỌI bản ghi, spec-diff bản thử):** gói 1 = 81 bản ghi (agestar 64 = 32 dòng × engine + alternator; victory 17): `weight` 64, `dims` 64, `disp` 3, `oil` 14. Gói 2 = 156 bản ghi (`dims` 129, `weight` 74). 0 mất / 0 thêm bản ghi. Mất hẳn số: `oil` WP4D118E200 (1 nguồn); `disp` 0 khoá; WP4D66E201 từ hoà 1–1 (4.5 | 4.16) về 4.5.
- **Kỳ vọng đo top 30:** `disp / cyl / bore` thắng không đổi (0 khoá mất hẳn); `oil`, `coolant`, `dims`, `weight` không vào điểm → 0 đổi. Chỉ đầu phát có thể đổi điểm: nếu làm `dropalt` cho cả 32 dòng thì **13 cặp động cơ→ASG mất hẳn** (3 cặp ở mức A): phải đo trước khi áp.
- **Phát hiện thêm (chỉ báo cáo):** NCC khác có khối chép cùng kiểu: **zhengchi-power** (9 bảng, ≈ 64 dòng: một bộ xi lanh | dung tích | kích thước | khối lượng lặp cho 5–10 hãng động cơ); xingguang-jiangsu n104 b3 (dầu "22" lặp 6 dòng, nghi). Cột xi lanh / dung tích của zhengchi đã bị `TABLE_DROPS`, kích thước / khối lượng bản đọc không đọc → ảnh hưởng hôm nay 0. Mục 6.
- **Câu cần Khoa quyết (đề xuất kèm theo):**
  1. Áp gói 1 (81 mục: victory dung tích 3 + dầu 14, agestar b5 / b29 kích thước + khối lượng 64 ô)? **Đề xuất: áp.**
  2. Victory nước làm mát 14 ô mức B (chỉ huipu ghi khác, 4–9 lần, có thể khác định nghĩa)? **Đề xuất: để lại.**
  3. Mức C: bỏ khối lượng / kích thước b4 / b28 dòng GC-440 / 480 / 495 (10 ô)? **Đề xuất: để lại** (bảng tự mâu thuẫn nhưng không chứng minh được ô nào sai, như N1k ở #1293).
  4. Ngoài brief: n110 b15 kích thước 33 dòng + khối lượng 5 ô (cùng cơ chế, 75 bản ghi)? **Đề xuất: cùng lượt** (gói 2).
  5. Đầu phát agestar 32 dòng: làm `dropalt` (mới) sau khi điều phối đo top 30? **Đề xuất: chưa; thử mức A (6 dòng, 3 cặp) trước, đo, rồi mới A2.**
  6. Victory tiêu hao 227 g/kWh: để lại? **Đề xuất: để lại** (g/kWh gần nhau giữa động cơ cùng họ là hợp lệ, NCC khác ghi 194–258, không có căn cứ sai).
  7. zhengchi-power và xingguang: lượt riêng khi cần (không ảnh hưởng hôm nay). **Đề xuất: ghi nhận, chưa làm.**
- **PR:** không mở (theo brief). Script tạm ở thư mục tạm của phiên, không commit. Phần sửa sẽ giao sau theo báo cáo này.

---

## 1. Luật và cách đối chiếu

- Bản đọc: `web/catalog.js` `fromSupplier` trên `origin/main` (`origin/main` tại 86ae259). Mỗi ô của bảng gốc đối chiếu với **giá trị của NCC khác cho ĐÚNG mã động cơ** (`keyOf`, không gộp mã gần giống), không tính victory / agestar và không tính ba bản chép cùng mẫu bdadl / fukangsi / pengpai (tính là một nguồn ở chỗ khác; ở đây loại hẳn). Hồ sơ hãng động cơ trong `cn/` (weichai-power, weichai-heavy-machinery) cũng tính là "NCC khác" khi có dòng cho mã đó.
- **Sai** khi số của dòng lệch NCC khác quá dung sai (dung tích 3 %, dầu 10 %, xi lanh khác hẳn) và số NCC lệch ≥ 3 × số NCC khớp (hoặc không NCC nào khớp). Một giá trị lặp là **hợp lệ** khi nó đúng cho các model mang nó (điện áp khởi động 24 V, tần số, bản đọc kích thước theo nhóm khung…).
- Mức: A / A1 / A2 / B / C như ở tóm tắt. Thiếu căn cứ → ĐỂ LẠI (cột `hanh_dong_de_xuat = giu` trong ma trận).
- Kiểm tác động: bản thử `catalog.js` có thêm `...(globalThis.__EXTRA_EX)` vào `rowExceptions`, nạp TSV, chạy `loadSide / records / diff` của `suppliers/spec-diff.mjs` trên MỌI 65.000 bản ghi; không commit.

## 2. victory-generator n114 (b23 = 50 Hz 16 dòng, b24 = 60 Hz 10 dòng)

Ký hiệu: ✓ khớp NCC khác · ✗A / ✗A1 / ✗A2 sai theo mức · ?B nghi · · không dữ liệu. Trong ngoặc vuông: giá trị NCC khác ghi cho đúng mã × số NCC (không tính bản chép).

| Động cơ | Dòng (tổ máy/Hz) | xi lanh | dung tích | dầu bôi trơn | nước làm mát | đường kính × hành trình |
|---|---|---|---|---|---|---|
| D226B-3D | V22F/50, V28F/50, V22F/60, V28F/60, V33F/60 | 3 ✓ [3×5, 4×1, 3L×3] | 3.12 ✓ [3.114×1, 3.12×4] | 7.75 ✓ [10×1, 11×1, 18×1, 7.25×2] | 15.5 ·  | 105×120 ✓/✓ [105×120×4] |
| TD226B-3D | V36F/50, V45F/60 | 3 ✓ [3×4, 4×1, 3L×3] | 3.12 ✓ [3.114×1, 3.12×3] | 7.75 ✓ [10×1, 11×1, 18×1, 7.25×2] | 15.5 ·  | 105×120 ✓/✓ [105×120×3] |
| WP4D66E200 | V45F/50, V55F/50 | 4 ✓ [4×7, 4L×2] | 4.16 ✗A [4.5×4] | 10.25 ✓ [10×2, 18×1, 20×1, 28×1, 7.25×1] | 16.8 ·  | 105×120 ✓/✗ [105×130×6] |
| WP4D100E200 | V64F/50, V75F/50, V88F/50 | 6 ✗A [4×9, 4L×2] | 6.25 ✗A [4.5×6, 4.1×1] | 10.25 ✓ [10×3, 12×1, 13×1, 20×1, 28×1] | 16.8 · [115×1] | 105×120 ✓/✗ [105×130×6, 105×118×1] |
| WP4D118E200 | V100F/50 | 6 ✗A [4L×1] | 6.25 ✗A1 [6.75×1] | 14 ✗A2  | 25.8 ?B  | 105×120 ✓/✗ [105×130×1] |
| WP6D132E200 | V110F/50 | 6 ✓ [6×14, 6L×4, 6 in line×1, 6 L×1] | 6.25 ✗A [6.8×1, 6.75L×1, 6.75×7] | 14 ✗A [18×5, 22×1, 35×1] | 25.8 ?B [148×1] | 105×120 ✓/✗ [105×130×16] |
| WP6D152E200 | V132F/50 | 6 ✓ [6×14, 6L×4, 6 in line×1, 6 L×1] | 6.25 ✗A [6.8×1, 6.75L×1, 6.75×9] | 14 ✗A [16×2, 18×5, 22×1, 35×1, 39×1] | 25.8 ?B [160×1] | 105×120 ✓/✗ [105×130×15, 126×130×1] |
| WP10D200E200 | V176F/50 | 6 ✓ [6×15, 6L×3, 6 Inline×1, 6 in line×1, 6 L×1] | 6.25 ✗A [9.7×1, 9.7L×1, 9.726×7, 9.73×2, 9.72×1, 9.726L×1] | 14 ✗A [20×1, 22×1, 23×1, 24×4, 35×1] | 25.8 ?B [160×1] | 105×120 ✗/✗ [126×130×18] |
| WP10D238E200 | V220F/50 | 6 ✓ [6×15, 6L×4, 6 Inline×1, 6 in line×1, 6 L×1] | 6.25 ✗A [9.7×1, 9.7L×1, 9.726×7, 9.73×2, 9.72×1, 9.726L×2] | 14 ✗A [22×2, 23×1, 24×4, 35×1] | 25.8 ?B [210×1] | 105×120 ✗/✗ [126×130×18] |
| WP10D264E200 | V240F/50 | 6 ✓ [6×15, 6L×1, 6 Inline×1, 6 in line×1, 6 L×1] | 6.25 ✗A [9.7L×1, 9.726×6, 9.72×1, 9.726L×1, 9.73×1] | 14 ✗A [22×2, 23×1, 24×3, 35×1] | 25.8 ?B [210×1] | 105×120 ✗/✗ [126×130×16] |
| WP12D317E200 | V280F/50 | 6 ✓ [6×10, 6L×3, 6 in line×1] | 6.25 ✗A [9.726×1, 9.73×1, 11.59×1, 11.596×3] | 14 ✗A [22×1, 24×3, 28×1, 38×1] | 25.8 ?B [230×1] | 105×120 ✗/✗ [126×155×8, 126×130×2, 125×155×1] |
| WP13D385E200 | V350F/50 | 6 ✓ [6×15, 6L×3, 6 in line×1, 6 L×1] | 6.25 ✗A [12.5×1, 12.54L×2, 12.54×9, 12.54 L×1] | 14 ✗A [28×1, 33×1, 36×5, 48×1] | 25.8 ?B [230×1] | 105×120 ✗/✗ [127×165×15, 126×155×1] |
| WP4D66E201 | V55F/60 | 4 ✓ [4×1] | 4.16 ✗A1 [4.5×1] | 10.25 ✓ [10×1] | 16.8 ·  | 105×120 ✓/✗ [105×130×1] |
| WP4D100E201 | V88F/60 | 6 ✗A [4×1] | 6.25 ✗A1 [4.5×1] | 14 ✗A1 [10×1] | 25.8 ?B  | 105×120 ✓/✗ [105×130×1] |
| WP4D118E201 | V110F/60 | 6 ✗A [4×1] | 6.25 ✗A1 [4.5×1] | 14 ✗A1 [10×1] | 25.8 ?B  | 105×120 ✓/✗ [105×130×1] |
| WP6D132E201 | V120F/60 | 6 ✓ [6×4, 6L×1, 6 L×1] | 6.25 ✗A [6.8×1, 6.75×3] | 14 ✗A1 [18×1] | 25.8 ?B  | 105×120 ✓/✗ [105×130×5] |
| WP6D158E201 | V140F/60 | 6 ✓ [6×4, 6L×1, 6 L×1] | 6.25 ✗A [6.8×1, 6.75×3] | 14 ✗A1 [18×1] | 25.8 ?B  | 105×120 ✓/✗ [105×130×5] |
| WP6D180E201 | V160F/60 | 6 ✓ [6×4, 6L×1] | 6.25 ✗A [6.8×1, 6.75×2] | 14 ✗A1 [18×1] | 25.8 ?B  | 105×120 ✓/✗ [105×130×5] |

Từng cột:
- **xi lanh:** 6 dòng WP4D (V64F, V75F, V88F, V100F ở 50 Hz; V88F, V110F ở 60 Hz) ghi 6, NCC khác ghi 4 (12–14 NCC cho WP4D100E200; V100F WP4D118E200 chỉ 1 NCC "4L" + họ WP4D). Đúng bộ của PR #1295. WP6D / WP10D / WP12D / WP13D = 6 xi lanh: đúng, lặp hợp lệ.
- **dung tích:** 16 dòng từ V64F đã bỏ ở #1293. **Còn lại 3 dòng WP4D66 ghi 4.16**: 105 × 120 × 4 = 4.16 là khối của D226B nhân thêm một xi lanh; WP4D66E200 thật 105 × 130 × 4 = 4.50 (4 NCC ghi 4.5, 6 NCC ghi 105 × 130). V55F 60 Hz (WP4D66E201): 1 NCC (jianghao) ghi 4.5, cùng họ và cùng khối → A2.
- **dầu bôi trơn:** "14" lặp ở 14 dòng (V88F → V350F 50 Hz; V88F → V160F 60 Hz) cho động cơ từ 4,5 L tới 12,5 L; NCC khác ghi 10 (WP4D100), 18 (WP6D132 / 152), 20–24 (WP10D), 22–28 (WP12D), 33–36 (WP13D). 8 dòng 50 Hz mức A (≥ 2 NCC, không NCC nào ghi 14), 5 dòng 60 Hz mức A1 (1 NCC, jianghao), V100F (WP4D118E200, không NCC ghi dầu) mức A2. V45F / V55F / V64F / V75F ghi 10.25: NCC khác ghi 10 (2–3 NCC), đúng → giữ.
- **nước làm mát (?B):** "25.8" lặp 14 dòng; chỉ huipu ghi (115 – 230 L cho 8 mã; khác 4–9 lần, nhiều khả năng cả két nước của tổ máy chứ không phải của động cơ). Một NCC, khác định nghĩa → để lại, liệt kê mức B tuỳ chọn.
- **đường kính × hành trình:** bản đọc không có khoá `bore` cho cột tách đôi này (không `spec`), nên không ảnh hưởng gì. Đúng cho D226B / TD226B (105 × 120); hành trình sai 19 dòng (WP4D / WP6D thật 130, WP10D 130, WP12D 155, WP13D 165), đường kính sai 5 dòng (WP10D 126, WP12D 126, WP13D 127). Không đề xuất mục nào; nếu sau này đọc cột này thì phải dùng cùng luật.
- **tiêu hao nhiên liệu (g/kWh) 227:** lặp 11 dòng WP4D100…WP13D (và 60 Hz). NCC khác ghi 194 – 258 cho cùng mã (một số ô ≤ 218 / ≤ 258 là trần), số của dòng nằm trong dải hoặc lệch ≤ 13 %. Hợp lý về vật lý (g/kWh gần nhau giữa động cơ cùng họ); không căn cứ sai → để lại. (`fuel` g/kWh cũng không vào `candidates`: ô `fuel` chỉ dùng khi đơn vị L/h.)
- **điện áp khởi động 24 V:** lặp hợp lệ.
- **kích thước / khối lượng tổ máy:** đổi theo nhóm khung (1650×900×1400 → 1950×1000×1450 → 2300×1000×1600 → 2500 → 2800×1100×1800 → 2900) và tăng theo công suất (780 → 2650 kg); V64F / V75F / V88F cùng 1200 kg là cùng khung. Cùng mã V88F nặng 1200 kg ở 50 Hz, 1450 kg ở 60 Hz (khác động cơ E200 / E201): không NCC / tờ hãng để chứng minh → để lại.

## 3. Bộ đọc đang ra gì và có vào `candidates` không

| Trường | Bản ghi | Giá trị chép lệch đang ra (main) | `candidates` (điểm / loại) | Chỉ hiện ở |
|---|---|---|---|---|
| `disp` | engine (victory), engine + alternator (agestar) | victory 3 dòng WP4D66 = 4.16; agestar 0 còn sót | **có** (luật dung tích, số đông `majorityRound`) | Thông số |
| `cyl` | engine | victory 6 dòng WP4D = 6 (PR #1295) | **có** (luật xi lanh, số đông `majorityOf`) | Thông số |
| `bore` | — | không đọc (cột tách đôi) | có, nhưng victory n114 không có khoá | — |
| `oil`, `coolant` | engine | victory 14 dòng "14" / "25.8" | không (`coolant` là `ROW_ONLY`; `oil` chỉ là gợi ý đọc cho agent kiểm tra, `ITEM_KEYS`) | Thông số, `spec_std` |
| `dims`, `weight` | engine + alternator (mỗi dòng) | agestar b5 / b29 / n110 b15 … | không chấm điểm; `khoaRules` so với HSMT khi cấu hình đã chọn dùng đúng dòng (`met / not_met`) | Thông số |
| `fuel` (g/kWh) | engine (victory) | 227 lặp | không (chỉ L/h so với HSMT) | Thông số |
| mã đầu phát (`other`) | engine; bản `alternator` có model = mã đầu phát | agestar b5 / b29: ASG… của dòng khác | **có** (điểm đầu phát, `altOf`, +40 / +80) | Thông số |

`gensetsOf`: victory và agestar không nằm trong `GENSET_TABLES` nên không có bản ghi tổ máy; mọi giá trị đi theo bản ghi `engine` (và `alternator` của agestar). `build()` gộp theo mã: giá trị thắng chỉ tính cho `disp`, `cyl`, `bore`.

## 4. agestar n104 (b4 50 Hz 46 dòng, b5 60 Hz 37 dòng) và n118 (b28 / b29, cùng bố cục)

- Cấu trúc dòng: `tổ máy | ESP kVA | kW | PRP kVA | kW | động cơ | tiêu hao L/h | điều tốc | dung tích | đầu phát | kích thước | khối lượng`.
- **b5 / b29 chép phần phải của b4 / b28 theo chỉ số dòng** (điều tốc, dung tích, đầu phát, kích thước, khối lượng; mã tổ máy, công suất, động cơ ở bên trái là của dòng 60 Hz). b5: 25 dòng có phần phải trùng dòng cùng chỉ số, trong đó 23 dòng mang mã tổ máy khác; b29: 22 và 20.
- Dung tích của phần phải ghi sai rõ (ví dụ 4BTA3.9-G2 → 5.9 L, 6BTA5.9-G2 → 8.3 L: 18–19 NCC ghi 3.9 / 5.9): 78 ô sai (b4 15, b5 24, b28 15, b29 24), tất cả đã `dropspec disp` ở #1293 (đối chiếu bản đọc: 0 còn sót).
- **Mức A** (b5 dòng 17 GC198(S), 24 GC413(S), 25 GC500(S); b29 cùng chỉ số): cùng mã tổ máy, cùng công suất, cùng động cơ có ở b4 / b28 nhưng đầu phát / kích thước / khối lượng khác (ví dụ GC198(S) 6CTA8.3-G2: 50 Hz ASG274G 2250 kg, 60 Hz ASG274H 2400 kg = của GC-275(S)). 6 dòng × (kích thước, khối lượng, đầu phát).
- **Mức A2** (b5 14 dòng, b29 12 dòng): phần phải trùng dòng cùng chỉ số của b4 / b28 (tổ máy khác) VÀ dung tích trong phần đó mâu thuẫn động cơ của dòng (≥ 2 NCC). 26 dòng × 3.
- **Mức B** (b5 6, b29 5 dòng): trùng dòng cùng chỉ số nhưng dung tích khớp, không mã tổ máy trùng để đối chiếu → để lại.
- **Mức C** (b4 / b28 dòng 18, 19, 20: GC-440 / 480 / 495 (S)): khối lượng 2690 / 3000 / 3000 kg và kích thước 3700×1300×1900 / 3800×1300×1950 nhẹ / nhỏ hơn GC-313 (3500 kg, 4300×1430×2160) và GC-350 (3700 kg): chính bảng tự mâu thuẫn. Cùng bộ giá trị với GC220 / GC248 / GC309 của b5 / b29 dòng 18, 19, 20 (hướng chép không xác định được: có thể b4 sai ở dòng này, hoặc dòng 21–25 sai) → chưa biết ô nào sai, để lại; 5 ô (3 khối lượng + 2 kích thước) mỗi bảng.
- **Đầu phát:** 32 dòng A + A2 mang đầu phát của dòng khác: cặp động cơ→đầu phát duy nhất ở các dòng này, 17 cặp, 13 mất hẳn (4BTA3.9-G2→ASG274C, 6BTA5.9-G2→ASG274E, 6BTAA5.9-G2→ASG274F / G, 6CTA8.3-G2→ASG274H / J, 6CTAA8.3-G2→ASG274K, 6LTAA8.9-G2→ASG274K, NTA855-G1→ASG274K, NTA855-G3→ASG444D, KTA19-G2→ASG444D, KTA19-G3→ASG444E / FS). Mức A: 3 cặp mất hẳn (6CTA8.3-G2→ASG274H, KTA19-G2→ASG444D, KTA19-G3→ASG444E).
- **Ngoài brief:** n110 b15: kích thước 33/33 dòng = của bản có vỏ cách âm n121 b33 trong khi bản mở b14 ghi 1550×810×930 (cùng khối lượng); n103 b3 dòng GW344(S) / GW413(S) 4980 kg (b2 ghi 3000 / 3300), n107 b11 GW344 / GW413 4850 kg (b10 GW344 ghi 2870) và b10 GW413 4850 kg (bản mở nặng hơn bản kín 3300 kg).

## 5. Cách sửa hẹp nhất

1. Khuôn đã có: `dropspec` từng dòng (`ROW_EXCEPTIONS` / `DISP_285`): `{ supplierId, n, genset, line (nguyên văn), act: "dropspec", keys, khoa, why }`. Một mục khoá cả bản `engine` lẫn `alternator` của dòng (khoá theo tổ máy) nên 1 mục agestar = 2 bản ghi; victory chỉ có `engine`. TSV có đủ: `ncc, n, to_may, cot (khoá), dong_nguon, can_cu`. Gói 1 = các mục `muc_can_cu ∈ {A, A1, A2}` và `pham_vi = trong-brief` và `hanh_dong = dropspec …` (81 mục).
2. Khuôn bảng (kiểu `DISP_285_TABLES`) chỉ để ghi `why` dài một lần cho cả bảng: "victory n114 b23 / b24: khối `6 | 105 | 120 | 6.25 | 14 | 25.8` chép, chỉ đúng cho D226B / TD226B"; "agestar n104 b5, n118 b29: phần phải chép từ b4 / b28 theo chỉ số dòng".
3. Cột `hanh_dong` ghi `dropalt (CẦN CƠ CHẾ MỚI)`: chưa có trong `applyRowException` (`drop` bỏ cả dòng, `dropspec` chỉ bỏ spec). Đề xuất: `act: "dropalt"` đặt `other: null` cho bản `engine` và bỏ bản `alternator` của dòng. Viết test như `dung-tich-285.test.mjs`; phải đo `candidates` trước khi áp.
4. Mục `coolant` mức B và mục `muc_can_cu = C` (cột `hanh_dong` ghi `(TUY CHON)`) không nằm trong gói nào; gói 2 = gói 1 + `pham_vi = ngoai-brief` (119 mục, 156 bản ghi).

## 6. Quét NCC khác (chỉ báo cáo)

Quét mọi bảng `cn/` (341 hồ sơ có bảng) tìm bộ ≥ 3 giá trị số lặp y hệt trên ≥ 5 dòng của ≥ 3 họ động cơ khác nhau: 39 bộ; sau đối chiếu NCC khác và đọc tiêu đề:

| NCC / bảng | Dòng | Bộ lặp | Phán |
|---|---|---|---|
| zhengchi-power n127 b26 | 10 | `6 ¦ 14.6 ¦ 4600×1600×2350 ¦ 4500` cho TCD13, D6T, KT27, KT16, SDV, PTAA13… (cả 12V135 ghi 6 xi lanh) | **chép** (các dòng đầu cùng bảng ghi 3100×1100×1900 / 3300 kg…) |
| zhengchi-power n130 b29 | 9 | `6 ¦ 12.82 ¦ 3200×1300×1800 ¦ 3250` | chép |
| zhengchi-power n158 b57 | 8 | `6 ¦ 8.2 ¦ 1300×550×900 ¦ 500` | chép |
| zhengchi-power n115 b14, n142 b41, n140 b39, n152 b51, n103 b2, n122 b21 | 7, 7, 6, 6, 6, 5 | `16 ¦ 39.69 ¦ 6100×2600×3100 ¦ 7000`, `6 ¦ 8.2 ¦ 2000×750×1100 ¦ 1700`, … | chép |
| xingguang-jiangsu n104 b3 | 6 | dầu `22` cho WP6D132 → WP12D317 (6,75 – 11,6 L); NCC khác 18 – 36 | nghi, 1 NCC |
| honny-dongguan n101 b0 / n102 b1 | 9, 9 | `V20 ¦ 185 ¦ 200 ¦ 108` (mỗi họ V8 / V12 / V16 / V20 một bộ) | hợp lệ (cùng họ) |
| mingbang n122 b2, jianghao n107 b9 / n109 b16, sanq n122 b26, frs-shenyang n106 b6, zhengdian n101 b0 / n106 b5, xinzhengfa n105 b4, yunding n2001 / n2005, hanyang n102 b2, huayuan n113 b13, jlmech n104 b3 | 5–12 | xi lanh, đường kính, hành trình, dung tích của cùng họ động cơ | hợp lệ (NCC khác khớp) |
| tecnogen n2001 / 2003 / 2004 / 2006 / 2007 | 5–10 | khối cùng khung (tiếng ồn, két, kích thước) ; dung tích ghi cm³ | hợp lệ |
| wintpower n101 b1, gtl-power n104 b5, awt-aiweite n101 b1, yanfa-yancheng n103 / n104, longkai / previa / eastern-lion / kaihua / mecca | 5–10 | bộ công suất hoặc cặp (mở / vỏ cách âm) kích thước + khối lượng cùng khung | hợp lệ |

zhengchi-power: tổng ≈ 64 dòng trong 9 bảng. Cột xi lanh (缸数) và dung tích (排量) đã nằm trong `TABLE_DROPS` (Khoa 20/11/2026) nên bản đọc không còn; kích thước và khối lượng của hãng này bản đọc không đọc (không có khoá) → ảnh hưởng hôm nay 0; nếu sau này đọc hai cột đó cần `dropspec` theo cùng luật mục 1.

## 7. Tệp

- `nghiem-thu/cot-chep-lech.tsv` (175 mục): `ncc n bang dong to_may model cot gia_tri hanh_dong muc_can_cu pham_vi can_cu dong_nguon`. `bang` = chỉ số trong `specTables` (b23 = bảng thứ 24); `dong` = chỉ số dòng trong bảng, tính từ 0 (dòng tiêu đề không tính; dòng "WEICHAI GROUP…" phân nhóm của agestar có chỉ số riêng).
- `nghiem-thu/cot-chep-lech-ma-tran.tsv` (649 ô): victory 26 dòng × 10 cột; agestar b4 / b5 / b28 / b29 (dung tích mọi dòng, đầu phát / kích thước / khối lượng của b5 / b29). Cột `danh_gia`, `muc_can_cu`, `da_xu_ly` (PR #1293 / #1295), `hanh_dong_de_xuat`.
- Không có chữ hồ sơ mời thầu / bidhist trong báo cáo; các dòng nguồn là dòng bảng NCC (như `dung-tich-285.tsv`).
