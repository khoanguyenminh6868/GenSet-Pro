# Soát lại PR #1339 lần 2 (cham-so-ncc-khac, đầu nhánh 48db71f3) — 07/12/2026, chỉ đọc

**KẾT LUẬN: KHÔNG ĐẠT** — 3 lỗi chặn nhỏ, CÙNG LOẠI với lần trước (ghi chú "KHÁC yêu cầu HSMT" sai). Ba ca của lần soát trước nay
đều đúng; phần khung vẫn đúng ý Khoa (không đường nào lên "đạt" / xuống "không đạt"; candidates không đổi). Sửa chỉ ở 2 dòng regex.

- **Lỗi chặn (suppliers/config-bot.mjs, `STD_REQ_CMP` dòng 2815, `reqNums` dòng 2817 trên nhánh):** probe 68 ca, 4 ca sai, đều
  là trạng thái giữ "chưa rõ" nhưng ghi chú nói **"KHÁC yêu cầu HSMT"** sai (đúng phải là chỉ ghi chú "nguồn của cấu hình không ghi"):
  1. **"1,500 rpm"** (dấu phẩy nghìn kiểu Anh, HSMT chép từ datasheet), NCC khác 1500 rpm → "KHÁC" (reqNums đọc 1,5).
  2. **"≈ 4,5 lít" / "~4,5 lít"**, NCC khác 6 L → "KHÁC" (`STD_REQ_CMP` có "khoảng" nhưng thiếu ký hiệu `≈` `~`).
  3. **"từ 4 xi lanh"** (không có "đến"), NCC khác 6 → "KHÁC" (chỉ bắt "đến"; "từ X" đứng một mình = từ X trở lên).
- Không chặn nhưng nên sửa cùng lúc (cùng chỗ): "4.500 L" → đọc 4500 → "KHÁC" với 4,5 L; "12.700 lít" → 12700 → "KHÁC" với 12,7 L.
  Ở trường lít, "a.bbb" có thể là thập phân kiểu Anh; hiện hướng sai là "KHÁC" (thận trọng), không bao giờ "khớp" sai. "4,500 L" → 4,5 "khớp".
- **Đề xuất sửa:** (a) thêm `≈|~|(?<!\p{L})t[ừu](?!\p{L})` vào `STD_REQ_CMP` (→ không so); (b) "a,bbb" / "a.bbb" (đúng 3 chữ số sau
  dấu) là số mơ hồ: với `speed` / `cylinders` (trường số nguyên) đọc là nghìn cả hai kiểu; với trường lít / tỉ số nén thì không so
  (null) — tránh đoán theo độ lớn. Thêm các ca trên vào `cham-so-ncc-khac.test.mjs`.
