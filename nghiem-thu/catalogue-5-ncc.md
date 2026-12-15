# catalogue-5-ncc — phần "chưa đọc" của pdf-dot-3a: genmac, tide, saonon, senci, bobig (15/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Chữ PDF của cả 5 NCC CÓ trên GitHub (nhánh tạm `pdf-dot-3/tai`, `pdf-dot-3/text/<ncc>/`): đọc được trên cloud, không phải tải lại. genmac.it bị proxy cloud chặn (403) → không xem được ảnh trang; chỉ đọc chữ.
- **PR nháp #1785** `catalogue-5-ncc/genmac` SHA 640b47e5 (base main d42f129f): catalogue "Industrial" 50 Hz (01-2026) + 60 Hz (1-2024), mục `pairs` mới của `catalog-text.mjs` (mỗi model hai dòng cố định). n5001 232 dòng + n5002 140 dòng → 371 bản ghi (LTP / PRP kVA, PRP / LTP kW + kVA ở 60 Hz, động cơ, RPM, xi lanh, kg). 97 bảng Tìm NCC n2003–2156 cùng URL bị thay (bản mới chứa trọn: cùng tổ máy + động cơ + tần số, mọi số cũ giống), 57 giữ. Trước: 145 bản ghi chỉ prime kVA, không có 60 Hz.
- **PR nháp #1789** `catalogue-5-ncc/tide` SHA 29123efd (base main d42f129f): selector 50 / 60 Hz v2603, mục `lead` mới (8 ô đầu của dòng đầu mỗi máy: PRP kW / kVA, ESP kW / kVA, động cơ, REG., BĐK DSE, model bộ mở). n5001 263 + n5002 184 dòng → 446 bản ghi (trước: 2). 29 bảng Tìm NCC n2001 / n2002 (chữ `-layout` LỆCH công suất một dòng) bị thay; 2 bản ghi cũ đều có bản mới chứa trọn.
- Kiểm cả hai PR: verify 0 lỗi; test suppliers 3.708–3.709 ca, 0 hỏng (genmac: 1 test cũ trỏ n2007 → n5001); `quality --check` không xấu đi; `tab-to-may-so` 0 lệch; spec-diff chỉ NCC của PR, 0 đổi, đảo vai 0 → 0; theo nội dung 0 số cũ mất / đổi; soát mọi bản ghi mới với chữ PDF bằng script riêng: genmac 371 / 371 (2.366 giá trị), tide 446 / 446 (3.122 giá trị), 0 lệch. CI #1785 (suppliers, server) xanh.
- Top 30 (do-gop, cùng tệp bidhist 990 gói / 1.129 lượt, main d42f129f ↔ nhánh), **0 dòng chưa giải thích** (mục 4): genmac **118 lượt đổi** (0 chỉ đổi chỗ) — 293 cặp cùng NCC + động cơ (dòng Tìm NCC cũ ra ↔ dòng catalogue vào), 13 dòng genmac mới vào (60 Hz, động cơ mới), 7 dòng genmac ra ở ranh, 25 dòng NCC khác ra / vào; tide **59 lượt đổi** — 81 dòng catalogue tide vào (trước tide chỉ có 2 bản ghi), 1 dòng tide cũ ra, 83 dòng NCC khác ra (50 cùng động cơ với dòng tide mới), 5 vào.
- Bộ đọc chặt, bỏ có liệt kê (`.tsv` loại `bo-dong-catalog`): genmac 267 dòng (ô dấu chấm hàng nghìn "1.125" / "1.098" ≈ 40 dòng ≥ 1000 kVA; model gãy hai ô "| EXPERT | G250VO |"; model dính số; dòng khí; ESE / MINICAGE bố cục khác; trang 60 Hz AIR COOLED chữ tiêu đề "| RP | PRP"); tide 138 dòng (133 ở trang 1–2 không có tiêu đề cột trong chữ).
- CHƯA ĐỌC (bàn giao mục 5): saonon (catalogue 2019 theo hãng EN / CN / RU + sách 2019; bảng 2023 đã có 78 bảng), senci (catalogue 2025 đã có 22 bảng; 3 tệp ảnh 0 chữ; tờ CM inverter), bobig (MKW485D là tờ ĐỘNG CƠ; BBDA825, BBG8.5GS), genmac Professional + 37 tờ lẻ 2018 / 60 Hz, tide trang 1–2 và bộ vỏ FC… / HC…. Dừng vì context (quy tắc 45 %).

