# Bộ đọc cho lượt cào lại 15 NCC (12/12/2026, việc Khoa duyệt; nguồn `cao-lai-15-ncc-lech.md` + nhánh `thu-cao/15ncc-*`)

**Kết luận:** 2 / 5 mục là lỗi BỘ ĐỌC, sửa ở PR nháp **#1524** (`fix/bo-doc-4-ncc`, `03838a8468bf6e5c009bc0ee5ed40b06cee3c520`, đã gộp main 47d770ff); 3 mục còn lại
KHÔNG phải bộ đọc (chữ đã lưu vẫn đọc y bản cũ) mà là trang sống / địa chỉ / bộ cào.
- **koten** (sửa, `COLUMN_FIRST` chỉ koten): bảng gộp đọc tổ máy theo cột. Dữ liệu cào lại: 32 / 32 tổ máy có lại Hz, 42 / 42 bản ghi động
  cơ riêng trở lại, 28 tổ máy thêm tiêu hao, 0 số cũ đổi.
- **camda** (sửa, `HEADER_LINES` áp cả khi giữ dòng tiêu đề, `hlKept`): 474 / 474 khoá y gốc (trước: 206 mất Hz, 6LTAA8.9-G2 → "220SL").
- **powerpack** (không sửa): `tablesOf` lượt 12/12 ra 125 / 125 bảng y hệt; bộ cào kẹt vòng `/products/products/…` (trang "Tüm Ürünler", 0
  bảng), không đọc lại trang máy gốc, thiếu pg1000-b, thêm 31 trang ổn áp rác.
- **pingchang** (không sửa): chữ đã lưu vẫn ra 69 / 69 bảng; lượt thử Actions (run 48989894759): mọi trang chuyển sang trang Aliyun
  "虚机手工关停" (hosting bị dừng), Chromium cũng vậy → site đang tắt.
- **38 trang không ra bảng** (powerzoo 14, ettes 13, elitech 11; koten 0 = trang trùng URL): powerzoo 14 đổi địa chỉ (cùng mã "pd…", đủ dòng ở
  địa chỉ mới); elitech 8 danh sách bị `dropRepeats` bỏ (đúng luật), 2 đổi địa chỉ (đủ dòng); ettes 13 + elitech n163 web gỡ trang (chuyển hướng).
**Đo** (mọi bản ghi `fromSupplier`, ghép URL + vai + tổ máy): `cn/` hôm nay CHỈ koten đổi (5 bảng gộp sẵn: 10 tổ máy thêm Hz, bỏ "8hrs" và
`rated` = số của động cơ, +4 bản ghi động cơ, 6 khoá chỉ đổi n); NCC khác y hệt (`spec-diff --gate` 1 NCC, 0 đảo vai). Test 2.789 + spec-norm
251, verify 0 lỗi, quality không xấu đi; CI #1524 tại 03838a84: suppliers, spec-diff, server, web xanh; sau gộp main (#1521 đổi catalog.js) số đo y hệt. MỌI dòng đổi: `bo-doc-4-ncc.tsv`.
**Câu cần Khoa quyết (kèm đề xuất):**
1. koten "100% / 75% / 50% Prime power" (trang ghi "Fuel Comsuption (L/Hr)" ngoài bảng lưu) đọc là tiêu hao, như main đã đọc ở 5 bảng gộp,
   nay thêm 28 tổ máy. Đề xuất **nhận** (đơn vị vẫn ghi thiếu, không đoán).
2. powerpack: PR dữ liệu **lấy 125 bảng lượt mới** (y hệt), **giữ pg1000-b cũ**, bỏ 31 trang ổn áp; sửa vòng link của bộ cào là **việc riêng**.
3. powerzoo 14 trang đổi địa chỉ cùng mã "pd…": **coi là cùng trang** (giữ n cũ, URL mới).
4. camda 3 trang MỚI (124 bản ghi, Hz ở dòng mô tả ngoài bảng): thêm `TABLE_CAPTIONS` trong **PR dữ liệu**.
5. pingchang: **giữ bản cũ** tới khi site mở lại; bộ cào coi chuyển hướng sang host khác là lỗi (việc riêng). ettes 13 (12 model có ở trang
   mới, EC-150N5 không) + elitech n163 (EPS125IZA-3S hết): theo "không giữ trang cũ" **bỏ bản cũ**, model còn thì lấy từ trang mới.

## Chi tiết

