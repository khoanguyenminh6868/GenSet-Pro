# Cào lại 15 NCC nhóm 2–10 của cao-thieu-ncc (12/12/2026, trình cào #1489 trên Actions)

**Kết luận:** cào xong 15 / 15 NCC (4 lượt Actions, 0 × 401 / 403 / 429 / CAPTCHA / đăng nhập). 11 NCC có dữ liệu mới, 4 không đổi
(powerpack, eastern-lion, pingchang, camda). **+2.116 model, 0 bản ghi / model / thông số / công suất / Hz mất** so với main (so
`fromSupplier` theo nội dung). 4 PR dữ liệu NHÁP + 1 PR test, không merge.
- Không lấy nguyên kết quả cào: lượt cào đánh số lại trang 101+, lệch ngoại lệ tường minh / test theo số nguồn (thử: 12 test đỏ, 2
  `controllers[]` mất nguồn) và trang cũ đổi bố cục làm bộ đọc mất dữ liệu (koten 26 khoá mất Hz, eastern-lion 24 model đầu phát).
  Cách dùng: giữ nguyên trang đã có ở main, chỉ thêm trang có URL mới, rồi `merge-specs`.
- PR: **#1500** koten (+15 model; powerpack không đổi) · **#1504** zhengchi / elitech / ettes (+606) · **#1503** acepow / bobig / aoke
  (+514) · **#1506** powerzoo / yongcai / genlitec / jiuan (+981) · **#1511** `model-makes.test` (mục `MODEL_MAKES` không còn áp khi khoá
  đã có ĐÚNG hãng đó); #1503 / #1504 / #1506 đặt base lên nhánh #1511 để không PR nào đụng tệp của PR khác.
- Kiểm mỗi PR: verify 0 lỗi; spec-diff gate đạt, đảo vai 0 → 0, tự kiểm 0, chỉ NCC của PR đổi; đối chiếu 314 bản ghi trang mới với
  tệp nguồn (30 / NCC, jiuan 14 = hết): 314 khớp; `node --test suppliers/*.test.mjs` 0 fail; quality xấu đi chỉ ở ô nguồn không ghi đơn
  vị / ghi giờ chạy thay lít (không đoán, không ghi baseline). CI: `trang-thai/cao-lai-15-ncc.md`.
- Top 30 do-gop 995 lượt, bidhist 10:37:34Z, mỗi PR so riêng với main: đổi tập #1500 8 · #1504 321 · #1503 728 · #1506 707; lượt đổi không
  có dòng NCC của PR: 0 · 36 (31 chung khoá động cơ, 5 qua chia chỗ hãng / NCC) · 12 · 59 (chung khoá). Đổi lớn vì thêm hàng trăm dòng máy
  nhỏ (YD480D, YD385D, 4YT23-20D…): dòng trong top 30 bobig 676 → 2.145, yongcai 298 → 1.314, elitech 338 → 887.
- Lọc ở trang mới (mọi dòng ở `.tsv`): khối "Other / Related products" lọt vào bảng (acepow 67, elitech 8.859, yongcai 135 dòng); bobig 248
  dòng ô "HÃNG 50HZ" thành mã động cơ; trang bỏ: elitech /solutions/ ×2, yongcai n174 (xe nâng), acepow n220 (máy khí, đụng bất biến
  nhiên liệu), eastern-lion 27 trang /zh/; 3 dòng tự mâu thuẫn dung tích (AOKE-H55 ×2, ZCDL-H55).
- Không đổi: powerpack (đúng 126 trang máy, đã đủ; lượt ra vòng lặp `products/products/…`), pingchang (73 trang trả lời, 0 bảng, không mã
  lỗi: chưa rõ, không kết luận bị chặn), camda (ít dòng hơn, giữ cũ). PDF / tệp không HTML CHƯA đọc: powerzoo 764 tên PDF, koten 86
  (+20 tờ đã đọc, 75 ảnh), genlitec 24 (+24 đã có), ettes 141 tệp tải về, eastern-lion 44 `spec.csv`, bobig 2 catalogue; còn lại 0.

**Câu cần Khoa quyết:**
1. Cách "giữ trang cũ, chỉ thêm trang mới" cho cào lại? Đề xuất: **có** (0 mất; trang cũ giữ ngày Accessed cũ, không làm mới).
2. AOKE-H55 / ZCDL-H55 ghi WP4D66E200 "4 xi lanh, 105×130, 6.23 L" (4,5 L theo bore × stroke): ngoại lệ tường minh bỏ riêng dung tích
   rồi đưa 3 dòng vào, hay bỏ hẳn? Đề xuất: ngoại lệ, PR riêng.
