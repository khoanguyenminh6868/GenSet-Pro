# Soát lại PR #1339 lần 3 (cham-so-ncc-khac, đầu nhánh c09a3a7d) — 07/12/2026, chỉ đọc

**KẾT LUẬN: KHÔNG ĐẠT.** Mọi ca của hai lần soát trước và mọi dạng brief liệt kê nay đều đúng. Nhưng bộ ca rộng (9.144 ca tự sinh)
còn 1.565 ca sai, đều do các dạng viết NGOÀI danh sách chữ chặn (`STD_REQ_CMP` là danh sách đen, vá ba lần vẫn hở):
**141 ca ghi "khớp yêu cầu HSMT" sai** (lên "cần xác nhận") và **1.424 ca ghi "KHÁC yêu cầu HSMT" sai**. Không ca nào lên "đạt" /
xuống "không đạt"; candidates không đổi.

| dạng yêu cầu HSMT (lớp lỗi) | ví dụ → kết quả sai | số ca |
|---|---|---|
| "hoặc tương đương" (rất hay gặp trong HSMT) | "1500 v/p hoặc tương đương" ↔ 1800 → KHÁC | 92 |
| gần đúng bằng chữ / ký hiệu khác: "xấp xỉ", "chừng", "gần", `∼` (U+223C), `～` (toàn khổ) | "xấp xỉ 4,5 lít" ↔ 6 L → KHÁC | 490 |
| "trở xuống" | "6 xi lanh trở xuống" ↔ 4 → KHÁC; "4,5 lít trở xuống" ↔ 4 → KHÁC | 45 |
| ký hiệu so sánh khác: `⩾ ⩽ ≧ ≦` | "⩾ 1500 v/p" ↔ 1800 → KHÁC | 196 |
| "nhỏ nhất / thấp nhất / lớn nhất / cao nhất" | "nhỏ nhất 4,5 lít" ↔ 6 L → KHÁC | 180 |
| tỉ số nén hai số không ":1": "16 ÷ 18", "16 tới 18", "16 hoặc 18", "16 hay 18", "16/18", "1:16" (chỉ so số đầu) | "16 ÷ 18" ↔ 17 → KHÁC; "16 hoặc 18" ↔ 18 → KHÁC | 8 |
| chữ Anh chép từ datasheet: "above / over / below X" | **"above 1500 rpm" ↔ 1500 → "khớp", cần xác nhận** | 135 khớp sai + 136 KHÁC sai |
| chữ Anh khác: "at least", "not less than", "or more", "up to", "approx." | "at least 6 cylinders" ↔ 8 → KHÁC | 273 |
| đường kính × hành trình bằng inch (đơn vị yêu cầu không kiểm) | "4,02 x 4,72 inch" ↔ 102 x 120 mm → KHÁC | 4 |
| *cần điều phối quyết:* số xi lanh kèm kiểu xếp "6 xi lanh thẳng hàng", "V8", "V-8", "8V", "8 xi lanh chữ V" | ↔ 6 / 8 (chỉ có SỐ xi lanh) → "khớp" | 6 |

- **Đề xuất sửa (một chỗ, chặn cả lớp):** đổi danh sách đen thành danh sách TRẮNG: chỉ so khi yêu cầu, sau `normalize("NFC")`, trim,
  khớp TRỌN dạng trơn theo trường, còn lại null (chỉ ghi chú): tốc độ `^N\s*(v/p|v/ph|vòng/phút|rpm)?$`; lít `^N\s*(l|lít|lit|litre|liter)$`;
  tỉ số nén `^N(\s*:\s*1)?$`; xi lanh `^N\s*(xi\s*lanh|xylanh)?$`; đường kính × hành trình `^N\s*(mm)?\s*[x×*]\s*N\s*mm$` (N = số đọc
  được như `reqNums`). Giữ `STD_REQ_CMP` không cần nữa. "Thẳng hàng" / "V8": hoặc chỉ ghi chú, hoặc ghi "số xi lanh khớp, kiểu xếp
  chưa so" (đề xuất: chỉ ghi chú). Thêm vài ca mỗi lớp vào `cham-so-ncc-khac.test.mjs`; chạy lại probe (dưới) phải 0 sai.
