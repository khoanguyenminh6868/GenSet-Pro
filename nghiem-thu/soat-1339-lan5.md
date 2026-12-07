# Soát lại PR #1339 lần 5 (cham-so-ncc-khac, đầu nhánh 9ed7950c) — 07/12/2026, chỉ đọc

**KẾT LUẬN: ĐẠT** về chấm số (0 "khớp" sai, 0 "KHÁC" sai trên cả hai probe). **Gộp origin/main (f3facece) có XUNG ĐỘT**: 3 khối
trong `suppliers/config-bot.mjs`, do #1346 (f259a67a, việc C bước 2) cùng sửa các lời gọi `check()`. Xung đột cơ học, gộp tay giữ cả
hai phía (đã thử, kết quả dưới); cần đẩy commit gộp lên nhánh trước khi merge.

- **Diff 74df3f76 → 9ed7950c** (2 tệp, +5 / −3), đúng phạm vi:
  - `stdOtherCmp` cuối hàm: `if (a > b) return null;` rồi `return (v >= a || same(v, a)) && (v <= b || same(v, b));` — đúng đề xuất lần 4.
  - Tốc độ: `if (it.unit && it.unit !== "rpm") return null;` trước khi đọc yêu cầu — đúng đề xuất (2) lần 4.
  - Test: thêm "1800 - 1500 v/p", "từ 1800 đến 1500 rpm" vào danh sách "không so" (`cham-so-ncc-khac.test.mjs`).
- **Probe lần 3** (9.144 ca): SAI 6 — đều "6 xi lanh thẳng hàng" ×2, "V8", "V-8", "8 xi lanh chữ V", "8V" ↔ số NCC bằng số → "khớp";
  điều phối đã chấp nhận so theo số → **0 sai thật**.
- **Probe lần 4** (3.503 ca): **SAI 0 (khớp sai 0, KHÁC sai 0)**; so được 1.531; thận trọng 1.307; 25 "khớp" nhờ làm tròn ở biên ≥ / ≤
  (đã nêu lần 4, đề xuất giữ). Nhóm `khoang` 0 / 123, `hai-yeu-cau` 0 / 316, `am-0-so-la` 0 / 213 (lần 4: 42 / 18 / 8).
  Nhóm giả định `gia-dinh-speed-unit` (không tính): Hz / v/s / rps nay đều chỉ ghi chú; còn 2 ca mục NCC KHÔNG đơn vị ("25", "50" ↔
  "1500 v/p" → KHÁC) — dữ liệu thật mục tốc độ không đơn vị luôn kèm `missing: unit` → không so, nên không phải lỗi.
- Không đường nào lên "đạt" / xuống "không đạt": probe kiểm status mọi ca ∈ {unclear, confirm}: 0 ca khác.
- **Test nhánh**: `suppliers/*.test.mjs` 2409 test, 2407 đạt, **0 lỗi**, 2 bỏ qua; `bot/test` 184 / 184.
- **Gộp thử origin/main f3facece** (merge-base 67ef74bb): XUNG ĐỘT 3 khối, cùng một kiểu — nhánh thêm `stdOther` vào `check()`, main
  (#1346) thêm `...(ctlStd ? { ctlStd } : {})`:
  1. `checkDir` (~dòng 4682): nhánh thêm khối đọc `std-other.json` → `result.stdOther`; main thêm `const ctlStd = SC.readRunFile(dir)`,
     `ctlStd` vào `check()` và `out.ctlStd = ctlStd`. Gộp: giữ khối std-other.json, rồi khối ctlStd của main.
  2. lời gọi `check(sub, … readWeb: () => null …)` (~7746) và 3. `check(sub, … sized, cap …)` (~7862): gộp
     `stdOther: result.stdOther || null, ...(ctlStd ? { ctlStd } : {})`.
  Bản gộp tay thử: `suppliers` 2434 test, 2432 đạt, **0 lỗi**, 2 bỏ qua; `bot/test` 184 / 184; hai probe cho đúng số như nhánh (9.144 / 6 chấp nhận; 3.503 / 0).
- **Câu chờ Khoa (từ lần 1, còn mở):** "cần xác nhận theo NCC khác" có tính như đạt khi XẾP HẠNG? Đề xuất: tính như "chưa rõ".

Đề xuất điều phối: giao phiên sửa nhánh gộp origin/main theo 3 khối trên (giữ cả hai), chạy lại test, rồi merge. Không cần soát lần 6
về chấm số; chỉ kiểm bản gộp có đủ cả `stdOther` lẫn `ctlStd` ở 3 lời gọi `check()`.

---

## Cách chạy
- Worktree tách từ `origin/cham-so-ncc-khac` (9ed7950c); probe: `node soat-1339-lan3-probe.mjs <wt> out.tsv`,
  `node soat-1339-lan4-probe.mjs <wt> out.tsv` (script ở `nghiem-thu/`).
- Gộp thử: worktree khác, `git merge --no-commit --no-ff origin/main`, gộp tay 3 khối như trên (chỉ trên bản sao, không đẩy).
