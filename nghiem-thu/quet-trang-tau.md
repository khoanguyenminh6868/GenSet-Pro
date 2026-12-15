# quet-trang-tau — liệt kê trang tổ máy tàu trong suppliers/cn/ (Khoa duyệt 15/12, cau-hoi tau-va-dien-ap-cap C1)

**Kết luận:** đợt này CHỈ LIỆT KÊ, không sửa dữ liệu, không PR. Quét 445 thư mục nguồn / 438 hồ sơ `cn/` (main 13d78588), đọc tệp nguồn của 519 trang có dấu hiệu tàu, xếp loại:
- **(a) cả trang là tổ máy tàu: 147 trang / 29 NCC / 1.184 bản ghi catalog** (không kể mecca n190, walter n116 đã nằm ở #1764 — #1764 VẪN MỞ, main còn hai trang đó). 35 trang có dòng vào top 30 hiện tại, chạm **148 / 1.129 lượt** (144 gói).
- (a) nhưng là ĐỘNG CƠ / ĐẦU PHÁT / BĐK / bài viết tàu, không phải tổ máy: 22 trang / 14 NCC / 88 bản ghi, 0 lượt top 30 (penlucky n116 / 119 / 120 động cơ …-GM; stone-power n101 61 bản ghi động cơ Cummins tàu; man-engines n104 / 110; comap n1020…).
- (c) lẫn tàu và bờ: 18 trang / 7 NCC / 35 bản ghi, 0 lượt top 30. Đáng kể duy nhất: elitech-power n174 (trang chủ, 3/40 dòng EPM…-M "Marine"). Còn lại là trang liệt kê theo từ khoá (hosem, tecgen) gộp ô nhiều sản phẩm, ≤ 1 bản ghi mỗi trang.
- (u) chưa rõ: 8 trang / 7 NCC / 271 bản ghi (marathon n1001 202 bản ghi đầu phát, jichai n101 / n102, hnd-henan n101, wartsila n101, interpower n2001, kingway n124, zichai n106) — lý do từng trang ở .tsv.
- (b) chỉ trùng chữ: 322 trang / 116 NCC (pengpai-yangzhou n101–n131 tên site, menu "Marine Generators" elitech, "ship" = giao hàng, "ABS" vỏ nhựa, "BV-4LE2" mã linh kiện, ứng dụng liệt kê…).

**Số chính theo NCC nhóm (a) tổ máy:** uleengen 4 trang / 138 bản ghi / 45 lượt; yongcai-elecmama 28 / 136 / 79; penlucky n108 92 / 5; ettes-power 4 / 82 / 8; acepow-fuan 7 / 80 / 30; kangwo-guangdong 2 / 73 / 1; yanfa-yancheng 3 / 54 / 2 (tiêu đề trang chỉ là tên công ty — quét theo tiêu đề sẽ sót); walter n114 / n115 53; mecca n187 / n188 52 / 6; zhengdian n107 44 / 18; victory n113 33 / 18 … (đủ ở bảng dưới).

**Câu chờ Khoa** (cau-hoi/quet-trang-tau.md): C1 bỏ 147 trang (a) tổ máy — đề xuất BỎ, một PR dữ liệu + đo top 30; C2 trang (a) động cơ / đầu phát / BĐK tàu — đề xuất bỏ trang có bản ghi; C3 elitech n174 — đề xuất bỏ đúng 3 dòng EPM…-M; C4 trang (c) liệt kê từ khoá hosem / tecgen — đề xuất không bỏ ở việc này; C5 8 trang chưa rõ — đề xuất giữ, marathon n1001 đọc lại PDF.

**Đo:** top 30 tự chạy trên cloud `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs` code 13d78588, bidhist tải 2026-12-15T09:57:46Z (990 gói, 1.129 lượt, 0 lỗi, 52 phút). "Vào top 30" = khoá dòng (NCC + động cơ + chữ dòng) của bản ghi động cơ từ trang đó có trong `top` của lượt. Số bản ghi = số `uses` của `CAT.build` mang (NCC, n) đó.
Tệp: `nghiem-thu/quet-trang-tau.tsv` (519 dòng, mọi trang, câu căn cứ nguyên văn — script tự kiểm 519 / 519 câu có trong tệp nguồn hoặc bảng).

---

## Cách quét
1. Mọi bảng `specTables` của `cn/`, gộp theo (NCC, n); khớp regex tàu (marine, 船用, 船舶, 渔船, ship, boat, vessel, yacht, offshore, CCS, IMO, DNV, BV, ABS, LR, RINA, lloyd…) ở tiêu đề, dòng bảng, chữ tệp nguồn `sources/<id>/<n>.md`: 4.924 trang.
2. Bỏ dòng chữ lặp ≥ 3 trang cùng NCC (menu, chân trang); lọc nhiễu ("ship" động từ, "cargo ship", "ABS shell", "SHIP WEIGHT"…); tên site pengpai, "GL-6000" Kubota → còn 519 trang (tiêu đề 138, dòng bảng 43, chỉ thân trang 333, tên site 5).
3. Đọc tay chữ nguồn từng NCC; trang chưa rõ đọc kỹ đoạn quanh bảng. Ghi lý do ở cột `ghi_chu`.

## Nhóm (a) tổ máy tàu (đề xuất bỏ, C1)
| NCC | trang | bản ghi | lượt top 30 |
|---|---|---|---|
| uleengen | n114 n115 n116 n118 | 138 | 45 |
| yongcai-elecmama | 28 trang (n212–n318) | 136 | 79 |
| penlucky | n108 | 92 | 5 |
| ettes-power | n145 n148 n160 n186 | 82 | 8 |
| acepow-fuan | 7 trang (n164–n236) | 80 | 30 |
| kangwo-guangdong | n108 n109 | 73 | 1 |
| yanfa-yancheng | n111 n112 n113 | 54 | 2 |
| walter-yangzhou | n114 n115 | 53 | 0 |
| mecca-power | n187 n188 | 52 | 6 |
| zhengdian-zhengzhou | n107 | 44 | 18 |
| fengfa-taizhou | n101 n102 | 43 | 1 |
| elitech-power | 47 trang (n201–n11653) | 37 | 6 |
| rise-power | n101 n106 | 37 | 0 |
| taihai-taizhou | n117 | 35 | 0 |
| haitai-weifang | n109 n110 | 33 | 7 |
| victory-generator | n113 | 33 | 18 |
| vantek-jiangsu | n101 | 28 | 0 |
| shangyan-jiangsu | n101 n103 | 26 | 0 |
| kaihua-genset | n115 | 25 | 10 |
| xinzhengfa | n109 | 25 | 0 |
| hosem-power | n104 n105 n106 n108 | 22 | 8 |
| mamo-power | n110 | 17 | 0 |
| huayuan-weifang | n120 | 14 | 0 |
| nanni-industries | n2001–n2006 | 2 | 0 |
| gdf-guangzhou | 9 trang (n102–n121) | 1 | 0 |
| huazhong-weifang | n2012 | 1 | 0 |
| stone-power | n115 n116 | 1 | 0 |
| tecgen-fujian | n310 n356 n489 n522 n531 n752 | 0 | 0 |
| younes-bros | n104 n140 n150 | 0 | 0 |
Lượt mỗi NCC đếm không trùng; tổng nhóm 148 lượt (một lượt có thể chạm nhiều NCC). Ngoài nhóm: mecca n190 (26 bản ghi, 2 lượt), walter n116 (53, 2 lượt) — đã ở #1764.

Căn cứ điển hình (nguyên văn): acepow "Brand new marine generator sets with CCS certificate."; elitech "The 100kVA Cummins Marine Diesel Generator | Engine Model 6BT5.9-M"; uleengen "玉柴动力船用发电机组的功率范围为10至1000kw，被广泛用作船舶的主电源或备用电源。"; yanfa "CCFJ-康明斯（DCEC/CCEC)系列船用柴油发电机组" + "40KW-800KW CCS船检，IMO排放。"; kaihua "Kaihua marine diesel generators produce from 12kW to 1500kW … CCS,BV approved."

## Bẫy / điều thấy khi quét
- Quét theo tiêu đề sót trang: yanfa n111–n113 (tiêu đề "盐城发电设备有限公司"), penlucky n108 ("PLWM series models power by WEICHAI", URL /marine-generator/), ettes n145 / n160 / n186 ("ECM Gensets Models List" = Cummins Marine series).
- Nhiều trang (a) có 0 bản ghi vì dòng y hệt trang (a) khác cùng NCC (`mergeRepeats` giữ ở trang đứng trước: yongcai trang lẻ ↔ n282 / n318, tecgen n310 / n356 / n522, acepow n176 / n213). Các trang chia dòng với nhau đều là (a), nên bỏ cả nhóm không để lại bản ghi tàu ở trang (b). Dòng trùng với trang (b) chỉ là dòng nhãn chung ("| Frequency | 50Hz", "Power(kVA): 100").
- uleengen n117 không có bảng trong `cn/` (brief có nêu n114–n118).
- Mã động cơ tàu xuất hiện trong bảng (a): …-GM, …-M, …-DM, WP…CD, YC…-CD20, 6M33CD…; chưa dùng làm luật (không đoán), chỉ ghi nhận.
- (c) hosem / tecgen "Buy …" / "… factory": trang tìm theo từ khoá, bảng gộp ô của 8–30 sản phẩm khác nhau (lỗi gộp có sẵn, ngoài phạm vi việc này).

## Chưa làm
- Không đụng `cn/`, `specs/`, `sources/`; không PR. Không đo top 30 SAU khi bỏ (chỉ đo hiện tại).
