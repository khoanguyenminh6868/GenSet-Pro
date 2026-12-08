# Kiểm kết quả agy lô 4 (datasheet-lo4), 08/12/2026

Đầu vào: `genbid-work\agy\datasheet-lo4\ket-qua-agy.tsv` (3.155 dòng). Kiểm 695 dòng có `source_kind` khác "none" (474 có tệp, 221 không tệp).
Mỗi tệp được đọc lại (PDF bằng pdftotext, HTML cả chữ hiển thị lẫn bảng JSON trong trang); không tin cột câu trích / nguồn của agy.
- **Đạt 248 dòng** (248 tệp khác nhau): động cơ 222, đầu phát 25, BĐK 1. Không đạt 320. Cần Khoa xem 127 (đầu phát 124, BĐK 1, động cơ 2).
- **Động cơ đạt có số công suất trên tờ: 221 / 222** → lô này bù được tối đa 221 động cơ. Trong đó 125 có số ngay dòng model (bảng nhiều model),
  38 tờ một model có kWm / HP + prime / standby, 53 có số trong tờ nhưng ở cột / bảng riêng (bộ đọc phải ghép cột), 5 có kW/HP nhưng không ghi
  prime / standby. Chưa đối chiếu với danh sách động cơ đang thiếu công suất trong hồ sơ (phiên máy so khi nạp).