**Câu cần Khoa quyết (kèm đề xuất; cũng ở `cau-hoi/catalogue-5-ncc.md`)**
1. genmac ô "1.125" / "1.098" (tiếng Ý, dấu chấm hàng nghìn) ≥ 1000 kVA: đọc 1125 bằng ngoại lệ tường minh cho 2 catalogue genmac (mỗi dòng liệt kê)? Đề xuất: có, PR riêng — hiện bỏ ≈ 40 dòng, 48 bảng Tìm NCC cũ giữ lại vì thế.
2. genmac cột "cm3" (chỉ đơn vị, không nhãn): đọc làm dung tích cc? Đề xuất: không (trang Baudouin in "1254" cho 6M21 12,54 L) — trừ khi ≥ 2 NCC khác ghi cùng số.
3. genmac 37 tờ lẻ theo hãng (2018 50 Hz + 60 Hz) và catalog Professional: đọc thêm model chưa có ở catalogue 2026 (`after`)? Đề xuất: không với tờ 2018 (bản cũ, số khác bản 2026: G10PO 1131 ↔ 1496 cm3); Professional chưa (máy xách tay, giá €).
4. tide trang 1–2 (133 dòng FENOVA SA / LP…) không có dòng tiêu đề cột trong chữ (tiêu đề là hình): đọc theo tiêu đề của trang 3 cùng tệp (cùng 8 ô đầu, mọi ô đúng dạng)? Đề xuất: có, ngoại lệ tường minh theo tệp + trang.
5. tide bộ vỏ FC… / HC… (dòng sau, cùng công suất / động cơ với bộ mở): thêm bản ghi tổ máy riêng? Đề xuất: chưa (ô dịch giữa các dòng; cần bộ đọc riêng).

## 1. Nguồn chữ
| NCC | tệp có chữ (tải / chữ) | đã có trước | xử lý |
|---|---|---|---|
| genmac | 80 / 69 | 154 bảng Tìm NCC n2003–2156 (URL CG50Hz-Industrial, chữ -layout, 1 bản ghi / bảng, chỉ prime kVA) | #1785: 2 catalogue Industrial |
| tide-power | 9 / 2 selector diesel (+ khí, đèn, bơm) | 29 bảng n2001 / n2002 (chữ -layout lệch dòng, 2 bản ghi) | #1789: 2 selector diesel |
| saonon | 58 / 38 | 78 bảng n2001+ (catalogue 2023 RU `20231220145229031`) | chưa |
| senci | 6 | 22 bảng n2001–2011 (catalogue 2025 `202504287584`) | chưa |
| bobig-power | 7 / 3 tờ một model | 151 bảng web | chưa |

## 2. genmac (#1785)
- Mỗi model: "| DUPLEX G10PO | 10 | 9 | 403A-11G1 | 1500" + "| diesel | 3 | 1131 | 100 | 50 | QFIA-G4500 | 1400 | 660 | 1360 | 358" (50 Hz: LTP kVA, PRP kVA, động cơ, RPM / nhiên liệu, xi lanh, cm3, l, h, tủ, L, W, H, kg); 60 Hz: "| DUPLEX GU17PO | 12 | 15 | 13 | 17 | 403A-15G1" (PRP kW, PRP kVA, LTP kW, LTP kVA, động cơ).
- Ghi: model, LTP / PRP, động cơ, RPM (50 Hz), xi lanh, kg. KHÔNG ghi: "cm3" (chỉ đơn vị), "l" / "h" ("Autonomy at 75% load h" bị `specKey` đọc thành `fuel75`), mã tủ GENMAC (bộ đọc chung sẽ coi là bộ điều khiển), kích thước (3 ô).
- Hãng: chú thích mã dưới trang ("| P | Motore PERKINS"), CHỈ khi chữ mã khớp mọi model của bảng; 33 bảng đều có hãng.
- Bảng cũ: 97 thay (loại `bang-cu-thay`), 48 giữ vì bộ đọc mới bỏ dòng của máy đó, 9 giữ vì không ra bản ghi mà `productLines` còn trỏ (loại `bang-cu-giu`). Không bản ghi cũ còn lại nào trùng tổ máy + động cơ + tần số với bản mới (test).

## 3. tide-power (#1789)
- 8 ô đầu: "| 200 | 250 | 220 | 275 | NT855-GA | 6L/TCW | DSE6120 | FB250-C | 430 | 53.4". Ghi model trước (bộ đọc lấy tổ máy từ ô đầu). BĐK DSE4520 / DSE6120 là bộ điều khiển thật (đọc như in).
- Chữ `-layout` (bảng cũ) lệch công suất MỘT dòng: "13 16 14 18" đứng cạnh SA427G1, trong `-table` là SA423G1 / FB16-SA (đúng số trong model) → bảng cũ thay hết.
- FB350X-C in hai lần (REG. TCA / TCW, cùng số) → một bản ghi.

