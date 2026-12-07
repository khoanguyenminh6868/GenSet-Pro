# Soát lại PR #1339 lần 4 (cham-so-ncc-khac, đầu nhánh 74df3f76) — 07/12/2026, chỉ đọc

**KẾT LUẬN: KHÔNG ĐẠT, còn MỘT lớp lỗi sửa bằng 1 dòng.** Danh sách trắng chặn được hết các lớp của lần 3: probe lần 3 (9.144 ca)
nay **0 sai** (6 ca còn lại là "V8" / "8V" / "thẳng hàng" mà điều phối đã chấp nhận so theo số). Probe mới 3.503 ca, khác kiểu lần 3:
**0 ca "khớp" sai**, nhưng **68 ca "KHÁC yêu cầu HSMT" sai**, tất cả cùng một nguyên nhân: dạng khoảng `[từ] A (đến | - | –) B` mà
A > B. `stdOtherCmp` trả `a <= b && …` → **false = "KHÁC"** cho MỌI số NCC, kể cả số nằm trong khoảng.

| dạng yêu cầu HSMT (A > B) | ví dụ → kết quả sai | số ca |
|---|---|---|
| khoảng viết ngược | "1800 - 1500 v/p" ↔ 1650 → KHÁC; "từ 6 đến 4 lít" ↔ 4,5 L → KHÁC; "18:1 - 16:1" ↔ 17 → KHÁC; "8 - 4 xi lanh" ↔ 6 → KHÁC | 42 |
| hai số không phải khoảng (số + dung sai / số + tần số…) | "1500 - 50" ↔ 1500 → KHÁC; "4,5 - 0,5 lít" ↔ 4,5 → KHÁC | 18 |
| tỉ số nén viết "16 - 1", "17 - 1:1" | "16 - 1" ↔ 16 → KHÁC | 8 |

- **Đề xuất sửa (1 dòng, `suppliers/config-bot.mjs` cuối `stdOtherCmp`):** `if (a > b) return null;` rồi
  `return (v >= a || same(v, a)) && (v <= b || same(v, b));`. Đã thử trên bản sao (không đụng nhánh): probe mới 3.503 ca → **0 sai**,
  probe lần 3 → 6 (đều V8 / thẳng hàng, chấp nhận). Thêm 2–3 ca vào `cham-so-ncc-khac.test.mjs` ("1800 - 1500 v/p", "16 - 1").
- Kiểm theo brief:
  - "khớp" sai: **0** (cả hai probe). "KHÁC" sai: 0 ở probe lần 3; **68** ở probe mới (bảng trên).
  - Không đường nào lên "đạt" / xuống "không đạt": probe kiểm status MỌI ca ∈ {unclear, confirm}: 0 ca khác (12.647 ca).
  - Candidates / Gợi ý không đổi: diff origin/main...74df3f76 chỉ 4 tệp (`config-bot.mjs` phần `stdOther*`, `std-engine.mjs`, 2 test),
    không dòng nào đụng `candidates` / `modelFacts` / `catalogMd` / `indexOf`.
  - Test nhánh: `suppliers/*.test.mjs` 2409 test, 2407 đạt, 0 lỗi, 2 bỏ qua; `bot/test` 184/184.
  - Gộp thử origin/main (e4da5074, đã có #1338 việc C và #1345): **không xung đột** (xung đột `check()` của lần 3 đã được gộp sẵn ở
    b392f329); bản gộp 2414 test, 2412 đạt, 0 lỗi, 2 bỏ qua; bot/test 184/184; hai probe trên bản gộp cho đúng số như nhánh.
- **Nêu để điều phối biết (không tính lỗi):** (1) ≥ / ≤ / khoảng dùng `roundCompat` ở biên: "≤ 4,5 lít" ↔ 4,54 L, "≥ 17:1" ↔ 16,96 → "khớp"
  (25 ca trong probe). Đúng luật làm tròn đã duyệt cho số bằng (Khoa 20/11/2026), nhưng với ≥ / ≤ là nới biên; nếu muốn chặt thì ≥ / ≤
  bỏ `same()`. Đề xuất: giữ (không lên "đạt", chỉ "cần xác nhận"). (2) Tốc độ không kiểm `it.unit` (lít kiểm "L", đường kính kiểm "mm"):
  mục NCC 1500 "Hz" sẽ "khớp". Không xảy ra với dữ liệu thật (`spec-norm` `speed` chỉ ghi unit "rpm" hoặc null + `missing: unit` → null),
  12 ca giả định để riêng, không tính. Đề xuất thêm `it.unit && it.unit !== "rpm"` → null cho chắc.
