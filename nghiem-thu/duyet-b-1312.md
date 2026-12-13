# duyet-b-1312 — việc dữ liệu NCC Khoa duyệt 13/12/2026 (PR 1 nhiên liệu, PR 2 hai tờ một bản, #1628 sửa + T / L / Z)
Danh sách đủ ở `duyet-b-1312.tsv`. Không merge gì. Top 30 = `do-gop` tuần tự, cùng bidhist tải 13/12 11:37Z (990 gói, 1.129 lượt).
PR 1 #1641 `data/nhien-lieu-khi-xang` đầu `a52b2903` (phần PR `471a0e87`), CI xanh:
  - Winco 15 tờ Honda GX / iGX / Vanguard → xăng mức K (`WINCO_GASOLINE`, số tờ + dòng ENGINE BRAND / MODEL nguyên văn). Giữ: tờ khí
    Vanguard n1035 / n1036, Kohler KD440 diesel. Để trống (tờ không ghi): CRX1000 n1080, Baudouin DR600B4 n1030, PTO n1045–1053.
  - `FUEL_PAGES` part genset (+ `title`): liyu n101–104, stemac n101, sevenpower n106, haut n102 khí; grupel GR6500 / GR12000 xăng.
  - spec-diff `9a3b3fed` ↔ `471a0e87`: 0 đổi / 0 mất / 0 thêm; chỉ `fuel` đổi 91 bản ghi. Top 30: **1.128 / 1.129 lượt y hệt**
    (top 30 lẫn `all`); 1 lượt IB2300027073#1 mất dòng `winco|GX160` (hạng 1) vì nhiên liệu — dòng đích còn ở nhánh: 0.
PR 2 #1645 `data/hai-to-mot-ban` đầu `2a3691a1` (phần (a) `0a5f7b4f` + P1250P5 `4cc79478` + gộp main `28c4501e`):
  - `sameTextPick`: tờ cùng model + động cơ chữ giống hệt → nạp một. 13 tờ: powerzoo 6, superwatt 5, agg P50D5, landtop LTP47R;
    + P1250P5 (Khoa chốt 13/12, `SAME_TEXT_IGNORE` đúng 2 dòng chân trang, giữ bản không chân trang n1755). Không nạp (chữ khác): sanq
    SQC95 (governor), kaihua 2 / landtop 4 cặp. Taihai ~50 tờ của Kaihua: không nạp, chỉ ghi chú CLAUDE.md.
  - spec-diff main ↔ `2a3691a1`: 0 đổi / 0 mất / 15 thêm (14 tờ, 4 NCC); đảo vai 0. Top 30 `9a3b3fed` ↔ `0a5f7b4f`: **6 / 1.129 lượt
    đổi, mọi dòng giải thích được** (dòng tờ mới 4, chung động cơ QSK60-G13 / G21 với tờ mới 6, đẩy / chọn lại cùng điểm 8);
    IB2400427929#3: dòng web powerzoo Y49P6 bị loại vì tờ Y49P6 cho 4TNV98CT-GGE 3,319 L < 4,2 L HSMT (đúng). P1250P5: đang đo.
  - test suppliers 3.167: 3.165 đạt, 0 hỏng; verify 0 lỗi; quality đạt; tab-to-may-so 0 lệch. (b) fdk: #1619 còn mở → chưa làm.
#1628 `pdf-dot-1a/westinpower-2` đầu `8291ce96`, CI xanh (giao thêm của điều phối 13/12):
  - `6ab44b1d`: regex hình học `sheetGates` nhận "152mm×180 mm"; quét MỌI NCC `parts`: chỉ westinpower đổi (119 / 120 tờ đạt);
    n1022 TY1375Z chỉ bỏ ô bore (`SHEET_BORE_ONLY`, 4 NCC khác 200×210). spec-diff: đúng 1 giá trị bỏ.
  - `51036cfe`: T → L → Z: 49 nhóm, bỏ 85 bảng (71 tờ mới, 14 bảng cũ); theo nội dung 486 bản ghi giữ y, 156 mất (đều của bảng bỏ),
    0 thêm / đổi. easYgen-1800 (`controllers[]`, chỉ nguồn n1032 TMC2000Z) bỏ theo tờ. 4 nhóm TP550 / TP1100S / TP385S / TX1500S
    giữ bản T là bảng tờ cũ (Khoa chốt giữ luật). `8291ce96`: test dropspec-2 (tờ n1064 TP880L đã bỏ; ngoại lệ tốc độ giữ trong danh sách).
  - Top 30: regex + bore n1022 (`e172c44d` ↔ `6ab44b1d`): **0 / 1.129 lượt đổi** (top 30 lẫn `all`). T / L / Z (`6ab44b1d` ↔ cây
    tạm `6ab44b1d` + diff `184c04f2..51036cfe`, dữ liệu y `51036cfe`): **227 lượt đổi, 0 dòng chưa giải thích** — RA 308 dòng westinpower
    bản L / Z (+ 8 NCC khác chung khoá), VÀO 267 dòng NCC khác chung động cơ / đầu phát + 9 dòng westinpower, 150 đẩy / chọn lại cùng điểm.
