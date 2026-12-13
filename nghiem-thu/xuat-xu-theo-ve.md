**XONG** — PR nháp #1654 `claude/xuat-xu-theo-ve` SHA `529e7b0e` (từ `origin/main` sau #1639 `e612db65`): nhóm xuất xứ đọc theo từng vế. Quét MỌI gói có chữ HSMT: đổi đúng 9 gói kỳ vọng, 12 dòng, cả 12 phán ĐÚNG; 22 lượt configmatch 0 đổi; top 30 0 đổi. Không gọi AI, không đăng lại lượt cũ, không merge.

# Nhóm xuất xứ theo từng vế (soát #1639 mục 4) — 13/12/2026

## Kết luận (30 dòng đầu)
- **Sửa (`suppliers/config-bot.mjs`):** `reqGroupOf(t, part)` + hàm mới `reqGroupFor(requirement, quote, part)`; người gọi (`madeChecks`, `makerAltChecks`, `altNeedOf` / `ctlNeedOf` qua `needOriginOf`) truyền bộ phận.
  1. Ngoặc khuyến nghị / ví dụ (`REQ_EXAMPLE`: "(khuyến nghị …)", "(ví dụ …)", "(như …)", "(tham khảo …)") bị bỏ trước khi đọc nhóm; chữ G7 chỉ nằm trong ngoặc thì "tương đương" ngoài ngoặc là của model, không mở. Ngoặc nói về hàng chào ("EU/G7 (nhà thầu được chào hàng tương đương hoặc ưu việt hơn)", IB2300127113) VẪN mở.
  2. Theo vế của bộ phận: bỏ nhãn dòng (chữ tới ":" cuối trước chữ G7 đầu), chọn vế nêu đúng bộ phận, không có thì vế không nêu bộ phận nào, vẫn không có thì mọi vế (như cũ). Nhiều vế cùng áp = điều kiện cùng phải đạt: mở khi MỌI vế mở, nước thêm là phần chung.
  3. Phủ định đứng SAU tên vùng / nước (`REQ_NOT_AFTER`: "EU/G7 (Asian không chấp nhận)", "Trung Quốc: không chấp nhận") không cho vùng đó (0 gói trong dữ liệu, có test).
  - requirement (chữ agent viết lại) và quote (chữ HSMT) tính RIÊNG, không nối (nối làm dính vế); grp theo cả hai như cũ (quote cắt dòng mất "EU": IB2600603983); mở theo quote khi quote có chữ G7 / G20; nước thêm gộp cả hai.
  - Giữ nguyên quyết định Khoa 13/12: "G7 / EU hoặc tương đương" nói về nước → ngoài nhóm = "cần xác nhận" (test giữ: IB2300236144, IB2600594596, IB2300127113, IB2300249535 dòng động cơ).
- **Quét mọi gói** (bidhist tải 13/12 15:28Z, 1.630 doc, 1.426 có chữ HSMT, 609 dòng G7 / G20; `reqGroupOf(dòng)` main ↔ `reqGroupOf(dòng, bộ phận)` × 3 bộ phận): **9 gói / 12 dòng / 35 (dòng, bộ phận) đổi**, đúng 9 gói kỳ vọng, không gói nào khác. Phán: **12 / 12 ĐÚNG** (phần A, B của `.tsv`):
  - Ngoặc khuyến nghị → G7 / EU chặt: IB2400224420 (2 dòng), IB2500598824 (2), IB2600027651 (2).
  - Tương đương của model BĐK → G7 chặt: IB2400115378 (1 dòng; 6 dòng "Preston … hoặc tương đương, G7" của gói không đổi, vẫn mở, không có tác dụng vì không phải yêu cầu nơi / thương hiệu).
  - Việt Nam chỉ của vế tổ máy → động cơ / đầu phát / BĐK G7 / EU: IB2400104800, IB2500159012; IB2500536474 động cơ / đầu phát G7, BĐK (không được nêu) giữ "G7 / Việt Nam" của vế tổ máy.
  - Hai điều kiện cùng phải đạt → không mở: IB2500570880 (BĐK "Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ thuộc nhóm các nước G7"), IB2300249535 dòng 4 ("Hãng … G7 hoặc tương đương; máy do hãng các nước G7 sản xuất …"); hai dòng động cơ / đầu phát một vế của IB2300249535 giữ mở.