## 4. Top 30
Đo trên cloud (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, bidhist tải 15/12 17:35 UTC lưu một tệp, ba lượt dùng chung): main d42f129f, genmac 640b47e5, tide 29123efd. So bằng `topcmp5.mjs` (xếp nguyên nhân mọi dòng vào / ra) + `pairup2.mjs` (ghép dòng cũ ↔ mới cùng NCC + động cơ trong một lượt). Danh sách đủ: `catalogue-5-ncc-top30-genmac.tsv` (630 dòng), `-tide.tsv` (169 dòng).
- **genmac** (118 / 1.129 lượt, 314 vào / 317 ra): 293 cặp cùng NCC + động cơ: dòng bảng Tìm NCC (chữ -layout, chỉ prime kVA) ra, dòng catalogue cùng máy vào (có khi bộ cách âm thay bộ mở cùng động cơ, vd. DUPLEX G13PO-E3 → INFINITY G13PS-E3 403D-15G). Không cặp: 13 dòng genmac mới vào — 60 Hz (DUPLEX GU14KO KDW1404 ×5, GU17PO 403A-15G1 ×2, GU24YO, GU25KO), 50 Hz động cơ chưa có dòng (DIAMOND G250PS 1206A-E70TAG3, STRONG G40YS 4TNV98T-GECS), dòng Tìm NCC giữ lại GAMMA G180JO (n2062); 7 dòng genmac ra ở ranh — DUPLEX G15YO 3TNV88-BGMF ×3 (bản đại diện đổi sang INFINITY G15YS cùng động cơ, xếp dưới 30), ALPHA G30JO / G40JO, EDIT G21BO, DUPLEX G13PO (bị dòng genmac mới đẩy trong cùng lượt); 10 dòng NCC khác cùng động cơ với bản ghi genmac mới đổi chỗ (tecnogen KDW1404 ra, aj-power 404D22G vào / ra, fg-wilson 404A22G1 ra, welland ↔ cgm-italia 4M06G10D0/S ×2, tecnogen / mase NEF45TM2A vào); 15 dòng NCC khác ở ranh (12 ra, 3 vào: wacker-neuson, ettes, elcos, hgi, kubota-japan, lance, tecnogen).
- **tide** (59 / 1.129 lượt, 86 vào / 84 ra): 81 dòng catalogue tide (FB… / PC…) vào; 1 dòng tide cũ ra (S38G7 "FB60Q/OPEN …", bảng tờ tech-expo n2005, bị dòng catalogue tide đẩy trong cùng lượt); 50 dòng NCC khác cùng động cơ với dòng tide mới ra (X13G2 26, 6BT5.9-G1 11, QSB5.9-G2 8, S16R2-PTAW2-E 6 …); 33 ra / 4 vào ở ranh (mecca 7, elitech 6, comappower 6, longkai 5, haitai 5 …); 1 vào cùng động cơ.

## 5. Bàn giao phần chưa đọc
- **saonon** (`pdf-dot-3/text/saonon/`): tờ series 2019 theo hãng, mỗi bảng có 3 bản EN / CN / RU cùng số ("SAONON DIESEL GENSET 50Hz POWERED BY PERKINS" `20190627035137518`, CUMMINS `…035242674`, IMPORTED CUMMINS `…034437862`, MITSUBISHI `…035317330`, YUCHAI `…042228893`, 60 Hz PERKINS `…043645877`, 60 Hz CUMMINS `…043534034`, SILENT CANOPY `…042612455`) → đọc bản EN, so bản CN / RU làm kiểm chéo; sách "GENSETS" 2019 EN `20190627022519174` (79 k ký tự) / CN `2019062712276627`. So với 78 bảng 2023 trước khi thêm. Tệp 0 ký tự: ảnh (OCR).
- **senci**: `202504287584` (catalogue 2025, 23 trang, đã có 22 bảng n2001–2011 — kiểm bảng cũ đọc đúng cột chưa); `202504281971` / `202504281374` / `202409297599` 0 ký tự (ảnh); `202505072929` / `202505074322` tờ inverter CM (3–10 kW, xăng / diesel nhỏ).
- **bobig-power**: `CATALOGUE MKW485D` là tờ ĐỘNG CƠ (Type MKW485D, 1.6 L, 87x91, 13 / 14.3 kW) — vai NCC là genset_oem, cần quyết bảng động cơ của chính NCC; `Catalogue_BOBIG_BBDA825_FullSpec_EN(1)` (14 k ký tự, tờ tổ máy đủ phần), `CATALOGUE GENSET BBG8.5GS` (7,6 k, máy xăng nhỏ). Hai tệp 0 ký tự (catalogue 2024, MKW-50BBG).
- **genmac** còn: catalog Professional 50 / 60 Hz (giá €, model in SAU dòng số), 37 tờ lẻ 2018 / 60 Hz (câu 3), ≈ 40 dòng dấu chấm nghìn (câu 1), dòng model gãy hai ô (12 Volvo 50 Hz, Scania / Cummins 60 Hz).
- **tide** còn: trang 1–2 (câu 4), bộ vỏ FC / HC (câu 5), selector khí `Selector-Sheets-Gas-Gensets-V2507` (đã có n2003).
- Script tạm (không commit nhánh mã): `nghiem-thu/catalogue-5-ncc-script/` (recs, oldcov, cdiff, gmcheck, tdcheck, gmrm, rmmap, ctlline, gmtsv, tdtsv).