CÂU CẦN KHOA QUYẾT: không còn (P1250P5 và 4 nhóm T → L → Z đã chốt 13/12/2026).
Bị chặn: `send_message` về phiên điều phối bị từ chối (phiên cloud không nhắn được vào phiên trên máy Khoa); báo qua tệp trạng thái.




## PR 1 — chi tiết
- Mã: `web/catalog.js` (`WINCO_GASOLINE`, `wincoGasoline`; `FUEL_PAGES` 8 mục mới part genset; `fuelPage` nhận `title`; `gensetSheets.rec`
  gọi `fuelPage`). Test: `winco-sheets.test.mjs` (ca nhiên liệu viết lại theo danh sách: 15 tờ xăng, tờ khí / Kohler giữ, CRX / Baudouin /
  PTO trống), `ncc-0-model-tiep.test.mjs` (ca mới: số bản ghi từng NCC, căn cứ đọc lại từ tệp nguồn, đổi tên trang thì hết hiệu lực).
- Căn cứ (b): liyu tiêu đề cột "天然气应用 / 石油伴生气应用 / 沼气应用…" (B); stemac trang `GruposGeradoresGas.aspx`, "Geradores à Gás",
  cột "*Cons Nm3/h" (T); sevenpower tên trang "Natural Gas Generator", dòng "| | fuel | — | NG" (B); haut tên trang "500kW natural gas
  generators 625kVA biogas generator" (T); grupel tên trang "Portable Gasoline Generator GR6500 / GR12000 | Grupel" (T).
- 15 tờ Winco xăng: n1063 DP3000HR GX160; 1064 DP7500HE GX390RT2X VCT2; 1067 / 1068 / 1069 WL12000HE GX630; 1070 WL16000HE iGX800;
  1065 DP14000VE Vanguard 3864; 1071 WL19000VE Vanguard 61G2; 1072 / 1073 WL22000VE Vanguard 6134; 1074 / 1075 WL25000VE (hãng
  VANGUARD, ô "61"); 1077 EC19000VE Vanguard 61; 1078 EC22000VE Vanguard 6134; 1079 EC25000VE Vanguard 61G2. 42 bản ghi.
- Kiểm: verify 438 bản ghi 0 lỗi; `quality --check` đạt; `tab-to-may-so` 0 lệch cả 10 mục; test suppliers 3.133: 3.131 đạt, 0 hỏng,
  2 bỏ qua; web node 313 / 313; Playwright 394 đạt + 5 hỏng (tải tệp / pdf.js) — gốc `9a3b3fed` hỏng ĐÚNG 5 ca đó trong container.
- Bẫy: lỡ dùng heredoc một lần để nối test (nội dung đúng, đã chạy test); gộp main xung đột `suppliers/CLAUDE.md` (dòng Winco).

## PR 2 — chi tiết
- Chạy lại `sheet-datasheets` trên chữ của nhánh tải cho MỌI NCC đã nạp PDF (powerzoo / sanq / superwatt / agg / hosem: `pdf-dot-1b/tai`;
  kaihua / pauway / voltgent: `pdf-dot-1/tai` và `tai-1a`, cùng kết quả; landtop: `tai-1a`, thư mục chữ dựng theo `_index.tsv`), rồi
  CHỈ giữ tờ do luật mới nhận (`keepdup`): lượt chạy lại bằng mã hôm nay nhận thêm agg +547, landtop +48, hosem +36, superwatt +35,
  sanq +2 tờ do luật đổi sau lần nạp — KHÔNG lấy (ngoài phạm vi). Mọi tờ cũ giữ y (so `datasheets/*.json` theo URL: 0 đổi chữ / số).
- Cặp nạp: powerzoo Y34P6, Y49P6, Y40P6, P13P5, C320P6, YC3000P5 (n1749–1754; hai host CDN micyjz), P1250P5 (n1755); superwatt SY688,
  SY2750, SCM30X, SC2500 ×2 (QSK60-G21 / -G13); agg P50D5; landtop LTP47R. Kiểm tên tệp chữ không trùng (không có hai URL đọc chung tệp).
- Top 30 dòng đổi từng dòng: tệp .tsv phần `pr2-top30`.
