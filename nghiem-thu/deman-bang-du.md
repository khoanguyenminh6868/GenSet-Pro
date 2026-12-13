# deman-power — bảng đọc đủ cột từ PDF catalog thay 456 bảng Tìm NCC một dòng (14/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Kết luận: XONG. PR nháp **#1664** `fix/deman-bang-du`, đầu nhánh **d0252785** (từ main 439cdcc2), CI xanh (suppliers, web, server, spec-diff). Không merge.
- Thay 456 bảng + 456 tệp nguồn n2002–2457 (một dòng PDF / bảng, một ô) của 3 PDF dải công suất → 3 nguồn catalog cùng URL: **n5001** 30kW-200kW (13 bảng, 170 dòng), **n5002** 200kW-600kW (16 bảng, 206 dòng), **n5003** 600kW-3000kW (9 bảng, 143 dòng). Đọc bằng `catalog-text.mjs` (`CATALOG_TEXT["deman-power"]`, 64 mục, dấu nhận = dòng tiêu đề nguyên văn).
- 7 PDF hãng: 518 dòng đủ ô, **515 đã có ở PDF dải** (cùng model + mọi mã + tần số, mọi ô giống; **0 dòng khác số**) → bỏ. Chỉ thêm **3 dòng** Perkins 60 Hz (DM17PE 403D-15G, DM27PE 404D-22G, DM36PE 404D-22TG) → **n5004**. PDF hãng 0 dòng thì không lưu nguồn.
  - "Ricardo 11 dòng + ~70 dòng chỉ ở PDF hãng" (đếm lúc trước) là so với BẢNG CŨ, vốn thiếu cả mục: Ricardo 12, Perkins 60 Hz 26, Baudouin 50 Hz II (600–3000) 20, DMS…, Cummins 200–600… Nay các dòng đó có từ chính PDF dải.
- Bản ghi: 456 cũ → 510 mới. So từng ô cũ ↔ mới (cùng URL + loại + tổ máy + mã + tần số): **12 bản ghi cũ không còn + 1 ô cũ khác**, đều có chữ PDF (`.tsv` mục `o-cu-mat-*`):
  - 9 dòng PDF tách hai dòng, chỉ standby ("| DM250C | 250kVA | 200kW" + "| / | / | 6CTAA8.3-G9 | 6"; DM450C, DM650C, DM688C, DM275C, DM750C, DM1250C, DM1375C): bỏ theo luật catalog-text (không ghép).
  - 3 dòng PDF in "388VA" / "413VA" / "358VA" (DM388C QSNT-G2, DM413C QSM11-G6, DM358V TAD843GE): ô sai dạng → bỏ dòng (không sửa "VA" thành "kVA").
  - DM650V TAD1642GE-B "| 550kVA | 550kW | 500kVA | 400kW": số trong model (650) không khớp công suất → bỏ.
  - DM412C NTAA855-G7 "| 330kVA | 375kW | 300kVA | 280kW" (standby kW > kVA): bảng cũ prime 300 kVA; bộ đọc nay ra "rated" 300 kVA / 280 kW (không gán prime vì cặp standby hỏng). Liệt kê, không sửa.
