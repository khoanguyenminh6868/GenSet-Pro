# soat-googol-dong-co — bộ đọc bảng "Model | Standby | Prime | Engine (Output Power) | Alternator …" (soát độc lập, KHÔNG sửa mã)

SHA đã soát: `origin/main` = 1b9a486168fa2b3e2629d9f2d23bfedb21e992e5 (web/catalog.js, suppliers/cn của SHA đó). Toàn bộ số dưới đây do phiên này TỰ chạy (không lấy từ CI, không lấy từ tác giả).

## Tóm tắt (30 dòng đầu)
1. KẾT LUẬN: ĐỌC SAI. Mã tổ máy GPDG2063E … GPDG4125E nằm ở danh sách Động cơ vì bộ đọc coi ô ĐẦU của dòng là động cơ. Đó KHÔNG phải bản ghi động cơ: ở nguồn, GPDG… là mã TỔ MÁY, động cơ thật là cột "Engine (Output Power)" (QTA20V-EG2950C…) và đầu phát là cột "Alternator" (GP3000-4P…); hai thứ thật này bị mất khỏi danh mục.
2. Chỗ sai: `web/catalog.js:2944` (`engineTable`), kéo theo dòng 3046 (`if (engineTable) ei = codes[0]`, lấy mã ĐẦU TIÊN của dòng làm động cơ), 3144–3158 (`engineTable` bỏ đọc công suất tổ máy) và `own: engineTable` ở dòng 3166. Điều kiện: NCC có vai `engine_maker` (googol là `engine_maker`) VÀ dòng tiêu đề không chứa chữ genset / generator set / 机组. Bảng n103–n106 của chính googol đọc đúng vì tiêu đề của nó có "Generator Set | Diesel Engine | Alternator"; bảng n119 / n123 / n124 mở đầu bằng "Model" nên rơi vào `engineTable`.
3. Phạm vi googol rộng hơn brief: ngoài n119 (5 dòng) và n123 (2 dòng) còn n124 (3 dòng: GPDG2500E, 2750E, 3000E, cùng đầu cột). Tổng 10 bản ghi sai = 10 khoá động cơ sai trong `build()`.
4. CÓ BẢNG NCC KHÁC cùng kiểu (liệt kê đủ ở mục 3 dưới): wudong-wuxi n105 (hai bảng cùng số n=105, 21 dòng mỗi bảng, tiêu đề "型号 | 常用功率 | 备用功率 | 发动机 | 发电机 | 敞开式 | 静音型"): 42 bản ghi sai = 39 khoá động cơ sai (WD250…WD900, WDE563…WDE2750, WD1000…WD1375). Đã quét MỌI bảng `engine_maker` đọc theo `engineTable` (188 bảng, 439 NCC): chỉ googol và wudong-wuxi có tiêu đề vừa có cột động cơ vừa có cột đầu phát ngoài ô đầu.
5. Nghi cùng họ nhưng KHÁC kiểu, không nằm trong đề xuất sửa: zichai n107 / n108 / n109 (tiêu đề "Type of the sets | Rated speed | rated power | Rated voltage | Rated frequency", không có cột động cơ nào): 17 khoá CCFJ…-W…GF (tên "Type of the sets" = kiểu tổ máy) đang làm bản ghi động cơ. Cần Khoa / điều phối quyết riêng (câu C2).
6. Đề xuất sửa (chưa làm): ở `engineTable` thêm điều kiện "tiêu đề có, NGOÀI ô đầu, cả một cột động cơ (`ENGINE_LBL`) lẫn một cột đầu phát (`altTitle`) → bảng là bảng TỔ MÁY của hãng động cơ, không phải bảng động cơ". Đã thử ở bản sao ngoài repo, đo trước ↔ sau trên MỌI bản ghi (mục 4).
7. Ước số bản ghi đổi (thử trên bản sao, `fromSupplier` mọi NCC): 87.996 → 88.048 bản ghi; googol −10 / +20; wudong-wuxi −42 / +84; 437 NCC còn lại 0 bản ghi đổi. Trong `build()`: engines 7.341 → 7.302 (mất 49 khoá GPDG… / WD… / WDE…, thêm 10 khoá QTA…C; 42 khoá WD129TAD23… có thêm 1 dòng nguồn), alternators 3.948 → 3.972 (thêm 24 khoá WD274K…, 10 khoá GP…-4P có thêm 1 dòng); gensets 978 và controllers 223 không đổi.
8. Mọi giá trị MỚI so với chữ nguồn bằng script tự viết: 104 / 104 bản ghi mới có `model` đúng một ô nguyên văn của dòng nguồn (không giá trị nào suy ra). Công suất tổ máy đọc từ cột Standby / Prime đúng nhãn mức (vd. GPDG3300E standby 2640 kW / 3300 kVA, prime 2400 / 3000).
9. Chưa đo (để PR sửa): Top 30 (sửa đổi khoá động cơ nên chạm `candidates` / `modelFacts`: PR sửa phải nháp chờ điều phối đo), bản chuẩn `spec_std` (49 doc động cơ rời, 10 mới + `web/catalog.js` nằm trong `READERS` nên phải đăng lại bản chuẩn), tab Tổ máy (9 trong 10 tên GPDG đã có ở n103–n106 với động cơ đuôi D; sau sửa mỗi tên có thêm cấu hình động cơ đuôi C → tách khoá `@động cơ`).
10. Câu cần Khoa: xem `cau-hoi/soat-googol-dong-co.md` (C1 giao sửa, C2 zichai).