3. Merge #1511 trước, rồi 4 PR dữ liệu; đo top 30 gộp sau khi merge hết. Đề xuất: có.

## Chi tiết

### Lượt Actions (chỉ lượt đọc thường, render tắt như lượt keypower; giãn cách mặc định; không giới hạn trang)
Nhánh thử `thu-cao/15ncc-g1..g4` (main 264f8307 + `DEBUG: '1'` trong workflow để log in "  + url" / "  x url lỗi"; không PR). Đẩy nhánh
không thuộc `crawl/**` nên không tự chạy cả danh sách; chạy bằng `workflow_dispatch` từng nhóm (mỗi nhóm một lượt, mỗi host một lượt).
| Run | NCC | Thời gian | Dòng kết quả (nguyên văn, rút gọn phần lỗi) |
|---|---|---|---|
| 48964093190 | powerpack, koten-power | 10:36–10:53 | koten: 309 trang đọc, 214 trang có bảng, 2532 dòng · powerpack: 4032 trang đọc, 156 có bảng, 4749 dòng, giữ 125 trang cũ, 144 × 404, 19 × 400, CÒN 4 link |
| 48964094712 | zhengchi, elitech, eastern-lion, ettes, pingchang | 10:36–11:06 | zhengchi 310 / 75 / 1017, CÒN 13 link (bộ lọc); elitech 4010 / 2553 / 25070, bỏ 103 trang trùng; eastern-lion 113 / 102 / 2718, 44 × "HTTP 200" (csv); ettes 311 / 97 / 3027, 141 × "HTTP 200" (tệp tải về); pingchang 75 / 0 / 0 (giữ 906 dòng cũ) |
| 48964096378 | acepow, bobig, aoke, camda | 10:36–10:57 | acepow 303 / 153 / 2142; bobig 1125 / 730 / 9114; aoke 2091 / 103 / 719; camda 105 / 68 / 838 (ít hơn, giữ 901 dòng cũ) |
| 48964098028 | powerzoo, yongcai, genlitec, jiuan | 10:36–11:24 | powerzoo 1298 / 896 / 7527; yongcai 5000 / 236 / 4499, chạm chốt 5000, CÒN 134 link (8 × "HTTP 200" = .mp4); genlitec 734 / 568 / 7695; jiuan 211 / 73 / 1285 |
"HTTP 200" trong dòng lỗi của `crawl-specs` = tệp không phải HTML (`get` ném "HTTP 200" khi content-type không phải html), không phải chặn.

### Từng NCC (bản ghi `fromSupplier`, model = khoá kind|model; Hz = số bản ghi có tần số)
| NCC | PR | trang thêm | bản ghi | model | Hz | ghi chú |
|---|---|--:|--:|--:|--:|---|
| powerpack | #1500 | 0 | 126 | 126 | – | site có đúng 126 trang máy (cả 126 tên tệp thấy lại qua mọi đường dẫn), 0 mới; 3.900 / 4.032 trang là vòng lặp `products/products/…`; `specs-hold.json` |
| koten-power | #1500 | 142 | 566 → 644 | 333 → 348 | 95 → 124 | trang cũ gộp bảng tổ máy + động cơ + nhiên liệu ("| | Engine Datesheet" dính dòng): nhiều bản ghi trang mới trống Hz (bộ đọc) |
| zhengchi-power | #1504 | 13 | 617 → 950 | 491 → 662 | 617 → 950 | bỏ ZCDL-H55 (tự mâu thuẫn) |
| elitech-power | #1504 | 1.845 | 492 → 1.459 | 271 → 656 | 481 → 1.247 | ~800 trang lọc / danh sách không khớp `LIST_URL`; Hz so với trang máy `/product/`: 0 trái |
| ettes-power | #1504 | 30 | 463 → 663 | 251 → 301 | 0 | nguồn không ghi Hz |
| eastern-lion-fuan | #1504 | 0 | 2.176 | 475 | 1.349 | 27 trang mới đều /zh/, 3 mã mới đều đọc nhầm, làm đỏ `catalog-el` / `s6-eastern-lion-yd` |
| pingchang-yangzhou | #1504 | 0 | 328 | 229 | 0 | 73 trang cũ đọc lại, 0 bảng |
| acepow-fuan | #1503 | 90 | 918 → 1.462 | 270 → 413 | 490 → 790 | bỏ khối Other Products, n220 |
| bobig-power | #1503 | 108 | 429 → 1.571 | 244 → 462 | 342 → 810 | bỏ 248 dòng "HÃNG 50HZ" |
| aoke-yangzhou | #1503 | 35 | 175 → 494 | 148 → 301 | 0 | bỏ 2 dòng AOKE-H55 |
| camda-generator | #1503 | 0 | 482 | 219 | – | trình cào giữ cũ |
| powerzoo | #1506 | 791 | 104 → 1.129 | 77 → 658 | 76 → 848 | |
| yongcai-elecmama | #1506 | 107 | 212 → 836 | 133 → 287 | 73 → 552 | chạm chốt 5.000 trang; 38 trang cũ còn dòng "Related Products" (giữ trang cũ nên không hết) |
| genlitec | #1506 | 458 | 142 → 876 | 84 → 326 | 110 → 442 | |
| jiuan-power | #1506 | 15 | 57 → 71 | 41 → 45 | 0 | |

