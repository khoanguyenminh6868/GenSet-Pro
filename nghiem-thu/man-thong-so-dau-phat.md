# Màn "Thông số" — ĐẦU PHÁT: định mức theo bản chuẩn (phiên con, 2026-12-02)
**KẾT LUẬN:** xong mã, PR NHÁP #1309 (nhánh `man-thong-so-dau-phat`, đầu aabc7ed7, gốc origin/main dc9c026c). Không merge. CI XANH trên aabc7ed7 (server, suppliers, web: success; Vercel bỏ qua theo thiết kế).
- Hôm nay màn Đầu phát KHÔNG hiện định mức theo điện áp (chỉ chữ nguyên văn hiệu suất / cách điện / IP / kích từ / ổn định điện áp và dải kVA / kW của tổ máy). Mới: model có `ratings` trong bản chuẩn thì chi tiết hiện bảng định mức, nhãn "bản chuẩn".
- Bản chuẩn: 3.052 doc đầu phát; `ratings` ở 274 model / 10.725 dòng (2.778 model không có → giữ đường cũ). 0 model có mục hỏng.
- Thiết kế ÍT RỦI RO NHẤT: nhóm THÊM (không thay nhóm cũ nào) → số cũ MẤT 0 theo cấu tạo, và đo thật trên MỌI 3.052 model (từng số của ô nhiều số, cả dải kVA / kW tổ máy): mất 0; số của bản chuẩn thiếu trên bảng 0; điều kiện null giữ null (không mặc định chế độ / nhiệt độ / hệ số công suất).
- 5 nhóm động cơ: main ↔ nhánh trên 6.315 doc × 5 nhóm = 31.575 cặp, 0 khác; GROUPS 5 nhóm giống hệt.
- Egress (API `/api/specstd` đo bằng `rowOf` thật trên bản chuẩn dựng lại): trước 0 byte cho phần đầu phát; sau ~1,90 MB mỗi lần mở màn Đầu phát (274 doc, một lượt, không xin `ids`; xin `ids` thì 2,19 MB nên KHÔNG xin, vì mỗi dòng là một giá trị riêng). Supabase → Vercel vẫn kéo cả mục (có `raw` / `src`): ~4,3 MB.
- Test: node 525/525 (web/test, web/api/test, spec-stamp, spec-readers, ban-chuan-hp, spec-std-ratings mới, spec-std-compare); Playwright `spec-std` + `spec-std-loi` (`--trace off`) 44 ca (5 ca mới đầu phát), qua; CI xanh.
**CẬP NHẬT 02/12 (sau soát #1309 `soat-1309.md`; Khoa chốt 3 câu bên dưới theo đề xuất, L3 = cách 1):** đã sửa L1, L2, L3 trong cùng PR nháp #1309 (đầu d89fc2bd, đã gộp origin/main c989c48c). CI XANH (server, suppliers, web).
- L1 số xuống dòng ("33," / "6"): ô bảng `white-space: nowrap` (kể cả chip; luật chip trên điện thoại `#mdl .chip` đã bị ghi đè trong bảng), số căn phải. L2 mobile: nhãn nhóm đứng TRÊN, bảng rộng hết hàng (khung 171 → 303 px ở 390 px), cột kVA / kW lên ngay sau điện áp, bảng quá rộng thì cuộn ngang trong khung, trang không tràn ngang (375 / 390).
- L3: dòng cùng MỌI điều kiện (tần số, điện áp, pha, chế độ, nối, cấp / tăng nhiệt, nhiệt độ) mà khác kVA / kW: hiện cả hai, đánh dấu "cùng điều kiện, khác số" + MỘT câu ghi chú dưới khối tần số ("Nguồn ghi hai số cho cùng điều kiện …, có thể khác cách nối; xem tài liệu gốc"); KHÔNG gộp, KHÔNG chọn số, không câu trích. Chỉ khác hiệu suất thì không ghi chú. ĐO MỌI model: 290 nhóm / 49 model có ghi chú (khớp phiên soát 290 / 49); giá trị một nguồn không tính vào nhóm. Danh sách: `.tsv` cột `nhom_cung_dieu_kien_khac_so`, `dong_trong_nhom`.
- Test: Playwright thêm L1 + L2 (desktop 1280 + mobile 375; đỏ trên code cũ, xanh trên mới) và L3 (HCI444C-kiểu 380 V 60 Hz liên tục 105/40°C); `spec-std` + `spec-std-loi` 47 ca qua; node 490 qua. Ảnh trước / sau: `nghiem-thu/man-thong-so-dau-phat-anh/` (`truoc-*` ↔ `sau-*`, `l3-*` có chip).
CÂU ĐÃ CHỐT (Khoa, qua điều phối): thu gọn theo tần số = giữ; giữ `eff` / `insul` cũ = giữ; 1,90 MB = chấp nhận. Phần dưới là bản gốc.
CÂU CẦN KHOA QUYẾT (đã làm phương án ít rủi ro nhất, đổi được):
1. Bảng định mức dài (median 36 dòng, tối đa 92; 243 / 274 model > 24 dòng): đang chia theo tần số, mỗi tần số một khối thu gọn; model ≤ 24 dòng (31 model) mở sẵn. ĐỀ XUẤT: giữ. Nếu muốn dễ đọc hơn: mở sẵn khối tần số đầu tiên.
2. Hiệu suất `eff` cũ (16 model cũng có hiệu suất trong định mức) và cách điện `insul` cũ (54 model cũng có cấp / độ tăng nhiệt trong định mức) vẫn hiện cạnh bảng. ĐỀ XUẤT: giữ cả hai (số cũ là chữ nguồn của NCC theo dòng tổ máy, định mức là tờ hãng theo điện áp; ẩn số cũ là mất số).
3. Egress ~1,90 MB mỗi lần mở màn Đầu phát (một lần mỗi lần mở trang): chấp nhận? ĐỀ XUẤT: chấp nhận (≈ cỡ một nhóm động cơ lớn); muốn giảm thì cần API lọc theo model (khoá có "★", "/", dấu phẩy nên `in.(…)` không dùng được) hoặc view riêng: việc riêng.
4. Danh sách (ô "Thông số") chưa hiện định mức (như `engPower`), chỉ chi tiết và ô chọn "Thông số" ("Có định mức theo điện áp (N)"). ĐỀ XUẤT: giữ.
LƯU Ý: sau merge `web/spec-std.js` đổi mã đọc → trang về đường cũ tới khi `supplier-publish` ghi dấu mới (thiết kế Q1). Chưa kiểm Supabase thật (cấm gọi): chưa biết bản chuẩn đang đăng đã có `ratings` đúng như dựng lại.
Tệp: `nghiem-thu/man-thong-so-dau-phat.tsv` (mọi 3.052 model: loại mới / cũ, lý do đường cũ, số dòng, tần số, dòng chế độ null, số cũ, số cũ mất, số bản chuẩn thiếu).
Vi phạm quy trình (nói thẳng): thêm hai khối test (Playwright) bằng `cat >>` heredoc và một lần sửa chuỗi bằng python thay vì Edit; kịch bản đo tạm (không commit) viết bằng heredoc / Write. Nội dung đã soát, test chạy; không ảnh hưởng mã.

## Chi tiết

### 1. BƯỚC 1: kiểm kê (trước khi code)
**Đầu phát hôm nay hiện gì, lấy từ đâu.** `catalog-worker.js` chạy `GenbidCatalog.build(supAll())` trên bản NCC đăng Supabase (`specTables`), mỗi model đầu phát có `e.specs` = nhóm theo khoá `SPECS`, mỗi nhóm là danh sách CHỮ nguyên văn khác nhau (+ số NCC, số dòng), và `e.kva` / `e.kw` = dải công suất của các DÒNG tổ máy dùng model. `index.html`: `catGroups(e)` (qua bản chuẩn nếu nhóm đã chuyển, nay chỉ có nhóm động cơ) → `catSpecsCell` (danh sách: `CAT_KEY_SPECS.alternator` = eff, insul, ip, excit, vreg, tối đa 4) và `catSpecsDetail` (chi tiết: mọi nhóm phạm vi đầu phát + nhóm tổ máy "tiêu hao, khối lượng, kích thước…" là số theo DÒNG). Số model đầu phát có từng khoá (3.052 model): insul 350, ip 310, excit 306, vreg 170, eff 28, current 276, voltage 431, phase 444, weight 1.032, dims 1.237 (genset-scope), bearing 133, wires 121…; 2.691 model có dải kVA tổ máy. Không khoá nào là định mức theo điện áp: HIỂN THỊ MỚI, không có đường cũ để so một-một.

**Bản chuẩn có gì cho đầu phát** (`spec-standard.mjs` + `ratings.mjs`, dựng lại từ `suppliers/cn`): 3.052 doc `alternator` (trường brand, insulation, made_in, model, ratings). `ratings`: 274 model, 10.725 dòng (median 36, tối đa 92 dòng / model: UCI224D, PI734D, PI734E…), mỗi mục MỘT dòng định mức `{ voltage, connection, phases, hz, duty, insulation_rise, ambient_c?, kva, kw, efficiency_pct }`, thêm `suppliers`, `ids`, `maker`, `raw`, `src`; không có `cond` / `missing`; không mục trùng value trong một doc. Điều kiện nguồn không ghi = `null`:
| trường | giá trị | null |
|---|---|---:|
| voltage | 380 (2.166), 440 (2.132), 415 (1.320), 400 (1.223), 480, 416, 460, 660, 600… | 611 (78 model, đều một pha, vd LSA40M5) |
| connection | "Series Star Y" 500, "Parallel Star YY" 320, "Y" 228 | 9.677 |
| phases | 3 (10.114), 1 (611) | 0 |
| hz | 60 (5.658), 50 (5.067) | 0 |
| duty | continuous 5.627, standby 4.986 | 112 (7 model: tờ cấp H / F không ghi chế độ) |
| insulation_rise | chữ nguồn: "125/40°C", "163/27°C", "105/40°C", "150/40°C", "F:105K Continuous/ 40°C", "H:150K Stand-by/ 40°C", "H/125 K"… | 0 |
| ambient_c | 40 | 10.513 (chỉ 212 dòng một nguồn có) |
| kva | số | 0 |
| kw | số | 328 (21 model) |
| efficiency_pct | số | 8.748 |
212 dòng là giá trị MỘT NGUỒN internet (`origin: one-source`, abyaran.com, bậc 2, 14 model), `suppliers: 0`; 334 dòng có > 1 NCC. Không điều kiện nào được mặc định.

**`web/api/specstd.js` đã trả doc alternator chưa:** có. `PARTS` có `alternator`; `?part=alternator&fields=ratings&has=ratings` chạy được (lọc `has` phía máy chủ), `KEEP` bỏ `raw` / `src` / `maker`, `ids` chỉ khi `sup=1`. Không phải sửa API. `shim.js` `genbidSpecStd(part, fields, has, sup)` đủ dùng.

**Cũ ↔ bản chuẩn khác nhau cố hữu ở đâu:** đường cũ đọc CHỮ / số NCC ghi theo DÒNG tổ máy (hiệu suất, cách điện, IP… và dải kVA / kW của tổ máy dùng đầu phát đó); bản chuẩn đọc TỜ HÃNG (`ratings.mjs`) theo điện áp × tần số × chế độ × độ tăng nhiệt. Hai thứ KHÔNG là cùng một số: dải kVA của tổ máy là công suất của TỔ MÁY, định mức đầu phát là của ĐẦU PHÁT; kVA định mức nằm ngoài dải tổ máy ở 252 / 260 model có cả hai. Vì vậy phương án thay thế là sai bản chất; chọn THÊM nhóm.

### 2. BƯỚC 2: đã làm
- `web/spec-std.js`: `GROUPS.ratings = { part: "alternator", fields: ["ratings"], has: "ratings", catKey: "altRatings", vi: "Định mức theo điện áp", add: true }`; `ratingsOf(fields)` → null | { rows, values, top: [], oneOnly: false, text, absent }; `groupOf("ratings")`; xuất `ratingsOf`, `ratingsText`, `ratingDutyText`, `RATING_COLS`. `ratingsOf` đọc từng dòng, KHÔNG sửa số; model có BẤT KỲ mục hỏng (kVA không là số dương, chế độ lạ, tần số khác 50 / 60, pha khác 1 / 3, chuỗi rỗng / không là chuỗi) → null = đường cũ cho cả model.
- `web/index.html`: `catGroups` đọc `g.vi || SPEC[g.catKey].vi` và `g.add` (đứng đầu, không thay); `catStdRatingsHtml` (bảng theo tần số, `<details>`, ≤ 24 dòng mở sẵn); `catStdGroupHtml` rẽ nhánh `g.std.rows`.
- Cột bảng: Điện áp (V), Cách nối, Số pha, Chế độ, Cấp / độ tăng nhiệt (chữ nguồn), Nhiệt độ môi trường (°C), kVA, kW, Hiệu suất (%), Nguồn (số NCC / "một nguồn internet, chưa nhà cung cấp nào ghi"). Cột mà mọi dòng của model null thì bỏ và ghi một câu dưới bảng ("Mọi dòng của model này nguồn không ghi: cách nối, …"): bỏ cột cách nối ở 238 model, nhiệt độ ở 260, hiệu suất ở 202, kW ở 20.
- Dự phòng (như nhóm trước, cùng cơ chế vì phần đầu phát nay có nhóm): tải lỗi, quá 30 s, dấu `writing` / lệch → đường cũ + dòng lý do; model không có `ratings` / có mục hỏng → đường cũ riêng model đó.
- `suppliers/spec-std-compare-alt.mjs`: so MỌI model đầu phát (số cũ có còn trên màn mới; số bản chuẩn có trên bảng; số null có giữ null). Test mới `suppliers/spec-std-ratings.test.mjs` (7 ca). Playwright: 2 ca trong `spec-std.spec.mjs`, 3 ca trong `spec-std-loi.spec.mjs`. Ghi quy tắc vào `web/CLAUDE.md`.
- KHÔNG sửa: `web/catalog.js`, `suppliers/spec-standard.mjs`, `ratings.mjs`, `config-bot.mjs`, `std-engine.mjs`, `stamp-gate.mjs`, `web/api/specstd.js`.

### 3. Số đo (MỌI model, dựng từ `suppliers/cn`, 02/12/2026)
| loại | số model |
|---|---:|
| màn mới có bảng định mức | 274 |
| giữ đường cũ: không có ratings | 2.778 |
| giữ đường cũ: có mục hỏng | 0 |
| số cũ MẤT (tổng, mọi model) | 0 |
| số của bản chuẩn không có trên bảng | 0 |
| doc ratings không có ở danh mục | 0 |
Thêm: 265 model có cả 50 và 60 Hz; 7 model có dòng chế độ null (112 dòng, hiện "nguồn không ghi"); 78 model có dòng điện áp null; 21 model có dòng kW null (không quy đổi từ kVA); 14 model có dòng một nguồn.

### 4. Bản chuẩn thiếu / lạ (liệt kê, KHÔNG sửa bộ dựng)
- 2.778 / 3.052 model đầu phát (91 %) không có `ratings`: màn giữ đường cũ cho chúng.
- `connection` null ở 9.677 / 10.725 dòng (tờ không ghi cách nối), `efficiency_pct` null ở 8.748 dòng, `kw` null ở 328 dòng, `duty` null ở 112 dòng (7 model), `voltage` null ở 611 dòng (78 model một pha).
- `insulation_rise` là chữ nguồn không đồng nhất ("H:150K Stand-by/ 40°C" nhúng cả chế độ; "125/40°C" Stamford; "H/125 K" một nguồn): màn hiện nguyên chữ, không tách; tách cấp / K / °C là việc của bộ dựng, cần Khoa duyệt trường mới.
- Không đo (ngoài tầm): `ratingsFor` của config-bot tra thêm bí danh `SAME_SHEET` / `MECC_SAME` (kế hoạch bước 5 ghi) mà bản chuẩn chỉ gắn theo khoá catalog; model chỉ có định mức qua bí danh có thể thiếu ở bản chuẩn.

### 5. Lệnh
`node suppliers/spec-std-compare-alt.mjs --out <tsv> --md <md>` (thoát mã 1 nếu mất số / thiếu số / doc mồ côi); `node --test suppliers/spec-std-ratings.test.mjs`; `cd web/test; npx playwright test spec-std.spec.mjs spec-std-loi.spec.mjs --trace off`.
