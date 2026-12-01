# Tách khoá Caterpillar C1.1 / C1.5 / C4.4 / C7.1 (tach-khoa-caterpillar, 01/12/2026)

**Kết luận.** `keyOf` của `web/catalog.js` giữ dấu chấm cho ĐÚNG bốn mã Caterpillar đã duyệt (C1.1, C1.5, C4.4, C7.1; danh sách tường minh `CAT_DOT`), không đổi gì cho hãng khác. PR NHÁP **#1297** (nhánh `tach-khoa-caterpillar`, commit 87631735), chờ đo top 30.
**Cách sửa.** Luật: mã đứng riêng (trước "C" không có chữ / số, trừ tiền tố "CAT" / "CATERPILLAR"; sau mã không có số / dấu chấm) → giữ dấu chấm; mọi dấu chấm khác vẫn bỏ (WP4.1D100E200 = WP41D100E200; C13ETVP03.A363, DE13.5E3, C2.2 không đổi). Cùng luật chép vào `keyOf` riêng của `suppliers/engine-variant.mjs` (gom biến thể ở config-bot; nếu không, C1.5 và C15 vẫn là một "họ biến thể"). Áp ở mọi vị trí trong chuỗi vì catalog.js có chỗ `keyOf(cả dòng).includes(khoá)`.
**Thực tế trên main trước khi sửa: CHỈ MỘT khoá thật sự trộn hai động cơ** — `CATC15` = rise-power n108 dòng 1 "CAT C1.5" (3 xl, 1,5 L) + dòng 27, 28 "CAT C15" (6 xl, 15,2 L). C1.1↔C11, C4.4↔C44, C7.1↔C71 hiện KHÔNG có bản ghi dạng không dấu chấm nào (không trộn), sửa để phòng và để khoá HSMT "C4.4" không khớp nhầm "C44".
**Số bản ghi / khoá đổi (so `build()` mọi khoá, 10 467 → 10 468):**
- C1.5 ↔ C15: `CATC15` (3 dòng, 2 tên) → `CATC15` (2 dòng "CAT C15") + `CATC1.5` mới (1 dòng "CAT C1.5"). Trước: dung tích [15.2, 1.5], xi lanh [6, 3], kVA 12,5–550. Sau: CATC15 chỉ 15.2 / 6 / 455–550; CATC1.5 chỉ 1.5 / 3. Khoá `C15` (cat-tianjin "C15") không đổi.
- C1.1: `CATC11` → `CATC1.1` (rise-power 1 dòng), `C11` → `C1.1` (caterpillar n2001 1 dòng).
- C4.4: `CATC44` → `CATC4.4` (rise-power 6 dòng), `C44` → `C4.4` (cat-tianjin n2002 1 dòng).
- C7.1: `CATC71` → `CATC7.1` (rise-power 4 dòng), `C71` → `C7.1` (cat-tianjin n2003, n2004: 2 dòng).
- Tổng 16 bản ghi động cơ đổi khoá (+12 ô `other` của bản ghi đầu phát cùng dòng): danh sách `tach-khoa-caterpillar.tsv`. Không bản ghi hãng khác nào đổi khoá; thông số của các khoá đổi tên y nguyên.
**Kết quả kiểm.** `spec-diff git:origin/main .`: 65 000 bản ghi, 0 khác / 0 mất / 0 thêm, tổ máy 0 đổi, đảo vai 0 → 0. `verify.mjs`: 436 bản ghi 0 lỗi. `quality.mjs --check`: không chỉ số nào xấu đi. `node --test` 549 test xanh (cand-*, spec-readers, catalog-luu-ncc, spec-standard, spec-std-compare, spec-value-check, engine-variant, dung-tich-cot-nham, mọi test có `keyOf`); test mới `suppliers/tach-khoa-caterpillar.test.mjs` (dòng thật rise-power / cat-tianjin / caterpillar). CI: xem PR.
**Kỳ vọng đo top 30.** Thử `candidates` 30 gói giả (9,5–550 kVA, có / không "Động cơ: Caterpillar"): KHÔNG điểm nào đổi, không dòng nào vào / ra. Chỉ (a) khoá dòng rise-power n108 CAT C1.1 / C1.5 / C4.4 / C7.1 (dòng 0, 1, 9, 11–19) đổi tên — `rowKey` của `do-gop.mjs` có cả `e.key` và `keyOf(dòng)` nên đổi, phiên đo phải ghép theo tên (bỏ dấu chấm) chứ không coi là ra / vào; (b) thứ tự giữa các dòng HOÀ điểm có thể đảo (thứ tự hoà theo băm khoá; thấy ở gói 9,5 / 12,5 / 55 kVA). Chỉ có thể vào / ra ở biên hạng 30 khi hoà điểm. Lý do điểm không đổi: các khoá này chỉ một NCC ghi số nên bỏ phiếu (cần ≥ 3 NCC) vốn không ra số thắng cả trước lẫn sau.
**Bản chuẩn `spec_std`.** Doc id theo khoá: lượt `spec-standard --post` sau merge sẽ đánh `gone` tối đa 6 doc cũ (engine:CATC11 / CATC44 / CATC71 / C11 / C44 / C71) và thêm tối đa 7 doc mới (cùng tên có dấu chấm + CATC1.5), CATC15 đổi nội dung. Trang và bot cùng dùng `CAT.keyOf` nên vẫn khớp; `api/specstd.js` không lọc theo id nên dấu chấm trong id không sao.
**Dòng nghi gõ thiếu dấu chấm ("C15" mà số của C1.5):** KHÔNG có. Hai dòng "CAT C15" của rise-power ghi 6 xl / 15,2 L / 455–550 kVA, "C15" cat-tianjin 500–550 kVA: đúng C15. "C-44" của jet-power là TÊN TỔ MÁY (động cơ 4BT3.9), khoá "C44" không đổi, không dính C4.4.
**Cặp gộp khác:** Caterpillar C2.2 ↔ C22, C3.3 ↔ C33, C6.6 ↔ C66, C9.3 ↔ C93: chỉ có dạng có dấu chấm (C2.2 ×2, C3.3 ×7) hoặc không có bản ghi (C6.6 chỉ trong danh sách tương thích của deif), không trộn → không sửa (ngoài danh sách đã duyệt). Quét mọi khoá `build()` có tên khác nhau ở dấu chấm (mọi hãng): 17 khoá, đều là CÙNG mã gõ dấu chấm khác chỗ (QSB5.9G2, 3Z1.1G42, 6KTAA25G32.1, S0L1.P1, ECP28.2S4C…), không thấy hai động cơ / đầu phát khác nhau bị gộp.
**Câu cần Khoa quyết:** (1) Có thêm C2.2 / C3.3 / C6.6 / C9.3 vào danh sách giữ dấu chấm để phòng (hiện không trộn gì; thêm thì đổi khoá CATC22 → CATC2.2, CATC33 → CATC3.3, 8 dòng rise-power + 1 cat-tianjin, không đổi số)? Đề xuất: CHƯA thêm, chỉ thêm khi có bản ghi trộn thật. (2) Ngoài phạm vi, chỉ báo: các dòng "DE13.5E3 … C1.5" / "DE16E0 … C1.5" của caterpillar.json và nhiều dòng rise-power khác (C9, C13, C18) vẫn không ra bản ghi riêng ở tờ caterpillar — là việc đọc bảng, không phải khoá.