- Ô thêm (bảng cũ không có): xi lanh 444, standby kVA/kW 16 + prime kW 29 (bảng cũ chỉ có prime kVA ở nhiều dòng), Deutz nòng × hành trình / tiêu hao L/h / kích thước / khối lượng 26 mỗi loại, đầu phát Volvo 60Hz Tier 3 (cột "Alternator Model") 8, 67 bản ghi mới (Ricardo 12, Perkins 60 Hz, Cummins / Baudouin / DMS… bảng cũ thiếu).
- Không suy ra: trang Deutz / Ricardo không ghi tần số → không tần số (bảng cũ cũng không); Ricardo "Prime Power" không đơn vị → không đọc công suất; prime / standby chỉ theo tiêu đề cột "Standby Power (kVA/kW)" / "Prime Power (kVA/kW)".
- Hãng: theo tên trang như bảng cũ. Mục "Deutz" của 30kW-200kW in cả 6 mã Weichai WP4D / WP6D mà bảng cũ không ghi hãng → `DEMAN_BANG_DU` (dropmake, web/catalog.js) bỏ riêng hãng "Deutz" của 6 dòng: 0 ô hãng đổi so với cũ.
- Ô nén / dung tích / xi lanh / nòng mâu thuẫn MỌI nguồn khác: **0** → không bỏ ô nào. Số một nguồn giữ + liệt kê: 36 (12 động cơ Ricardo × xi lanh / dung tích / nòng); 3 dòng Ricardo tự lệch hình học (PHF6110ZLD1/110, /121: 6 × 105×125 = 6,49 L ≠ 7.01; PHF4056ZD1/56: 4,06 ≠ 3.76) — giữ như in, liệt kê. Xi lanh là số ít nhưng có NCC khác cùng ghi (không bỏ): QSB3.9-G2 6 (10 NCC ghi 4, 1 ghi 6), QSB3.9-G3 6 (12 / 3), KTA50-G9 12 (15 ghi 16 / 3 ghi 12).
- productLines (456) / số nguồn trỏ lại n mới cùng URL (912 chỗ); câu trích = mọi dòng bảng + 17 dòng chữ PDF của productLines không có dòng bảng (dòng tách / "VA").
- Kiểm: `node --test suppliers/*.test.mjs` 3.290 / 0 lỗi + test mới `deman-bang-du.test.mjs` (4) + `pdf-dot-2` đạt; `web/test/*.test.mjs` 322 đạt; verify 0 lỗi; quality --check qua; tab-to-may-so 0 lệch; spec-diff ↔ main: CHỈ deman-power, 0 đổi / 456 mất / 510 thêm, đảo vai 0, ngoại lệ theo dòng 1.029 → 1.035 (6 dropmake).
- Top 30 (do-gop, cùng bidhist 990 gói / 1.129 lượt, gốc main 439cdcc2 ↔ nhánh d0252785, 2 lượt song song): **7 / 1.129 lượt đổi**, 16 dòng, **0 dòng không giải thích** (`.tsv` mục `top30`): 12 dòng = cùng dòng PDF đổi dạng chữ (bảng cũ một ô → bảng mới đủ ô, cùng tổ máy + động cơ + số; 6 lượt); 1 dòng mới vào DMS3080B 16M55G0D3/5 (mục Baudouin bảng cũ thiếu, IB2300162912#1) đẩy ra 1 dòng ettes-power ET2750 (ranh top 30).
- Bẫy mới ghi `suppliers/CLAUDE.md` (mục "Catalog THAY 456 bảng…"). Lỗi quy trình của phiên: một lần sửa `catalog-text.mjs` bằng python heredoc (PHIEN-CON cấm), nội dung đã soát lại; các lần sau dùng Edit.

**Câu cần Khoa quyết (kèm đề xuất)**
1. 9 dòng PDF tách hai dòng chỉ có standby ("| DM250C | 250kVA | 200kW" + "| / | / | 6CTAA8.3-G9 | 6"): bảng cũ có standby kVA, nay mất. Đề xuất: giữ luật catalog-text (không ghép; CLAUDE.md đã ghi bẫy này cho penlucky); nếu Khoa muốn giữ, thêm ngoại lệ tường minh ghép đúng 9 cặp dòng ("/ | /" ở ô prime).
2. 6 mã Weichai WP4D / WP6D trong mục "Deutz": đề xuất giữ `DEMAN_BANG_DU` (không hãng, như bảng cũ); không gán Weichai (không đoán hãng).
3. 3 dòng "388VA" / "413VA" / "358VA" và DM650V "550kVA | 550kW": đề xuất giữ bỏ (PDF in sai; không sửa đơn vị / số).

## Chi tiết
- Cách thay (script tạm ở scratchpad, không commit): `rmold` (xoá bảng + nguồn + tệp n2002–4999 của 3 URL) → `catalog-text.mjs deman-power --text pdf-dot-4/text/deman-power` → `remap` (src n cũ → n mới cùng URL) → `quote` (câu trích). Chữ PDF ở nhánh `pdf-dot-4/tai` (không đưa PDF vào repo).
- `catalog-text.mjs` thêm: dạng ô `kva` / `kw` ("41kVA", chép như in), `bs` (nòng × hành trình "105/120"), `dims` nhận "×"; `known: false` (không bỏ dòng theo `known`: nó không so tần số); `after` (PDF hãng so với dòng PDF đọc trước: cùng tần số + model + mọi mã → bỏ, số khác → `differ`); `fragments` (PDF hãng Yuchai in "YC12VTD1350-D3" + dòng "0" — PDF dải in "-D30": bỏ 5 dòng có mảnh); `freq: null` cho mục không ghi tần số; `end` theo tệp. penlucky / long-gen không đổi (test pdf-dot-2 đạt, spec-diff 0 NCC khác).
- Dòng bỏ khác (`bo-dong`): 22 "dòng lặp" (200kW-600kW in lại cùng dòng Cummins 50 Hz ở trang sau; bảng cũ giữ cả hai bản, bản ghi giống hệt), mảnh "| / | / | …" của dòng tách.
- `.tsv` cùng tên: `o-cu-mat-ban-ghi` (12), `o-cu-mat-o` (1), `o-them` (619), `ban-ghi-moi` (67), `bo-dong` (71), `pdf-hang-da-co` (515), `pdf-hang-khac-so` (0), `mot-nguon` (36), `hinh-hoc` (3), `xi-lanh-so-it` (3), `top30` (16).
