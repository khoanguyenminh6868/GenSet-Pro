# Tab Tổ máy, mục Tổ máy của hồ sơ NCC, genset.voltage_adjust_range (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận:** xong A, B, C trên PR NHÁP #1490 (nhánh `claude/tab-to-may`, tạo từ `claude/them-truong-chuan` của #1484, đã gộp 09e6c781). Không merge.
Danh sách tab Tổ máy = bản chuẩn trên TOÀN BỘ 32.937 model / 229 NCC: 0 lệch (tên, công suất, tần số, động cơ, đầu phát); chi tiết vẽ 281.857 / 281.857 giá trị.
- **Số byte mỗi lần mở** (đo trên bản chuẩn 12/12/2026, mọi model):
  - Mở tab / lọc / tìm: **0 byte** tải thêm (danh sách dựng từ danh mục đã có trên máy, như ba tab cũ).
  - Mở chi tiết một model: Vercel → trình duyệt trung vị **829 B** (p95 1,5 KB, tối đa 6,3 KB); Supabase → Vercel trung vị **1,0 KB** (p95 2,0 KB, tối đa 9 KB).
    Lần đầu mỗi trang thêm dấu phiên bản (~50 KB, như màn Thông số), mỗi chi tiết thêm phần đầu dấu (~100 B). Model đã mở thì nhớ trong trang (0 byte).
  - Dự phòng: PostgREST không nhận đường dẫn JSON có khoá trong ngoặc kép (lỗi 400 / trả null) → API đọc cả doc NCC: trung vị 389 KB, tối đa **1,18 MB** (mecca-power) Supabase → Vercel. Chưa thử được trên Supabase thật (không có quyền từ cloud).
- **Gợi ý cấu hình không đổi:** `catalog.js` / đường candidates không đụng; spec-diff CI xanh; `vAdjust` đã ở `STD_ONLY_KEYS`.
- **C:** bản chuẩn 9.870 / 9.870 doc y gốc sau khi bỏ trường mới; `genset.voltage_adjust_range` 0 → 2 model (biao-xiamen AI-1500, sunkings SHX500: "≥5%" → 5 %, ≥). Soát 2 / 2 giá trị (phần 1 của `.tsv`).
- **Kiểm:** `node suppliers/tab-to-may-so.mjs` 0 lệch (cả `--order ten` dựng như trang); Playwright toàn bộ 282 / 287 (5 ca tải / xem tệp hỏng y như vậy trên nhánh gốc trong container cloud); `tab-to-may.spec.mjs` 9 / 9 (máy tính + điện thoại 390, sáng / tối, không lỗi console); suppliers 2.665 / 0 (2 skip); API 21 / 0; shim 19 / 0; `verify.mjs` 0 lỗi; CI: xem `trang-thai/tab-to-may.md`.
- **Xem trước Vercel:** KHÔNG có (bản xem trước của PR bị "Canceled by Ignored Build Step", chỉ `main` được deploy). Ảnh: `nghiem-thu/tab-to-may/*.png`.

**Câu cần Khoa quyết (kèm đề xuất):**
1. Vị trí tab: đang đặt CUỐI (Động cơ · Bộ điều khiển · Đầu phát · Tổ máy) để không đổi thứ tự Khoa chốt 04/11. Đề xuất: giữ; muốn đứng đầu thì sửa một dòng `catTabsHtml`.
2. shanhua 87 dòng "| Voltage regulation | (电压整定范围)： | ≥±5%" (chữ Anh = ổn định, chữ Hán = dải chỉnh; cùng loại câu 3 của them-truong-chuan, longhong 15 dòng). Đề xuất: theo chữ Hán → dải chỉnh, làm chung với câu 3 (đổi trường cũ nên đo top 30).
3. Dải chỉnh ở bảng không ra bản ghi có thông số (kc-generatorset 24 dòng PDF dàn phẳng nhãn / giá trị lệch dòng; naipute-weifang 14 tờ dọc máy khí không ghi prime / standby; changchai 2 dòng một ô cho mọi cột; liangdi 4, senci 1, xinhengxin 2, long-gen 1, jichai 1, biao n103 / sunkings n101 bảng nhãn). Đề xuất: để trống (đọc được phải mở luật tờ dọc / bảng nhãn, sinh bản ghi mới, đụng Gợi ý).
4. Sau khi merge + deploy: mở một model của NCC lớn (mecca-power) và xem `via` trong phản hồi `/api/specstd?part=genset…` (tab Network). `via: "doc"` nghĩa là PostgREST không nhận khoá trong ngoặc kép → mỗi lần mở tốn tới 1,18 MB; khi đó đề xuất một view / hàm SQL cắt theo model (Khoa chạy tệp .sql).
5. `spec-value-rules.json` chưa có luật cho `genset.voltage_adjust_range` và `genset.speed` (bộ kiểm báo "chưa có luật"). Đề xuất: thêm dải 0–20 % (review) ở việc sau.

