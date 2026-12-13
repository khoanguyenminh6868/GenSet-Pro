# Bàn giao pdf-cau-8 → phiên mới (PR 3)

**Đã xong** (nháp, không merge): PR 1 #1565 `pdf-cau-8/chung` 0109f584 · PR 2 #1582 `pdf-cau-8/pr2` a49c2b26 (base `pdf-cau-8/chung`). Báo cáo `nghiem-thu/pdf-cau-8.md` + `.tsv`.

**Việc dở: PR 3** (brief Khoa 13/12/2026): voltgent 42 tờ mẫu "Industrial Range" (S5, chưa có bộ đọc) + ô nạp khí cắt kiểu khác (~90 tờ voltgent: "Turbocharger and" + "intercooled" → `CUT_JOIN_LINES` của spec-standard, test `chuan-hoa-329` đếm). Danh sách 42 tờ: `nghiem-thu/pdf-dot-1.tsv` loại "mẫu tờ thứ hai \"Industrial Range\" (S5)".
- Đặt nhánh trên `pdf-cau-8/pr2` (hoặc chung). Chữ tờ: nhánh `pdf-dot-1/tai` (`pdf-dot-1/text/voltgent/<tệp>.txt`, link `pdf-dot-1/links/voltgent.tsv`), KHÔNG tải lại: `git archive origin/pdf-dot-1/tai pdf-dot-1 | tar -x -C <scratch>`.
- Chạy chọn tờ: `node suppliers/sheet-datasheets.mjs voltgent --urls <url mỗi dòng> --text-cache <scratch>/pdf-dot-1/text/voltgent --accessed 2026-12-12 --log <tệp>`, rồi chèn bảng `datasheets/voltgent.json` (n 1001–1999) vào `cn/voltgent.json` + `sources` (thay tại chỗ theo n, tờ mới thêm sau; nguồn tier A, quote = rows[0]). Tờ cũ giữ n theo URL (đã sửa ở PR 1).
- Mẫu mới: thêm `SHEET_FORMATS.push({ supplierId: "voltgent", format: …, parts: true, title })` + `SHEET_PICK.<format>`; `sheetPick` thử từng mẫu của NCC. Giữ mọi dòng nhìn bằng `sheetKeeper`; `setLine` phải là dòng duy nhất của tờ (bẫy mergeRepeats).

**Quyết định đã nhận** (đừng hỏi lại): (a) model chưa có web → nạp; (b) khác động cơ → cấu hình riêng, loại mã viết cắt; (c) 基本功率 để trống; (d) dòng web hai mã → cấu hình của dòng web; PR 2 chỉ đọc khi tờ ghi nguyên văn, nơi sản xuất không suy từ địa chỉ.

**Bẫy mới** (đã ghi `suppliers/CLAUDE.md` dòng PDF đợt 1 và `web/CLAUDE.md` tab Tổ máy): mergeRepeats gộp hai tờ cùng tên tổ máy (đã chặn bằng `sheetParts`); `cfgRow` sửa ở HAI bản sao configsOf; khoá chỉ-tờ dùng nhãn `NEVER`.

**Đo phải chạy** (như PR 1 / 2): so mọi giá trị với chữ tờ, spec-diff (`node suppliers/spec-diff.mjs <cây cũ> .`), `tab-to-may-so.mjs`, verify, `quality.mjs --check`, `node --test suppliers/*.test.mjs web/test/*.test.mjs`, top 30 (`node suppliers/do-gop.mjs . suppliers/cn out.json --bidhist <tệp>`; bidhist tải bằng `NODE_USE_ENV_PROXY=1 … --save-bidhist <tệp ngoài repo>`, ~18 phút / lượt).

**Câu chờ Khoa** (trong báo cáo): đuôi MTU …F / …S (8 tờ kaihua) để cấu hình riêng; tên in cắt "PWY2500TF-6"; 4 tờ hai bản cùng model + động cơ không nạp.