### Hz trang máy ↔ trang danh sách, khối "máy liên quan"
- Không trang `isListUrl` nào ra bản ghi ở 15 NCC (ettes: 1 bản ghi, không trái). elitech: luật trang máy riêng `/product/` → 486 bản ghi
  trang khác, 0 Hz trái trang máy.
- "Hz hai trang" (cùng kind + model + tổ máy, hai tần số): eastern-lion 71 ca, đều có sẵn ở main; acepow 29 (bảng 50 Hz và 60 Hz trên
  cùng trang n108); genlitec 103 đều là động cơ trơn ở trang 50 Hz và 60 Hz (0 tổ máy); yongcai 1 (QC380D / YCM8QC cùng trang n282).
- Khối sản phẩm khác: bỏ dòng chỉ có SAU đề mục "Other / Related / Recommended products / You may also like" trong tệp nguồn (dòng có cả
  ở phần trên giữ). Bảng cả dòng máy đứng TRƯỚC đề mục là của chính trang (bobig n105: giữ).

### Top 30 (do-gop, `nghiem-thu/cao-lai-15-ncc.tsv` mục `top30-gian-tiep`)
| PR | giống hệt | chỉ đổi thứ tự | đổi tập | có dòng NCC của PR | không có (chung khoá động cơ / khác) |
|---|--:|--:|--:|--:|--:|
| #1500 | 987 | 0 | 8 | 8 | 0 |
| #1504 | 663 | 11 | 321 | 285 | 31 / 5 |
| #1503 | 243 | 24 | 728 | 716 | 12 / 0 |
| #1506 | 263 | 25 | 707 | 648 | 59 / 0 |
Lượt "không có dòng NCC của PR" mà dòng vào / ra dùng chung khoá động cơ với bản ghi của NCC trong PR: fact / phiếu số đông / hãng của
khoá đổi nên điểm đổi. "Khác": gián tiếp qua chia chỗ theo hãng / NCC (luật B, trần), liệt kê trong `.tsv`.

### Bẫy mới (đã ghi `suppliers/CLAUDE.md` ở #1500)
Đánh số lại trang khi cào lại; `crawl-specs` không đọc `specs-hold.json` (powerpack bị ghi `specs/` + `sources/`, `cn/` không → verify
đỏ); vòng lặp địa chỉ tương đối; "HTTP 200" = tệp không HTML; khối Other / Related products trong bảng nhãn; ô "HÃNG 50HZ"; trang /zh/;
trang lọc elitech không khớp `LIST_URL`. Việc bộ đọc còn lại (không làm ở đây): bảng gộp tổ máy + động cơ của koten (Hz theo cột), ô
"HÃNG 50HZ", trang lọc elitech vào `LIST_URL`, đầu phát mang nhiên liệu của trang máy khí.

### Cách đo (script phiên ở scratchpad, không commit)
`ana.mjs` (main ↔ nhánh theo nội dung, model / thông số / công suất mất, Hz danh sách ↔ máy, khối sản phẩm khác), `hzcount.mjs`,
`hzlist.mjs`, `doichieu.mjs` (dòng nguyên văn, model, tổ máy, số công suất, Hz có trong dòng / tiêu đề / tệp), `addnew.mjs` (main + trang
mới), `lienquan.mjs`, `dropjunk.mjs`, `droprow.mjs`, `dropn.mjs`, `cmpgop.mjs`, `indirect.mjs`. Lượt thử "lấy nguyên kết quả cào" đã bỏ.