6. (Điều phối hỏi 10:04Z) Bản trần / bản vỏ thiếu một bản: lỗi ở BỘ ĐỌC (catalog.js, từ trước), không ở màn — xem mục "Trần / vỏ thiếu một bản". 1.011 model nghi.
   Đề xuất: việc riêng sửa bộ đọc cột "Open / Silent Weight" (awt-aiweite, long-gen, shunfeng, xinhengxin…), đo spec-diff + top 30 (khối lượng / kích thước vào `khoaRules`).

**Cập nhật 12/12/2026 10:10Z:** #1484 đã merge (5b6b4578); main gộp vào nhánh, gỡ xung đột `spec-fields.json` / `suppliers/CLAUDE.md` (giữ cả hai phần), đầu nhánh **9267997b**, diff chỉ còn phần tab-to-may.

---

## Trần / vỏ thiếu một bản (điều phối hỏi, ảnh AWT-P379)
- AWT-P379 (awt-aiweite n101): dòng "| AWT-P379 | 342 | 428 | 379 | 474 | 2406J-E13TAG3 | 3350*12002000 | 3300 | 4000*1600*2150 | 4600", tiêu đề "Open Type Dimension(mm) | Open Type Weight(kg) | Silent Type Dimension(mm) | Silent Type Weight(kg)".
  Bản ghi của `catalog.js fromSupplier` chỉ có `weight` "3300" (Open Type Weight) và `dims` "4000*1600*2150" (Silent Type Dimension): 4600 (Silent Type Weight) KHÔNG vào bản ghi (khoá `weight` thứ hai cùng dòng bị bỏ), "3350*12002000" (ô nguồn vỡ) không qua mẫu kích thước. Bản chuẩn y bản ghi; màn vẽ đủ 100 % mục bản chuẩn (`tab-to-may-so.mjs` 0 thiếu). → **Lỗi bộ đọc, có từ trước, KHÔNG sửa ở PR này.**
- Đếm toàn bộ (`nghiem-thu/tab-to-may-tran-vo.tsv`, 1.389 dòng = model × trường): model có dòng mà tiêu đề nêu cột của trường đó cho CẢ bản trần lẫn bản vỏ nhưng bản chuẩn thiếu ít nhất một bản: **1.011 model** (6 NCC): awt-aiweite 315 (cả khối lượng lẫn kích thước), xinhengxin-fujian 221, long-gen 214, kaihua-genset 167, shunfeng-changzhou 135, superwatt-power 22. Theo trường: khối lượng 822 (506 chỉ có bản trần, 316 không có bản nào), kích thước 567 (431 chỉ bản trần, 28 chỉ bản vỏ, 108 khác).
- Đây là số NGHI (lọc theo tiêu đề): một phần nguồn thật không ghi số (kaihua: ô bản vỏ là "ISO 20'ft GP", tên container; xinhengxin ghép "2300x850x1300/1300"), phần lớn là ô số bị bỏ (awt-aiweite, long-gen "1150", shunfeng "1950"). Chưa soát từng dòng.

---

## A. Tab "Tổ máy" (Danh mục)
- `#to-may`, tab thứ tư; số trên tab = số model tổ máy (887 trên dữ liệu mẫu của test; 32.937 trên `cn/`).
- Danh sách: Model tổ máy · Nhà cung cấp · Công suất (mỗi mức một dòng "Liên tục (prime): 625 kVA / 500 kW", "Dự phòng (standby)", "Không ghi loại"; nhiều số thì khoảng) · Tần số · Động cơ lắp kèm (hãng + model) · Đầu phát lắp kèm · Số dòng. 60 dòng, "Xem thêm".
- Lọc: tìm (model tổ máy / động cơ / đầu phát), NCC, hãng động cơ (kể cả "Không ghi hãng động cơ"), tần số, "Tổ máy cần" kVA / kW + mức (mọi mức / prime / standby; từ số cần đến +35 %, cùng đơn vị, không quy đổi), sắp xếp (công suất tăng dần / model / NCC).
- Chi tiết (bản chuẩn của ĐÚNG model): 6 khối (Nhận dạng · Bộ phận lắp kèm · Điện · Nhiên liệu · Kích thước, khối lượng, độ ồn · Vận hành, phụ kiện), đủ 35 trường `spec-fields.json parts.genset`; trường không có giá trị liệt kê ở "Trường chưa có giá trị (N): để trống". Mỗi giá trị: số + đơn vị CỦA MỤC (không tự thêm đơn vị mặc định; thiếu thì "nguồn không ghi đơn vị"), điều kiện (mức, % tải, khoảng cách đo, tịnh / tổng…), ghi chú thiếu, "Nguồn [n]" + link trang nguồn. Kích thước / khối lượng / bồn / độ ồn: "Bản trần:", "Bản vỏ (cách âm):", "Không ghi bản:". Động cơ / đầu phát / BĐK lắp kèm có trong danh mục → link sang tab tương ứng. Dưới cùng: "Các dòng bảng ghi tổ máy này" (dòng nguyên văn + công suất + Nguồn [n], như chi tiết Danh mục) kèm cờ "Dòng nghi sai" + trạng thái "Đã cho dùng / Đã bỏ hẳn / Bị loại khỏi gợi ý / Chỉ cảnh báo" của dòng đó.
- Bản chuẩn không dùng được (NCC sửa trên web sau lần đăng, mã đọc khác, dấu đang "writing", lỗi tải / quá 30 s, chưa có model): câu lý do + bảng số của danh mục, không hiện nửa bản chuẩn.
- Mã: `web/to-may.js` (hàm thuần `GenbidToMay`), `index.html` chỉ phần Danh mục / Nhà cung cấp (+ thẻ script, `SCREEN_HASH.genset`), `api/specstd.js` (`?part=genset&sid=&key=`), `shim.js` / `fake-shim.js` (`genbidSpecStdGenset`), `vercel.json` (no-cache `to-may.js`).

