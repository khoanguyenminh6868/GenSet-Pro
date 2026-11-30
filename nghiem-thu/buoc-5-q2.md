# Bước 5 Q2: NCC theo giá trị + cờ tờ hãng; gộp tỉ số nén chỉ khác độ làm tròn

## Tóm tắt (01/12/2026 UTC)
- PR NHÁP #1279 (nhánh `buoc-5-q2`, gốc `origin/main` cbe4a130, đầu nhánh 2ae95005). Không merge.
- Việc 1 (Q2): mỗi giá trị doc động cơ / đầu phát / BĐK của bản chuẩn có `ids` (id NCC ghi giá trị) và `maker: true`
  (một NCC của `ids` là hãng của chính phần: role đúng phần VÀ hãng model khớp tên NCC, luật `isEngineMakerOf`). `suppliers`
  giữ. Doc tổ máy không ghi (một NCC / doc). So mọi doc trước ↔ sau bỏ `ids` / `maker`: 9.627 / 9.627 giống hệt, tổ máy y byte.
- Kích thước: động cơ 6,55 → 7,56 MB (+15 %), đầu phát 5,09 → 5,54 (+9 %), BĐK 0,40 → 0,45, tổ máy 35,84 (không đổi); TỔNG
  47,88 → 49,39 MB (+1,51 MB, +3,1 %). Trang chỉ tải `ids` của trường tỉ số nén (`sup=1`); `maker` chỉ `full=1`.
- Việc 2: `roundCompat` / `roundGroups` / `exactOf` chuyển vào `web/spec-std.js` (bản duy nhất, config-bot import lại).
  Tỉ số nén gộp nhóm union-find, số NCC = hợp `ids`, số hiện = số chính xác nhất → nhiều NCC hơn → nhỏ hơn (= `dispExact`).
- So khớp `--group compr`, 1.056 model, trước gộp → sau gộp: khớp 805 → 810, gộp cách viết 180 → 184, bằng phiếu 61 → 54,
  số đầu khác 10 → 8, mất / thêm 0. 17 model có giá trị gộp (mục 2; brief ước 21, đo mọi cặp roundCompat được đúng 17).
- Xi lanh: hợp id thay "lấy lớn nhất": 4 model đổi số NCC, 0 model đổi số đứng đầu.
- Tiện thể: mục thiếu `suppliers` → "chưa rõ số nhà cung cấp" (không còn "chỉ một nguồn internet"); `cyl_layout` chỉ khoá của
  `LAYOUT_VI`.
- Test: api + static + compare 231 qua; spec-standard*, controllers-features, buoc-4-h, kw-hp-sua, bo-doc-9-mau,
  spec-enum-quy, spec-value-check, cand-disp-round, compr-exact, cand-compr, geo-vote qua; Playwright spec-std 4 qua (Edge);
  verify 0 lỗi. Không đo top 30 (brief).

Câu cần Khoa quyết (kèm đề xuất):
- Q2-A. Dung lượng: giữ id đầy đủ (+1,51 MB tổng, lần đăng đầu sau merge đăng lại ~13,5 MB doc động cơ / đầu phát / BĐK vì hash
  đổi) hay đổi sang số thứ tự trong `doc.suppliers` (+0,82 MB, nhưng `ids` của đầu phát / BĐK có NCC hãng không nằm trong
  `doc.suppliers` nên phải ghi lẫn số và id)? Đề xuất: GIỮ id đầy đủ (đọc thẳng, egress trang chỉ thêm trường tỉ số nén).
- Q2-B. Số hiện của nhóm gộp = số chính xác nhất (như Gợi ý: 17,3 (3 NCC) + 17,34 (1 NCC) hiện "17,34"). Đề xuất giữ để hai
  màn nói giống nhau; chi tiết vẫn in "nguồn ghi 17,3 : 1 (3), 17,34 : 1 (1), chỉ khác độ làm tròn".
- Lưu ý Q1: `config-bot.mjs` nay đọc `web/spec-std.js`: thêm tệp này vào danh sách `readers` của dấu phiên bản.
- 4012-46TAG3A đổi từ "khớp" (đầu 13,6) sang "bằng phiếu" (13,1 / 13,6) sau gộp {13; 13,1}: đúng luật, ghi để soát.

## 1. Định nghĩa
- `ids`: id NCC (sắp xếp, không trùng) mà một dòng nguồn của NCC đó cho ra giá trị (Bag của spec-standard theo `src.supplierId`;
  định mức đầu phát từ `sourceRatings`; chức năng BĐK `ctl-sheet` theo NCC có tờ). Giá trị không có NCC (brand / model / nước
  thương hiệu, giá trị một nguồn) không có khoá `ids`. Test: `ids.length === suppliers` trên mọi giá trị thật.
