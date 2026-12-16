# genmac-tiep — chấm nghìn, cột cm3, xi lanh lệch của catalogue genmac "Industrial" (16/12/2026)
- **PR nháp #1798** `genmac-tiep/a`, đầu nhánh **3d47635e** (base main b56bf40e). CI xanh trên 3d47635e (suppliers, web, server, spec-diff, to-may-loc, khong-cat-chu). Không merge.
- (a) **Chấm hàng nghìn**: `GM_THOUSANDS` (catalog-text.mjs) liệt kê nguyên văn 40 dòng (50 Hz 28, 60 Hz 12) ≥ 1000 kVA; đọc **39** (GU13011CO bỏ: số trong tên ≠ công suất). n5001 232 → 260 dòng, n5002 140 → 151. Chỉ bỏ dấu chấm, tách ô gộp hai số, nối model gãy hai ô, thêm ô "n.a." dòng dưới; test kiểm từng mục ra đúng dòng ghi từ chữ PDF.
- **Thay nốt 17 bảng Tìm NCC cũ** (không phải 48): 8 bảng bản mới chứa trọn + 9 bảng không ra bản ghi mà `productLines` trỏ (prime của productLines = PRP của dòng catalogue). **40 bảng cũ còn giữ KHÔNG phải máy chấm nghìn**: dòng catalogue bị bỏ vì lý do khác (dòng gộp "1500 diesel" 13–14 ô: 25; model gãy hai ô "EXPERT | G250VO": 12; ô "8,6" phẩy ở cột h: 2; "G11KS-M5 12" model dính số: 1) → câu C1.
- (b) **Cột cm3**: KHÔNG có quy luật theo trang (mục 2). Đọc theo danh sách tường minh `COLUMN_SPECS` genmac `only` = **139 cặp "động cơ:ô"** (n5001 85, n5002 54) → **280 bản ghi** có dung tích (nhãn "cm3", spec-norm `l_from_cc`, 280 / 280 ra L đúng ô / 1000). **72 cặp không đọc** (lý do từng cặp ở `.tsv`).
- (d) **Xi lanh**: có căn cứ tờ hãng ĐÚNG MÃ cho cả 4 ca → `GENMAC_CYL_DROP` bỏ 6 ô: 3029HFU20 "4" ×2 (tờ John Deere 3 xi lanh), 4045HFU20 "6" ×2 (tờ JD 4), KDI2504M "3" ×1 (tờ Kohler rehlko 1001: 4 xi lanh 2482 cm3; "3 | 1861" là KDI 1903 M), 4M10G4D0/S "6" ×1 (tờ Baudouin 1008: 4). Mỗi động cơ còn một số xi lanh = tờ hãng.
- (e) `suppliers/CLAUDE.md` mục genmac: LTP → standby, PRP → prime (Khoa giữ), luật (a) (b) (d), tờ lẻ 2018 / Professional không đọc.
- Đo (tự chạy): verify 0 lỗi; test suppliers 3.761 ca 0 hỏng (c9f22543; 3d47635e chạy lại `catalogue-genmac` 6 / 6); `quality --check` không chỉ số nào xấu; `tab-to-may-so` 0 lệch mọi mục; so theo NỘI DUNG mọi bản ghi `fromSupplier` của 439 NCC main ↔ nhánh: **chỉ genmac**, 39 thêm, 8 mất (bảng cũ, bản mới cùng số), +dung tích 258 khoá, −xi lanh 6, 0 khác; 3d47635e ↔ c9f22543: 0 khác (9 bảng bỏ không ra bản ghi).
- spec-diff (ghép theo VỊ TRÍ): 146 đổi / 273 mất / 304 thêm / "fuel đổi 26" đều là giả do số "khối N" đánh lại + ô cm3 thêm vào dòng; đảo vai 0 → 0.
- Bản chuẩn (spec-standard --out main ↔ nhánh): 133 / 11.736 doc đổi = 132 doc động cơ có máy genmac (genmac vào `ids` của giá trị sẵn có; 20 giá trị dung tích mới, phần lớn chỉ khác độ làm tròn: 4.09 ↔ 4.087, 1.86 ↔ 1.861; động cơ trước không có dung tích nay có: JD 3029 / 4045 / 6068, NEF45TE1P / TE2P, NEF67TE1PV / TE3PV / TE8P, CURSOR87TE1PV, CURSOR13TE7W, KDI2504TM; xi lanh bỏ 4 giá trị sai) + doc tổ máy genmac (416 → 447 model: 31 mới; 8 model bảng cũ thêm standby / tốc độ / kg). Đổi `web/catalog.js` → **sau merge phải đăng lại bản chuẩn** (dấu `readers`).
- Top 30: xem mục 4 (TOP30_TOM_TAT).
- Câu hỏi: `cau-hoi/genmac-tiep.md` (C1 40 bảng cũ còn lại; C2 dòng PYREX G141BS nghi in nhầm động cơ; C3 S8000 AM1 4 ↔ tờ FPT 3 xi lanh; C4 mức chặt của luật cm3), đều không chặn.
- Bẫy mới (ghi ở `suppliers/CLAUDE.md`): thêm dòng vào khối đổi số "khối N" của mọi bảng sau (dòng "n.a." từng cắt khối); chạy lại `catalog-text.mjs` ghi câu trích một dòng → đặt lại mọi dòng bảng; do-gop: lượt `--save-bidhist` không chạy tiếp được bằng `--bidhist` (container khởi động lại giữa chừng → lượt main chạy lại từ đầu).
- Danh sách đủ: `nghiem-thu/genmac-tiep.tsv` (314 dòng: cham-nghin 40, cm3 211, xi-lanh 6, bang-cu-thay 17, bang-cu-giu 40). Top 30 từng dòng: `nghiem-thu/genmac-tiep-top30.tsv`.
- Script tạm (không commit nhánh mã): `nghiem-thu/genmac-tiep-script/` (gen-t, judge, chk, cdiff, stddiff, mktsv, topcmp, gmrm/oldcov của catalogue-5-ncc).
- Soát: tự viết mọi script so (không dùng script của tác giả #1785 ngoài gmrm / oldcov để xoá bảng cũ, kết quả kiểm lại bằng cdiff). Chưa có phiên soát độc lập.
-
-
-
-

## 1. (a) Dòng chấm hàng nghìn
- 50 Hz: Perkins ZEUS / EXTREME G1000–G2250P (12), Cummins ZEUS / EXTREME G1010C / G1250C (4; ZEUS là dòng gộp "1500 diesel"), Baudouin ZEUS G1000–G2500BO + PLATINUM / EXTREME G1000–G1500BS (11; G1700BO / G2500BO có dòng "n.a." ngay dưới), Doosan EXPERT G900DSO (1, dòng gộp).
- 60 Hz: ZEUS / EXTREME (R)GU1101–1601P (6; "1.002 1.253" ô gộp PRP kW + kVA, tỉ số 0,8), Cummins ZEUS / EXTREME GU1001–1601C (6; model gãy hai ô). ZEUS GU13011CO bỏ (bản cách âm in GU1311CS).
- Dòng ghi giữ mọi ô như in (mã tủ, kích thước, "n.a."); không ô nào đổi chữ số ngoài bỏ dấu chấm.

## 2. (b) Cột cm3 — soát mọi trang / mọi động cơ
- Cách soát (script `judge.mjs`): mỗi cặp (catalogue, động cơ, xi lanh, cm3) ↔ doc động cơ bản chuẩn main (giá trị có cờ `maker` + NCC hãng trong `ext`) và tờ hãng bản chuẩn không đọc (john-deere-power 2001 "M 2.9L 3 cyl. … 3029HFU20"; fpt-industrial 1001 "| NEF45TM3 | 4L/TAA | M | 4,5 |"). Đọc khi số / 1000 `roundCompat` (spec-std.js) với tờ hãng đúng mã; không tờ hãng thì ≥ 2 NCC khác (bỏ genmac) khớp và số NCC ghi số khác ≤ 1/3.
- Kết quả theo trang: Perkins cc đúng phần lớn (bỏ 2506A-E15TAG1 / TAG2 "15000" ↔ 15,2; 1206A-E70TAG3 "8800" không nguồn; 403D-15G "1490", 404D-22G / 404A-22G1 60 Hz "2210" ↔ 2,216; 4012-46 60 Hz "45480" ↔ 45,84; 2506C-E15TAG4 "12900"; 4008-30TAG3 "30560" bỏ vì 6 NCC ghi 30,5 — luật chặt). Iveco / FPT đúng theo tờ FPT trừ NEF45AM1A / S8000 AM1 "3200", NEF45TM2A "4400", NEF67TE8P "8700", CURSOR13TE2F "1288". John Deere đúng trừ dòng in số máy khác. Deutz: BF4M1013 / BF6M1013 / BF4M2012C đọc; F2M / F3M / F4M / BF4M2011 / TCD2013 chỉ 1 NCC khác → không đọc. Volvo: TAD13xx / TAD16xx / TWD đọc; TAD841GE "7150", TAD842GE / 843GE "12780", TAD1346GE "16120" là số máy khác. Kohler: KDI1903M "1860", KDI2504M "2480", KDW1404, KDI2504TM đọc; "1649", "1861" (3 xi lanh), -30 / -40 / TCR / 3404 không đủ nguồn. Yanmar: không tờ hãng, không NCC khác → không đọc. Baudouin: cc đúng cho 4M06 / 4M10 / 6M11 / 6M16G220–250; 6M16G275 / 350 "9000" sai; 6M21 "1254" / "1590", 6M33 "1960", 12M26 "3180", 12M33 "3920", 16M33 "5230", 20M33 "6540", 12M55 "6565" là lít × 100 (không nhân / chia). Doosan: DP158 / DP180 / DP222 đúng; DP086CE "11051" là số của DP126. Cummins: KTA38G14, KTA50G3 (50300 / 50000 ↔ tờ 50,3) đọc; QSK23G3 "23100" bỏ (NCC chia 23,1 / 23,15).
- Không có quy luật "trang này in đúng cc": lỗi là theo DÒNG (in số máy khác, mất chữ số, ×100) → danh sách tường minh theo cặp, không theo trang.

## 3. (d) Xi lanh
- 3029HFU20: 50 Hz ALPHA G60JO / KING G60JS "4 | 4500" (số của 4045), 60 Hz GU78 "3 | 2900"; tờ JD: 3 cyl 2.9L → bỏ ô 50 Hz.
- 4045HFU20: 60 Hz GAMMA GU148JO / QUEEN GU148JS "6 | 6800" (số của 6068); tờ JD 4cyl 4.5L → bỏ.
- KDI2504M: 50 Hz DUPLEX G26KO-E3 "3 | 1861", bản cách âm INFINITY G26KS-E3 "4 | 2480"; tờ Kohler `sources/rehlko/1001.md` "| Cylinders | n. | 3 | 4" / "| Displacement | cm 3 | 1861 | 2482" → bỏ "3".
- 4M10G4D0/S: PYREX G141BS "6 | 6750" (số của 6M11); tờ Baudouin 1008 "| N° of Cylinders | 4", 4M10G4D0/S 80 kWm / 88 kVA ESP → bỏ ô; công suất 150 / 140 kVA giữ như in (câu C2).

## 4. Top 30
TOP30_CHI_TIET

## 5. Lệnh / tệp
- Chữ PDF: `pdf-dot-3/tai:pdf-dot-3/text/genmac/GENMAC_CG50Hz-Industrial.txt` / `…60Hz…` (+ `_index.tsv`), `node suppliers/catalog-text.mjs genmac --text <dir> --accessed 2026-12-13` rồi đặt câu trích n5001 / n5002 = mọi dòng bảng.
- Xoá bảng cũ: `gmrm.mjs` (catalogue-5-ncc) với danh sách n.
