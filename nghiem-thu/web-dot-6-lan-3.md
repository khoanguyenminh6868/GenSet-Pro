KẾT LUẬN (14/12/2026, phiên tiếp nhận web-dot-6 lần 3): ĐÃ SỬA loại J (9 bản ghi) và phần chắc chắn của loại H (13 bản ghi tàu) ở #1666, gộp main 3be7163e, gộp #1666 vào #1667. CHƯA đo top 30 (chờ Khoa: huayuan n119–n121, C2 weichai-power "Industrial Engine", C3 6 ô bore). Không merge.
PR (nháp): **#1666 `web-dot-6/p1` đầu 73f91f8b** (sửa 8813787f + gộp main 3be7163e); **#1667 `web-dot-6/p2` đầu 377d6ae3** (gộp p1 73f91f8b; xung đột duy nhất ở `web-dot-6.test.mjs`, hai bên cùng thêm test: giữ cả hai).
Đã sửa (chỉ dùng act / danh sách tường minh có sẵn, không đổi bộ đọc chung):
- J: 6 mục `setlevel` ở `WEB_DOT6_SOAT` (web/catalog.js) — sunkings n216 SCLF1719, n248 SHX-825: rated → prime; n296 SPF1238: rated → standby; tecgen n546 12M26D792E200, n611 1104A-44TG1, n639 404A-22G1: rated → standby. Đọc lại từng dòng nguồn trước khi sửa (trích ở phần chi tiết).
- H (phần chắc chắn): bỏ cả trang power-hf n132 (10 bản ghi), tecgen n142 (1), n838 (2) khỏi `cn/`, `specs/`, `sources/` — cùng cách weichai-hm n301 / n312 / n316 (d7bc8980). Ba trang đều là trang MỚI của #1666 (không có ở main). Gỡ 3 ngoại lệ trỏ vào trang đã bỏ: DROPSPEC tecgen n142 WP10CD238E200 `cyl`, 2 mục `nopower` tecgen n838; bỏ ca n142 khỏi test DROPSPEC.
- Test `suppliers/web-dot-6.test.mjs`: thêm "J: nhãn mức" (9 bản ghi đúng mức, giá trị giữ) và "H: trang tàu bỏ cả trang".
So mọi bản ghi trước ↔ sau (script tự viết, `fromSupplier` mọi NCC, so đa tập theo nội dung: khoá NCC | n | vai | mã | tổ máy | dòng + JSON đầy đủ mọi trường; 6 cây: main 9e28380b / 3be7163e, p1 63718cac / 73f91f8b, p2 a2b9cecc / 377d6ae3):
- p1 cũ 84.558 → mới 84.580 = +35 (main) − 13 (tàu). Đổi p1 cũ → mới trừ đúng phần đổi của main (275 dòng koten-power / lees-power, có đủ ở p1 mới, 0 thiếu): còn **22 dòng = 13 bản ghi mất (power-hf n132 ×10, tecgen n142 ×1, n838 ×2) + 9 bản ghi đổi chỉ trường `power` (đổi nhãn mức, kW / kVA giữ nguyên)**. 0 đổi khác, 0 NCC khác.
- p2 cũ 85.711 → mới 85.733: tập đổi (trừ main) **giống hệt p1** (cùng 22 dòng).
- main 3be7163e → p1 mới: 0 bản ghi main mất / đổi. main 3be7163e → p2 mới: 48 dòng main đổi = astra-fuan 43 + ronsun-power 5, **y hệt main 9e28380b → p2 cũ** (thêm hãng / tiêu hao đã soát lần 2).
Kiểm tự chạy (chưa có CI đúng SHA lúc chạy): verify 0 lỗi (p1, p2); quality --check đạt (p1, p2); tab-to-may-so 0 lệch 10 / 10 mục (p1, p2); test `web-dot-6` 8 / 8 (p1), `web-dot-6` + `chuan-hoa-329` + `dong-co-chinh-hang` 31 / 31 (p2).
CI đúng SHA: **xanh cả hai** (suppliers, web, spec-diff, server; link ở phần "CI" cuối tệp).
Huayuan n119–n121 (24 bản ghi, CHƯA sửa — bằng chứng cho Khoa, chi tiết dưới): cả ba trang nằm ở mục menu "Marine Generator Set" (tiêu đề + đường dẫn "Home > Product > Generator Set > Marine Generator Set", URL `.../marine%20generator%20set/...`), NHƯNG chữ thân trang là tổ máy trên bờ: không có chữ "marine / ship / 船" nào ngoài menu; n120 ghi "can be used as a land power station, backup power generator set"; cả ba ghi cấu hình "rain-proof, container, low noise, mobile power station"; n119 có 10 / 12 dòng trùng NGUYÊN VĂN trang trên bờ n117 ("Mobile trailer type low noise unit - High Voltage Generator Set"), nên chỉ còn 2 bản ghi riêng; mã động cơ là bản phát điện trên bờ (495D, R6105AZLD, 4135D-1, 6135AZD-1, 12V135BZLD, 6190ZLD, H16V190ZL…), khác hẳn hai trang tàu THẬT của chính site này (n103, n104). → Đề xuất: GIỮ 24 bản ghi (menu đặt nhầm mục; thân trang là máy trên bờ).
Phát hiện mới (không chặn, ngoài phạm vi PR): main ĐÃ có 2 trang tổ máy tàu THẬT của huayuan đặt ở mục "Standard Generator Set": n103 "Cummins marine generator set" (động cơ 4BTA3.9-G2M, 6BT5.9-G2M…, "marine engine produced by Dongfeng Cummins", "SIEMENS, Landian and other marine generators") và n104 "Marine generating set" ("135 and G128 series marine engines", "Users can choose CCS, ZC, BV, AK ship inspection", động cơ 4135Caf…). Nếu áp chuẩn "chỉ tổ máy trên bờ" thì hai trang này cũng thuộc diện bỏ — việc riêng, câu C4.
Câu chờ Khoa: `cau-hoi/web-dot-6-lan-3.md` (C1 huayuan n119–n121 chặn #1667; C2, C3 như soát lần 2; C4 mới, không chặn).
Top 30: CHƯA đo (theo brief, tránh đo hai lần). Lưu ý: số đo của tác giả (main a9ad4fde) đã cũ — main vừa nhận #1697 "đầu phát ghép theo từng dòng, kW quy đổi cosφ chỉ để chọn" (đụng cách chọn máy) → phải đo lại cả hai PR sau khi có câu trả lời.
Việc còn lại sau câu trả lời của Khoa: (1) C1 bỏ / giữ huayuan n119–n121 ở #1667; (2) C2 bỏ / giữ 8 trang weichai-power; (3) C3 bỏ / giữ 6 ô bore; (4) gộp main mới nhất, so lại, đo top 30 một lần; cập nhật PR body.
SHA đã làm: p1 63718cac → 8813787f → 73f91f8b; p2 a2b9cecc → 377d6ae3; main 3be7163e.
Phép lấy từ tác giả: không. Phép tự chạy: mọi so / kiểm ở trên. Script tạm ở scratchpad (không commit): dump / so đa tập / bỏ trang.











## Chi tiết

### J — dòng nguồn đọc lại (chữ nguyên văn `sources/<id>/<n>.md`)
| NCC n | Tiêu đề cột / dòng nguồn | Trước | Sau |
|---|---|---|---|
| sunkings n216 SCLF1719 (2 bản ghi: KTA50-G9, SK-1250-L) | `\| Model No. \| STANDBY POWER \| \| PRIME POWER \| \| ENGINE …` / `\| \| KVA \| KW \| KVA \| KW` / `\| SCLF1719 \| 715 \| 1375 \| 1563 \| 1250 \| KTA50-G9 …` | rated 1563 kVA / 1250 kW | prime 1563 / 1250 |
| sunkings n248 SHX-825 (2: YC6TD1000-D30, FLD634B) | cùng tiêu đề; `\| SHX-825 \| 330 \| 660 \| 750 \| 600 \| YC6TD1000-D30 …` | rated 750 / 600 | prime 750 / 600 |
| sunkings n296 SPF1238 (2: 4008-30TAG3, FLD634F) | `\| Standby Power \| Prime Power \| Brand \| Model …` / `\| SPF1238 \| 1238kva/990kw \| 1125kva/900w \| Perkins \| 4008-30TAG3 …` | rated 1238 / 990 | standby 1238 / 990 |
| tecgen n546 12M26D792E200 | `\| Standby Output \| 715kW / 894kVA \| Engine Model \| Weichai 12M26D792E200` (trang có dòng khác "Rated Output \| 650kW / 813kVA") | rated 894 / 715 | standby 894 / 715 |
| tecgen n611 1104A-44TG1 | `\| Genset Output Standby \| 57kW / 72kVA \| Engine Model \| Perkins 1104A-44TG1` | rated 72 / 57 | standby 72 / 57 |
| tecgen n639 404A-22G1 | `\| Genset Output Standby \| 18kW / 22kVA \| Engine Model \| 404A-22G1` | rated 22 / 18 | standby 22 / 18 |
Ghi chú: cặp STANDBY của sunkings n216 / n248 ("715 \| 1375", "330 \| 660": kVA < kW) và ô Prime "1125kva/900w" của n296 bộ đọc không đọc — giữ như cũ, không thêm số.

### H — 3 trang bỏ (đều là trang mới của #1666)
- power-hf n132 `https://www.powerhf.com/pro/fadianji/chuan/0527/13.html`, tiêu đề "船用柴油发电机组 - 船用 - 华丰动力股份有限公司--官网": 10 bản ghi động cơ (CCFJ12J…CCFJ90J; 495D4, K4100D4-2, R4105D4-2, R4105ZD4-2, R6105ID5, R6105ZD4-2, R6105ZLD4, R6105AZLD4).
- tecgen n142 "250kVA Marine Generator Set Powered By Weichai WP10CD238E200 Marine Engine": 1 bản ghi (WP10CD238E200 / TG275WCM). Ô DROPSPEC `cyl` "4" của trang này gỡ theo.
- tecgen n838 "Weichai 12kW 15kVA Diesel Marine Generator 220V-690V Commercial" ("Type \| Marine Generators"): 2 bản ghi (WP2.3CD25E200, TGM-10-4 / TGWC-15M; vốn đã `nopower`). 2 mục `nopower` gỡ theo.
Tệp đổi ở commit 8813787f: `suppliers/cn/power-hf.json`, `suppliers/cn/tecgen-fujian.json`, `suppliers/specs/power-hf.json`, `suppliers/specs/tecgen-fujian.json`, xoá `suppliers/sources/power-hf/132.md`, `suppliers/sources/tecgen-fujian/142.md`, `838.md`; `web/catalog.js` (+6 `setlevel`, −3 ngoại lệ); `suppliers/web-dot-6.test.mjs`. JSON ghi lại cùng định dạng (kiểm: parse → stringify trùng tệp gốc trước khi sửa); 0 tham chiếu số trang còn sót.

### Huayuan n119–n121 — bằng chứng từng trang (`sources/huayuan-weifang/`, truy cập 2026-12-13)
| n | Tiêu đề / menu | Chữ thân trang | Bảng | Bản ghi |
|---|---|---|---|---|
| 119 | "Weichai diesel engine series generating set - Marine Generator Set"; "LOCTATION： Home > Product > Generator Set > Marine Generator Set" | "Standard configuration: three-phase four-wire, 50HZ, 1500 revolutions, 400/230V, closed water cooling, protection grade IP21…"; "Optional configuration: four protection, self-starting, self-switching, rain-proof, container, low noise, mobile power station"; không có chữ marine / ship ngoài menu | 12 dòng HY 15GF…HY 200GF (495D, K4100D, R4105ZD, R6105AZLD, R6113ZLD, 6126ZLD3/4); **10 / 12 dòng trùng nguyên văn n117** ("Mobile trailer type low noise unit - High Voltage Generator Set") | 2 (HY 15GF 495D, HY 200GF 6126ZLD4: khác n117 ở mã / công suất động cơ "395D \| 20", "6126ZLD4 \| 220") |
| 120 | "Shang Chai 135 series diesel generating set - Marine Generator Set", cùng menu | "**can be used as a land power station, backup power generator set supporting power**"; cùng câu cấu hình tùy chọn (rain-proof, container, mobile power station) | 14 dòng HY50S…HY500S (4135D-1, 4135AD, 6135D-3, 6135AZD-1, G128ZLD, 12V135AZD, 12V135BZLD-1…) | 14 |
| 121 | "Diesel engine set of large diesel series - Marine Generator Set", cùng menu | "diesel engine / Cummins diesel engine, Perkins international famous brand"; cùng câu cấu hình (IP21, rain-proof, container, mobile power station) | 8 dòng HY 500J…HY 2000J (6190ZLD, Z8V190, 8190ZLC, Z12V190D, Z12V190BD7, A12V190ZL, H12V190ZL, H16V190ZL) | 8 |
So với hai trang tàu thật cùng site (đã ở main, mục "Standard Generator Set"): n103 "Cummins marine generator set … uses the marine engine produced by Dongfeng Cummins … Generators use SIEMENS, Landian and other marine generators", mã 4BTA3.9-G2M / 6BT5.9-G2M; n104 "Shangchai 135 marine generator set adopts Dongfeng 135 and G128 series marine engines … Users can choose CCS, ZC, BV, AK ship inspection", mã 4135Caf / 4135ACaf / 6135Caf. n119–n121 không có câu nào kiểu này.
Kết luận đề xuất: menu của site xếp nhầm; ba trang là tổ máy trên bờ → giữ. Nếu Khoa chọn bỏ theo menu: bỏ cả trang như H (24 bản ghi; act `setlevel` của n119 / n121 trong `WEB_DOT6_SOAT` gỡ theo).

### CI (đúng SHA)
Xanh hết (14/12 ~18:55Z), job suppliers chạy verify + bộ test suppliers + quality --check:
- #1666 73f91f8b: suppliers …/runs/49360478051, web …/runs/49360478119, spec-diff …/runs/49360477951, server …/runs/49360477942 (success); Supabase Preview skipped.
- #1667 377d6ae3: suppliers …/runs/49360484131, web …/runs/49360484208, spec-diff …/runs/49360484130, server …/runs/49360484186 (success); Supabase Preview skipped.
(`https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/<số>`.) tab-to-may-so không có trong CI: tự chạy ở trên.
