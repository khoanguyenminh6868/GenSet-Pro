# gp-cgm-cells-1 — PHẦN 2 (điều phối 08/12/2026, cùng PR #1355, đầu 67d557bb)
TÓM TẮT PHẦN 2 (đọc trước)
- (a) DP158CC / DP158CD / DP086CB của green-power: `dropspec` xi lanh + dung tích của 4 tờ (GP250, GP610, GP630, GP700 A/H) VÀ của dòng bảng tổng cùng
  tổ máy (số 10 xi lanh là của DP180LA / LB, 4 xi lanh trái 6L của aosif / powerpack); KHÔNG fixspec.
- (b) 58 dòng bảng tổng ≠ tờ riêng: 58 / 58 đã xử lý, từng dòng ở `gp-cgm-cells-1-58dong.tsv` (cột `xu_ly`). Khối `GP_CGM_TONG` (70 mục, sinh từ dòng nguyên
  văn của `cn/`, nguồn đổi chữ thì tự hết hiệu lực) + act mới `setmodel`:
  · MÃ ĐỘNG CƠ theo tờ riêng: 25 dòng bảng tổng đổi mã (green-power 15, cgm 10, gồm n1001 750P và dòng cgm không tổ máy khớp theo mã);
  · XI LANH / DUNG TÍCH: soát `cn/` — KHÔNG mã nào trong 58 dòng có tờ hãng (hd-hyundai-infracore chỉ có xi lanh + đường kính cho P086TI / DP086LA / P158LE /
    DP158LC / DP180LA / LB, không có mã của tờ riêng; baudouin, perkins có hồ sơ nhưng không ghi số xi lanh / dung tích cho 6M33G660/5, 12M26G900/5,
    1706A-E93TAG1…) → lệch thì để TRỐNG cả hai bên: 20 xi lanh + 4 dung tích bỏ (xi lanh: 8 dòng bảng tổng + 12 dòng tờ riêng, GP2800 cả hai; dung tích: 4 tờ riêng); 4 dòng (GP280 / GP560 A/S,
    cgm 600B / 800B) bảng tổng KHÔNG được danh mục đọc ra số xi lanh nên chỉ bỏ ở tờ riêng;
  · CÔNG SUẤT theo tờ riêng: 24 số của bảng tổng bỏ (`droppowerunit`), tờ giữ số của nó (làm tròn cgm, 140CU 119 ↔ 123,2, MTU GP2310 / 2530 / 3100, GP50 A/K-SV).
- Kiểm: verify 0 lỗi; test 2.647 (2.644 qua; 1 test cũ `bang-bo-sot` khẳng định "20V 4000 G14F" của GP2800 A/M → đổi theo quyết định mới, chạy lại qua);
  `quality --check` không xấu đi; thêm `suppliers/gp-cgm-tong.test.mjs` (4 test trên `cn/` thật + nguồn đổi chữ thì không áp).
- spec-diff (git:origin/main ↔ nhánh): 65.312 → 65.312; khác 82 bản ghi (bore +2, cyl +2, cyl bỏ 20, disp +9, disp bỏ 4, freq 7, model 25, power 26; một bản ghi có thể đổi nhiều trường); 0 mất, 0 thêm; đảo vai 0 → 0.
  Tự kiểm "cần soát tay" 35 = 24 giá trị bỏ chủ ý + 11 của phần 1.
- Đo top 30 lại (cùng bidhist, 995 lượt, 0 lỗi): gốc ↔ nhánh khác **29 lượt top, 76 lượt `all`, 56 lượt `dropped`**; **145 dòng top đổi** = 39 RA + 37 VÀO + 69 ĐỔI HẠNG
  (so với phần 1: 3 lượt / 11 dòng). Từng dòng ở `gp-cgm-cells-1.tsv` (cột `co_che`): 63 dòng MÃ ĐỘNG CƠ đổi (khoá dòng đổi hoặc dòng nằm dưới khoá bị đổi:
  vd. cgm 750P 2806A-E18TTAG5 139 điểm → 4006-23TA2A 99 điểm vì khoá mới ít NCC ghi hơn; 800B / 600B / 680B / 80B / 500CU: dòng bảng tổng nay cùng khoá
  động cơ với dòng tờ riêng nên dòng HIỂN THỊ đổi, hạng và điểm giữ); 58 dòng dịch hạng (điểm giữ, do dòng khác RA / VÀO); 18 dòng gp / cgm đổi số
  (+8 điểm dung tích 16,4 L của GP385 / GP440 A/G, GP810 A/H vào `all`…); 6 dòng NCC khác chạm khoá dùng chung (ettes-power, aj-power, genmac, agg-power).
  Mỗi lượt đổi đều có ≥ 1 dòng green-power / cgm đổi thật trong `all` (kiểm tự động); các dòng NCC khác đổi là hệ quả xếp hạng gián tiếp (trần mỗi NCC / động cơ / hãng,
  hoà điểm theo băm khoá) y như #1343, KHÔNG phải dữ liệu của họ đổi. Giới hạn: tôi phân loại cơ chế ở mức lớp, KHÔNG chạy lại `candidates` với từng ngoại lệ tắt riêng
  để chỉ ra chính xác dòng nào gây từng dịch hạng; nếu điều phối muốn thì đo thêm 2 cây (bỏ khối `GP_CGM_TONG` / bỏ phần 1).