### Cách đo (script ở scratchpad phiên, không commit)
- `remap.mjs`: dữ liệu nhánh `thu-cao/15ncc-*` đánh lại số n theo URL như PR dữ liệu (trang cùng urlKey giữ n của main, trang mới số sau).
- `cmp.mjs <web A> <cn A> <web B> <cn B>`: mọi bản ghi `fromSupplier`, khoá URL + vai + tổ máy (không tổ máy: model); so model, công suất,
  Hz, `other`, hãng, mọi thông số. Ba phép đo: main-code + main-data ↔ nhánh-code + main-data (thay đổi trên `cn/` hôm nay);
  main-code + main-data ↔ nhánh-code + dữ-liệu-cào-lại (bản mới lấy được chưa); main-code + dữ-liệu-cào-lại (tái hiện lỗi).
- `spec-diff.mjs git:fae41787 . --gate` (toàn bộ, ghép theo VỊ TRÍ: bảng gộp → bảng cột hiện "genset → rỗng" giả, đã đối chiếu bằng cmp).

### 1. koten-power
- Lỗi: lượt cào 12/12 lưu `| Model | KW20D5 | KW25D6` … `| Frequency | 50Hz | 60Hz` … `| Engine Model | WP2.3D25E200 | WP2.3D30E201`
  … `| 100% Prime power | 5.6 | 6.58` thành MỘT bảng (lượt trước tách 3 bảng). Bảng nhãn (`fromLabelTable`) không ra Hz (hai giá trị),
  gán "Rated power | 23kW" (của động cơ) làm `rated` tổ máy, đọc "8hrs" làm bồn; mất 42 bản ghi động cơ riêng (bảng động cơ cũ).
- Sửa: `COLUMN_FIRST = ["koten-power"]`: bảng nhãn của NCC trong danh sách, khi `columnSheets` tách được VÀ mọi cột đọc một Hz (`colHz`)
  VÀ ghi mã động cơ → tổ máy đọc theo cột (đường "bảng cột" đã dùng cho bảng tổ máy koten tách); phần "| Engine Model |" tới dòng tiêu
  hao đầu đọc riêng bằng `fromLabelTable` (y bảng động cơ cũ). Tiêu hao chỉ đọc ở NCC trong danh sách (`cfFuel`, `columnSheets({pct})`).
- Kết quả dữ liệu cào lại (g1, đánh số lại): 508 khoá y gốc; 14 đổi = 10 tổ máy n108 / 109 / 118 / 125 / 145 (bảng đã gộp ở main: thêm
  Hz, bỏ giờ chạy + `rated` động cơ) + 4 tổ máy n139 / 141 (thêm dung tích của chính cột động cơ + tiêu hao); 28 chỉ thêm tiêu hao;
  1 mất = n106 KW50D5 (web đổi KW50D5 → KW45D5, đã ghi ở báo cáo cào lại); 130 thêm (trang mới). Còn 1 tổ máy trang cào không Hz:
  n172 cột 2 (tên trang ghi 50 Hz, cột ghi 60 Hz: luật cũ để trống, không đổi).

### 2. camda-generator
- Lỗi: bản mới giữ "| Genset Model | Standby power | Prime power | Engine Model | Alternator Model | …" trong `header`, nên 3 mục
  `HEADER_LINES` (n137 ×2, n158 ×2; khoá theo tiêu đề đã lưu "| Open Type | kVA | kW | kVA | kW") hết hiệu lực: mất dòng mô tả "50Hz /
  60Hz 3 phases+4 wires" (Hz) và ô động cơ cố định (dòng KDGC220SL gõ "220SL" ở ô kW → thành động cơ).
- Sửa: `hlKept` — mục áp khi `header[0]` = dòng cuối của `add` NGUYÊN VĂN và `header[1]` = `header` của mục; chỉ đặt lại `add` trước nó.
  Không thêm mục mới, không luật chung. Kết quả: 474 / 474 khoá y gốc, 0 đổi.

### 3. powerpack
- Chữ trang: 125 / 126 trang máy (theo URL gốc) y hệt bản 21/11 (bỏ 2 dòng đầu). `tablesOf` (lượt 12/12, `specs/powerpack.json` của g1):
  125 bảng y hệt `cn/` (header, rows, title); bộ đọc bảng dọc trong `catalog.js` đọc chúng như cũ → KHÔNG cần bộ đọc mới.
- Bộ cào: log run 48964093190 "4032 trang đọc, 156 trang có bảng, giữ 125 trang cũ chưa đọc lại, 144 × 404, 19 × 400"; 4.030 lượt là
  địa chỉ vòng `/products/products/…/X.html` (link tương đối, máy chủ trả trang); trang máy đọc ở địa chỉ vòng KHÔNG ra bảng (lượt thử: `/products/products/baudouin-diesel-generator-pg20-b.html` trả trang "Tüm Ürünler" 51 dòng, 0 bảng; địa chỉ gốc 136 dòng, 1 bảng);
  31 bảng là trang "Voltage Stabilizers" lặp. `specs-hold.json` giữ powerpack nên `merge-specs` không gộp.