- `maker`: `isPartMaker(part, e, s)` = role `engine_maker` / `alternator_maker` / `controller_maker` của ĐÚNG phần VÀ
  `isEngineMakerOf` (hãng model có trong tên / thương hiệu / id NCC; dấu "-" của hãng coi như dấu cách để "Leroy-Somer" khớp
  leroy-somer-fuzhou). Không tính: NCC tổ máy / lắp ráp (cả bảng "Datasheet: …" họ lưu), hãng ghi model hãng khác, model chưa
  rõ hãng. Chỉ ghi khi đúng. 11.799 giá trị có cờ: đầu phát 8.592, BĐK 1.568, động cơ 1.639.
- API: `GET /api/specstd?…&sup=1` thêm `ids`; mặc định như cũ.

## 2. 17 model tỉ số nén có giá trị gộp (bản chuẩn, đầu trước → sau; loại so khớp trước → sau)
- 1104C-44TAG1 (35 NCC): [18.2, 18.23], 18.2 / 18.23 → 18.23; dau-hoa → khop
- 1104C-44TAG2 (90): [18.2, 18.23, 18.3], 18.2 → 18.23; gop-cach-viet → gop-cach-viet
- 4008-30TAG3 (51): [13, 13.1], 13 / 13.1 → 13.1; dau-hoa → khop
- 4012-46TAG2A (88): [12.8, 13, 13.1, 13.6], 13 / 13.6 → 13.1; dau-hoa → gop-cach-viet
- 4012-46TAG3A (83): [12.8, 13, 13.1, 13.6], 13.6 → 13.1 / 13.6; khop → dau-hoa
- 4012-46TWG2A (92): [12.8, 13, 13.1, 13.6], 13 / 13.6 → 13.1; dau-hoa → gop-cach-viet
- 6CTAA8.3-G2 (91): [16, 16.5, 17.3, 18, 18.1], 18 → 18.1; khop → khop
- KTA50-GS8 (87): [13.9, 14.9, 15], 14.9 → 14.9; khop → khop
- P126TI (30): [17, 17.1], 17 / 17.1 → 17.1; dau-hoa → khop
- QSK38-G19 (15): [14.9, 15], 14.9 / 15 → 14.9; dau-hoa → khop
- QSZ13-G2 (58): [17, 17.1], 17 → 17.1; gop-cach-viet → gop-cach-viet
- QSZ13-G3 (74): [17, 17.1], 17 → 17.1; gop-cach-viet → gop-cach-viet
- QSZ13-G5 (39): [17, 17.1], 17 / 17.1 → 17.1; dau-hoa → khop
- S12H-PTA (26): [13.9, 14], 13.9 / 14 → 13.9; dau-hoa → khop
- S16R2-PTAW-C (27): [14, 14.1], 14 → 14.1; dau-khac → gop-cach-viet
- S6R2-PTAA-C (41): [14, 14.1], 14.1 → 14.1; gop-cach-viet → gop-cach-viet
- S6R2-PTA-C (36): [14, 14.1], 14.1 → 14.1; dau-khac → gop-cach-viet
Ghi chú: 12,8 ↔ 13 không gộp (lệch 1,5 % > 1 %); 16,4 ↔ 16, 17 ↔ 17,3 không gộp. Danh sách theo model: `buoc-5-q2.tsv`
(cột `gop_lam_tron`, `loai_truoc_gop`).

## 3. Còn bằng phiếu / số đầu khác sau gộp
- 54 bằng phiếu (KTAA19-G5 13,5 / 13,9; 4B3.9-G1 16,5 / 17,3 / 18; …), 8 số đầu khác (SC27G755D2, SC9D310D2, S12R-PTA-C,
  WP13D490E310, QSX15-G8, QSK50-G4, QSX15-G6, QSK38-G3): đều là số khác thật (không chỉ khác độ làm tròn), xem TSV.

## 4. Cách đo (tái lập)
- Kích thước: `standardOf` trên `suppliers/cn` gốc ↔ nhánh, byte `stable(doc)` theo phần (script tạm ngoài repo).
- So doc: bỏ `ids` / `maker` / `hash` rồi so `stable` từng doc engine / alternator / controller.
- So khớp: `node suppliers/spec-std-compare.mjs --group compr --out <thư mục> --md <tệp>`.
