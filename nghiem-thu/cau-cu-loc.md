# Lọc 13 nhóm câu cũ (cau-cu-1312.md, C5–C17) — 14/12/2026

Kiểm trên main f7b34c49 (sau #1688/#1702), so-dieu-phoi.md, bot/claude/memory, suppliers/CLAUDE.md, web/CLAUDE.md. Chỉ đọc, không sửa mã, không PR. Số đo (lượt, dòng, bản ghi) lấy nguyên từ báo cáo gốc, không chạy lại.

**Kết quả: 66 dòng câu con = 36 ĐÃ XONG, 3 KHÔNG CÒN NGHĨA, 27 CÒN HỎI → gộp thành 17 câu** (`cau-hoi/cau-cu-loc.md`). Không câu nào chặn PR đang chờ (mọi PR liên quan đã merge).
Quy ước: ĐÃ XONG = PR merge đúng nội dung câu, hoặc có ghi Khoa duyệt (ngày). "PR merge đúng đề xuất" mà không có chữ Khoa duyệt riêng câu đó thì ghi rõ ở cột căn cứ. Quyết định của điều phối KHÔNG tính là của Khoa: câu loại đó vẫn CÒN HỎI.

| Nhóm | Câu con | Phân loại | Căn cứ |
|---|---|---|---|
| C5 | westinpower-tan-so câu 1: hai điện áp cùng đầu phát (TP1100TS, TP220TS, TSO165ZS) chung một chỗ ở bước chọn | CÒN HỎI → C3 | #1662 merge 14/12 (8ecd1221) không đổi luật `seen`, ghi "PR riêng". Khoa chỉ duyệt khoá tờ theo tần số + điện áp (sổ 14/12 05:30). |
| C5 | câu 2: tab Tổ máy một doc theo tên model chứa số cả hai điện áp | CÒN HỎI → C3 | Chưa có PR khoá doc theo điện áp. |
| C5 | câu 3: bỏ bảng cũ n1118 TP220TS | CÒN HỎI → C14 | `cn/westinpower.json` còn n1118 + `sources/westinpower/1118.md`; không có ghi duyệt. |
| C6 | soat-1663-1665 câu 1: n1253, n1264 hãng Perkins ↔ Yangdong; n1611 | ĐÃ XONG | #1665 (614c701d); `pdf-dot-3-a2.test.mjs:47-53` (không Perkins, n1611 không nạp). Đúng đề xuất; không có chữ Khoa. |
| C6 | câu 2: nạp 3 tờ koten khác tần số (KDY-100/S 50+60 Hz, KDY-70/S 50 Hz) | CÒN HỎI → C11 | `cn/koten-power.json` không có KDY-100/S; `pdf-dot-3-a1.test.mjs:48`. |
| C6 | câu 3: đổi tiêu đề 17 bảng thay thế sang "Datasheet: <model>" | ĐÃ XONG | #1663 + #1665 merge đúng nội dung (chủ ý, không chặn). Không có chữ Khoa. |
| C7 | soat-1641 (a1): winco n1003 Vanguard 3564 = xăng | ĐÃ XONG | #1656 (9a15066a); `web/catalog.js:4739-4748`; memory `supplier-db.md:57` Khoa 13/12 duyệt "Honda GX / iGX / Vanguard xăng". |
| C7 | (a2): Honda GC160 (n1001/n1002) để trống nhiên liệu | CÒN HỎI → C15 | `catalog.js:4741-4742` cố ý trống; Khoa chỉ duyệt GX / iGX / Vanguard. |
| C7 | (b): haut n102 tiêu đề "Diesel…" nhưng tên trang là máy khí | ĐÃ XONG | #1641; memory `supplier-db.md:57` Khoa duyệt nhóm máy khí/xăng liyu, stemac, sevenpower, haut, grupel. |
| C7 | (c): winco mức K là quyết định, không phải chữ tờ | ĐÃ XONG | `WINCO_GASOLINE_WHY` (`catalog.js:4750`) ghi "QUYẾT ĐỊNH của Khoa 13/12/2026". |
| C8 | bỏ ô nén n1021 / n1027 / n1028 (`WINCO_SPEC_SKIP`) | CÒN HỎI → C5 | #1609 merge 13/12 với ngoại lệ (`catalog.js:4720-4726`); sổ ghi "điều phối quyết bỏ", dòng 158 xếp "CÂU CHỜ KHOA"; không có ghi Khoa. |
| C9 | hoan-tat-3-pr (c): fg-wilson tên đôi "P1250-1M / P1250-1" | CÒN HỎI → C7 | Sổ 14/12 04:50 "VIỆC SAU … 6 cặp"; `sheet-datasheets.mjs:255-256` (#1604) ghép phía web, `oneSetRows` (`config-bot.mjs:2772`) chưa có luật một vế. |
| C9 | (d): wintpower n103 8 tờ lệch bảng cũ | CÒN HỎI → C8 | #1620 chỉ bỏ 8 ô `WT_GEOM_DROP`, giữ 8 tờ; sổ ghi "VIỆC SAU". |
| C10 | powerco PCS13P ↔ PCS12P | ĐÃ XONG | #1659 (6a70c077); `pdf-dot-4d-powerco.test.mjs:55-57`; `suppliers/CLAUDE.md:42`; sổ 14/12 04:00 điều phối quyết "không gán" (không phải Khoa, nhưng PR merge đúng đề xuất). |
| C10 | 1103A-33TG2 "4 In line" | ĐÃ XONG | `POWERCO_DROP` `catalog.js:4985` (#1659); test `:73`. |
| C11 | pdf-cgm-italia câu 3: 2500CU "QKS60G23" | ĐÃ XONG | #1632 (48e34e72) giữ như in; `catalog-cgm.test.mjs:90-91`; chú thích `catalog.js:9234`. Sổ dòng 141 chỉ ghi Khoa duyệt e80F/e100F/30B. |
| C11 | câu 4: 900B / 1000B khác web | ĐÃ XONG | #1632 nạp cấu hình riêng (13 bản ghi n5001); `suppliers/CLAUDE.md:26`. |
| C12 | pdf-dot-4b câu 2: genesal "GEN110F" ↔ web "GEN110F-A" | ĐÃ XONG | #1650 (dc5985ce); `suppliers/CLAUDE.md:11`. |
| C12 | pdf-dot-4b câu 3: genesal "STP power" | CÒN HỎI → C10 | Phần tờ xong (`pdf-dot-4b-pr3.test.mjs:31`); phần web còn 26 ô "PRP/STP (kVA) 20/22" trong `cn/genesal-energy.json`. |
| C12 | pdf-dot-4b câu 4: younes "YBLP 83" | ĐÃ XONG | #1648 (1c5e22aa); `pdf-dot-4b.test.mjs:76-77`. |
| C12 | pdf-dot-2 câu 1: uleengen đầu phát mã khung trơn 274K / 184G / 274C | CÒN HỎI → C1 | Đề xuất gốc "không dựng", soát #1626 đồng ý, nhưng main vẫn dựng (chỉ bỏ hãng Stamford): `catalog.js` ~6558-6600, `pdf-dot-2.test.mjs:84-89`. |
| C12 | pdf-dot-2 câu 2: uleengen "UI25GF/S" | ĐÃ XONG | `pdf-dot-2.test.mjs:94`; soát #1626 "giữ". |
| C12 | pdf-dot-2 câu 3: ghép dòng PDF bị tách | ĐÃ XONG | Đề xuất "chưa", hiện trạng đúng vậy; soát #1626 chỉ PLR55/PLR90 bị bỏ. |
| C12 | pdf-dot-2 câu 4: LGFS-187 (120/150 ↔ web 136/170) | ĐÃ XONG | `pdf-dot-2.test.mjs:71-74`; soát #1626 "giữ". |
| C12 | pdf-edge câu 1: P26-3S | CÒN HỎI → C9 | `pdf-edge-fg-wilson.test.mjs:123-124` khẳng định không nạp; `suppliers/CLAUDE.md:30`. |
| C12 | câu 2: P40-4S (1103C-33TG3 ↔ "33TG2/3") | CÒN HỎI → C9 | như trên |
| C12 | câu 3: P500-3 ("P500-3_SA" 450 ↔ 455 kVA) | CÒN HỎI → C9 | như trên |
| C12 | câu 4: P400-3 (tờ tiếng Tây Ban Nha) | CÒN HỎI → C9 | như trên |
| C12 | câu 5: tên đôi "P2000-3M / P2000-3" | ĐÃ XONG | #1604 (4dbfe175) `sheet-datasheets.mjs:255-256`; phần còn lại là C9(c) → C7. |
| C12 | pdf-dot-4 câu 1: shanhua bị 429, tải lại | ĐÃ XONG | Khoa duyệt "Ok" 13/12 20:02 (sổ dòng 133); tải xong nhánh `pdf-dot-4/tai-shanhua` 4509d32e, 0 lần 401/403/429. |
| C12 | pdf-dot-4 câu 3: ô một nguồn của tờ mpmc | ĐÃ XONG | #1646 (9591ba63); Khoa duyệt 14/12 05:30 mục (3): bỏ ô nén 17.73 QSL8.9-G2. |
| C13 | chua-ro-ba-ca câu 1: 609805 suy hãng đầu phát từ mã (UC274F = Stamford) | CÒN HỎI → C17 | #1642 merge 13/12; sổ dòng 132 "Điều phối giữ như đề xuất (không hỏi Khoa)"; không có mã suy hãng trong `config-bot.mjs`. |
| C13 | câu 2: 595853 BĐK ở `gaps` | CÒN HỎI → C17 | #1642 theo đúng chữ luật (`suppliers/CLAUDE.md:218`); sổ dòng 132 "vẫn bỏ" do điều phối, không phải Khoa. |
| C14 | hsmt-cau-4-9 câu 1 (+ soat-1569-1580 N3): IB2500287209 câu "một trong bốn tổ hợp" vẫn lọc động cơ G7 | CÒN HỎI → C2 | #1569 merge; `suppliers/CLAUDE.md:225`; không PR sau sửa; test `bidprice.test.mjs:186`, `hsmt-cau-4-9.test.mjs:15`. |
| C14 | câu 2: IB2400592848 Phần B (xăng) không có máy xăng | ĐÃ XONG | #1569 giữ lượt như đề xuất; soát "Chấp nhận như tác giả ghi"; `hsmt-cau-4-9.test.mjs:55-57`. |
| C14 | câu 3: IB2300062472 nhãn "Hãng sản xuất:" cách 3 dòng chưa đọc | CÒN HỎI → C16 | Không commit/PR nào làm việc nới cửa sổ nhãn; không thấy trong suppliers/ hay bộ nhớ. |
| C14 | soat-1569-1580 N1: IB2300249535 nền "nơi sản xuất" hay "thương hiệu" | CÒN HỎI → C2 | #1569 merge, Khoa chưa trả lời; #1654 (7d2ecb4a) sửa phần hai điều kiện cùng đạt, không quyết nền; `xuat-xu-theo-ve.test.mjs:39`. |
| C14 | N2: `basis` ghi "origin" vs "brand" ở IB2500553750 | KHÔNG CÒN NGHĨA | Soát ghi THẤP, vô hại (`brand` tắt khi `partsOnly`); chỉ là đổi tên. |
| C14 | xuat-xu-theo-ve: không có câu hỏi; lưu ý IB2300249535 dòng 4 vế 2 | ĐÃ XONG | #1654; chưa có ca thật, liên quan N1 (→ C2). |
| C15 | longkai-doc-lai câu 1: nén n1074 | ĐÃ XONG | Sổ 13/12 22:00 Khoa "Ok"; #1643 (525cf72a); `pdf-dot-1a-longkai.test.mjs:76-79`. |
| C15 | câu 2: 5 tờ cờ absurd giữ chỉ kVA | ĐÃ XONG | #1643; `LONGKAI_HEAD_KW_OFF` `catalog.js:6059`; sổ dòng 224 là quyết định điều phối 12/12 (PR merge đúng đề xuất). |
| C15 | câu 3: LG160C hai dòng | ĐÃ XONG | Luật `oneSetRows` #1637 / #1653 (f5d86f83); `mot-to-may-mot-dong.md`. Suy từ luật, không có dòng riêng cho ca này. |
| C15 | câu 4: 4 tờ n1022/1029/1031/1034 giữ bảng cũ | ĐÃ XONG | #1643; `pdf-dot-1a-longkai.test.mjs:31,44`; `suppliers/CLAUDE.md:28`. |
| C15 | no-nho-bo-doc câu 1: 9 tờ longkai cờ absurd giữ | ĐÃ XONG | #1542 (ee8285e3); sổ dòng 224 (điều phối). |
| C15 | câu 2: 50 tờ chỉ còn kVA | KHÔNG CÒN NGHĨA | #1643 đọc kW từ dòng đầu tờ cho 114 tờ; n1012, n1013, n1050 đã có kW. |
| C15 | câu 3: bỏ mục "kVA không kW" khi có mục đủ kW | ĐÃ XONG | #1542; sổ dòng 224 "luật bỏ mục kVA trùng áp chung". |
| C15 | câu 4: mở rộng sửa vai động cơ / đầu phát | ĐÃ XONG | #1542 `ROLE_FIX_ROWS` danh sách tường minh; `web/CLAUDE.md:159,161`. |
| C15 | câu 5: PR2 `minPrime` sau PR1 | ĐÃ XONG | #1543 (1cbcc125); sổ dòng 218. |
| C16 | to-may-tai-san câu 2: "DSE7320 / EMCP4.4" | ĐÃ XONG | #1631; `web/to-may.js:115,124`. |
| C16 | câu 3: RUIFEN6120 / FG100 giữ "chưa nhận ra" | ĐÃ XONG | #1631; `web/to-may.js:108`. |
| C17 | web-dot-5-tiep câu 1: comappower rơi "Open / Silent Type Dimensions" | CÒN HỎI → C13 | `suppliers/sources/comappower/150.md:346` còn dòng; `suppliers/CLAUDE.md:291` "chờ quyết"; chưa sửa `LABEL`. |
| C17 | câu 2: agestar "400-230V" | CÒN HỎI → C4 | `suppliers/CLAUDE.md:291` "chờ Khoa". |
| C17 | câu 3: shunfeng n103 chú thích "(50HZ)" | CÒN HỎI → C4 | #1613 / #1635 chạy mặc định không nhận; không ghi Khoa duyệt. |
| C17 | câu 4: jet-power 416 V vào `STD_VOLT` | CÒN HỎI → C4 | `row-flags-lib.mjs:66` chưa có 416; `catalog.js:3133` "chờ Khoa". |
| C17 | câu 5: comappower là nguồn dung tích duy nhất của 5 mã | KHÔNG CÒN NGHĨA | Báo cáo ghi "chỉ để Khoa biết". |
| C17 | cao-lai-15-ncc-2 câu 1 (tệp ở `trang-thai/`): elitech "Baudouin 12M26" | ĐÃ XONG | memory `supplier-db.md:56` Khoa 13/12 duyệt; `catalog.js:8527-8530`; `du-lieu-4-ncc.test.mjs:52`. |
| C17 | câu 2: aoke 6135AD-3 (4 L) / C7.1 (6 L) | CÒN HỎI → C6 | Sổ dòng 217 "để nguyên"; `catalog.js:8733` chỉ bỏ dung tích WP4D66E200; hai dòng này chưa có `dropspec`. |
| C17 | soat-cao-lai-15-ncc-lan-2 câu 1: elitech n162 D722 | ĐÃ XONG | #1504; `buoc-3-to-doc.test.mjs`. |
| C17 | lan-2 câu 2: acepow CA6 "5 dòng" | ĐÃ XONG | Khoa 13/12 (lan-2 lần 3); #1503 6 mục `dropspec` `khoa: "Khoa 13/12/2026"`. |
| C17 | lan-2 câu 3: acepow n112 ngày `Accessed` mới trên thân cũ | CÒN HỎI → C6 | Báo cáo ghi chưa trả lời; không thấy trong sổ / `CAU-HOI-CHO-KHOA.md`. |
| C17 | lan-2 câu 4: powerzoo Y12P5 `33TNV88-GGE` | CÒN HỎI → C6 | như trên. |
| C17 | cao-lai-15-ncc.md câu 1–3 | ĐÃ XONG | Sổ dòng 67 Khoa 12/12; #1511; `catalog.js:8733`. |
| C17 | soat-cao-lai-15-ncc.md câu 1–5 | ĐÃ XONG | #1500, #1503, #1504, #1506; sổ dòng 215–218, 235; Khoa 12/12, 13/12. |
| C17 | keypower-voltgent câu 1: luật hình học xi lanh áp cả landtop n1037 | ĐÃ XONG | #1636; sổ dòng 137. |
| C17 | câu 2: 10 ô `KP_SPEC_SKIP` giữ | CÒN HỎI → C12 | `catalog.js:4237-4261` nay 13 ô (3 ô thêm từ soát #1644), vẫn ghi "chờ Khoa chốt"; ảnh xác nhận tờ in vậy. |
| C17 | câu 3: −68 dòng ứng viên | ĐÃ XONG | #1636. |

Cột "→ Cn" trỏ tới số câu trong `cau-hoi/cau-cu-loc.md`. Ba dòng KHÔNG CÒN NGHĨA: C14 N2, C15 câu 2, C17 câu 5.