---

## Chi tiết

### 1. Mọi cách viết model Caterpillar dạng C<số> trong `suppliers/cn` (bản ghi `fromSupplier`, trước sửa)

| Khoá cũ | Cách viết × số bản ghi | NCC | Thông số dòng |
|---|---|---|---|
| C11 | "C1.1" ×1 | caterpillar n2001 | 8,5–9,5 kVA, không số động cơ |
| CATC11 | "CAT C1.1" ×1 | rise-power n108 | 3 xl, 1,1 L |
| CATC15 | "CAT C1.5" ×1, "CAT C15" ×2 | rise-power n108 | C1.5: 3 xl, 1,5 L, 12,5–13,5 kVA; C15: 6 xl, 15,2 L, 455–550 kVA |
| C15 | "C15" ×1 | cat-tianjin n2008 | 500–550 kVA |
| CATC22 | "CAT C2.2" ×2 | rise-power | 4 xl, 2,2 L |
| C33 / CATC33 | "C3.3" ×1 / "CAT C3.3" ×6 | cat-tianjin n2001 / rise-power | 3 xl, 3,3 L |
| C44 / CATC44 | "C4.4" ×1 / "CAT C4.4" ×6 | cat-tianjin n2002 / rise-power | 4 xl, 4,4 L |
| C71 / CATC71 | "C7.1" ×2 / "CAT C7.1" ×4 | cat-tianjin n2003, n2004 / rise-power | 6 xl, "7" L |
| CATC9 / C9ATAAC | "CAT C9" ×5 / "C9 ATAAC" ×2 | rise-power / cat-tianjin | 6 xl, 8,8 L |
| C13 / CATC13 | "C13" ×1 / "CAT C13" ×2 | cat-tianjin / rise-power | 6 xl, 12,5 L |
| C18 / CATC18 | "C18" ×1 / "CAT C18" ×3 | cat-tianjin / rise-power | 6 xl, 18,13 L |
| C32 | "C32" ×4 | cat-tianjin, rise-power | 12 xl, 32,1 L |
| C17516 | "C175-16" ×2 | rise-power | 16 xl, 84,67 L |