- **Chấm lại 22 lượt configmatch đang lưu** (check + rankConfigs, `readWeb` rỗng, không AI, không ghi web; nền = cây #1639): 25 lượt-cỡ, 55 cấu hình, **0 cấu hình / check / dropped đổi**; chấm lần 2 trên kết quả mới giống hệt 25 / 25. Giải thích: không lượt nào thuộc 9 gói; yêu cầu xuất xứ của 22 lượt (IB2600594596 "G7/ASIA hoặc tương đương", IB2600603983, IB2600601829, IB2600612866, IB2600620458) chỉ một vế → nhóm y cũ.
- **Top 30** (`do-gop.mjs`, cùng bidhist + `cn`): 11 lượt của 8 gói có lượt (IB2400115378 là gói vật tư, không có lượt): **giống từng byte**. `candidates` không đọc `reqGroupOf` (chỉ `check` / ghép tờ hãng dùng).
- **Test:** `xuat-xu-theo-ve.test.mjs` mới (6 test: ba ca của brief, `reqGroupFor`, `madeChecks` khuyến nghị → không đạt / "hoặc tương đương" → cần xác nhận / Việt Nam vế tổ máy → không đạt, `ctlNeedOf` + `ctlMakeOk`); `doc-nen-xuat-xu.test.mjs` qua nguyên. Toàn bộ `node --test suppliers/*.test.mjs`: 3.210 test, 0 lỗi, 2 bỏ qua. CI: xem `trang-thai/xuat-xu-theo-ve.md`.
- **Câu cần Khoa quyết:** không có. Lưu ý (không sửa, ngoài phạm vi): IB2300249535 dòng 4 vế 2 cho LẮP RÁP ngoài G7 — nếu agent lấy dòng này làm yêu cầu nơi sản xuất động cơ thì nơi ngoài G7 nay "không đạt" (trước "cần xác nhận"); dòng là xuất xứ hãng tổ máy nên ít khả năng thành yêu cầu bộ phận. Đề xuất: để vậy, gặp ca thật thì sửa riêng.

---

## 1. Cách đo
- Cây gốc: `origin/claude/doc-nen-xuat-xu` `f00c8cd2` (mã đổi của #1639 = mã đã vào main ở `e612db65`). Cây mới: nhánh này trước khi đưa lên main mới (mã `reqGroupOf` giống từng dòng sau rebase).
- Công cụ ngoài repo (thư mục tạm của phiên): `scan-group.mjs` (quét dòng), `recheck.mjs` (bản của `soat-1642/recheck.mjs`, đổi đường dẫn), `cmp-rc.mjs`, `do-gop.mjs` trên bidhist lọc 9 gói.
- Chữ HSMT không commit; `.tsv` chỉ trích dòng có G7 (≤ 400 ký tự) như các báo cáo soát trước.

## 2. Vì sao chọn quote để tính "mở"
- Đo trên 22 lượt: requirement ↔ quote cho cùng nhãn nhóm ở mọi yêu cầu xuất xứ, trừ IB2600603983 (quote cắt dòng "Nhóm các nước khối G7," mất EU) → grp lấy theo cả hai chuỗi, chỉ cờ mở theo quote. Nếu tính mở theo hợp (requirement HOẶC quote) thì IB2500570880 sẽ lại mở khi agent viết requirement "Nhà sản xuất EU/G7 hoặc tương đương" (test `reqGroupFor`).
- `needOriginOf` (đầu phát / BĐK ghép theo tờ hãng): mỗi yêu cầu tính riêng theo vế của bộ phận, giữa các yêu cầu gộp như cũ (một yêu cầu mở là mở).

## 3. Test
- Cây đo (= main sau #1639 + sửa này): `node --test suppliers/*.test.mjs` **3.210 test, 3.208 qua, 0 lỗi, 2 bỏ qua**. Sau khi đưa commit lên `origin/main` `e612db65` (mã #1639 trên main giống từng byte cây đo: `git diff f00c8cd2 e612db65` rỗng): `xuat-xu-theo-ve` + `doc-nen-xuat-xu` 16 / 16.
- PR #1654, SHA cuối `529e7b0e`; CI: xem `trang-thai/xuat-xu-theo-ve.md`.
