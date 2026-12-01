# Dung tích còn nghi sai: dropspec từng dòng (PR #1293 NHÁP, nhánh dung-tich-285, 01/12/2026)

**Kết luận:** đã xếp nhóm cả 285 dòng (bỏ riêng cờ A). Có 125 dòng bị sửa, cộng thêm 39 dòng ngoài danh sách 285 nằm trong khối bảng đã chứng minh lệch, tổng 164 ngoại lệ `dropspec` tường minh (`DISP_285` của `web/catalog.js`). Không `fixspec`, không ghi số thay, không đổi luật chung. 6LTAA9.5-G1 / G3 (5 dòng) KHÔNG đụng: Khoa 24/11/2026 để nguyên, chờ tab "Giá trị nghi sai" (bo-o-lech-126); bản đầu của PR có bỏ đường kính của 5 dòng này, CI bắt lỗi, đã rút lại.
PR #1293 nháp, đầu nhánh d5836673 trên main bf96cf2d.

| Nhóm | Dòng / 285 | Xử lý | Bản ghi động cơ đổi |
|---|---|---|---|
| N1 tự mâu thuẫn hình học của CHÍNH dòng (> 5 %), không NCC khác ghi số đó | 54 | bỏ dung tích | 54 |
| N1b tự mâu thuẫn, dung tích khớp ≥ 2 NCC khác, đường kính của dòng ít NCC ghi hơn đường kính ra đúng số | 10 | bỏ `bore` (giữ dung tích) | 10 |
| N2 cả bảng lệch: agestar n104/n118 (b4/b5/b28/b29), mingbang n124 b4, victory n114 b23/b24 | 61 (+39 ngoài 285) | bỏ dung tích | 100 |
| N1k tự mâu thuẫn nhưng không chắc ô nào sai (dung tích khớp 1 NCC khác, hoặc khớp đường kính NCC khác ghi; gồm 5 dòng 6LTAA9.5 Khoa để nguyên) | 30 | không đổi | 0 |
| N1z dung tích = đường kính × hành trình × một số xi lanh có thật khác số dòng ghi (sai xi lanh hoặc sai dung tích) | 10 | không đổi, ghi nhận | 0 |
| N3 chỉ khác số đông (100 dòng không có hình học) hoặc dòng tự khớp hình học (20) | 120 | không đổi | 0 |
| N4 số nguồn đúng, cờ sai | 0 | — | 0 |