Không có cách viết "C 15", "C-15", chữ thường, hậu tố ACERT / DITA cho bốn mã trong bản ghi. Chữ thô ngoài bản ghi: caterpillar.json "C1.5" (2 dòng không ra bản ghi), deif.json danh sách ECU tương thích "C4.4, C6.6, C9, C15, C18", "Caterpillar with C7.1 AT" (bảng BĐK, không bản ghi động cơ). C10 TE1D, C13 TE2A, C87TE…, C13ETVP03.A363 là FPT / Iveco Cursor: không đổi.

### 2. Nơi dùng khoá đã soát
- `keyOf` (catalog.js): sửa. `undot`: chỉ bỏ dấu chấm giữa hai chữ cái (E.S.P) và dấu cách giữa chữ Hán, không đụng mã: không sửa.
- `ROW_EXCEPTIONS`, `DISP_EXCEPTIONS`, `DISP_285`, `SHEET_MAKE`, `makeException`, `ENGINE_CELL_LIST`, `ALT_CELL_LIST`, `V_SECOND_ENGINE`…: không mục nào trỏ vào khoá cũ (grep CATC11/15/44/71, C11/C44/C71).
- `suppliers/spec-standard.mjs` (`id = part:key`, `ids` = NCC): dùng `CAT.keyOf` → theo. `web/spec-std.js`: không tự tính khoá. `config-bot.mjs`: `altOf`, `titleCodes`, khớp mã HSMT ↔ khoá đều qua `CAT.keyOf` → theo; `variantFamily` dùng `engine-variant.mjs keyOf` → sửa cùng luật (test so hai hàm trên cùng danh sách).
- Không đổi: `row-flags-lib.mjs roleKey` (khoá cờ dòng / `rowok`, bỏ mọi dấu chấm; cờ cũ vẫn khớp), `spec-value-check.mjs looseCode` (gom mã gần giống để soát trùng), `named-genset.mjs modelKey` (tên tổ máy).

### 3. Chạy thử candidates (gói giả, không phải bidhist)
Script tạm (không commit): `build()` + `modelFacts` + `candidates` y `do-gop.mjs`, gốc origin/main ↔ nhánh, 15 cỡ × (có / không ghi Caterpillar). 22/30 gói y nguyên; 8 gói chỉ đổi tên khoá của dòng rise-power (C1.5 ở 9,5 / 12,5 kVA, C4.4 ở 55 / 88 kVA, C7.1 ở 150 / 165 / 200 kVA) và đảo thứ tự hai dòng cùng điểm (9,5 kVA: CAT C1.5 #29 → #28 ↔ WP2.3D25E200, cùng 197; 55 kVA-CAT: CAT C4.4 ↔ CAT C3.3 cùng 520). Không điểm nào đổi.
