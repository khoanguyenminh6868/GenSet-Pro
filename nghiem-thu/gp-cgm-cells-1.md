# gp-cgm-cells-1 — PHẦN 2 (điều phối 08/12/2026, cùng PR #1355; đầu 189ac914, đã gộp origin/main 1c81434e)
KHOA CHỐT Q1 / Q2 (08/12/2026) — đã áp
- Q1 GP280 A/S tờ n1103 "DC09 072A 02 11": đuôi là mã cấu hình của DC09 072A của tờ Scania (`sources/scania-engines/2003.md`, 5 xi lanh) → GIỮ 5 xi lanh (bỏ dropspec cyl).
- Q2 cgm 600B tờ n1061 "6M33G660/5": tờ họ 6M33 (`baudouin/1012.md`, `116.md`) ghi 6 xi lanh cho cả họ → GIỮ 6 (bỏ dropspec cyl).
- Còn bỏ xi lanh (không có tờ hãng ghi đúng mã): 17 giá trị (bảng tổng 8 + tờ riêng 9: GP220 / 250 / 440 / 505 / 610 / 630 / 700 A/H, GP2800 A/M, GP560 A/S); dung tích bỏ 4 (DP086CB, DP158CC ×2, DP158CD).
  800B giữ 12 (L1, `baudouin/1015.md`).
- Số liệu: spec-diff (origin/main 1c81434e ↔ nhánh) 79 bản ghi đổi (cyl bỏ 17, disp bỏ 4, disp thêm 9, cyl thêm 2, bore thêm 2, freq 7, model 25, power 26), 0 mất, 0 thêm, đảo vai 0 → 0;
  verify 436 hồ sơ 0 lỗi; test 2.651 (2.649 qua, 2 bỏ qua); quality --check không xấu đi.
- Top 30 đo lại (gốc origin/main 1c81434e, cùng bidhist, 995 lượt, 0 lỗi, mỗi cây cn/ của nó): 29 lượt top, 76 `all`, 56 `dropped`; 145 dòng (39 RA + 37 VÀO + 69 ĐỔI HẠNG),
  63 mã động cơ đổi / 58 dịch hạng / 18 dòng gp-cgm đổi số / 6 NCC khác (`gp-cgm-cells-1.tsv`). Áp Q1 / Q2 KHÔNG đổi lượt nào so với bản đo trước (so từng lượt: 0 khác).

SỬA SAU SOÁT (`soat-1349-1355.md`, đã áp trước đó)
- L1: báo cáo cũ "không mã nào trong 58 dòng có tờ hãng trong cn/" SAI. Rà lại 58 dòng + 3 mã Hyundai theo ĐÚNG MÃ trên mọi `sources/<hãng>/` của 56 NCC engine_maker:
  `12M26G900/5` có ở `sources/baudouin/1015.md` ("| N° of Cylinders | 12", 31,8 L) và `119.md` → cgm 800B n1066 GIỮ 12 xi lanh. Các mã còn lại: Hyundai DP… chỉ ở dòng liệt kê menu của
  `hd-hyundai-infracore/2001–2013`; `S16R2-PTAW2-E` chỉ ở `mhiet/101.md` (NCC tổ máy, không ghi xi lanh); KDI2504TM40, 4TNV98T, F36ETVP03.A85, 4006-23TA2A, QSG12-G2, QSX15-G8,
  QSK50-G4, 4M11G90/5, DC13 072A 02 14: 0 tờ hãng; Perkins 1706A-E93TAG1 / TAG2, 2206A-E13TAG2: chỉ công suất.
- Câu "mỗi lượt đổi đều có ≥ 1 dòng gp / cgm đổi trong `all`" SAI cho 5 lượt (IB2400275648, IB2400482562, IB2500261097, IB2500472394, IB2500512614): ở đó đổi do dữ liệu của khoá
  (genmac KDI2504TM30 −8 điểm vì dòng bảng tổng green-power rời khoá KDI 2504TM-30; aosif DP158CC bị luật 8 xi lanh loại vì số 10 xi lanh của green-power đã bỏ).

TÓM TẮT PHẦN 2 (từ lần báo trước)
- (a) DP158CC / DP158CD / DP086CB: dropspec xi lanh + dung tích của tờ và của dòng bảng tổng cùng tổ máy; không fixspec.
- (b) 58 / 58 dòng đã xử lý, từng dòng ở `gp-cgm-cells-1-58dong.tsv`: mã động cơ theo tờ riêng 25 dòng; xi lanh / dung tích lệch mà không có tờ hãng ghi đúng mã → trống cả hai bên;
  công suất theo tờ riêng 24 số (khối `GP_CGM_TONG` + act `setmodel`, `suppliers/gp-cgm-tong.test.mjs`).
- Cần Khoa lưu ý: theo "mã động cơ theo tờ riêng", cgm 750P thành 4006-23TA2A, 1500CU thành QSK50-G4, 600B / 680B thành 6M33G… (bảng tổng ghi 6M31G…): đúng chữ tờ.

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
