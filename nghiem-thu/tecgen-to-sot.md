# tecgen-to-sot — tờ một tổ máy tecgen-fujian vào modelFacts (C3, Khoa duyệt 16/12/2026)

**Kết luận:** xong, PR NHÁP #1814 (nhánh `tecgen-to-sot`, đầu nhánh `979bc547409c2bb905115285937fe00264bea197`, base main `1b9a48616`). Chờ điều phối đo top 30 trên cloud (PR đụng `modelFacts`).
- Đọc từ tệp nguồn (không cào lại, 0 lượt Firecrawl): 514 mục / 465 tờ / 1.238 dòng nguồn (xi lanh 453, điều tốc 447, tỉ số nén 338), 296 mã động cơ của danh mục, ghi ở `suppliers/sheet-rows-tecgen.json`; `sheetRowFacts` kiểm từng dòng đúng từng ký tự ở đúng số dòng.
- `modelFacts` (danh mục dựng từ mọi NCC, mặc định + stdKeys): trước 236.371 → sau 238.443; **mất 0**; thêm 2.072 = 1.036 × 2 (xi lanh 383, điều tốc 381, nén 272). Mọi fact thêm là của tecgen-fujian, dòng = dòng tệp nguồn ở số dòng ghi, giá trị là một ô của dòng, mọi chữ số có trong dòng (script tự viết, 0 lỗi). 1.238 dòng → 1.036 fact vì `modelFacts` gộp cùng chữ dòng của cùng NCC + mã (nhiều trang cùng "| Compression Ratio | 18:1").
- Mâu thuẫn KHÔNG chọn: 49 cặp mã + mục tecgen tự ghi khác nhau (nén 19, điều tốc 19, xi lanh 11), vd. 4B3.9-G1 16.5:1 (n102) / 17.3:1 (n796); 1106A-70TG1 xi lanh 6 / 4 (n804 "| Cylinder | 4"); YC6A245L-D20 n438 cùng trang "6" và "4"; 4DX21-45D-YFD10W "Electric" n396 ↔ "Mechanical" n535 (đã có). Luật chấm hiện có xử lý: `otherNccChecks` → confirm (document), `govChecks` → govBoth / chưa rõ, `comprChecks` → chưa rõ. Danh sách: `.tsv` phần "cần xác nhận".
- 1106A-70TG1 "16:1" brief nêu là n735, trang nêu HAI mã theo cột ("| Engine Model | 1106A-70TG1 | 1106A-70TAG2") mà dòng nén chỉ MỘT ô → không đọc (không biết của mã nào; câu C2).
- Không đọc 326 dòng (lý do từng dòng ở `.tsv`): 158 ô `CAT.SPEC.ok` không nhận (điều tốc "MECH" 36 + "Mech" 32 + "ECM" 4, "Direct Injection", "18.2L", "N.A", dòng tiêu đề bảng nhiều cột), 113 trang không đúng một mã của danh mục (hai mã / mã gần giống / mã ngoài danh mục), 54 giá trị không cho số ("In-line", "V-type", nén "171", "1 : 1"), 1 ô cột "MECH" (n695 YC6B180L-D20). 50 dòng đã có trong `modelFacts` từ trước.
- Kiểm: bản chuẩn `spec-standard.mjs --out` gốc ↔ nhánh 11.764 / 11.764 doc giống hệt (fact tecgen không mang `sheet`); spec-diff (gốc 1b9a48616 ↔ nhánh) 87.996 / 87.996 bản ghi, khác 0, đảo vai 0 → 0; test mới `tecgen-to-sot.test.mjs` + doc-to-dong-co / ncc-khac-dong-co / check-idempotent / config-one-source / regress-config xanh trên máy; CI `test-suppliers` xanh trên đầu nhánh 979bc547 (run 49742588819; lượt e7bfe753 đỏ 5 test đã sửa ở bb589275). Top 30: KHÔNG đo trên máy.
- Sửa thêm vì dữ liệu mới làm lộ (bẫy cũ, không đổi luật): check có `govBoth` không còn nhận `hint` ở lượt check sau; `govChecks` (cả hai kiểu) và `otherNccChecks` đưa khoá của luật về cuối theo thứ tự cố định → `check` chạy lại ra cùng JSON (check-idempotent IB2600601812, config-one-source đã đỏ trước khi sửa).
- Hồi quy `fixtures/runs/IB2600601812/config.expected.json` cập nhật có chủ ý: 6BT5.9-G2 engine 5/0/7/0 → 3/0/8/1 (điều tốc met → confirm order vì tecgen ghi cả "Electric" lẫn "Mechanical or electronic"; nén met → chưa rõ 17.3:1 / 17.5:1), 1104C-44TAG2 4/0/7/1 → 3/0/7/2 (điều tốc met → confirm order).
- Câu cho Khoa: `cau-hoi/tecgen-to-sot.md` (C1 "MECH"/"Mech"/"ECM"; C2 trang hai mã ô gộp; C3 số tự mâu thuẫn hình học). Không chặn PR.

---

## Chi tiết

### Cách làm
1. Quét 712 tệp `sources/tecgen-fujian/*.md`: dòng "|" có nhãn mà `CAT.specKey` (+ `lineKey`) xếp vào `cyl` / `compr` / `gov`; ô mã động cơ = ô sau nhãn có chữ "engine" + "model", khớp khoá danh mục (cả khi có tên hãng trước / sau mã). 529 tệp có dòng như vậy, 1.568 dòng; 50 dòng đã có trong `modelFacts`.
2. Gán mã: trang đúng MỘT mã của danh mục (dòng mã nhiều cột tính mọi cột, kể cả mã ngoài danh mục) → dòng "nhãn | ô"; bảng nhiều cột có dòng mã cùng số ô → đúng cột của mã; dòng hai cặp nhãn → `pair`; nhiều cột mà không có dòng mã cùng số ô → `same` khi mọi ô giống hệt chữ.
3. `sheetRowFacts` kiểm lại (0 dòng bị bỏ), rồi bỏ giá trị không cho số (54). Script ở phiên (scratchpad), không commit.

### Mã thêm (config-bot.mjs)
- `TECGEN_ROWS` nạp `sheet-rows-tecgen.json` vào `SHEET_ROWS` (`byHand: "tecgen-to-sot"`).
- `sheetRowFacts`: tuỳ chọn dòng `pair` / `same` (chỉ khi mục ghi), ô mã bỏ đúng một chữ đầu / cuối (`brandCut`). Mục cũ y nguyên (đo bằng test doc-to-dong-co).
- `check`: `hintFor` bỏ qua check có `govBoth`; `govChecks` / `otherNccChecks` thứ tự khoá cố định.
- `spec-readers.test.mjs` DATA_SKIP cho tệp mới (lý do: fact không `sheet`, bản chuẩn 0 doc đổi).

### Bẫy mới (đã ghi `suppliers/CLAUDE.md`)
- Cào lại tecgen làm lệch số dòng → test đỏ: sinh lại danh sách bằng script, đừng sửa tay.
- Dòng một ô trên trang nêu hai mã theo cột: không đọc (khác googol n129 "ô gộp" đã duyệt).
- Luật chấm đưa check về "unclear" ở lượt sau rồi đặt lại: phải giữ cả thứ tự khoá (test so JSON.stringify).