**Kiểm (so MỌI bản ghi):** `spec-diff git:origin/main . --gate`: 65.000 → 65.000, khác 240 = **164 bản ghi động cơ** (khớp từng mục: 164/164 mục trúng, 0 bản ghi ngoài mục) + 76 bản ghi đầu phát của cùng dòng bảng (mang chung thông số của dòng, như fdk ở #1283; `build()` bỏ thông số ngoài phạm vi). `disp bỏ` 229, `bore bỏ` 11. Đảo vai 0 → 0. Theo NCC (bản ghi động cơ): agestar 73, victory 17, mingbang 17, huipu 15, depco 11, hanyang 5, kangwo 6, haifeng 3, yunding 3, aosif 2, fengfa 2, genlitec 2, taihai 2, bdadl 1, fukangsi 1, huatai 1, jianghao 1, powerpack 1, superwatt 1.
Test: `dung-tich-285.test.mjs` 8/8 (dòng thật; có ca đổi một ký tự trong dòng nguồn thì ngoại lệ không còn trúng), `dung-tich-cot-nham` + `cand-*` 127/127, `verify.mjs` 0 lỗi, `quality --check` không chỉ số nào xấu đi. Sửa hai test cũ theo thay đổi có chủ ý: `bang-doc-powerpack` (404A-22G1 mất `bore`), `geo-vote` (QSB5-G3: số 3.9 của aosif n1068 đã bỏ ở nguồn nên 4,5 thắng cả khi tắt luật hình học). CI: xem trang-thai.

**Kỳ vọng đo top 30 (điều phối đo, phiên này KHÔNG đo):** theo cách `candidates` (win2.mjs: fact + spec dòng, geoKeep, dispVoters, majorityRound / majorityOf) đo trên bản đầu (169 mục, 114 khoá chạm; bản cuối bớt 5 mục 6LTAA9.5 nên hai khoá đó y main): **giá trị thắng dung tích và xi lanh không đổi ở cả 114 khoá**. Có **31 khoá MẤT HẲN dung tích** vì chỉ có một nguồn (huipu HP*/HPV* 11, hanyang R6108ZLD / HY618ZLD / HYP10IZLD, kangwo S1100M / S1110M / L28M / 110AC-44TAG2, mingbang YC4FA40Z / YC4FA75L, haifeng WP2.3D36 / D58, huipu WP4.1D50E2 / WP4.3D61E2 / OSK60G21, yunding 4ZTAA3.2 / 3.5-G31, depco CA6DF2-21D / 4DW92-45D-HMS20W, taihai YC6K550L-D30, huatai WD12D255E10). Các khoá này đều đã không có giá trị thắng, nên luật dung tích (sàn / trần) của chúng từ "đọc theo số của dòng" chuyển sang "thiếu số". 0 khoá mất đường kính hay xi lanh, 0 khoá đổi trần / sàn theo giá trị thắng. Dự đoán: top 30 chỉ đổi ở gói đòi dung tích mà có dòng của 31 khoá trên (động cơ Trung Quốc ít gặp).

**Chờ Khoa (đề xuất):**
1. N3: có 39 dòng mà khoá chưa có giá trị thắng (số sai vẫn được tính theo dòng), ví dụ wintpower n111 MTU 6R/8V/10V1600 10.5/14/17.5 (khớp 1,75 L/xi lanh với 12V1600 = 21 của 4 NCC; 3 NCC ghi 8.2/11.6/13.5), sanq n114 WD129TAD25 25.8, kangwo/mingbang/sanq YC6TD840L-D20 39.58 (200×210×6 tự khớp). Đề xuất: giữ nguyên. Nếu muốn bỏ thì cần tờ hãng từng model.
2. N2 có 39 dòng ngoài 285 (agestar NTA855 ghi 13, 6ZTAA13-G2/G4 ghi 14, QSK60 ghi 50.3, 6CT(A)A8.3 ghi 8.9; victory WP4D118 / WP6D… ghi 6.25) đã bỏ cùng khối. Đề xuất: giữ như PR. Nếu chỉ muốn bỏ đúng 285 dòng thì xoá các mục đó (TSV cột `co` = "ngoài").
3. N1z (10 dòng) và yunding WP6D152E310 (9 xi lanh): ô xi lanh sai. Đề xuất: làm lượt `dropspec cyl` riêng (không ở PR này).
4. Khối victory n114 còn chép cả "6 | 105 | 120" (xi lanh, đường kính) cho WP4D / WP10D / WP13D; agestar b5/b29 chép cả đầu phát, kích thước, khối lượng của b4/b28. PR này chỉ bỏ dung tích. Đề xuất: làm lượt riêng cho các cột đó (đầu phát agestar làm đổi `altOf`, cần đo).

---

## Chi tiết

### Luật xếp nhóm (script `gen.mjs`, thư mục tạm của phiên)
Với mỗi dòng: lấy bản ghi `fromSupplier` của chính dòng (dòng bảng nguyên văn; bảng nhãn qua `lines.rows`), tự tính π/4 × d² × s × z từ đường kính × hành trình và số xi lanh của CHÍNH dòng. Đếm NCC khác ghi cùng dung tích (± 2 %), trong đó bdadl / fukangsi / pengpai (bản chép cùng mẫu) tính là một. Đếm NCC khác ghi đường kính × hành trình, và số xi lanh của NCC khác.
- Lệch hình học > 5 %:
  - dung tích khớp ≥ 2 NCC khác:
    - dung tích = hình học × z' (z' ∈ {1,2,3,4,6,8,10,12,16,18,20}, ± 1 %) và NCC khác ghi z' → N1z.
    - đường kính của dòng có ít NCC ghi hơn đường kính ra đúng dung tích → N1b.
    - còn lại → N1k.
  - dung tích khớp 1 NCC khác → N1k.
  - dung tích khớp đường kính NCC khác ghi × z của dòng → N1k (có thể ô đường kính sai).
  - dung tích = hình học × z' có thật mà NCC khác không xác nhận z của dòng → N1z.
  - còn lại → N1 (bỏ dung tích).
- Không lệch, hoặc dòng không có hình học → N3. Ngoại lệ là dòng thuộc khối N2 đã chứng minh.
Số xi lanh lẻ 5/7/9/13/19 không tính z' (trùng hợp số học: HY618ZLD, WD12D255E10, HPV630D, OSK60G21, HG4B → N1).

### N2: bằng chứng quy luật trên nhiều dòng
- **mingbang n124 b4** (11 dòng Mitsubishi): cột dung tích trượt xuống đúng 4 dòng. Số của S6R2-PTA/PTAA (≈ 30) nằm ở S12R-PTA/PTA2 ("30"). Số của S12A2-PTA (33.9) nằm ở S12R-PTAA2. Số của S12H-PTA (37.1) nằm ở S16R-PTA. Số của S12R (49) nằm ở S16R-PTA2 / PTAA2 / S16R2-PTAW. Bốn dòng đầu mang 14.6 / 18.6 / 18.6 / 24.5 của model nhỏ hơn không có trong bảng. Bỏ cả 11.
- **agestar n104 b4/b5, n118 b28/b29**:
  - Phần bên phải của b5 / b29 (dung tích, đầu phát, kích thước, khối lượng) trùng TỪNG dòng với b4 / b28 dù model khác (test đòi ≥ 20 dòng trùng). Ví dụ b5 dòng 8 "4BTA3.9-G2 | 10.2 | Electrical | 5.9 | ASG224G | 2750*1020*1550 | 1830" mang phần phải của dòng 8 b4 (68T5.9-G1).
  - b4 / b28 lệch theo nhóm model: NTA855 ×6 ghi 13 (số của 6ZTAA13), 6ZTAA13-G2/G4 ghi 14 (số của NTA855), KTA19-G2 / MTAA11-G3 / NTAA855-G7A ghi 13, KT38-G ghi 18.9 (KTA19), QSK60-G3/G4 ghi 50.3 (KTA50).
  - Bỏ dòng của khối khác số đông > 2 %. Dòng trùng số đông giữ (6BT5.9-G2 5.9, KTA19-G3 18.9 ở b4…).