## B. Màn Nhà cung cấp: trước / sau
| | Trước | Sau |
|---|---|---|
| Mục | "Tổ máy (bảng không ghi mã động cơ)": CHỈ tổ máy `gensetsOf` (superwatt-swt: 7 model) | "Tổ máy": MỌI model tổ máy của NCC (superwatt-swt: 78 model, "· 7 bảng không ghi mã động cơ") |
| Cột | Tổ máy · Công suất · Tần số · Hãng động cơ · Số dòng | Model tổ máy · Công suất · Tần số · Động cơ lắp kèm · Đầu phát lắp kèm · Số dòng (= tab, bỏ cột NCC) |
| Công suất | mức theo CAT_RATING, khoảng kVA / kW | y như trước (cùng chữ với tab) |
| Hãng động cơ | hãng + "theo …" / "Nguồn không ghi hãng" | giữ: hãng + "theo …" / "Nguồn không ghi hãng" cho tổ máy bảng không ghi mã; tổ máy có mã ghi "hãng + model động cơ" |
| Ghi chú | "chỉ để xem, Gợi ý cấu hình chưa dùng" | giữ (câu trên bảng + nhãn "bảng không ghi mã động cơ" + tooltip) |
| Bấm dòng | không | mở đúng chi tiết ở tab Tổ máy, nút "← <NCC>" quay lại |
| Mở / đóng | mở sẵn khi ≤ 15 model, vẽ khi mở | như trước |
Giữ nguyên, không sửa: mục Động cơ / Đầu phát / Bộ điều khiển (bấm sang Danh mục), "Dòng nghi sai" (nút "Dòng này đúng, cho dùng" / "Bỏ hẳn", chỉ Superadmin), "Cấu hình các model" (dòng nguồn nguyên văn), Dòng máy phân phối, báo giá, nguồn. Không còn mục nào hiện chữ / số mà trước có rồi mất (test `sup-gensets.spec.mjs` viết lại theo mục mới, cùng số liệu SC688 / SC688X).

## C. genset.voltage_adjust_range
- `spec-fields.json`: `{ id: "voltage_adjust_range", vi: "Dải chỉnh điện áp", type: number, unit: "%", key: "vAdjust" }` (không `req`), cùng khoá với `alternator.voltage_adjust_range`; `addSpecs` tra khoá theo phần nên dòng tổ máy có số đó vào doc tổ máy, kể cả bảng không có bản ghi đầu phát.
- "Bộ đọc": `catalog.js` đọc nhãn này từ #1484 (khoá `vAdjust`, mẫu hẹp); lượt này KHÔNG sửa bộ đọc chung (câu 3).
- Đo: `spec-standard --out` gốc ↔ nhánh, bỏ trường mới → 9.870 / 9.870 doc giống từng byte. Giá trị: 2 (phần 1 `.tsv`): biao-xiamen n101 "| Voltage adjust range | ≥5%" → 5 % (≥); sunkings n114 "| Voltage adjust range | ≥5%" → 5 % (≥).
  Phần 2 `.tsv`: 155 dòng nguồn có nhãn dải chỉnh (shanhua 87, kc-generatorset 24, longhong 15, naipute 14, liangdi 4, biao / changchai / sunkings / xinhengxin 2, jichai / long-gen / senci 1).

## Cách đo / tái lập
- `node suppliers/tab-to-may-so.mjs [--std <thư mục --out>] [--order ten|nguoc] [--tsv lệch.tsv]` (~30 s): danh sách (danh mục) ↔ doc tổ máy trên mọi model + chi tiết vẽ đủ mục.
- Số byte: `gensetModelOf` (API) trên mọi model của `spec-standard --out` (script ở phiên, không commit).
- Test: `suppliers/tab-to-may.test.mjs` (bản sao bộ trường = spec-fields, C, danh sách = bản chuẩn trên 4 NCC thật, chữ màn), `web/test/tab-to-may.spec.mjs`, `web/api/test/specstd.test.mjs` (3 ca genset), `web/test/shim-specstd.test.mjs` (1 ca). `TM_SHOT=<thư mục>` chụp ảnh.
- Bẫy ghi vào `web/CLAUDE.md` (tab Tổ máy) và `suppliers/CLAUDE.md` (một khoá hai phần).
