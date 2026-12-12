# Trình cào lần 3 (PR #1489): trang máy trước danh sách, bỏ danh sách trùng, giữ tờ cũ, N3 (12/12/2026)

**Kết luận:** xong N1–N3 của `soat-1478-lan-2.md`. PR nháp **#1489**, nhánh `fix/crawl-trang-may` (từ origin/main e4948264), SHA cuối
**3e11b0c65e87e44111020ba7f929bd860d41aee4**. CI xanh (suppliers, server). KHÔNG merge. Không đổi dữ liệu: spec-diff toàn bộ 65.301 → 65.301, 0 đổi.

- Keypower trên Actions (run 48957963487, nhánh thử `crawl/thu-trinh-cao-lan-3`, commit 77432608, không PR), so lượt 2 (61bd8f6a):
  | | lượt 2 | lượt 3 |
  |---|--:|--:|
  | trang đọc | 5.000 (chạm chốt) | 5.000 (chạm chốt, CÒN 219 link) |
  | trang có bảng lưu | 2.778 | 2.483 |
  | trang máy `_pNNN` có bảng / 1.071 trang máy bàn giao | 933 | **981** (+48, 0 mất) |
  | trang không lưu vì trùng | — | **281** |
  | dòng | 20.599 | 18.370 |
  | dòng khác nhau | 3.778 | **3.881** (+103) |
  90 trang máy bàn giao chưa có bảng đều KHÔNG phải tổ máy: 72 tải giả (load bank), 9 bơm, 9 bồn dầu (`trinh-cao-lan-3-thieu.tsv`);
  0 trang tổ máy thiếu. verify trên nhánh thử 0 lỗi. Dòng kết quả nguyên văn: `keypower: 5000 trang đọc, 2483 trang có bảng, 18370 dòng,
  bỏ 281 trang mà mọi dòng đã có ở trang khác, lỗi: 1 × HTTP 404, CÒN 219 link chưa đọc ở https://www.keypower.com/ (chạm chốt 5000 trang)`.
- N1 luật chung (`isListUrl`, `dropRepeats`): trang danh sách đọc sau mọi trang khác; chỉ bỏ trang DANH SÁCH mà mọi dòng cùng tiêu đề cột +
  cùng TÊN TRANG + cùng chữ Hz / nhiên liệu trong địa chỉ đã có ở trang lưu trước. Đo nội dung bản ghi `fromSupplier` (bỏ trường chỉ nơi
  lấy): mọi `specs/` bỏ 12 trang, 0 mất / 0 thêm; keypower lượt 2 bỏ 317 trang danh sách, 0 mất / 0 thêm.
- Phương án bị loại (đo, không dùng): bỏ theo chữ dòng thôi → 343 bản ghi keypower mất hãng động cơ lấy từ tên trang; bỏ cả trang máy trùng
  dòng → 165 bản ghi của 8 NCC đổi (endress, himoinsa, kaihua, mecca…).
- N2: `crawl-datasheets` đọc không hết thì giữ tờ cũ chưa tải lại (`carrySheets`). N3: chỉ dừng site khi MỌI trang bắt đầu không trả lời;
  bước kiểm workflow báo NCC không có tệp kết quả lượt nào (thử tại chỗ: đỏ). Luật đỏ "0 trang ở mọi lượt" giữ (điều phối 12/12).
- Test: mới `crawl-trang-may.test.mjs` (7 ca, có ca âm); suppliers 2.696 (2.694 pass, 2 skip, 0 fail); bot 237 + 1 skip; web static 33;
  verify 0 lỗi.

**Câu cần Khoa quyết:**
1. Keypower vẫn chạm chốt 5.000 trang: sau khi hết trang máy, 1.502 trang danh sách có dòng riêng (khác tên trang) vẫn được đọc + lưu,
   219 link còn lại đều là danh sách hoặc trang khác. Đề xuất: GIỮ chốt 5.000 (trang máy tổ máy đã đủ), không nâng.
2. Dữ liệu keypower lượt 3 (77432608) làm PR dữ liệu nháp? Đề xuất: có, ở phiên riêng sau khi #1489 merge; soát 1.502 trang danh sách
   (giữ vì tên trang mang hãng / Hz) trước khi dùng.