- Dạng tệp (như #1367): trong 248 dòng đạt có 197 brochure / bảng nhiều model, 35 pdf một model, 16 html. Brochure nhiều model chiếm 80 %.
- 221 dòng "name variant" KHÔNG có tệp: agy chỉ thấy mã khác số / hậu tố (12V4000G83 cho 12V4000G83S, YM6H4LF-D cho YM6H4L-D…) → không đạt.
- 54 dòng từ sdec-engine.com / ccec-engine.com (SinoMac tự nhận đại lý) → không đạt, như đã quyết ở nhien-lieu-4-bang.md / sua-so-le-1.md.
- 34 dòng là tờ TỔ MÁY (Cat C-series, MTU "Diesel Generator Set", Curtis DS…, trang tổ máy Weichai / Yuchai) → không đạt như lô 3.
- 95 / 248 dòng đạt: câu verbatim_sentence của agy KHÔNG có nguyên văn trong tệp (agy diễn giải / lấy tiêu đề). Cột `cau_trong_tep` là dòng thật
  trong tệp chứa model: phiên nạp dùng cột này, không dùng câu agy.
- 14 dòng agy ghi "name variant" thực ra tờ có đúng mã (Leroy-Somer ghi khung "LSA 49.3" + cỡ "M8" ở cột riêng) → đạt.
- Đại lý cấp phép đã có bằng chứng: Curtis Power Solutions (thông cáo mtu 2021), Ergotrak cummins.gr (case study Cummins), MTU Detroit
  Diesel Argentina (case study mtu), Generator Solutions (STAMFORD | AvK công bố), DB Moteurs / Volspec / Avesco (lô 3).

**Câu cần Khoa quyết** (đề xuất kèm theo):
1. 65 đầu phát dạng "mã hãng + chú thích kW/kVA" (LSA47.2M7/400KW, S4L1D-D4(248KW), PI734G/2250KVA): tờ có mã hãng, không có phần kW.
   Đề xuất: ĐẠT, bỏ phần chú thích khi gán (cùng khung + cỡ); công suất lấy từ tờ, không lấy từ chú thích.
2. 33 đầu phát "DPC…/mã hãng" (DPC404F/TAL-A49-E): tờ Leroy-Somer / Stamford chỉ có phần sau dấu "/". Đề xuất: ĐẠT theo phần mã hãng.
3. 24 đầu phát tên khác dạng: Leroy-Somer "TAL-A47-C" ↔ tờ "TAL 047 C", Mecc Alte "ECO38-2SC" ↔ "ECO38 2S4 C", Stamford "P80LVSI804S".
   Đề xuất: để chờ, Khoa xem danh sách (cột `ten_tren_to`), vì tờ hãng không ghi cả hai tên.
4. IG500 ↔ InteliGen 500: trang ComAp chỉ ghi "IG500" trong thẻ keywords. Đề xuất: ĐẠT.
5. Ghaddar Machinery (tự nhận "authorized Cummins G-Drive OEM"), sdec.vn, yuchaiengine.com: chưa có bằng chứng hãng. Đề xuất: không dùng.
6. weichai.com.vn: lô 3 xếp "trang của hãng" nhưng no-seller.md ghi "đại lý Việt Nam"; ở đây theo lô 3 (đạt, 7 dòng). Khoa chốt một cách.

Từng dòng: `nghiem-thu/kiem-agy-lo4.tsv` (695 dòng; cột ket_qua, ly_do, dang_tep, co_cong_suat, cau_trong_tep, ten_tren_to, nhom_ten).
Không nạp, không PR (việc chỉ kiểm). Script kiểm ở máy Khoa: scratchpad phiên này (check.mjs), không commit.

## Bảng đếm loại × kết quả × lý do

| Loại | Kết quả | Lý do | Dòng |
|---|---|---|---:|
| bdk | cần Khoa xem | tên: IG500 = InteliGen 500 chỉ trong thẻ keywords trang hãng | 1 |
| bdk | không đạt | trang HTML không có thông số | 3 |
| bdk | đạt | tờ hãng / đại lý cấp phép có đúng mã | 1 |
| dau-phat | cần Khoa xem | nguồn chưa có bằng chứng hãng / đại lý | 1 |
| dau-phat | cần Khoa xem | tên khác dạng (vd. TAL-A47-C / TAL 047 C; ECO38-2SC / ECO38 2S4 C) | 24 |
| dau-phat | cần Khoa xem | tên: "A OR B" | 1 |
| dau-phat | cần Khoa xem | tên: mã DPC…/ + mã hãng (vd. DPC404F/TAL-A49-E) | 33 |
| dau-phat | cần Khoa xem | tên: mã hãng + chú thích kW/kVA (vd. LSA47.2M7/400KW) | 65 |
| dau-phat | không đạt | tệp không có model (khác hậu tố / thiếu dòng) | 2 |
| dau-phat | đạt | tờ hãng / đại lý cấp phép có đúng mã | 11 |
| dau-phat | đạt | tờ hãng có đúng mã (agy ghi nhầm là name variant) | 14 |
| dong-co | cần Khoa xem | nguồn chưa có bằng chứng hãng / đại lý | 2 |
| dong-co | không đạt | không có tệp: agy chỉ thấy mã khác (khác số / hậu tố) | 221 |
| dong-co | không đạt | nguồn SinoMac (sdec-engine / ccec-engine), không phải hãng | 54 |
| dong-co | không đạt | nguồn chưa có bằng chứng hãng / đại lý | 1 |
| dong-co | không đạt | trang HTML không có thông số | 1 |
| dong-co | không đạt | tệp không có model (khác hậu tố / thiếu dòng) | 4 |
| dong-co | không đạt | tờ tổ máy, không phải tờ động cơ | 34 |
| dong-co | đạt | tờ hãng / đại lý cấp phép có đúng mã | 222 |

Tài liệu khác nhau: đạt 248; đạt + cần Khoa xem 375.

## Dạng tệp (loại | dạng | kết quả)

| Nhóm | Dòng |
|---|---:|
| dong-co | không có tệp | không đạt | 221 |
| dong-co | brochure nhiều model | đạt | 178 |
| dau-phat | brochure nhiều model | cần Khoa xem | 120 |
| dong-co | brochure nhiều model | không đạt | 65 |
| dong-co | pdf | đạt | 30 |
| dong-co | pdf | không đạt | 26 |
| dau-phat | brochure nhiều model | đạt | 19 |
| dong-co | html | đạt | 14 |
| dau-phat | pdf | cần Khoa xem | 4 |
| dau-phat | pdf | đạt | 4 |
| dong-co | html | không đạt | 3 |
| bdk | brochure nhiều model | không đạt | 2 |
| dau-phat | html | đạt | 2 |
| bdk | pdf | cần Khoa xem | 1 |
| bdk | html | không đạt | 1 |
| bdk | pdf | đạt | 1 |
| dau-phat | pdf | không đạt | 1 |
| dau-phat | brochure nhiều model | không đạt | 1 |
| dong-co | pdf | cần Khoa xem | 1 |
| dong-co | brochure nhiều model | cần Khoa xem | 1 |

## Công suất động cơ trên tờ (dòng động cơ đạt / cần xem)

| Kết quả | co_cong_suat | Dòng |
|---|---|---:|
| đạt | có (bảng nhiều model, có số cạnh model) | 125 |
| đạt | có trong tờ nhưng không thấy số cạnh model | 53 |
| đạt | có | 38 |
| đạt | có số kW/HP nhưng không ghi prime/standby | 5 |
| cần Khoa xem | có | 1 |
| cần Khoa xem | có (bảng nhiều model, có số cạnh model) | 1 |
| đạt | không | 1 |

## Câu trích của agy (dòng đạt)

| cau_trich | Dòng |
|---|---:|
| nguyên văn | 113 |
| KHÔNG có trong tệp | 95 |
| có (khác khoảng trắng / dấu khi trích PDF) | 40 |

## Nguồn các dòng đạt

| Tên miền | Dòng |
|---|---:|
| www.hd-hyundaiengine.com | 40 |
| mart.cummins.com | 26 |
| www.leroy-somer.com | 20 |
| www.volvopenta.com | 17 |
| en.weichaipower.com | 16 |
| www.mtu-solutions.com | 16 |
| baudouin.com | 15 |
| www.fptindustrial.com | 15 |
| s7d2.scene7.com | 8 |
| www.yc-europe.com | 8 |
| www.yuchaiglobal.com | 8 |
| weichai.com.vn | 7 |
| www.ntdec.cn | 5 |
| www.cummins.com.br | 4 |
| ytocorp.com | 4 |
| www.isuzu.co.jp | 4 |
| resources.kohler.com | 4 |
| www.dbmoteurs.fr | 3 |
| www.deutz.com | 3 |
| generatorsolutions.no | 2 |
| www.stamford-avk.com | 2 |
| www.volspec.co.uk | 2 |
| www.mtu-allison.com.ar | 2 |
| en-product.weichai.com | 2 |
| www.ricardoengines.com | 2 |
| www.weichaipower.com | 2 |
| yanmarengines.com | 2 |
| www.honda-engines-eu.com | 2 |
| www.deepseaelectronics.com | 1 |
| www.meccalte.com | 1 |
| www.ricardoengine.com | 1 |
| www.jichai.com | 1 |
| www.scania.com | 1 |
| engine.kubota.com | 1 |
| engines.honda.com | 1 |

## Cách kiểm
- Tệp: có thật, đọc được (PDF ra chữ; .pdf thực là HTML thì loại; HTML không phải trang chặn và có ≥ 3 số thông số). Tất cả 474 tệp mở được.
- Model: so theo regex chỉ bỏ qua khoảng trắng, gạch, chấm, "/", ®, hoa thường; hai đầu không dính chữ / số khác (QSK50-G7 không khớp QSK50-G7A).
  Bỏ tiền tố "CAT " của Caterpillar. Leroy-Somer: khớp khi tờ có khung "LSA xx.x" và cỡ (L9, M7…) ở cột riêng.
- Nguồn: bảng tên miền → hãng (theo hãng ở PROGRESS.txt); tên miền đúng nhưng khác hãng của model thì không đạt.
- Name variant: chỉ đạt khi tờ hãng có đúng mã danh mục; tờ chỉ có tên khác thì động cơ = không đạt (mã động cơ khác số / hậu tố),
  đầu phát / BĐK = cần Khoa xem, chia nhóm theo dạng tên (cột 
hom_ten).
- dang_tep: "brochure nhiều model" khi tệp có thêm ≥ 1 model khác cùng loại của lô 4, cùng URL cho nhiều dòng, hoặc cùng nội dung tệp.
- co_cong_suat (chỉ động cơ): có đơn vị kWm / kW / BHP / HP / PS (không tính kWe / kVA); bảng nhiều model thì xét số trên dòng model.
- Dò tờ tổ máy theo tiêu đề đầu tờ ("Diesel Generator Set", "Generator Set Specifications", "Generator set data sheet", trang tổ máy Weichai / Yuchai).
  Tờ G-Drive Cummins ("ENGINE TYPES AND RATINGS") là tờ động cơ, không tính.

## Giới hạn
- Không so với danh sách động cơ đang thiếu công suất trong hồ sơ (việc của phiên nạp).
- 53 dòng "có trong tờ nhưng không thấy số cạnh model" và html Weichai / Yuchai / YTO: số nằm ở bảng riêng, bộ đọc hiện có chỉ đọc PDF (#1367).
- Câu agy 95 dòng không nguyên văn: không phải lỗi tệp; phiên nạp lấy câu từ cau_trong_tep hoặc đọc lại tờ.

Nguồn xác minh đại lý: mtu-solutions.com/na/en/pressreleases/2021 (Curtis), cummins.com case study "Greek TV goes digital" (Ergotrak),
mtu-solutions.com case study rail Latin America (MTU Detroit Diesel Argentina), stamford-avk (Generator Solutions authorised dealer).