- **Câu chờ Khoa (từ lần 1, còn mở):** "cần xác nhận theo NCC khác" có tính như đạt khi XẾP HẠNG? Đề xuất: tính như "chưa rõ".

---

## Probe mới
`nghiem-thu/soat-1339-lan4-probe.mjs` (chạy: `node soat-1339-lan4-probe.mjs <worktree> out.tsv`; gọi thẳng `stdOtherChecks`, model giả X1).
Ca sai + ca "khớp nhờ làm tròn" ở `soat-1339-lan4.tsv` (104 dòng). Nhóm (n ca / sai trên nhánh 74df3f76):

| nhóm | nội dung | n | sai |
|---|---|---|---|
| ws-* (10 nhóm) | 20 dạng trắng × khoảng trắng: space, NBSP, thin, narrow NBSP, U+3000, tab, xuống dòng, 2 dấu cách, ZWSP, không cách | 810 | 0 |
| upper / title / nfd / pad | chữ HOA, Hoa Đầu Từ, NFD, khoảng trắng hai đầu | 324 | 0 |
| dao-thu-tu (+ hoa) | "1500 v/p tối thiểu", "Tốc độ quay: 1500 v/p", "n ≥ 1500", "1800 ≥ n ≥ 1500", "1500 v/p.", "- 1500 v/p", "6 cylinders"… → đều chỉ ghi chú | 364 | 0 |
| don-vi | v/s, Hz, rad/s, r/min, min⁻¹, dm³, cm³, cc, ml, gal, qt, kg, ℓ, l/h, m³, in³, cm, inch, "х" Kirin, ×, * | 193 | 0 |
| don-vi-muc-lech | mục NCC đơn vị cc / ml / qt / gal / kg / in3 / thiếu, có / không `missing: unit` | 218 | 0 |
| hai-yeu-cau (+ hoa) | "≥ 1500 v/p và ≤ 1800 v/p", "1500 v/p, 50 Hz", "1500 - 50", "4,5 lít dầu, 20 lít nước", "6 xi lanh, V8"… | 316 | 18 |
| am-0-so-la | 0, số âm, "−" U+2212, 01500, 1500,0, 1.500,0, 4..5, ",5", "16 - 1", "6,5 xi lanh", V0 | 213 | 8 |
| thieu-don-vi | "1500", "≥ 6", "16 - 18", "4,5" (lít bắt buộc đơn vị → ghi chú), "102 x 120" | 164 | 0 |
| khoang | khoảng xuôi / ngược, —, ‒, ‑, "to", "..", "trong khoảng", "từ1500đến1800v/p" | 123 | 42 |
| dau-la | =, ≥=, ≥≥, "> =", ≠, !=, <>, ≯ ≮ ≱ ≰, =<, ＞＝, "không phải", "khác", "không được vượt quá"… | 512 | 0 |
| xi-lanh-kieu | V12, 12V, V 8, W12, L6, I6, 6L, "xếp chữ V", "đối đỉnh", "2x6", "≥ V8", "V6 - V8"… | 155 | 0 |
| bien-lam-tron | ≥ / ≤ / bằng / khoảng ± 0,01 / 0,04 / 0,06 / 0,4 quanh 4,5 L, 12,7 L, 16,5:1, 17:1 | 90 | 0 (25 "khớp" nhờ làm tròn, mục trên) |
| nhieu-muc | 2 mục NCC cùng lúc: cùng khớp / lẫn / cùng khác | 9 | 0 |
| gia-dinh-speed-unit | mục tốc độ đơn vị Hz / v/s / rps (dữ liệu thật không có) | 12 | không tính |

Sự thật: "khớp" chỉ đúng khi chắc thoả, "KHÁC" chỉ đúng khi chắc trái; dạng mơ hồ (hai số không rõ quan hệ, đơn vị khác hệ) là "amb".
Theo quyết định điều phối, "V8" / "8V" / "12V" / "8 xi lanh chữ V" / "thẳng hàng" là so theo số (sự thật = bằng số).