3. Trang danh sách còn lưu dù dòng trùng nếu tên trang khác: có nên bỏ khi catalog đọc ra CÙNG hãng / tần số (so bằng catalog, không bằng
   chữ)? Đề xuất: việc riêng, đo bằng `fromSupplier` như lần này.

## Chi tiết

### N1
- `LIST_URL` (`crawl-specs.mjs`): `_sp(_N)`, `_cN(_N)`, `_brN(_N)`, `products_N` / `product-N` (≤ 3 chữ số; "Products-38737575" là một máy),
  `/page/N`, `?page= / ?paged= / ?pg=`, `/category/`, `/categories/`, `/product-category/`, `/tag(s)/`, `/search/`, `/list/`, `-list` / `_list`.
  Quét `specs/` hiện có: 55 / 5.067 địa chỉ là danh sách (elitech `/page/33/` 36, kaichen 13 trước khi siết số chữ số…).
- `crawlQueue`: mỗi mục có `tier` (danh sách = 1); lượt không phải menu chỉ chọn trong tầng thấp nhất đang chờ, rồi theo nhóm / hạng như cũ.
  Test: trang máy (cả trang chỉ có ở sitemap) đọc hết trước danh sách dù danh sách có "300kw" và thấy trước; danh sách đọc ra trang máy mới
  thì trang máy đi trước danh sách còn lại.
- `dropRepeats(pages)`: thứ tự trang máy trước, danh sách sau; khoá dòng = chữ Hz / gas / LPG / LNG / CNG / dual / petrol / gasoline trong địa
  chỉ + tên trang + tiêu đề cột + dòng. Danh sách mà mọi khoá đã có → bỏ (không tệp nguồn, không bảng); còn một dòng riêng → giữ cả trang.
  `crawl()`: trang đánh số sau khi bỏ (trang máy giữ số theo thứ tự đọc); dòng của trang bỏ vẫn tính cho "ít hơn lần trước thì giữ cũ".
- Cách đo (script phiên, không commit): áp `dropRepeats` lên `specs/<id>.json` (nhóm theo n), gỡ bảng các n bị bỏ khỏi `cn/` của một bản
  sao, so tập nội dung bản ghi `fromSupplier` (bỏ n, table, row, title, url, line, also) hai bên. spec-diff không dùng được cho việc này
  vì gỡ bảng làm lệch số thứ tự bảng (khoá của spec-diff).

### N2
`carrySheets(old, got, n, read)`: tờ cũ có `urlKey` không nằm trong các tờ tải được lượt này → giữ bảng + tệp, số mới từ `n` (`nextSheetNo`),
chỉ khi dòng đầu tệp "URL:" đúng tờ đó. Chỉ chạy khi lượt có trang / link hỏng, `left`, `pagesLeft` hoặc site dừng. Dòng kết quả: "giữ N tờ
cũ chưa đọc lại". Test: lượt có trang hỏng giữ old1, thay old0 bằng bảng mới, bỏ old2 (tệp đã là tờ khác), 2001.md không đụng; lượt đọc hết
không giữ tờ không còn link; đánh số tràn 1999 → 20001.

### N3
`readSite`: lỗi kết nối ở trang bắt đầu khi site chưa trả lời lần nào không dừng ngay; sau vòng trang bắt đầu, nếu không trang nào trả lời
và mọi trang đều lỗi kết nối → "cả N trang bắt đầu không trả lời (…, thử k lần mỗi trang)". Test: trang nguồn cũ treo + trang chủ trả lời
→ đọc tiếp; cả hai treo → dừng, không hỏi sitemap / trang cũ; một trang 403 + một treo → không dừng theo luật này (20 lần liền vẫn áp).
Workflow: `[ -n "$lines" ] || lines="<id>: không có tệp kết quả của lượt nào"` → đỏ.

### Run 48957963487
Job 09:29:52–09:52:51 UTC (Pass 1 23 phút, render=false). `merge-specs keypower`: "1 nhà cung cấp có bảng cấu hình, 15817 dòng model".
Commit 77432608 trên nhánh thử: 2.047 tệp. Trang có bảng theo dạng: trang máy 981, `_sp` 844, `_sp_N` 167, danh mục `_cN` / `_brN` 369,
`products_N` 122. So danh sách 1.071 trang máy (`ocr/keypower-run:ocr-data/keypower/_sitemap.tsv`).