## 1. Cơ chế (vì sao build riêng ra như vậy)
- googol.json `role: engine_maker`; bảng n119 / n123 / n124 có `header[0]` = "| Model | Standby (kW / kVA) | Prime (kW/kVA) | Engine (Output Power) | Alternator | Dimension (L×W×H mm) | Weight (kg)". Tiêu đề thứ hai ("| Model | Standby ( kW ) | Prime ( kW ) | No.of Cylinders") là dòng phụ. Mỗi dòng 10 ô: `| GPDG3300E | 2640/3300 | 2400/3000 | QTA20V-EG2950C | 2950 | 2680 | V20 | GP3000-4P | 7250×2900×3300 | 20500` (tệp `suppliers/sources/googol/119.md`, `116.md`; nguồn `…/products/118.html` và `116.html`).
- `fromSupplier` (catalog.js:2944): `engineTable = layoutRole(s) === "engine_maker" && !GENSET_LBL.test(headerText) && ô đầu của tiêu đề không có genset / 机组`. `GENSET_LBL` = `/genset|gen-set|generator\s*set|机组/i` (dòng 138). Tiêu đề n119 không có chữ nào trong đó → `engineTable = true`.
- Khi `engineTable` đúng: dòng 3046 lấy mã đầu tiên của dòng (GPDG3300E) làm động cơ, dòng 3149 đặt `power = null` (không đọc Standby / Prime của tổ máy), dòng 3166 ghi `own: true`; cột "Engine (Output Power)" và "Alternator" không được xét → không bản ghi động cơ QTA…C, không bản ghi đầu phát GP…-4P.
- Đối chứng cùng NCC: n103–n106 (tiêu đề "Generator Set | Diesel Engine | Alternator | …") chứa "generator set" → `engineTable = false`, đọc đúng (GPDG… là `genset`, QTA…D là động cơ, GP…-4P là đầu phát). Tức là hai nhóm bảng cùng mô hình hàng (tổ máy + động cơ + đầu phát) nhưng bộ đọc chia theo CHỮ trong tiêu đề, không theo cấu trúc cột.
- Đây không phải do `GENSET_TABLES` (`googolV` chỉ khai n107–n117 của PV/QV, không có n119 / n123 / n124): những bảng đó không có mã động cơ nên đi `gensetsOf`; n119 / n123 / n124 CÓ mã động cơ nên phải đi `fromSupplier`.