- Cần Khoa lưu ý (không phải câu quyết mới): rule (b) làm cgm 750P (Perkins 2806A-E18TTAG5 ở bảng tổng) thành 4006-23TA2A của tờ riêng (tờ 750P ghi mã đó);
  1500CU thành QSK50-G4, 410CU QSG12-G2, 500CU QSX15-G8, 600B / 680B 6M33G…: mã của tờ có thể là mã sai của hãng (Baudouin 6M33 ↔ 6M31) nhưng đúng chữ tờ.

---
# gp-cgm-cells-1 — dung tích green-power = cc + 17 ô trống #1343 (phiên con, 08/12/2026)

TÓM TẮT (30 dòng đầu cố định)
- PR NHÁP #1355, nhánh `gp-cgm-cells-1` (đầu 84213a60, gốc origin/main 1a9e2a53). Không merge.
- Việc 1 (Khoa 08/12): tờ riêng green-power ghi dung tích KHÔNG đơn vị → đọc là cc. Ngoại lệ chỉ ở `sheetRecords` cho `green-power-generators`;
  `web/spec-norm.js` không đổi; cgm "SERIE 4" vẫn không đọc. Giá trị giữ NGUYÊN chữ tờ ("4087") + `unitCell: "cc"` (bản đầu "4087 cc" bị test
  spec-standard bắt: raw phải có nguyên văn trong dòng nguồn). 9 bản ghi (24 tờ còn lại là tờ khí PSI, không ra bản ghi).
- Việc 2: đọc thêm 17 / 19 ô của `soat-1343`: công suất dính đơn vị / "KVA" hoa (6 bản ghi), tần số dòng PERFORMANCES đứng trước dòng tên (7),
  cgm bore "91,4 x 127" + dòng mm (2), cyl "6 in linea – in line – en ligne" → "6 in line" (chữ của chính tờ, 2). 2 ô để trống ĐÚNG: GP750 A/MI
  (prime 644 kW > standby 590,4 kW, tờ tự mâu thuẫn), GP1000 SM/B (dropspec Khoa 07/12). GP44 A/G (n1275, thêm dòng "36kW") không ra bản ghi
  (tờ "4X" PSI), nên không đổi gì.
- `rows` của `datasheets/*.json` tạo lại từ `sources/<id>/<n>.md` bằng `sheetPick`: 18 tờ đổi, chỉ THÊM dòng, thứ tự dòng cũ giữ.
- merge-specs → verify.mjs: 436 hồ sơ, 0 lỗi. Test `suppliers/*.test.mjs` + `web/test/spec-norm.test.mjs`: 2.641 qua, 0 lỗi, 2 bỏ qua.
- spec-diff (git:origin/main ↔ nhánh): 65.312 → 65.312; khác 26 = bore +2, cyl +2, power 6, disp +9, freq 7; 0 giá trị cũ đổi, 0 mất, 0 mới;
  đảo vai 0 → 0. Tự kiểm "cần soát tay" 11 = 9 dung tích (không có bore / cyl cùng bản ghi để kiểm hình học) + 2 bore: soát tay dưới đây.
- 9 dung tích so NCC khác cùng mã động cơ (chạy `fromSupplier` mọi NCC): khớp, 0 lệch → không cần dropspec theo tờ hãng.
  GP 110 A/B 4M10G6D0/S 4087 ↔ Baudouin 4M10 4,1 L; GP660 A/P 2806A-E18TAG1A 18130 ↔ 18,1 L (8 NCC); GP270 A/G GV158TI 14618 ↔ aosif 14,6;
  GP430 / GP450 / GP530 GV222TI / CA / CB 21927 / 21927 / 21917 ↔ aosif 21,9 (GV222CA chưa NCC nào ghi); OC16 071A 02 81 / 82 / 83 = 16400
  (DC16 Scania 16,4 L; chưa NCC nào ghi, thấp hơn thì không). Bore cgm X2.5-G2 91,4 × 127 × 3 xi lanh = 2,50 L khớp dung tích tờ 2500 cc.