- Kiểm theo brief:
  - Diff 9b8cde9a..48db71f3: **chỉ phần sửa** — 1 commit, 2 tệp, +22/−3: `STD_REQ_CMP`, `reqNums`, `normalize("NFC")` trong
    `stdOtherCmp`, 1 test mới. Không đụng chỗ khác.
  - 3 ca soát cũ: "trên / lớn hơn 4,5 lít" ↔ 4,5 L → chỉ ghi chú (đúng); "1.500 v/p" ↔ 1500 → cần xác nhận "khớp" (đúng);
    "ít nhất 4 xi lanh" ↔ 6 → chỉ ghi chú (đúng).
  - Không ca nào ghi "khớp" sai (0/68). "KHÁC" sai: 4 ca trên. Không đường nào lên "đạt" / xuống "không đạt": `stdOtherChecks` chỉ
    đặt `confirm` hoặc giữ `unclear` (probe kiểm status mọi ca ∈ {unclear, confirm}); phần này không đổi từ lần trước.
  - Candidates / Gợi ý: không đổi (diff không đụng `candidates`, `modelFacts`, `catalogMd`, `indexOf`).
  - Test nhánh: `cham-so-ncc-khac` + `std-engine` 34/34; toàn bộ `suppliers/*.test.mjs` 2393 test, 2391 đạt, 0 lỗi, 2 bỏ qua (sẵn có);
    `bot/test` 184/184.
  - Gộp thử origin/main (f14e87bd) + nhánh: **không xung đột**; test bản gộp 2395 test, 2393 đạt, 0 lỗi, 2 bỏ qua. (Xung đột với
    #1338 ở chữ ký `check()` như soát lần 1 mục 2 — không kiểm lại lần này.)
- **Câu chờ Khoa (từ lần 1, còn mở):** "cần xác nhận theo NCC khác" có tính như đạt khi XẾP HẠNG? Đề xuất: tính như "chưa rõ".

---

## Bảng ca (probe `probe1339b.mjs`, scratch, gọi thẳng `stdOtherChecks`; model giả X1, NCC khác "a")
"note" = giữ chưa rõ, chỉ ghi số + "nguồn của cấu hình không ghi"; "confirm" = cần xác nhận, "khớp"; "diff" = chưa rõ, "KHÁC".

| yêu cầu HSMT | số NCC khác | kết quả | đúng? |
|---|---|---|---|
| trên 1500 v/p / TRÊN 1500 V/P | 1500 | note | đúng |
| 1.500 v/p | 1500 | confirm | đúng |
| 1500 vòng/phút | 1500 | confirm | đúng |
| **1,500 rpm** | 1500 | **diff** | **SAI** |
| từ 1.500 đến 1.800 v/p; 1.500-1.800; 1.500 – 1.800 | 1500 / 1800 | note | đúng |
| 1500 hoặc 1800; 1500/1800; 1.500 v/p (50 Hz) | 1800 / 1500 | note | đúng |
| không nhỏ hơn / tối thiểu / ≥ / trở lên / Tối đa 1.500 / 1500 ± 1% | 1800 / 1500 | note | đúng |
| 1500 v/p | 1800 | diff | đúng |
| 1500 v/p | 1500 + 1800 (hai NCC) | note | đúng |
| 1500 v/p | 1500 thiếu đơn vị | note | đúng |
| 4.5 L / 4,5 L | 4,5 L | confirm | đúng |
| 4,5 lít | 4,6 L | diff | đúng |
| trên / lớn hơn / không nhỏ hơn / không thấp hơn 4,5 lít | 4,5 L | note | đúng |
| ít nhất / it nhat / ≥4,5L / >= / (tối thiểu) / Min / min / min. / (min) | 6 L | note | đúng |
| khoảng 4,5 lít; trở lên; hoặc lớn hơn; Theo nhà sản xuất | 6 L | note | đúng |
| **≈ 4,5 lít**, **~4,5 lít** | 6 L | **diff** | **SAI** |
| phù hợp, 4,5 lít | 4,5 L | confirm | đúng |
| 4.500 cc | 4,5 L | note (đơn vị) | đúng |
| 4.500 L / 12.700 lít | 4,5 / 12,7 L | diff | mơ hồ (xem trên) |
| 4,500 L | 4,5 L | confirm | mơ hồ, chấp nhận |
| 5,9 lít | 5,88 L | confirm (roundCompat) | đúng |
| dưới 6 lít / duoi 6 lit | 5,9 L | note | đúng |
| ít nhất 4 xi lanh; 4 xi lanh trở lên; 4 hoặc 6; 4/6 | 6 | note | đúng |
| **từ 4 xi lanh** | 6 | **diff** | **SAI** |
| 4 xi lanh thẳng hàng | 6 | diff | đúng |
| 6 xi lanh, thẳng hàng; 6 xi lanh thẳng hàng hoặc chữ V | 6 | confirm | đúng |
| 6 xi lanh, 4 kỳ | 6 | note (2 số) | đúng (thận trọng) |
| 17,5:1 | 17,5 | confirm | đúng |
| ≥ 17:1; trên 17:1; từ 16:1 đến 18:1; 16:1 hoặc 17,5:1 | 17,5 | note | đúng |
| 102 x 120 mm | 102 x 120 | confirm | đúng |
| 102 x 120 mm trở lên; không nhỏ hơn 102 x 120 mm | 102 x 120 / 130 | note | đúng |

Ghi chú: "trên" cũng khớp các câu kiểu "lắp trên khung" → không so (hướng thận trọng, chấp nhận).