## 2. Có thật sự là bản ghi động cơ không (toàn danh mục build thật)
- Chạy `build()` trên mọi NCC (439 tệp `suppliers/cn`, trừ `incomplete`): 7.341 động cơ. Trong đó 10 khoá GPDG… (googol: n119 ×5, n123 ×2, n124 ×3, `uses` 1 dòng mỗi khoá, hãng "Googol" qua "hãng sản xuất"), chỉ mang thông số cấp tổ máy (kích thước, khối lượng) ghi nhãn `scope: genset`, không có công suất động cơ. Không có bản ghi động cơ nào khác dùng mã đó; mã GPDG… chỉ là tên tổ máy. Kết luận: KHÔNG phải động cơ.
- Động cơ thật của các dòng đó (QTA20V-EG2950C, -3100C, -3200C, -3330C, -3600C; QTA12V-EG1850C, -1990C; QTA16V-EG2220C, -2440C, -2660C) hôm nay KHÔNG có khoá nào trong `build()` (khác với bản đuôi D ở n103–n106 đã có). Đầu phát GP3000-4P … GP2750-4P: khoá có sẵn từ n103–n106 nhưng thiếu dòng nguồn của n119 / n123 / n124.
- Màn Động cơ, `modelFacts`, bản chuẩn: cùng đọc `build().engines`, nên 49 khoá sai ở trên (10 googol + 39 wudong) hiện như động cơ ở màn Động cơ; chưa đo ảnh hưởng `candidates` (xem mục 5).

## 3. Bảng NCC khác cùng kiểu (liệt kê đủ)
Phương pháp: `fromSupplier` mọi NCC, lấy mọi bản ghi động cơ có `own: true` (= `engineTable`) → 188 bảng (62 + 126), xem từng tiêu đề; một bảng "cùng kiểu" khi (a) tiêu đề không có chữ tổ máy, (b) ô đầu là mã TỔ MÁY, (c) có cột động cơ và cột đầu phát ngoài ô đầu.
| NCC | bảng n | số dòng | kết luận |
|---|---|---|---|
| googol | 119, 123, 124 | 5, 2, 3 | SAI (ô đầu = tổ máy GPDG…, cột Engine / Alternator bị bỏ) |
| wudong-wuxi | 105 (hai bảng cùng n) | 21 + 21 | SAI (ô đầu = tổ máy WD250… / WDE563…, cột 发动机 = WD129TAD23…, cột 发电机 = WD274K…) |
Các bảng `engine_maker` còn lại đọc đúng theo ô đầu = động cơ: baudouin (Model = mã động cơ), perkins, weichai-power (115, 233: cột "Weichai Engine Model" đứng sau số nhưng mã đầu tiên của dòng đúng là động cơ), sdec 2009–2011 (cột "Diesel Engine Model"), jichai, kofo, yto, quanchai, man-engines, isuzu, tongchai-nantong…
Kiểu KHÁC, chưa kết luận (không nằm trong sửa theo đầu cột): zichai n107 / n108 / n109 ("Type of the sets": kiểu tổ máy, không cột động cơ nào) → 17 khoá `CCFJ…-W…GF` đang là động cơ. Cách sửa đề xuất ở mục 4 KHÔNG đổi chúng (0 bản ghi zichai đổi).
Không cùng kiểu vì vai khác `engine_maker` (`engineTable` luôn sai) nên không áp.