### 4. pingchang-yangzhou
- `tablesOf` hôm nay trên chữ đã lưu (Accessed 13/11): 69 / 69 trang ra bảng (tờ "nhãn： giá trị"); `cn/` của nhánh g2 = main (giữ 906 dòng cũ).
- Lượt 12/12 (run 48964094712): "75 trang đọc, 0 trang có bảng, 0 dòng (ít hơn lần trước, giữ 906 dòng cũ)", chỉ lượt đọc thường.
- Lượt thử (run 48989894759, `probe/pingchang/` của nhánh `thu-cao/pingchang-chu`): `http://pcjx8.com/?list_11/100.html`, `/52.html`,
  `?list_11` → "https://wanwang.aliyun.com/hosting/manual_stop/…", chữ "阿里云万网虚机手工关停页面 … 该页面暂时无法访问，您可以到虚拟主机控制台重新启动站点"
  (đọc thường 8 dòng, Chromium 323 dòng, 0 bảng). Không 401 / 403 / 429 / CAPTCHA. Không sửa bộ đọc.

### 5. Trang không ra bảng (38)
| NCC | trang | lý do (kiểm bằng log run + `tablesOf` trên chữ cũ + dòng trong `specs/` lượt mới) |
|---|--:|---|
| powerzoo | 14 (n103–155) | địa chỉ đổi, cùng mã sản phẩm "pd…" (vd. `2000kVA-Cummins-Electric-Generator-QSK60-G4-pd552412748` → `Singapore-Data-Center-2000kVA-…-pd552412748`); mọi dòng cũ có ở trang mới |
| elitech | 8 (n125–148) | trang danh sách `/brands/under-100kva/page/N`: `dropRepeats` bỏ vì mọi dòng có ở trang khác (luật #1489) |
| elitech | 2 (n107, n108) | địa chỉ đổi (`cummins-25kva-diesel-generator` → `25kva-cummins-…`, `42kva-deutz` → `40kva-deutz-…`) + khối Related bị cắt (luật tablesof-related): 6 dòng của trang có đủ ở trang mới |
| elitech | 1 (n163 125kva-isuzu) | chuyển hướng về `/100kva-diesel-generator/` (máy khác; lượt thử run 48989913220); EPS125IZA-3S không còn ở trang nào lượt mới |
| ettes | 13 (n106–118 "/NNkW-gas-generator.html") | chuyển hướng về `/Cummins-series-natural-gas-generator-set-CHPs.html` (trang dòng máy, 0 bảng; lượt thử run 48989913220); 12 / 13 model có ở trang mới, EC-150N5 không |
| koten | 0 | 3 trang của bảng cũ (n109 / 118 / 125) là bản thứ hai cùng URL (n106 / 113 / 124) |

### Nhánh thử (không PR, không merge)
- `thu-cao/pingchang-chu` (run 48989894759) và `thu-cao/ettes-elitech-chu` (run 48989913220): workflow chỉ chạy `probe/pingchang.mjs`
  (UA của `crawl-specs.mjs`, đọc thường + Chromium, lưu chữ + HTML thô vào `probe/`). Hết việc thì xoá tay được (phiên cloud không xoá ref).
- Nhánh `thu-cao/15ncc-g1..g4`, `thu-cao/15ncc-camda`: KHÔNG đụng.

### Quyết định cho PR dữ liệu (điều phối 12/12/2026 16:09 UTC; câu 5 Khoa quyết 12/12) — CHƯA làm, chờ tin điều phối sau khi 5 PR cào lại + #1524 merge
1. koten "% Prime power" = tiêu hao: nhận (nếu soát #1524 không bác), đơn vị vẫn ghi thiếu.
2. powerpack: lấy 125 bảng lượt mới, giữ pg1000-b cũ, không lấy 31 trang ổn áp.
3. powerzoo 14 trang đổi địa chỉ cùng mã "pd…": cùng trang.
4. camda 3 trang mới: `TABLE_CAPTIONS` trong PR dữ liệu.
5. BỎ HẲN ettes EC-150N5 và elitech EPS125IZA-3S; 12 model ettes còn lại lấy từ trang mới; pingchang giữ bản cũ; trang khác không ra bảng giữ bản cũ.
   Kiểm trước (16:10 UTC): hai mã KHÔNG có trong `sources/`, `specs/`, `cn/` của nhánh `thu-cao/15ncc-g2`; chỉ còn ở `cn/` của main
   (ettes-power, elitech-power). Lúc làm PR dữ liệu: kiểm lại trên bản cào mới, rồi sau khi bỏ kiểm không còn chỗ trỏ tới (bảng, bản chuẩn, Gợi ý).