- **victory n114 b23 (từ V64F), b24 (từ V88F)**: mọi dòng ghi cùng khối ô "6 | 105 | 120 | 6.25" (+ "14 | 25.8 | 24 V") cho WP4D100, WP4D118, WP6D132, WP6D152, WP10D200/238/264, WP12D317, WP13D385 (E200 / E201). NCC khác ghi các động cơ này từ 4.1 đến 12.5 L. Dòng trước khối (D226B 3.12, WP4D66 4.16 = 105×120×4) giữ.
- Không xếp N2 (giá trị bằng ô của dòng kề nhưng không cả khối): bdadl n127 / n128 / n130 / n134, aosif n102, sanq n114, wintpower n111 → N3.

### N1b (15 dòng, bỏ `bore`)
| NCC n | Model | Dòng ghi | NCC khác ra đúng dung tích |
|---|---|---|---|
| powerpack 190 | 404A-22G1 | 84 × 90, 2,216 L | 84 × 100 (9 NCC) |
| superwatt 103 | 1206D-E70TTAG1 | 105 × 127, 7.01 | 105 × 135 (2) |
| fengfa 101 ×2 | 4BTA3.9-GM47 | 102 × 102, 3.9 | 102 × 120 |
| genlitec 121 / 1012 | 4Z2.3-G11 | 85 × 110, 2.3 | 85 × 100 |
| hanyang 107 | YC4A140L-D25 | 108 × 115, 4.84 | 110 × 125 (2) |
| kangwo 104 | 1104C-44TAG1 | 100 × 127 (2 NCC), 4.41 | 105 × 127 (3) |
| mingbang 123 | YC6TD780L-D20 | 145 × 165, 19.5 | 152 × 180 (6) |
| yunding 2006 | YC4D80-D34 | 105 × 118, 3.86 | 102 × 118 |
Không N1b (để nguyên theo quyết định 24/11/2026 của Khoa, bo-o-lech-126): depco 2509, hanyang 102 ×2, jiuan 119 / 145 6LTAA9.5-G1/G3 ghi 140×152 / 114×145 cho 9.5 L (NCC khác: 116 × 148), vẫn chờ tab "Giá trị nghi sai". Cũng không N1b: fukangsi 2002 / pengpai 129 YC6TD780L-D20 16.35 với 152 × 180. Đường kính của dòng được 5 NCC ghi, còn 16.35 chỉ được bản chép ghi → N1k, không bỏ gì.

### N1z (10 dòng, không đổi)
aosif 1058 QSK38-G29 (159×159 × 12 = 37.7, dòng ghi 16), depco 2358 BF8M1015CP-LA G1A (× 8, ghi 6), depco 2595 S8000AM1 (× 4, ghi 3), genlitec 145 V1505 (× 4, ghi 3), haifeng 2010 WP4D118E200 (× 6, ghi 4), huipu 101 HP425D / HP441D (× 12, ghi 6), kangwo 110 S195M (× 2, ghi 1), mingbang 125 TAG732GE (× 3, ghi 4), yunding 2008 WP6D152E310 (× 6, ghi 9).

### N3: luật số đông đang xử lý thế nào
81 / 120 dòng N3 thuộc khoá ĐÃ có giá trị thắng khác số của dòng (vd. MTAA11-G3 thắng 10.8 trên 64 dòng; KTA19-G2 18.9/19), nên `candidates` đã so theo số thắng chứ không theo số sai. 39 dòng thuộc khoá chưa có giá trị thắng: xem Chờ Khoa (1) và cột `thang_dung_tich_hien` của TSV. Bài học #1283 được áp: 20 dòng tự khớp hình học (depco 2122 S6R-PTA 29.96, kangwo / mingbang / sanq YC6TD840L-D20 200×210, huipu 105 403A ×3 84×100×4 = 2.2…) không bỏ.

### Tệp
- TSV `nghiem-thu/dung-tich-285.tsv`: 325 dòng (285 + 39 N2 ngoài + 1 cờ A). Cột: nhóm, hành động, cờ gốc, NCC, n, bảng, dòng, model, dung tích, số đông, số NCC khác khớp, hình học tự tính, bằng chứng, giá trị thắng hiện tại, dòng nguồn.
- Script (thư mục tạm của phiên, không commit): `an.mjs` (hình học + NCC khác), `maj.mjs`, `tab.mjs` (in bảng), `gen.mjs` (xếp nhóm + mục ngoại lệ), `ins.mjs` (chèn khối vào catalog.js để giữ dòng nguồn y từng ký tự), `chk.mjs` (diff ↔ mục), `win2.mjs` / `wcmp.mjs` (giá trị thắng).