## 4. Đề xuất sửa + đo trước ↔ sau (bản sao ngoài repo, mã repo không đổi)
Sửa thử (một dòng, `web/catalog.js:2944`): thêm cờ `gensetLevelHdr = bất kỳ dòng tiêu đề nào có, ở ô thứ 2 trở đi, một ô khớp ENGINE_LBL VÀ một ô khớp altTitle` rồi `engineTable = … && !gensetLevelHdr && …`. Khi đó bảng đi nhánh tổ máy thường: ô đầu là `genset`, ô "Engine …" là động cơ, ô "Alternator" là đầu phát, công suất đọc theo tiêu đề Standby / Prime.
Đo (script tự viết, `fromSupplier` + `build()` mọi NCC, so từng bản ghi nguyên JSON):
- Bản ghi: 87.996 → 88.048. Đổi chỉ ở googol (−10, +20) và wudong-wuxi (−42, +84); 437 NCC khác 0 bản ghi đổi. Chi tiết từng dòng ở `soat-googol-dong-co.tsv` (156 dòng bản ghi + khoá build).
- Mất (googol): 10 bản ghi động cơ GPDG2063E … GPDG4125E (n119 ×5, n123 ×2, n124 ×3). Thêm: 10 bản ghi động cơ QTA…C + 10 bản ghi đầu phát GP…-4P, mỗi bản ghi mang `genset` = GPDGxxxxE và `power` standby / prime kW + kVA đọc theo nhãn.
- Mất (wudong-wuxi): 42 bản ghi động cơ mang mã tổ máy (WD250 … WDE2750). Thêm: 42 bản ghi động cơ (WD129TAD23 …, mã đã có ở bảng n102 / n103 của chính NCC) + 42 bản ghi đầu phát (WD274K, WD444D, WD4AAEc, WD544xx, WD634x, WD734x…), `genset` = mã tổ máy, `power` prime / standby kW + kVA.
- `build()` engines: mất 49 khoá (10 GPDG… + 39 WD… / WDE…), thêm 10 khoá (QTA12VEG1850C, QTA12VEG1990C, QTA16VEG2220C, QTA16VEG2440C, QTA16VEG2660C, QTA20VEG2950C, QTA20VEG3100C, QTA20VEG3200C, QTA20VEG3330C, QTA20VEG3600C), 42 khoá WD…TAD… có thêm 1 dòng nguồn. alternators: thêm 24 khoá (WD274K, WD444D/E/F/FS, WD4AAEC, WD544C/D/DL/F/FS, WD634B–G, WD734B–J), 10 khoá GP…-4P có thêm 1 dòng. gensets, controllers: 0 đổi.
- Giá trị so chữ nguồn: 104 bản ghi mới (20 + 84), mọi `model` trùng đúng một ô nguyên văn của dòng (script riêng; nhắc `WD4AAEc` ↔ khoá `WD4AAEC` do `keyOf` chuẩn hoá hoa thường).
- Không tự đo / chưa đo: Top 30 (PR sửa đụng khoá động cơ → phải đo), bản chuẩn spec_std và dấu `readers`, tab Tổ máy (tách `@động cơ` cho 9 tên GPDG có hai động cơ đuôi D / C, wudong: tên mới không trùng), màn Thông số. Test hiện có chưa chạy (`node --test` không đổi mã).
- Điều kiện hẹp có chủ đích: chỉ bật khi tiêu đề có CẢ cột động cơ lẫn cột đầu phát ngoài ô đầu. Bảng một động cơ "Model | …" của baudouin / perkins không có cột đầu phát, không đổi (đã đo).

## 5. Rủi ro / việc giao sau
- Sửa đổi khoá động cơ (49 khoá mất, 10 mới) nên PR sửa là PR chạm `candidates` / `modelFacts` → nháp, chờ điều phối đo Top 30 theo PHIEN-CON.
- Đăng lại bản chuẩn sau merge (catalog.js nằm trong `READERS` của spec-std.js); mô hình "Một dòng = NCC + model + động cơ" của tab Tổ máy tự theo.
- Test cần thêm khi sửa: ca googol n119 / wudong n105 thật (dòng nguyên văn), bất biến "không khoá động cơ nào là mã tổ máy của chính bảng"; zichai tách riêng.

## Phụ lục — lệnh / script
Script dựng ở thư mục tạm của phiên (không commit vào nhánh mã): `fromSupplier` + `build()` trên toàn `suppliers/cn`, so JSON từng bản ghi, so `model` ↔ ô nguyên văn. Kết quả đầy đủ: `soat-googol-dong-co.tsv`.
