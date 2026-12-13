# PR dữ liệu thứ hai của 4 NCC (12/12/2026; nền: `bo-doc-4-ncc.md`, `cao-lai-15-ncc-lech.md`, `soat-cao-lai-15-ncc-lan-2.md`)

**Kết luận:** PR NHÁP **#1567** (`data/du-lieu-4-ncc`, `a52a5517b11a1a1134b77edfe614cc8d0041cb77`, đã gộp main 4554e698 gồm #1506, #1564). Không merge.
- koten 18 trang bảng gộp + 2 trang trùng URL lấy bản cào 12/12 (giữ n theo URL): 0 số cũ đổi, +96 ô tiêu hao, +4 dung tích.
- camda lấy bản cào mới (46 trang + 17 trang mới n159–175): 482 bản ghi cũ y nguyên, +124 bản ghi; `TABLE_CAPTIONS` +18 bảng (n157 50/60 Hz, n167 50 Hz); n160 khí để trống Hz.
- powerpack / pingchang: lượt cào KHÔNG có chữ mới (powerpack 125 trang không đọc lại, tệp vẫn 21/11; pingchang site tắt) → giữ, 0 đổi. 31 trang ổn áp không lấy, pg1000-b giữ.
- ettes n106–118 bỏ, **EC-150N5 bỏ hẳn** (0 bản ghi trước và sau; chỉ có ở n113); 12 model còn lại có bản ghi ở n105 / n176.
- elitech n163 bỏ → **EPS125IZA-3S bỏ hẳn**; n107 / n108 (đổi địa chỉ) bỏ bản cũ, model còn ở trang mới (n108 → n589 có thêm chữ đầu phát).
- elitech n174 "Baudouin 12M26": `ROW_EXCEPTIONS` `drop`, chữ nguồn giữ; khoá "12M26" hết; **27 mã thật họ 12M26 trong danh mục y hệt** (so `build` toàn bộ).
- powerzoo 14 trang đổi địa chỉ cùng mã "pd…": n cũ, URL mới; 14 bản ghi giá trị y hệt.
**Số đo** (mọi bản ghi fromSupplier 440 NCC, khoá URL + vai + tổ máy; không lấy mẫu): 73.417 → 73.529; y hệt 73.355, đổi 32, thêm 138, mất 26, chỉ đổi n 4.
Model mất: CHỈ 2 — EPS125IZA-3S (đúng quyết định) và **EPS1100WC-3S** (hệ quả mục 3, xem câu 1). 238 / 238 bản ghi thêm / đổi có dòng nguyên văn
trong `sources/` và số nằm trong dòng đó. verify 0 lỗi · test 2.951, 2.949 qua, 0 hỏng, 2 bỏ qua · spec-diff `--gate` đạt, đảo vai 0 → 0 ·
tab-to-may-so 0 lệch (9 nhóm) · quality `--check` đạt, KHÔNG sinh lại mốc. CI #1567 tại a52a5517: suppliers / spec-diff / server xanh; web hỏng 1 test của #1564 (hỏng cả ở nhánh khác, xem chi tiết).
**Top 30** (`do-gop`, 1.116 lượt, cùng bidhist 22:15:08Z, main 4554e698 ↔ nhánh): 1.109 y hệt, 0 chỉ đổi thứ tự, 7 đổi tập: camda 4 (cùng tổ máy
KDGP…S, dòng đại diện sang bảng vỏ giảm âm n157 mới), elitech 1 (EPS125IZA-3S ra, dòng kế lấp), cgm 2 (bỏ khoá 12M26: IB2400208175#0 cgm
12M26G2D0/S ra như trước #1504; IB2300080302#0 12M26G2D0/S 75 → 99 điểm, 12M33G1250/5 vào hạng 24, cgm KTA38G14 98 ra). Mọi dòng: `.tsv`.
**Câu cần Khoa quyết (kèm đề xuất):**
1. EPS1100WC-3S (elitech, trang chủ n174): bản ghi DUY NHẤT của tổ máy này là dòng "Baudouin 12M26" (công suất đọc ra null). Bỏ khoá
   động cơ = bỏ bản ghi → tổ máy mất khỏi danh mục / tab Tổ máy. Chưa có cách giữ tổ máy mà bỏ mã động cơ (phải làm mới: act
   "tổ máy không mã động cơ"). Đề xuất: **nhận** (không có số nào mất; web vẫn ghi đủ chữ trong sources), việc riêng nếu muốn giữ tên.
2. camda n160 (khí Yuchai, 20 bản ghi): trang chỉ ghi "| Frequency | 50Hz / 60Hz" → Hz để trống (không đoán). Đề xuất: giữ trống.
3. Top 30 IB2300080302#0: cgm KTA38G14 ra vì 12M33G1250/5 của cgm (Baudouin) vào; danh mục của 12M33G1250/5 y hệt main, nguồn đổi là
   nhóm hãng Baudouin của Gợi ý sau khi bỏ khoá 12M26 (chưa lần từng bước điểm). Đề xuất: nhận (đúng hướng mục 3).

## Chi tiết

### Cách làm (script ở scratchpad phiên, không commit)
- `pages.mjs`: ghép trang main ↔ trang cào theo `urlKey`, đánh dấu thân giống / khác. `replace.mjs`: trang main n thay bằng tệp + bảng của
  trang cào cùng URL (giữ vị trí bảng), trang mới số sau số lớn nhất, bỏ trang; rồi `merge-specs <id>` (powerpack nằm `specs-hold`).
- `dump.mjs` + `cmpd.mjs`: mọi bản ghi `fromSupplier` 440 NCC hai bên, ghép URL + vai + tổ máy (không tổ máy: model), so model, hãng,
  công suất, Hz, `other`, mọi thông số. `srccheck.mjs`: mỗi bản ghi thêm / đổi → dòng chứng cứ có nguyên văn trong `sources/<id>/<n>.md`,
  số thêm / đổi nằm trong các dòng đó. `models.mjs`: model mất / thêm. `fam.mjs`: mục động cơ `^12M26` của `build` toàn bộ.
- Đo ba lần: main 06185787, gộp bd8c0e52 (#1525, #1550, #1551, #1553, #1554, #1557), gộp 4554e698 (#1544, #1555, #1556, #1558–#1575): mỗi lần đo
  LẠI toàn bộ (bản ghi, test, spec-diff, tab, quality, verify, top 30 hai bên): danh sách bản ghi đổi y hệt cả ba; top 30 cùng 7 lượt đổi tập.
- CI #1567 tại 72a3bb69 (trước khi gộp 4554e698): suppliers / spec-diff / server xanh; web hỏng `requests.spec.mjs` "bộ chọn Xuất xứ không có
  G20, nằm một dòng trên điện thoại" — test của #1564 (main), CI chạy trên PR gộp với main lúc đó; PR này không đụng `web/index.html` hay
  `web/test/`. Sau khi gộp 4554e698 (có #1564) vẫn hỏng đúng test đó; cùng giờ test-web hỏng ở pdf-cau-8/pr2, pdf-cau-8/chung, pdf-dot-1a/landtop, claude/quyet-13-12-so-lieu, pdf-dot-1b/hosem, web-dot-5/… → lỗi của main, việc riêng.

### Bẫy gặp (đã ghi cách xử lý trong PR)
- `specs/camda-generator.json` của main giữ 28 bảng trùng cũ mang số n KHÔNG có tệp nguồn (n143–154, 159–174; bản trùng nguyên bảng, merge-specs
  gộp bỏ). Thay bảng trang thật bằng bản mới thì bảng trùng cũ thôi trùng và lọt lại; số n mới 159+ còn đụng chúng (verify báo câu trích
  "Camda 450 kva" ở n174). Cách làm: bỏ các bảng đó trước (đã kiểm từng bảng trùng một bảng đang dùng). NCC khác cũng có bảng như vậy
  (koten n109, elitech 18, ettes 6, powerzoo 15, pingchang 4) nhưng không đụng ở PR này. Nên ghi vào `suppliers/CLAUDE.md` ở việc sau.
- powerpack: lượt cào "giữ 125 trang cũ chưa đọc lại" nên tệp trên nhánh thu-cao là tệp cũ (Accessed 21/11): "lấy bản mới" = không đổi gì.
- camda n137: chữ mới ghi "generator set s" ở dòng mô tả 60 Hz → mục `HEADER_LINES` chép lại nguyên văn (bản ghi y hệt).

### Theo NCC (bản ghi main → nhánh)
| NCC | bản ghi | thay đổi |
|---|--:|---|
| koten-power | 698 → 690 | n102–141 (18) bản cào 12/12; 32 tổ máy thêm fuel / fuel75 / fuel50, 4 thêm disp (KS30D5/D6, KS25D5/D6 của chính cột động cơ); 8 mất = bản trùng n118 / n125 (cùng URL n113 / n124, giá trị y nguyên) |
| camda-generator | 482 → 606 | 482 y nguyên; +72 n157 (Perkins silent 50 / 60 Hz), +20 n160 (khí, Hz trống), +32 n167 (Yuchai, 50 Hz, động cơ + đầu phát); 52 model mới |
| elitech-power | 1.489 → 1.485 | − EPS25CUA-3S n107 (y hệt ở trang mới), − EPS40DZA-3S n108 (n589 có thêm `other`), − EPS125IZA-3S n163, − EPS1100WC-3S n174 |
| ettes-power | 675 → 675 | bỏ 13 trang / 13 bảng n106–118 không cho bản ghi nào; 0 bản ghi đổi |
| powerzoo | 1.128 → 1.128 | 14 trang URL mới cùng pd…; 14 bản ghi giá trị y hệt |
| powerpack / pingchang-yangzhou | 126 / 328 | 0 đổi (không có chữ mới) |

### Kiểm "không mất model web còn"
- Mất model: 2 (EPS125IZA-3S, EPS1100WC-3S). Mọi model khác của 6 NCC còn (so khoá NCC + vai + tổ máy, bỏ URL).
- ettes: 12 model n106–118 → `EC-30/40/60/80/100/120/200/280/300/500/800/1000N5` có bản ghi ở n176 (và n105 trừ EC-280N5). EC-150N5: không còn
  chuỗi nào trong `cn/`, `specs/`, `sources/`, `web/`.
- elitech: chuỗi "EPS125IZA" không còn ở `cn/`, `specs/`, `sources/`. Mã động cơ JE493ZLDC-02 vẫn có ở 5 NCC khác.
- 12M26: danh mục main 28 mục `^12M26`, nhánh 27 = main trừ "12M26" (elitech); 27 mục còn lại so từng thông số + NCC: y hệt.

### Top 30 (đầy đủ ở `.tsv`, phần `top30_luot`)
Đo lần 1 trên main 06185787 cho cùng kết quả (6 đổi tập, 5 chỉ thứ tự); lần 2 trên main bd8c0e52 thêm IB2300080302#0 (cgm), các lượt khác như cũ.

### Test sửa (bám dạng bảng cũ, không nới luật)
- `bo-doc-4-ncc` + `buoc-3-l1`: luật "bảng tổ máy đã tách" / "bảng động cơ liền sau" kiểm trên ba bảng tách của koten n102 chép NGUYÊN VĂN
  từ `cn/` main 06185787 (test kiểm từng dòng còn trong `sources/koten-power/102.md`).
- `bo-doc-4-ncc` camda n137: dạng cũ (bỏ dòng "Genset Model …") và dạng giữ tiêu đề đều kiểm như trước.
- `buoc-3-r3`: HEADER_LINES khớp bảng có `header[0]` = dòng cuối của `add` và `header[1]` = `header` (đúng `hlKept` của #1524).
- `buoc-3-p2` ettes n146: tìm bảng theo dòng nguyên văn (vị trí dời vì bỏ 13 bảng đứng trước).
- `doc-hz-gtl`: freq null của camda chỉ được ở n160 (kiểm dòng "| Frequency | 50Hz / 60Hz" trong nguồn); kiểm n157 / n167.
- Mới: `du-lieu-4-ncc.test.mjs` (koten n102 tiêu hao đúng ô, ettes / elitech bỏ hẳn, khoá 12M26 hết + mã thật còn, powerzoo n103 URL mới).
