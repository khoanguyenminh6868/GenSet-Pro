# ncc-0-model-tiep — Việc 1 bộ đọc tổ máy không mã động cơ + Việc 2 cào lại nhóm b (Khoa duyệt 13/12/2026)
Nền: nghiem-thu/45-ncc-0-model.md (#1539 đã merge). Gốc đo = origin/main 8d4f928b. Không merge gì. Danh sách đủ: `ncc-0-model-tiep.tsv`.
KẾT LUẬN: Việc 1 đọc 8 / 11 NCC → 287 dòng tổ máy (131 model), 0 bản ghi cũ đổi, Gợi ý không đổi; 3 NCC không đọc có lý do.
  Việc 2 cào lại 7 / 8 NCC trên Actions (0 × 401 / 403 / 429 / CAPTCHA): 3 NCC có thêm dữ liệu (+377 bản ghi), 4 NCC cào lại
  không thêm bảng (2 do bộ thu thập bảng `tablesOf`, 2 trang sản phẩm 0 bảng → trình duyệt máy Khoa); atlas-copco cào được nhưng
  KHÔNG lấy (bảng mới là máy nén / sản phẩm khác, 3 bản ghi động cơ của máy nén).
PR NHÁP (CI xanh, không merge):
  #1562 Việc 1 (claude/ncc-0-model-tiep-bo-doc, d6f83b5c0d0b653668c2638b5e46426d41dbbf9a, đã gộp main + đổi tên gsSheetLabels): `GENSET_SHEETS` + 2 bố cục dòng, test.
  #1563 Việc 2 (claude/ncc-0-model-tiep-cao-1, bd570bd9f6574b35a82225cc3d76e997271fb720): haitai +368 bản ghi, leton +8, owell +1.
ẢNH HƯỞNG (nêu trước khi viết, đã đo đúng như vậy):
  - Tab Tổ máy: bản ghi `gensetsOf` không có bản ghi động cơ nào trên cùng dòng → model mới chỉ có dòng "không mã động cơ", khoá
    `<model>` (không tách, KHÔNG có khoá "@-"); "@-" chỉ xuất hiện khi CÙNG model có dòng có mã động cơ, ở đây 0. Cột động cơ trống,
    hãng động cơ theo tiêu đề cột / tên trang (như việc C). Đo: 47.415 → 47.546 dòng, 47.415 y hệt từng trường, +131, 0 đổi / mất.
  - Gợi ý: config-bot không đọc `build().gensets` → dòng không động cơ KHÔNG vào ứng viên (không thể lọt "như đủ điều kiện").
    Đo top 30 (do-gop, 1.126 lượt, cùng bidhist tải 12/12 22:57Z): 1.126 / 1.126 y hệt từng dòng và thứ tự.
  - Bản chuẩn: phần "Genset rows" của spec-standard đọc `built.gensets` → doc `genset:<NCC>` có thêm model (công suất, tần số,
    model); `tab-to-may-so` 0 lệch mọi loại (47.546 model). Không có trường động cơ / đầu phát cho các model này.
ĐO VIỆC 1 (#1562): spec-diff `--gate` bản ghi `fromSupplier` 72.253 → 72.253 (0 đổi), `gensetsOf` 1.700 → 1.987 (0 đổi, 0 mất, 287 thêm,
  chỉ 8 NCC); đảo vai 0 → 0; tự kiểm 0; chuẩn hoá 0; danh mục động cơ / đầu phát / BĐK y hệt (so JSON); verify 0 lỗi; quality đạt;
  test suppliers 2.929 qua / 0 hỏng (1 ca `catalog-c.test` khoá danh sách việc C, đã sửa); soát máy MỌI dòng mới: tên có trong bảng
  hoặc trên dòng thân của tệp nguồn, mọi số công suất là chữ của chính bảng (test `ncc-0-model-tiep.test.mjs`).
ĐO VIỆC 2 (#1563): so MỌI bản ghi theo URL + vai + tổ máy + model: 0 đổi, 0 mất, 377 thêm (3 NCC trước đó 0 bản ghi); soát máy 377 /
  377: 0 lỗi (2 dòng HTG-250GF standby 275 kW / 300 kVA là chữ nguồn, giữ); spec-diff 72.253 → 72.630, 0 đổi, đảo vai 0 → 0, tự kiểm 0;
  tab 47.415 → 47.692 (+277; 3 dòng NCC khác đổi hãng / đầu phát hiện, lý do ở .tsv); tab-to-may-so 0 lệch; verify 0; quality đạt;
  test 2.919 / 0 hỏng. Top 30: 804 lượt y hệt, 322 đổi tập, CẢ 322 có dòng mới của PR vào (363 dòng: haitai 361, leton / owell 2);
  dòng NCC khác ra 422: 281 chung khoá động cơ / đầu phát với bản ghi mới, 141 bị dòng mới vượt điểm; 59 dòng NCC khác vào lại
  (7 chung khoá, 52 chia chỗ theo hãng / NCC sau khi dòng khác ra). Mọi dòng ở .tsv mục "viec2-top30".
CÂU CẦN KHOA QUYẾT (đề xuất):
  Q1. Nhiên liệu tổ máy khí / xăng của Việc 1 (liyu, stemac, sevenpower, haut n102 khí; grupel GR6500 / GR12000 xăng): chưa ghi
      (`FUEL_PAGES` phần genset là danh sách tường minh). Đề xuất: thêm mục FUEL_PAGES theo chữ của chính bảng / tên trang, PR riêng.
  Q2. owell 29 tờ "MODEL | OW16000SE" và kerui bảng cột 1000GF-Z: đọc bằng GENSET_SHEETS (cùng cách Việc 1)? Đề xuất: có, PR riêng.
  Q3. molong / kerui: chữ trang có model + mã động cơ nhưng `tablesOf` chỉ giữ một phần → sửa bộ thu thập bảng (đụng mọi NCC, đo riêng)?
      Đề xuất: để việc riêng có đo.
  Q4. calsion / bertoli: trang sản phẩm 0 bảng; thử bằng trình duyệt trên máy Khoa (không lách ở cloud). Đề xuất: có.

## Việc 1 — cách đọc (web/catalog.js, danh sách tường minh, không nới luật chung)
- `GENSET_SHEETS`: NCC + n + mẫu dòng đầu của bảng (`first`); nguồn cào lại đổi dòng đầu → note "đổi tiêu đề", không đọc.
  Tên: ô sau nhãn (haut "Genset"), nhóm 1 của tiêu đề trang (dianbida "DD-16-…", kaichen "…ECP3500E-…", grupel "GR3000"; test đòi tên
  có trên một dòng thân của tệp nguồn: "型号：DD-16", "产品型号： ECP3500E", "Portable Generator GR3000 – 3kW"), ô của một dòng cố định
  (sevenpower n106). Mức: dòng ĐẦU khớp nhãn (dianbida: cặp sau là của 柴油机 — test đối chiếu phần "柴油发电机组 - 基本参数" của tệp nguồn);
  haut dừng ở "Engine Item No." (n2002 cùng bảng có "Prime Power (KW) 460" của động cơ). Không số nào từ tiêu đề trang.
- `columns` (liyu): dòng tiêu đề 2 = model từng cột, tiêu đề 1 "天然气应用 50Hz" = Hz của cột, "发电功率 … | kW" = rated.
- GENSET_TABLES: `na` (stemac "NA" = không số; COP = rated như quy ước), `level` (mtu: ô 1 "Prime power…" / "Standby power" /
  "Data center continuous power").
- Kiểm chung như bảng dòng: fitPair, kW ≤ kVA, prime / rated ≤ standby (grupel GR12000 prime 15 kVA > standby 13,8 → để trống);
  hai số dưới nhãn một đơn vị ("| 额定功率[KW] | 5.0/6.3" kaichen) không thành mức.
- Bản ghi không có `line` (tab Tổ máy hiện cả tờ làm dòng nguyên văn), không có bản ghi động cơ / đầu phát.
- Bẫy (ghi web/CLAUDE.md): cùng tên ở nhiều trang gộp một model theo `gensetKeyOf` (haut HT-400 ×7, dianbida DD-50 ×8 với hãng động cơ
  khác nhau theo tiêu đề); `spec-diff` khoá tổ máy nay thêm `column` (trước gộp 38 bản ghi liyu thành 5).

| NCC | đọc | dòng | model | không đọc / còn thiếu |
|---|---|--:|--:|---|
| haut-power | có | 67 | 25 | Hz "50/60" không cho số; bảng động cơ cùng trang không đọc (brief) |
| dianbida | có | 51 | 15 | n126 / n150 tiêu đề không "DD-…" |
| kaichen-genset-jiangsu | có | 6 | 6 | 4 tờ chỉ tên + 50 Hz (ô "5.0/6.3") |
| grupel | một phần | 4 | 4 | n108 / n111 / n114 / n117 không tên tổ máy |
| sevenpower-chengdu | n106 | 1 | 1 | 38 trang: "model SP22AW" là đầu phát |
| liyu-power | có | 38 | 38 | — |
| stemac | b3 | 7 | 7 | b1 / b2 không model |
| mtu-rolls-royce | có | 113 | 35 | không Hz |
| itc-power | KHÔNG | 0 | 0 | công suất dạng khoảng "6-6.5 KW / 7.5-8.1 KVA", không mức |
| generac | KHÔNG | 0 | 0 | mọi trang cùng câu mẫu "Prime Power Range: 540 kW Prime" |
| wagna-power | KHÔNG | 0 | 0 | trang trộn 2–4 sản phẩm, prime > standby |

## Việc 2 — lượt cào
Nhánh thử `thu-cao/ncc0-g1..g4` (= main + `DEBUG: '1'`, không PR; cần xoá tay), `workflow_dispatch` render=false, ≤ 4 lượt cùng lúc:
g1 atlas-copco-power (49036291130), g2 molong / kerui / haitai (49036293076), g3 owell / calsion (49036294744), g4 leton / bertoli
(49036296431). Lấy bản cào: script tạm (không commit) giữ số n theo `urlKey` của trang 101+ ở main, trang mới số sau số lớn nhất, xếp
specs/ theo n, trang mà lượt cào đã xoá tệp vì bảng trùng → lấy lại tệp cũ khi mọi dòng có nguyên văn (leton 108 / 109 / 117), rồi
`merge-specs <id>`; NCC không thêm bản ghi không đưa vào PR (giữ bản cũ). Số từng NCC ở .tsv mục "viec2-ncc".
- haitai: 12 trang, 323 dòng; 140 bản ghi nhiên liệu khí (trang LNG / biogas / LPG, mức T); trang diesel không ghi (Gợi ý coi diesel).
- molong: trang đọc lại, chữ trang có "Model No. : MLC250", "| Engine: | Cummins Diesel NT855-GA" nhưng bảng lưu vẫn 5 dòng công suất.
- kerui: tệp nguồn có 3 khối (600GF-N, 1000GF-Z / 1000GF9-Z, 1500GF-Z) + khối 发动机参数; bảng lưu chỉ một khối, không dòng động cơ.
- calsion: 23 trang product-detail đọc, 0 bảng; host bị mạng môi trường cloud chặn nên không xem được HTML (không xin mở).
- bertoli: trang sản phẩm theo kVA đọc, 0 bảng.
- atlas-copco (lượt riêng): 1.766 trang đọc, 59 có bảng, 868 dòng, hết 90 phút còn 1.627 link (site hãng đa sản phẩm). Bảng mới: QAS /
  QAS+ (model theo cột, không mã động cơ), còn lại máy nén, máy tạo nitơ, bộ sạc, két làm mát, bản FR / PT. Đã dựng thử (giữ số n,
  merge-specs, verify 0): chỉ +3 bản ghi = động cơ Kubota D722 / D902 của "The utility range" (U 75 / U 110, trang
  `…/mobile-air-compressors/…`) — MÁY NÉN, lọt `OTHER` của merge-specs vì chỉ xét tên bảng. Không lấy, không PR; QES n101 vẫn mất dòng
  model như bản cũ. Đề xuất: cào bằng `--urls` các trang tổ máy QES / QAS / QAS+ rồi đọc bảng cột như Việc 1. Bẫy ghi suppliers/CLAUDE.md (#1563).

## Top 30 Việc 2 — cách phân loại
Dòng NCC khác ra / vào được xếp: chung khoá động cơ / đầu phát với một bản ghi mới (fact, phiếu số đông, hãng của khoá đổi: vd
16M33D1280NG10 Weichai → Baudouin do dòng bảng owell n129; 490D thêm hãng Ricardo do haitai n106), hoặc bị dòng mới vượt điểm, hoặc
vào lại khi dòng khác ra (trần mỗi hãng / NCC). Không lượt nào đổi mà không có dòng mới của PR.