- Kiểm theo brief:
  - Diff 48db71f3..c09a3a7d: **chỉ phần sửa** — 1 commit, 2 tệp, +30/−6: `STD_REQ_CMP` thêm `≈ ~ từ`, `AMB_NUM` + `reqNums(s, ints)`
    (số a.bbb / a,bbb: tốc độ, xi lanh đọc là nghìn; trường khác NaN → không so), `stdOtherCmp` bỏ khi NaN, `bore_stroke` lọc NaN; 1 test.
  - Ca soát lần 1: "trên / lớn hơn 4,5 lít" ↔ 4,5 → ghi chú; "1.500 v/p" ↔ 1500 → khớp; "ít nhất 4 xi lanh" ↔ 6 → ghi chú. **Đúng.**
  - Ca soát lần 2: "1,500 rpm" ↔ 1500 → khớp; "≈ / ~ 4,5 lít" ↔ 6 → ghi chú; "từ 4 xi lanh" ↔ 6 → ghi chú; "4.500 L", "12.700 lít",
    "4,500 L" → ghi chú. **Đúng.**
  - Dạng brief nêu (dấu nghìn . , Việt / Anh, thập phân, L / lít / cc / cm3 / rpm / v/p / vòng/phút, ≥ ≤ > < ≈ ~, không nhỏ hơn,
    tối thiểu, tối đa, trên, dưới, từ X, từ X đến Y, X–Y, khoảng, 16:1, 16,5:1): **0 ca sai**; trừ "6 xi lanh thẳng hàng" / "V8" (bảng).
  - Không đường nào lên "đạt" / xuống "không đạt": probe kiểm status MỌI ca ∈ {unclear, confirm}; `stdOtherChecks` không đổi.
  - Candidates / Gợi ý không đổi (diff không đụng `candidates`, `modelFacts`, `catalogMd`, `indexOf`).
  - Test nhánh: `cham-so-ncc-khac` + `std-engine` 35/35; `suppliers/*.test.mjs` 2394 test, 2392 đạt, 0 lỗi, 2 bỏ qua; `bot/test` 184/184.
  - Gộp thử origin/main (dde43bb9) + nhánh: không xung đột, 2397 test, 0 lỗi. Main + #1338 (ctl-hsmt-c cbe3eede): sạch. Thêm #1339:
    **1 xung đột** ở chữ ký `check()` (mục dưới), gộp tay = giữ cả `ctlStd = null, stdOther = null` → 2409 test, 0 lỗi; bot/test 0 lỗi.
- **Câu chờ Khoa (từ lần 1, còn mở):** "cần xác nhận theo NCC khác" có tính như đạt khi XẾP HẠNG? Đề xuất: tính như "chưa rõ".

---

## Probe
`nghiem-thu/soat-1339-lan3-probe.mjs` (chạy: `node soat-1339-lan3-probe.mjs <worktree nhánh> out.tsv`; gọi thẳng `stdOtherChecks`,
model giả X1, một NCC khác). Sinh tổ hợp: tốc độ 1500 × 4 cách viết số (1500 / 1.500 / 1,500 / 1 500) × 6 đơn vị × 55 dạng so sánh ×
3 số NCC (1500 / 1800 / 1200); dầu 4,5 × 3 cách viết × 7 đơn vị × 55 × 3 số (4,5 / 6 / 4); dung tích 12,7; tỉ số nén 6 cách viết × 55 ×
3; khoảng / "hoặc" / ± / số mơ hồ / cc / cm3 / ml / dm3; xi lanh 22 dạng × 3; đường kính × hành trình 8 dạng × 2. Mỗi ca có "sự thật"
(thoả / trái / mơ hồ — gần đúng mà số khác, "hoặc tương đương" mà số khác, inch, kiểu xếp xi lanh). Sai = "khớp" khi không chắc thoả,
"KHÁC" khi không chắc trái. Kết quả: 9.144 ca; 7.571 đúng (trong đó 5.257 "thận trọng": chỉ ghi chú dù chắc chắn — chấp nhận
theo nguyên tắc); **1.565 sai** (bảng trên; danh sách đủ ở `soat-1339-lan3.tsv`). Bỏ khỏi bảng 8 ca probe tự đặt sự thật sai
("16 +/- 0,5", "16 và 18").

## Xung đột khi gộp với #1338 (main + #1339 + ctl-hsmt-c)

    <<<<<<< HEAD
    export function check(result, { hsmtText, suppliers, readWeb, origin, basis, sized = false, sourcesDir, cap = null, oneSource = null, stdOther = null }) {
    =======
    // ctlStd: Map khoá BĐK (CAT.keyOf) → fields của doc bản chuẩn BĐK (việc C, ctl-req.mjs). null (mặc định) = không chấm theo bản
    // chuẩn, y như trước. Nguồn bản chuẩn cho lượt bot là bước sau (đặc tả ctl-hsmt-de-xuat mục 3.2.3); hiện chỉ test / đo truyền.
    export function check(result, { hsmtText, suppliers, readWeb, origin, basis, sized = false, sourcesDir, cap = null, oneSource = null, ctlStd = null }) {
    >>>>>>> origin/ctl-hsmt-c

Gộp: giữ hai dòng chú thích của #1338, chữ ký `..., oneSource = null, ctlStd = null, stdOther = null })`. PR nào merge sau thì sửa.