- `spec-norm` đọc đúng: "91,4 x 127 mm" → bore 91,4 / stroke 127; "6 in line" → 6 xi lanh; dung tích 4087 + cc → 4,087 L (`l_from_cc`).
- Đo top 30 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng bidhist 1.623 doc tải 08/12 00:21Z, mỗi cây dùng cn của nó, 995 lượt,
  0 lỗi; chạy lại lần 2 sau khi đổi sang `unitCell`: giống từng byte): `top` khác 3 lượt, `all` khác 20 lượt, `dropped` khác 9 lượt (24 lượt có gì đổi).
  11 dòng top đổi = 2 RA + 2 VÀO + 7 ĐỔI HẠNG; MỌI dòng giải thích ở `gp-cgm-cells-1.tsv`; các dòng đổi ngoài top ở `gp-cgm-cells-1-all.tsv` (36 dòng).
- Cơ chế (11 dòng): (a) IB2400517601 + IB2400617546 (630 kVA): GP810 A/H DP222LC nay có prime kVA 743 (tờ "743kVA") nên vào `all` điểm 121, lấy
  chỗ thứ ba của khoá DP222LC (genmac 210, ade-power 195) thay cgm 750DS 120 (vẫn trong `all`, không bị luật loại): 2 RA + 2 VÀO.
  (b) IB2600308125 (350 kVA): GP385 A/G (OC16 071A 02 81) 83 → 91 và GP440 A/G (…82) 69 → 77 vì dung tích 16,4 L đọc được (+8 / khoá dung tích như
  #1343): 7 dòng cgm / lister đổi hạng, điểm của chính chúng KHÔNG đổi.
- Ngoài top (`all` / `dropped`): GP385 / 440 / 450 / 505 A/G +8 điểm (dung tích; 15 lượt); GP810 A/H, GP810 A/MI, GP220 A/H-SV vào `all` hoặc bị luật HSMT loại
  (dung tích 21,927 L, 12 xi lanh, 4 xi lanh) vì có prime kVA: luật cũ áp trên số thật; GP385 A/G bị loại ở IB2400448320#1 (16,4 L > 8,8 L HSMT);
  cgm 150CU bị loại ở IB2300230061 ("xi lanh thẳng hàng, HSMT yêu cầu chữ V": đúng, 6BTAA5.9 là 6 thẳng hàng).
- Câu cần Khoa quyết: không có câu mới. Ghi nhận: 3 tờ OC16 071A 02 8x và GV222CA, 4M10G6D0/S là dung tích duy nhất (chưa NCC / tờ hãng nào đối chiếu);
  nếu Khoa muốn chặt hơn thì để trống 5 giá trị này (đề xuất: giữ, số đều khớp họ động cơ).

## Chi tiết
- Ô đọc thêm theo tờ: công suất n1034 (200kW / 224kW), n1046 (743kVA), n1053 (730kVA), n1167 (1345kVA), n1235 (33.6kW), n1242 (200 KVA); tần số n1091,
  n1130, n1172, n1187, n1232, n1250, n1256 (dòng "| PERFORMANCES DU GROUP | … | 50Hz | 60Hz" đứng trước dòng "GPxxxx A/x" trơ; bộ đọc cũ chọn
  "| MOTEUR | MOTOR | 50Hz | 60Hz" của phần động cơ nên không có PRP phía sau); bore n1038, n1039; cyl n1043, n1067.
- Luật tần số: tìm dòng theo ô đầu "PERFORMANCES DU GROUP", không còn đòi đứng sau dòng tên; dòng MOTEUR không là dòng tần số (test).
- Việc nằm ngoài phạm vi, không làm: GP750 A/MI; 24 tờ PSI khí; 3 tờ "4X"; DP158CC / DP158CD / DP086CB (chờ Khoa, như `gp-cgm-datasheet.md` mục 2d).
- Ghi nhận quy trình: bước sửa `catalog.js` ban đầu dùng một script Python chèn đoạn mã (trái luật Edit/Write của PHIEN-CON); kết quả đã soát bằng
  diff, test và đo; các sửa sau đều bằng Edit.
- Tệp tạm (regen, so NCC, chuẩn hoá thử, explain) ở scratchpad phiên, không commit. Không commit bidhist.
